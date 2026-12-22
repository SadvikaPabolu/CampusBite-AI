"""CampusBite AI FastAPI Application."""

from collections import defaultdict
from contextlib import asynccontextmanager
from datetime import date, timedelta
import secrets
import string

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.auth import create_access_token, get_current_student, hash_password, verify_password
from app.config import get_settings
from app.database import Base, SessionLocal, engine, get_db
from app.ml.assistant import answer_student_query
from app.ml.recommender import build_daily_meal_plan, recommend_meals
from app.ml.spending_predictor import build_spending_prediction
from app.models import (
    BudgetHistory,
    Expense,
    FoodItem,
    GroupMember,
    GroupOrder,
    Offer,
    Order,
    Restaurant,
    Student,
)
from app.schemas import (
    AssistantQuery,
    AssistantResponse,
    AuthResponse,
    DailyMealPlan,
    DashboardSummary,
    ExpenseCreate,
    ExpenseOut,
    ExpenseUpdate,
    GroupItemAdd,
    GroupMemberOut,
    GroupOrderCreate,
    GroupOrderJoin,
    GroupOrderOut,
    OfferOut,
    OrderCreate,
    OrderOut,
    PredictionResponse,
    RecommendedMealOut,
    RestaurantOut,
    StudentCreate,
    StudentLogin,
    StudentOut,
    StudentUpdate,
)
from app.seed import seed_database
from app.services.swiggy_adapter import get_food_provider

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="CampusBite AI API",
    description="Intelligent student food budget management, ML spending prediction, and meal discovery platform.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _compute_student_metrics(db: Session, student: Student) -> tuple[list[Expense], PredictionResponse]:
    expenses = (
        db.query(Expense)
        .filter(Expense.student_id == student.id)
        .order_by(Expense.expense_date.desc(), Expense.id.desc())
        .all()
    )
    prediction = build_spending_prediction(student, expenses)
    return expenses, prediction


def _sync_current_month_budget_history(db: Session, student: Student, total_spent: float) -> None:
    month_label = date.today().strftime("%Y-%m")
    record = (
        db.query(BudgetHistory)
        .filter(BudgetHistory.student_id == student.id, BudgetHistory.month_label == month_label)
        .first()
    )
    savings = round(student.monthly_budget - total_spent, 2)
    if record:
        record.monthly_budget = student.monthly_budget
        record.total_spent = total_spent
        record.savings = savings
    else:
        db.add(
            BudgetHistory(
                student_id=student.id,
                month_label=month_label,
                monthly_budget=student.monthly_budget,
                total_spent=total_spent,
                savings=savings,
            )
        )
    db.commit()


def _serialize_group_order(group: GroupOrder) -> GroupOrderOut:
    members_out: list[GroupMemberOut] = []
    participants: set[str] = set()
    subtotal = 0.0
    for m in group.members:
        participants.add(m.member_name.strip().lower())
        line_total = round(float(m.item_price) * int(m.quantity), 2)
        subtotal += line_total
        members_out.append(
            GroupMemberOut(
                id=m.id,
                member_name=m.member_name,
                student_id=m.student_id,
                food_item_id=m.food_item_id,
                item_name=m.item_name,
                item_price=float(m.item_price),
                quantity=int(m.quantity),
                line_total=line_total,
                joined_at=m.joined_at,
            )
        )

    participant_count = max(1, len(participants))
    subtotal = round(subtotal, 2)
    delivery_fee = float(group.delivery_fee)
    discount_amount = float(group.discount_amount) if subtotal >= 160 else 0.0
    total_amount = round(max(0.0, subtotal + delivery_fee - discount_amount), 2)
    per_person_cost = round(total_amount / participant_count, 2)
    delivery_fee_per_person = round(delivery_fee / participant_count, 2)

    return GroupOrderOut(
        id=group.id,
        code=group.code,
        title=group.title,
        hostel_drop_point=group.hostel_drop_point,
        creator_student_id=group.creator_student_id,
        restaurant_id=group.restaurant_id,
        delivery_fee=delivery_fee,
        discount_amount=discount_amount,
        status=group.status,
        created_at=group.created_at,
        participant_count=participant_count,
        subtotal=subtotal,
        total_amount=total_amount,
        per_person_cost=per_person_cost,
        delivery_fee_per_person=delivery_fee_per_person,
        members=members_out,
        is_simulated_checkout=True,
    )


@app.get("/api/health")
def health_check():
    provider = get_food_provider().get_metadata()
    return {
        "status": "ok",
        "app": settings.app_name,
        "simulation_mode": provider.is_simulated,
        "provider": provider.provider_name,
    }


@app.get("/api/platform/architecture")
def platform_architecture():
    meta = get_food_provider().get_metadata()
    return {
        "provider_name": meta.provider_name,
        "is_simulated": meta.is_simulated,
        "capabilities": meta.capabilities,
        "disclaimer": meta.disclaimer,
        "future_swiggy_integration_points": [
            "Restaurant discovery & live campus serviceable radius",
            "Real-time menu availability, item pricing & packaging charges",
            "Live order placement & delivery partner ETA webhooks",
            "Dynamic surge/rain delivery fee calculation",
            "Personalized coupon validation & bank/UPI promotions",
        ],
    }


# ---------- Auth & Profile ----------


@app.post("/api/auth/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register_student(payload: StudentCreate, db: Session = Depends(get_db)):
    existing = db.query(Student).filter(Student.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")
    student = Student(
        name=payload.name.strip(),
        email=payload.email,
        password_hash=hash_password(payload.password),
        college_name=payload.college_name.strip(),
        hostel_or_location=payload.hostel_or_location.strip(),
        monthly_budget=payload.monthly_budget,
        food_preference=payload.food_preference,
        dietary_preferences=payload.dietary_preferences.strip(),
        daily_meal_preferences=payload.daily_meal_preferences.strip(),
    )
    db.add(student)
    db.commit()
    db.refresh(student)
    token = create_access_token(student.id)
    return AuthResponse(token=token, student=StudentOut.model_validate(student), is_demo=False)


@app.post("/api/auth/login", response_model=AuthResponse)
def login_student(payload: StudentLogin, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    student = db.query(Student).filter(Student.email == email).first()
    if not student or not verify_password(payload.password, student.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token(student.id)
    is_demo = email in ("aarav@campus.edu.in", "ananya@campus.edu.in")
    return AuthResponse(token=token, student=StudentOut.model_validate(student), is_demo=is_demo)


@app.post("/api/auth/demo-login", response_model=AuthResponse)
def demo_login(email: str = Query(default="aarav@campus.edu.in"), db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.email == email.strip().lower()).first()
    if not student:
        student = db.query(Student).first()
    if not student:
        raise HTTPException(status_code=404, detail="No demo student available.")
    token = create_access_token(student.id)
    return AuthResponse(token=token, student=StudentOut.model_validate(student), is_demo=True)


@app.get("/api/auth/me", response_model=StudentOut)
def get_me(current_student: Student = Depends(get_current_student)):
    return StudentOut.model_validate(current_student)


@app.put("/api/profile", response_model=StudentOut)
def update_profile(
    payload: StudentUpdate,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(current_student, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(current_student)
    return StudentOut.model_validate(current_student)


# ---------- Dashboard & ML Predictions ----------


@app.get("/api/dashboard", response_model=DashboardSummary)
def get_dashboard(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    today = date.today()
    expenses, prediction = _compute_student_metrics(db, current_student)

    month_expenses = [
        e for e in expenses
        if e.expense_date.year == today.year and e.expense_date.month == today.month
    ]
    week_cutoff = today - timedelta(days=6)
    weekly_spending = round(
        sum(float(e.amount) for e in expenses if week_cutoff <= e.expense_date <= today), 2
    )
    today_spending = round(
        sum(float(e.amount) for e in expenses if e.expense_date == today), 2
    )

    cat_breakdown: dict[str, float] = {"Breakfast": 0.0, "Lunch": 0.0, "Snacks": 0.0, "Dinner": 0.0}
    for exp in month_expenses:
        cat_breakdown[exp.category] = round(cat_breakdown.get(exp.category, 0.0) + float(exp.amount), 2)

    utilization_percent = round(
        (prediction.total_spent / current_student.monthly_budget) * 100.0, 1
    ) if current_student.monthly_budget > 0 else 0.0

    provider = get_food_provider()
    food_items = provider.list_menu_items(db)
    offers = provider.list_offers(db)

    diet_filter = current_student.food_preference if current_student.food_preference in ("Vegetarian", "Vegan") else "All"
    top_recs = recommend_meals(
        student=current_student,
        food_items=food_items,
        offers=offers,
        remaining_balance=prediction.remaining_balance,
        daily_limit=prediction.recommended_daily_limit,
        diet_filter=diet_filter,
        limit=6,
    )

    _sync_current_month_budget_history(db, current_student, prediction.total_spent)
    history_rows = (
        db.query(BudgetHistory)
        .filter(BudgetHistory.student_id == current_student.id)
        .order_by(BudgetHistory.month_label.asc())
        .all()
    )
    history_payload = [
        {
            "month_label": h.month_label,
            "monthly_budget": h.monthly_budget,
            "total_spent": h.total_spent,
            "savings": h.savings,
        }
        for h in history_rows
    ]

    return DashboardSummary(
        student=StudentOut.model_validate(current_student),
        monthly_budget=round(current_student.monthly_budget, 2),
        total_spent=prediction.total_spent,
        remaining_balance=prediction.remaining_balance,
        utilization_percent=utilization_percent,
        daily_recommended_limit=prediction.recommended_daily_limit,
        weekly_spending=weekly_spending,
        today_spending=today_spending,
        category_breakdown=cat_breakdown,
        recent_expenses=[ExpenseOut.model_validate(e) for e in expenses[:8]],
        prediction=prediction,
        top_recommendations=top_recs,
        budget_history=history_payload,
    )


@app.get("/api/predictions", response_model=PredictionResponse)
def get_predictions(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    _, prediction = _compute_student_metrics(db, current_student)
    return prediction


# ---------- Meals, Recommendations & Planner ----------


@app.get("/api/restaurants", response_model=list[RestaurantOut])
def get_restaurants(db: Session = Depends(get_db)):
    restaurants = get_food_provider().list_restaurants(db)
    return [RestaurantOut.model_validate(r) for r in restaurants]


@app.get("/api/meals/recommend", response_model=list[RecommendedMealOut])
def get_recommended_meals(
    max_price: float | None = Query(default=None, gt=0),
    category: str | None = Query(default=None),
    diet_filter: str | None = Query(default=None),
    high_protein: bool = Query(default=False),
    low_calorie: bool = Query(default=False),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    _, prediction = _compute_student_metrics(db, current_student)
    provider = get_food_provider()
    return recommend_meals(
        student=current_student,
        food_items=provider.list_menu_items(db),
        offers=provider.list_offers(db),
        remaining_balance=prediction.remaining_balance,
        daily_limit=prediction.recommended_daily_limit,
        max_price=max_price,
        category=category,
        diet_filter=diet_filter,
        high_protein_only=high_protein,
        low_calorie_only=low_calorie,
        search=search,
    )


@app.get("/api/meal-planner", response_model=list[DailyMealPlan])
def get_meal_planner(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    _, prediction = _compute_student_metrics(db, current_student)
    provider = get_food_provider()
    return build_daily_meal_plan(
        student=current_student,
        food_items=provider.list_menu_items(db),
        offers=provider.list_offers(db),
        remaining_balance=prediction.remaining_balance,
        daily_limit=prediction.recommended_daily_limit,
    )


# ---------- Prototype Orders (auto-logs Expense) ----------


@app.post("/api/orders", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def place_prototype_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    food = db.get(FoodItem, payload.food_item_id)
    if not food:
        raise HTTPException(status_code=404, detail="Food item not found.")

    restaurant = db.get(Restaurant, food.restaurant_id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found.")

    subtotal = round(food.price * payload.quantity, 2)
    delivery_fee = float(restaurant.delivery_fee)
    discount_amount = 0.0
    applied_code = ""

    if payload.offer_code:
        offer = db.query(Offer).filter(Offer.code == payload.offer_code.strip().upper()).first()
        if offer and (offer.restaurant_id is None or offer.restaurant_id == restaurant.id):
            if subtotal >= offer.min_order_amount:
                if offer.discount_type == "percent":
                    discount_amount = min(offer.max_discount, round(subtotal * (offer.discount_value / 100.0), 2))
                else:
                    discount_amount = min(offer.max_discount, float(offer.discount_value))
                applied_code = offer.code

    total_amount = round(max(0.0, subtotal + delivery_fee - discount_amount), 2)

    order = Order(
        student_id=current_student.id,
        food_item_id=food.id,
        restaurant_id=restaurant.id,
        quantity=payload.quantity,
        subtotal=subtotal,
        delivery_fee=delivery_fee,
        discount_amount=discount_amount,
        total_amount=total_amount,
        offer_code=applied_code,
        status="Simulated Confirmed",
    )
    db.add(order)

    # Automatically record expense in Expense Tracker
    expense_category = payload.meal_category or food.category
    db.add(
        Expense(
            student_id=current_student.id,
            title=f"{food.name} ({restaurant.name})" if payload.quantity == 1 else f"{food.name} x{payload.quantity}",
            category=expense_category,
            amount=total_amount,
            expense_date=date.today(),
            source="Prototype Order",
            notes=f"Simulated order #{order.id or 'new'}" + (f" · Offer {applied_code}" if applied_code else ""),
        )
    )
    db.commit()
    db.refresh(order)

    return OrderOut(
        id=order.id,
        student_id=order.student_id,
        food_item_id=order.food_item_id,
        food_name=food.name,
        restaurant_name=restaurant.name,
        quantity=order.quantity,
        subtotal=order.subtotal,
        delivery_fee=order.delivery_fee,
        discount_amount=order.discount_amount,
        total_amount=order.total_amount,
        offer_code=order.offer_code,
        status=order.status,
        created_at=order.created_at,
    )


@app.get("/api/orders", response_model=list[OrderOut])
def list_orders(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    orders = (
        db.query(Order)
        .filter(Order.student_id == current_student.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return [
        OrderOut(
            id=o.id,
            student_id=o.student_id,
            food_item_id=o.food_item_id,
            food_name=o.food_item.name,
            restaurant_name=o.restaurant.name,
            quantity=o.quantity,
            subtotal=o.subtotal,
            delivery_fee=o.delivery_fee,
            discount_amount=o.discount_amount,
            total_amount=o.total_amount,
            offer_code=o.offer_code,
            status=o.status,
            created_at=o.created_at,
        )
        for o in orders
    ]


# ---------- Expenses CRUD & Reports ----------


@app.get("/api/expenses", response_model=list[ExpenseOut])
def list_expenses(
    category: str | None = Query(default=None),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    query = db.query(Expense).filter(Expense.student_id == current_student.id)
    if category and category != "All":
        query = query.filter(Expense.category == category)
    if start_date:
        query = query.filter(Expense.expense_date >= start_date)
    if end_date:
        query = query.filter(Expense.expense_date <= end_date)
    rows = query.order_by(Expense.expense_date.desc(), Expense.id.desc()).all()
    return [ExpenseOut.model_validate(r) for r in rows]


@app.post("/api/expenses", response_model=ExpenseOut, status_code=status.HTTP_201_CREATED)
def create_expense(
    payload: ExpenseCreate,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    exp = Expense(
        student_id=current_student.id,
        title=payload.title.strip(),
        category=payload.category,
        amount=round(payload.amount, 2),
        expense_date=payload.expense_date,
        source=payload.source,
        notes=payload.notes.strip(),
    )
    db.add(exp)
    db.commit()
    db.refresh(exp)
    return ExpenseOut.model_validate(exp)


@app.put("/api/expenses/{expense_id}", response_model=ExpenseOut)
def update_expense(
    expense_id: int,
    payload: ExpenseUpdate,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    exp = db.query(Expense).filter(Expense.id == expense_id, Expense.student_id == current_student.id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="Expense record not found.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        if isinstance(value, str):
            value = value.strip()
        setattr(exp, field, value)
    db.commit()
    db.refresh(exp)
    return ExpenseOut.model_validate(exp)


@app.delete("/api/expenses/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_expense(
    expense_id: int,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    exp = db.query(Expense).filter(Expense.id == expense_id, Expense.student_id == current_student.id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="Expense record not found.")
    db.delete(exp)
    db.commit()
    return None


@app.get("/api/expenses/reports")
def get_expense_reports(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    today = date.today()
    expenses = (
        db.query(Expense)
        .filter(Expense.student_id == current_student.id)
        .order_by(Expense.expense_date.asc())
        .all()
    )

    # Last 7 days daily breakdown
    weekly_report: list[dict] = []
    for offset in range(6, -1, -1):
        dt = today - timedelta(days=offset)
        day_sum = round(sum(float(e.amount) for e in expenses if e.expense_date == dt), 2)
        weekly_report.append({"date": dt.isoformat(), "label": dt.strftime("%a %d"), "amount": day_sum})

    # Category totals for current month
    month_expenses = [e for e in expenses if e.expense_date.year == today.year and e.expense_date.month == today.month]
    cat_totals: dict[str, float] = defaultdict(float)
    for exp in month_expenses:
        cat_totals[exp.category] += float(exp.amount)

    category_report = [
        {"category": cat, "amount": round(cat_totals.get(cat, 0.0), 2)}
        for cat in ("Breakfast", "Lunch", "Snacks", "Dinner")
    ]

    # Monthly weekly-buckets report
    week_buckets: dict[str, float] = {"Week 1": 0.0, "Week 2": 0.0, "Week 3": 0.0, "Week 4+": 0.0}
    for exp in month_expenses:
        d = exp.expense_date.day
        bucket = "Week 1" if d <= 7 else ("Week 2" if d <= 14 else ("Week 3" if d <= 21 else "Week 4+"))
        week_buckets[bucket] = round(week_buckets[bucket] + float(exp.amount), 2)

    monthly_buckets = [{"week": k, "amount": v} for k, v in week_buckets.items()]

    return {
        "weekly_daily": weekly_report,
        "category_breakdown": category_report,
        "monthly_weeks": monthly_buckets,
        "total_month_spent": round(sum(float(e.amount) for e in month_expenses), 2),
        "transaction_count": len(month_expenses),
    }


# ---------- Smart Offer Finder (Simulated) ----------


@app.get("/api/offers", response_model=list[OfferOut])
def list_offers(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    _, prediction = _compute_student_metrics(db, current_student)
    offers = get_food_provider().list_offers(db)
    avg_meal_price = max(65.0, min(120.0, prediction.recommended_daily_limit * 0.55))

    result: list[OfferOut] = []
    for offer in offers:
        if offer.discount_type == "percent":
            est_savings = min(offer.max_discount, round(avg_meal_price * (offer.discount_value / 100.0), 2))
        else:
            est_savings = min(offer.max_discount, float(offer.discount_value))

        result.append(
            OfferOut(
                id=offer.id,
                restaurant_id=offer.restaurant_id,
                restaurant_name=offer.restaurant.name if offer.restaurant else "All Campus Partner Kitchens",
                code=offer.code,
                title=offer.title,
                description=offer.description,
                discount_type=offer.discount_type,
                discount_value=offer.discount_value,
                min_order_amount=offer.min_order_amount,
                max_discount=offer.max_discount,
                valid_until=offer.valid_until,
                badge=offer.badge,
                is_simulated=True,
                estimated_savings_on_avg_meal=round(est_savings, 2),
                recommended_for_budget=offer.min_order_amount <= max(90.0, prediction.recommended_daily_limit),
            )
        )
    return result


# ---------- Group Ordering ----------


def _generate_group_code(db: Session) -> str:
    alphabet = string.ascii_uppercase + string.digits
    for _ in range(10):
        code = "CB" + "".join(secrets.choice(alphabet) for _ in range(5))
        if not db.query(GroupOrder).filter(GroupOrder.code == code).first():
            return code
    return "CB" + secrets.token_hex(3).upper()


@app.get("/api/group-orders", response_model=list[GroupOrderOut])
def list_group_orders(db: Session = Depends(get_db)):
    groups = db.query(GroupOrder).order_by(GroupOrder.created_at.desc()).all()
    return [_serialize_group_order(g) for g in groups]


@app.post("/api/group-orders", response_model=GroupOrderOut, status_code=status.HTTP_201_CREATED)
def create_group_order(
    payload: GroupOrderCreate,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    delivery_fee = 25.0
    if payload.restaurant_id:
        rest = db.get(Restaurant, payload.restaurant_id)
        if rest:
            delivery_fee = float(rest.delivery_fee)

    group = GroupOrder(
        code=_generate_group_code(db),
        title=payload.title.strip(),
        hostel_drop_point=payload.hostel_drop_point.strip(),
        creator_student_id=current_student.id,
        restaurant_id=payload.restaurant_id,
        delivery_fee=delivery_fee,
        discount_amount=25.0,
        status="Open",
    )
    db.add(group)
    db.flush()

    creator_name = (payload.member_name or current_student.name).strip()
    # Add creator placeholder if no item yet? Better: wait for first item or let UI add item right away.
    # Let's keep creator registered with ₹0 item or clean empty cart until items are added,
    # OR add creator only when they add a meal so totals stay exact.
    db.commit()
    db.refresh(group)
    return _serialize_group_order(group)


@app.post("/api/group-orders/join", response_model=GroupOrderOut)
def join_group_order(payload: GroupOrderJoin, db: Session = Depends(get_db)):
    code = payload.code.strip().upper()
    group = db.query(GroupOrder).filter(GroupOrder.code == code).first()
    if not group:
        raise HTTPException(status_code=404, detail=f"No group order found with code {code}.")
    return _serialize_group_order(group)


@app.post("/api/group-orders/{code}/items", response_model=GroupOrderOut)
def add_item_to_group(
    code: str,
    payload: GroupItemAdd,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    group = db.query(GroupOrder).filter(GroupOrder.code == code.strip().upper()).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group order not found.")
    if group.status != "Open":
        raise HTTPException(status_code=400, detail="This group order has already been checked out.")

    food = db.get(FoodItem, payload.food_item_id)
    if not food:
        raise HTTPException(status_code=404, detail="Food item not found.")

    member_entry = GroupMember(
        group_order_id=group.id,
        member_name=payload.member_name.strip(),
        student_id=current_student.id if payload.member_name.strip().lower() == current_student.name.lower() else None,
        food_item_id=food.id,
        item_name=food.name,
        item_price=food.price,
        quantity=payload.quantity,
    )
    db.add(member_entry)
    db.commit()
    db.refresh(group)
    return _serialize_group_order(group)


@app.delete("/api/group-orders/{code}/items/{member_entry_id}", response_model=GroupOrderOut)
def remove_item_from_group(
    code: str,
    member_entry_id: int,
    db: Session = Depends(get_db),
):
    group = db.query(GroupOrder).filter(GroupOrder.code == code.strip().upper()).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group order not found.")
    if group.status != "Open":
        raise HTTPException(status_code=400, detail="Cannot modify a checked-out group order.")

    entry = (
        db.query(GroupMember)
        .filter(GroupMember.id == member_entry_id, GroupMember.group_order_id == group.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Cart item not found.")
    db.delete(entry)
    db.commit()
    db.refresh(group)
    return _serialize_group_order(group)


@app.post("/api/group-orders/{code}/checkout", response_model=GroupOrderOut)
def checkout_group_order(
    code: str,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    group = db.query(GroupOrder).filter(GroupOrder.code == code.strip().upper()).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group order not found.")
    if group.status != "Open":
        raise HTTPException(status_code=400, detail="Group order is already checked out.")
    if not group.members:
        raise HTTPException(status_code=400, detail="Add at least one meal before checking out.")

    serialized = _serialize_group_order(group)
    group.status = "Simulated Checked Out"

    # Calculate current student's share (or per-person split) and log as Expense
    my_items_sum = sum(
        m.line_total for m in serialized.members
        if m.student_id == current_student.id or m.member_name.lower() == current_student.name.lower()
    )
    my_share = round(my_items_sum + serialized.delivery_fee_per_person, 2) if my_items_sum > 0 else serialized.per_person_cost

    db.add(
        Expense(
            student_id=current_student.id,
            title=f"Group Order: {group.title} ({group.code})",
            category="Dinner",
            amount=my_share,
            expense_date=date.today(),
            source="Group Order",
            notes=f"Split among {serialized.participant_count} members · Delivery ₹{serialized.delivery_fee_per_person:.0f}/person (Simulated)",
        )
    )
    db.commit()
    db.refresh(group)
    return _serialize_group_order(group)


# ---------- AI Student Food Assistant ----------


@app.post("/api/assistant/ask", response_model=AssistantResponse)
def ask_assistant(
    payload: AssistantQuery,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
):
    _, prediction = _compute_student_metrics(db, current_student)
    provider = get_food_provider()
    return answer_student_query(
        question=payload.question,
        student=current_student,
        food_items=provider.list_menu_items(db),
        offers=provider.list_offers(db),
        prediction=prediction,
    )
