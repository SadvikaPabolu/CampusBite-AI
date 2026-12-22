"""Data-grounded AI Student Food Assistant powered by live budget, ML predictions, and meal catalog."""

import re
from app.models import FoodItem, Offer, Student
from app.ml.recommender import recommend_meals
from app.schemas import AssistantResponse, PredictionResponse


def answer_student_query(
    question: str,
    student: Student,
    food_items: list[FoodItem],
    offers: list[Offer],
    prediction: PredictionResponse,
) -> AssistantResponse:
    """Parse student intent and compute grounded answers from actual DB & ML state."""
    q = question.strip().lower()

    # Extract explicit rupee amounts mentioned in the prompt, e.g., "under ₹70", "with ₹800"
    amounts = [float(m) for m in re.findall(r"(?:₹|rs\.?|inr)?\s*(\d{2,5})", q)]
    explicit_amount = amounts[0] if amounts else None

    diet_filter = student.food_preference if student.food_preference in ("Vegetarian", "Vegan") else "All"
    if "non-veg" in q or "chicken" in q or "egg" in q or "biryani" in q:
        diet_filter = "All"
    elif "vegan" in q:
        diet_filter = "Vegan"
    elif "veg" in q:
        diet_filter = "Vegetarian"

    category: str | None = None
    for cat in ("Breakfast", "Lunch", "Dinner", "Snacks"):
        if cat.lower() in q or (cat == "Snacks" and "snack" in q):
            category = cat
            break

    high_protein = "protein" in q or "gym" in q or "muscle" in q
    low_calorie = "low cal" in q or "light" in q or "diet" in q or "healthy" in q

    # Determine intent
    is_runway_query = any(w in q for w in ("manage", "survive", "last", "remaining month", "rest of the month"))
    is_tomorrow_spend = "how much" in q or "spend tomorrow" in q or "daily limit" in q or "budget left" in q

    if is_runway_query:
        check_amount = explicit_amount if explicit_amount and explicit_amount >= 150 else prediction.remaining_balance
        days_left = max(1, prediction.days_remaining_in_month)
        per_day = round(max(0.0, check_amount) / days_left, 2)
        feasible = per_day >= 90
        meals = recommend_meals(
            student=student,
            food_items=food_items,
            offers=offers,
            remaining_balance=check_amount,
            daily_limit=per_day,
            max_price=max(60.0, per_day * 0.6),
            diet_filter=diet_filter,
            limit=4,
        )
        verdict = "Yes, it is manageable with smart planning." if feasible else "It will be tight, so stick to ₹45–₹75 combos and group orders."
        answer = (
            f"{verdict} With ₹{check_amount:,.0f} for the remaining {days_left} days of {prediction.month_label}, "
            f"your safe daily limit is ₹{per_day:,.0f}/day. "
            f"(Currently your actual daily average is ₹{prediction.actual_daily_avg:,.0f}/day, and your actual remaining balance is ₹{prediction.remaining_balance:,.0f}.) "
            f"Below are high-value meals that keep you under ₹{max(60.0, per_day * 0.6):,.0f} per meal."
        )
    elif is_tomorrow_spend:
        safe_daily = prediction.recommended_daily_limit
        meal_target = round(safe_daily * 0.45, 0)
        meals = recommend_meals(
            student=student,
            food_items=food_items,
            offers=offers,
            remaining_balance=prediction.remaining_balance,
            daily_limit=safe_daily,
            max_price=max(70.0, safe_daily * 0.65),
            diet_filter=diet_filter,
            limit=4,
        )
        answer = (
            f"Tomorrow you should aim to spend at most ₹{safe_daily:,.0f} across the day "
            f"(~₹{meal_target:,.0f} per main meal). You have ₹{prediction.remaining_balance:,.0f} remaining out of your "
            f"₹{prediction.monthly_budget:,.0f} budget with {prediction.days_remaining_in_month} days left. "
            f"Our ML predictor estimates month-end spending at ₹{prediction.predicted_month_end_spend:,.0f} ({prediction.risk_level})."
        )
    else:
        price_cap = explicit_amount if explicit_amount else max(80.0, prediction.recommended_daily_limit * 0.6)
        meals = recommend_meals(
            student=student,
            food_items=food_items,
            offers=offers,
            remaining_balance=prediction.remaining_balance,
            daily_limit=prediction.recommended_daily_limit,
            max_price=price_cap,
            category=category,
            diet_filter=diet_filter,
            high_protein_only=high_protein,
            low_calorie_only=low_calorie,
            limit=4,
        )
        if not meals:
            # Relax price cap slightly if strict cap returned 0
            meals = recommend_meals(
                student=student,
                food_items=food_items,
                offers=offers,
                remaining_balance=prediction.remaining_balance,
                daily_limit=prediction.recommended_daily_limit,
                category=category,
                diet_filter=diet_filter,
                limit=4,
            )
            answer = (
                f"No exact match found under ₹{price_cap:,.0f} for your filters, so here are the closest affordable "
                f"options matching your {student.food_preference} preference and ₹{prediction.recommended_daily_limit:,.0f}/day safe limit."
            )
        else:
            top = meals[0]
            cat_label = f" {category.lower()}" if category else ""
            prot_label = " high-protein" if high_protein else ""
            answer = (
                f"Based on your ₹{prediction.remaining_balance:,.0f} remaining balance (safe limit ₹{prediction.recommended_daily_limit:,.0f}/day), "
                f"our top{prot_label}{cat_label} pick under ₹{price_cap:,.0f} is **{top.name}** from {top.restaurant_name} "
                f"at ₹{top.effective_price:,.0f} ({top.calories} kcal, {top.protein_g:.0f}g protein). "
                f"Here are {len(meals)} tailored options:"
            )

    return AssistantResponse(
        answer=answer,
        suggested_meals=meals,
        metrics_used={
            "remaining_balance": prediction.remaining_balance,
            "recommended_daily_limit": prediction.recommended_daily_limit,
            "actual_daily_avg": prediction.actual_daily_avg,
            "days_remaining_in_month": prediction.days_remaining_in_month,
            "predicted_month_end_spend": prediction.predicted_month_end_spend,
        },
        quick_followups=[
            "What can I eat today under ₹70?",
            "Can I manage the remaining month with ₹800?",
            "Which meal is affordable and high in protein?",
            "How much should I spend tomorrow?",
            "Suggest a dinner within my budget.",
        ],
    )
