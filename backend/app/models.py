"""SQLAlchemy ORM models for all 9 CampusBite AI core tables."""

from datetime import date, datetime
from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class Student(Base):
    __tablename__ = "students"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    college_name: Mapped[str] = mapped_column(String(180), nullable=False)
    hostel_or_location: Mapped[str] = mapped_column(String(180), nullable=False)
    monthly_budget: Mapped[float] = mapped_column(Float, nullable=False, default=3500.0)
    food_preference: Mapped[str] = mapped_column(String(40), nullable=False, default="Vegetarian")
    dietary_preferences: Mapped[str] = mapped_column(String(255), nullable=False, default="Balanced, Low Oil")
    daily_meal_preferences: Mapped[str] = mapped_column(
        String(255), nullable=False, default="Breakfast, Lunch, Snacks, Dinner"
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    expenses: Mapped[list["Expense"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    orders: Mapped[list["Order"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    budget_history: Mapped[list["BudgetHistory"]] = relationship(
        back_populates="student", cascade="all, delete-orphan"
    )


class Restaurant(Base):
    __tablename__ = "restaurants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    cuisine: Mapped[str] = mapped_column(String(120), nullable=False)
    area: Mapped[str] = mapped_column(String(120), nullable=False)
    rating: Mapped[float] = mapped_column(Float, nullable=False, default=4.3)
    delivery_time_mins: Mapped[int] = mapped_column(Integer, nullable=False, default=25)
    delivery_fee: Mapped[float] = mapped_column(Float, nullable=False, default=20.0)
    is_pure_veg: Mapped[bool] = mapped_column(Boolean, default=False)
    image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True)

    food_items: Mapped[list["FoodItem"]] = relationship(back_populates="restaurant", cascade="all, delete-orphan")
    offers: Mapped[list["Offer"]] = relationship(back_populates="restaurant")


class FoodItem(Base):
    __tablename__ = "food_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    restaurant_id: Mapped[int] = mapped_column(ForeignKey("restaurants.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(40), nullable=False, index=True)  # Breakfast, Lunch, Dinner, Snacks
    diet_type: Mapped[str] = mapped_column(String(40), nullable=False, index=True)  # Vegetarian, Non-Vegetarian, Vegan
    price: Mapped[float] = mapped_column(Float, nullable=False, index=True)
    calories: Mapped[int] = mapped_column(Integer, nullable=False)
    protein_g: Mapped[float] = mapped_column(Float, nullable=False)
    carbs_g: Mapped[float] = mapped_column(Float, nullable=False)
    fat_g: Mapped[float] = mapped_column(Float, nullable=False)
    rating: Mapped[float] = mapped_column(Float, nullable=False, default=4.2)
    prep_delivery_mins: Mapped[int] = mapped_column(Integer, nullable=False, default=25)
    is_high_protein: Mapped[bool] = mapped_column(Boolean, default=False)
    is_low_calorie: Mapped[bool] = mapped_column(Boolean, default=False)
    tags: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    is_combo: Mapped[bool] = mapped_column(Boolean, default=False)

    restaurant: Mapped["Restaurant"] = relationship(back_populates="food_items")


class Expense(Base):
    __tablename__ = "expenses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    category: Mapped[str] = mapped_column(String(40), nullable=False, index=True)  # Breakfast, Lunch, Dinner, Snacks
    amount: Mapped[float] = mapped_column(Float, nullable=False)
    expense_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    source: Mapped[str] = mapped_column(String(40), nullable=False, default="Manual")  # Manual, Prototype Order, Group Order
    notes: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    student: Mapped["Student"] = relationship(back_populates="expenses")


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id"), nullable=False, index=True)
    food_item_id: Mapped[int] = mapped_column(ForeignKey("food_items.id"), nullable=False)
    restaurant_id: Mapped[int] = mapped_column(ForeignKey("restaurants.id"), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    subtotal: Mapped[float] = mapped_column(Float, nullable=False)
    delivery_fee: Mapped[float] = mapped_column(Float, nullable=False, default=15.0)
    discount_amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    total_amount: Mapped[float] = mapped_column(Float, nullable=False)
    offer_code: Mapped[str] = mapped_column(String(50), nullable=False, default="")
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="Simulated Confirmed")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    student: Mapped["Student"] = relationship(back_populates="orders")
    food_item: Mapped["FoodItem"] = relationship()
    restaurant: Mapped["Restaurant"] = relationship()


class GroupOrder(Base):
    __tablename__ = "group_orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(String(20), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    hostel_drop_point: Mapped[str] = mapped_column(String(160), nullable=False)
    creator_student_id: Mapped[int] = mapped_column(ForeignKey("students.id"), nullable=False)
    restaurant_id: Mapped[int | None] = mapped_column(ForeignKey("restaurants.id"), nullable=True)
    delivery_fee: Mapped[float] = mapped_column(Float, nullable=False, default=30.0)
    discount_amount: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    status: Mapped[str] = mapped_column(String(40), nullable=False, default="Open")  # Open, Simulated Checked Out
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    members: Mapped[list["GroupMember"]] = relationship(back_populates="group_order", cascade="all, delete-orphan")


class GroupMember(Base):
    __tablename__ = "group_members"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    group_order_id: Mapped[int] = mapped_column(ForeignKey("group_orders.id"), nullable=False, index=True)
    member_name: Mapped[str] = mapped_column(String(120), nullable=False)
    student_id: Mapped[int | None] = mapped_column(ForeignKey("students.id"), nullable=True)
    food_item_id: Mapped[int | None] = mapped_column(ForeignKey("food_items.id"), nullable=True)
    item_name: Mapped[str] = mapped_column(String(160), nullable=False, default="")
    item_price: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    joined_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    group_order: Mapped["GroupOrder"] = relationship(back_populates="members")


class Offer(Base):
    __tablename__ = "offers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    restaurant_id: Mapped[int | None] = mapped_column(ForeignKey("restaurants.id"), nullable=True)
    code: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    discount_type: Mapped[str] = mapped_column(String(30), nullable=False)  # percent, flat, combo
    discount_value: Mapped[float] = mapped_column(Float, nullable=False)
    min_order_amount: Mapped[float] = mapped_column(Float, nullable=False, default=99.0)
    max_discount: Mapped[float] = mapped_column(Float, nullable=False, default=75.0)
    valid_until: Mapped[date] = mapped_column(Date, nullable=False)
    badge: Mapped[str] = mapped_column(String(60), nullable=False, default="Simulated Offer")
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True)

    restaurant: Mapped["Restaurant | None"] = relationship(back_populates="offers")


class BudgetHistory(Base):
    __tablename__ = "budget_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id"), nullable=False, index=True)
    month_label: Mapped[str] = mapped_column(String(20), nullable=False)  # e.g., 2026-11
    monthly_budget: Mapped[float] = mapped_column(Float, nullable=False)
    total_spent: Mapped[float] = mapped_column(Float, nullable=False)
    savings: Mapped[float] = mapped_column(Float, nullable=False)
    recorded_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    student: Mapped["Student"] = relationship(back_populates="budget_history")
