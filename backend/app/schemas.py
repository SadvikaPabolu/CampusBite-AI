"""Pydantic v2 request and response schemas with input validation."""

from datetime import date, datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator


DietType = Literal["Vegetarian", "Non-Vegetarian", "Vegan"]
MealCategory = Literal["Breakfast", "Lunch", "Dinner", "Snacks"]


class StudentBase(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=160)
    college_name: str = Field(min_length=2, max_length=180)
    hostel_or_location: str = Field(min_length=2, max_length=180)
    monthly_budget: float = Field(gt=200, le=100000)
    food_preference: DietType = "Vegetarian"
    dietary_preferences: str = Field(default="Balanced", max_length=255)
    daily_meal_preferences: str = Field(default="Breakfast, Lunch, Snacks, Dinner", max_length=255)

    @field_validator("email")
    @classmethod
    def validate_email_shape(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please enter a valid email address.")
        return cleaned


class StudentCreate(StudentBase):
    password: str = Field(min_length=4, max_length=100)


class StudentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    college_name: str | None = Field(default=None, min_length=2, max_length=180)
    hostel_or_location: str | None = Field(default=None, min_length=2, max_length=180)
    monthly_budget: float | None = Field(default=None, gt=200, le=100000)
    food_preference: DietType | None = None
    dietary_preferences: str | None = Field(default=None, max_length=255)
    daily_meal_preferences: str | None = Field(default=None, max_length=255)


class StudentLogin(BaseModel):
    email: str
    password: str


class StudentOut(StudentBase):
    id: int
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class AuthResponse(BaseModel):
    token: str
    student: StudentOut
    is_demo: bool = False


class RestaurantOut(BaseModel):
    id: int
    name: str
    cuisine: str
    area: str
    rating: float
    delivery_time_mins: int
    delivery_fee: float
    is_pure_veg: bool
    image_url: str
    is_simulated: bool
    model_config = ConfigDict(from_attributes=True)


class FoodItemOut(BaseModel):
    id: int
    restaurant_id: int
    restaurant_name: str
    restaurant_area: str
    delivery_fee: float
    name: str
    description: str
    category: str
    diet_type: str
    price: float
    calories: int
    protein_g: float
    carbs_g: float
    fat_g: float
    rating: float
    prep_delivery_mins: int
    is_high_protein: bool
    is_low_calorie: bool
    tags: str
    image_url: str
    is_combo: bool


class RecommendedMealOut(FoodItemOut):
    match_score: float
    budget_suitability: Literal["Ideal Fit", "Within Budget", "Stretch", "Over Limit"]
    recommendation_reason: str
    applicable_offer_code: str | None = None
    estimated_savings: float = 0.0
    effective_price: float


class ExpenseCreate(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    category: MealCategory
    amount: float = Field(gt=0, le=50000)
    expense_date: date
    notes: str = Field(default="", max_length=255)
    source: str = Field(default="Manual", max_length=40)


class ExpenseUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=180)
    category: MealCategory | None = None
    amount: float | None = Field(default=None, gt=0, le=50000)
    expense_date: date | None = None
    notes: str | None = Field(default=None, max_length=255)


class ExpenseOut(BaseModel):
    id: int
    student_id: int
    title: str
    category: str
    amount: float
    expense_date: date
    source: str
    notes: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class OrderCreate(BaseModel):
    food_item_id: int
    quantity: int = Field(default=1, ge=1, le=20)
    offer_code: str | None = None
    meal_category: MealCategory | None = None


class OrderOut(BaseModel):
    id: int
    student_id: int
    food_item_id: int
    food_name: str
    restaurant_name: str
    quantity: int
    subtotal: float
    delivery_fee: float
    discount_amount: float
    total_amount: float
    offer_code: str
    status: str
    created_at: datetime


class GroupOrderCreate(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    hostel_drop_point: str = Field(min_length=2, max_length=160)
    restaurant_id: int | None = None
    member_name: str | None = None


class GroupOrderJoin(BaseModel):
    code: str = Field(min_length=4, max_length=20)
    member_name: str = Field(min_length=2, max_length=120)


class GroupItemAdd(BaseModel):
    member_name: str = Field(min_length=2, max_length=120)
    food_item_id: int
    quantity: int = Field(default=1, ge=1, le=10)


class GroupMemberOut(BaseModel):
    id: int
    member_name: str
    student_id: int | None
    food_item_id: int | None
    item_name: str
    item_price: float
    quantity: int
    line_total: float
    joined_at: datetime


class GroupOrderOut(BaseModel):
    id: int
    code: str
    title: str
    hostel_drop_point: str
    creator_student_id: int
    restaurant_id: int | None
    delivery_fee: float
    discount_amount: float
    status: str
    created_at: datetime
    participant_count: int
    subtotal: float
    total_amount: float
    per_person_cost: float
    delivery_fee_per_person: float
    members: list[GroupMemberOut]
    is_simulated_checkout: bool = True


class OfferOut(BaseModel):
    id: int
    restaurant_id: int | None
    restaurant_name: str | None
    code: str
    title: str
    description: str
    discount_type: str
    discount_value: float
    min_order_amount: float
    max_discount: float
    valid_until: date
    badge: str
    is_simulated: bool
    estimated_savings_on_avg_meal: float
    recommended_for_budget: bool


class DailySpendPoint(BaseModel):
    day: int
    date_label: str
    daily_spend: float
    cumulative_spend: float
    planned_cumulative: float


class PredictionResponse(BaseModel):
    model_used: str
    is_fallback: bool
    training_days_count: int
    r2_confidence: float | None
    month_label: str
    days_in_month: int
    current_day: int
    days_remaining_in_month: int
    monthly_budget: float
    total_spent: float
    remaining_balance: float
    planned_daily_budget: float
    actual_daily_avg: float
    recommended_daily_limit: float
    predicted_month_end_spend: float
    projected_overspend_amount: float
    overspending_percent: float
    estimated_days_budget_will_last: float
    risk_level: Literal["Healthy", "Watch", "High Risk"]
    headline_insight: str
    suggestions: list[str]
    spend_series: list[DailySpendPoint]


class DashboardSummary(BaseModel):
    student: StudentOut
    monthly_budget: float
    total_spent: float
    remaining_balance: float
    utilization_percent: float
    daily_recommended_limit: float
    weekly_spending: float
    today_spending: float
    category_breakdown: dict[str, float]
    recent_expenses: list[ExpenseOut]
    prediction: PredictionResponse
    top_recommendations: list[RecommendedMealOut]
    budget_history: list[dict]


class AssistantQuery(BaseModel):
    question: str = Field(min_length=2, max_length=500)


class AssistantResponse(BaseModel):
    answer: str
    suggested_meals: list[RecommendedMealOut]
    metrics_used: dict[str, float | int | str]
    quick_followups: list[str]


class MealPlanSlot(BaseModel):
    category: MealCategory
    meal: RecommendedMealOut


class DailyMealPlan(BaseModel):
    day_label: str
    total_cost: float
    total_calories: int
    total_protein_g: float
    within_daily_limit: bool
    slots: list[MealPlanSlot]
