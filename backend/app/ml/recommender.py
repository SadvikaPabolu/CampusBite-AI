"""Multi-factor AI meal recommendation engine grounded in budget, diet, and nutrition."""

from app.models import FoodItem, Offer, Student
from app.schemas import DailyMealPlan, MealPlanSlot, RecommendedMealOut


def _best_offer_for_item(item: FoodItem, offers: list[Offer]) -> tuple[str | None, float]:
    """Compute best applicable simulated offer savings for a single food item."""
    best_code: str | None = None
    best_savings = 0.0
    for offer in offers:
        if offer.restaurant_id is not None and offer.restaurant_id != item.restaurant_id:
            continue
        if item.price < offer.min_order_amount:
            continue
        if offer.discount_type == "percent":
            savings = min(offer.max_discount, round(item.price * (offer.discount_value / 100.0), 2))
        else:
            savings = min(offer.max_discount, float(offer.discount_value))
        if savings > best_savings:
            best_savings = savings
            best_code = offer.code
    return best_code, round(best_savings, 2)


def recommend_meals(
    student: Student,
    food_items: list[FoodItem],
    offers: list[Offer],
    remaining_balance: float,
    daily_limit: float,
    max_price: float | None = None,
    category: str | None = None,
    diet_filter: str | None = None,
    high_protein_only: bool = False,
    low_calorie_only: bool = False,
    search: str | None = None,
    limit: int | None = None,
) -> list[RecommendedMealOut]:
    """
    Score and rank food items using weighted feature scoring:
    - Budget & daily limit fit
    - Student's food_preference & dietary_preferences
    - Nutritional density (protein per rupee, balanced calories)
    - Rating & simulated offer savings
    """
    target_meal_budget = max(40.0, daily_limit * 0.45) if daily_limit > 0 else 50.0
    student_pref = student.food_preference.lower()
    dietary_notes = student.dietary_preferences.lower()
    preferred_cats = [c.strip().lower() for c in student.daily_meal_preferences.split(",") if c.strip()]

    results: list[RecommendedMealOut] = []
    for item in food_items:
        # Hard filters requested by UI
        if max_price is not None and item.price > max_price:
            continue
        if category and category != "All" and item.category.lower() != category.lower():
            continue
        if diet_filter and diet_filter != "All":
            if diet_filter.lower() == "vegetarian" and item.diet_type not in ("Vegetarian", "Vegan"):
                continue
            elif diet_filter.lower() == "vegan" and item.diet_type != "Vegan":
                continue
            elif diet_filter.lower() == "non-vegetarian" and item.diet_type != "Non-Vegetarian":
                continue
        if high_protein_only and not item.is_high_protein:
            continue
        if low_calorie_only and not item.is_low_calorie:
            continue
        if search:
            q = search.strip().lower()
            haystack = f"{item.name} {item.description} {item.tags} {item.restaurant.name} {item.category}".lower()
            if q not in haystack:
                continue

        offer_code, savings = _best_offer_for_item(item, offers)
        effective_price = round(max(10.0, item.price - savings), 2)

        # Scoring (0 - 100)
        score = 50.0

        # 1. Dietary alignment (+20 / -25)
        item_diet = item.diet_type.lower()
        if student_pref == "vegan":
            score += 20.0 if item_diet == "vegan" else (-30.0 if item_diet == "non-vegetarian" else -10.0)
        elif student_pref == "vegetarian":
            score += 18.0 if item_diet in ("vegetarian", "vegan") else -30.0
        else:
            score += 10.0  # Non-veg students enjoy all options

        # 2. Budget & daily limit suitability (+25 / -20)
        if remaining_balance <= 0:
            if effective_price <= 60:
                score += 18.0
            else:
                score -= 20.0
            suitability = "Ideal Fit" if effective_price <= 55 else ("Stretch" if effective_price <= 85 else "Over Limit")
        elif effective_price <= target_meal_budget * 0.85 and effective_price <= remaining_balance:
            score += 24.0
            suitability = "Ideal Fit"
        elif effective_price <= max(daily_limit * 0.65, target_meal_budget * 1.15) and effective_price <= remaining_balance:
            score += 14.0
            suitability = "Within Budget"
        elif effective_price <= remaining_balance:
            score -= 4.0
            suitability = "Stretch"
        else:
            score -= 25.0
            suitability = "Over Limit"

        # 3. Nutritional value (protein per rupee + dietary flags)
        protein_per_100_inr = (item.protein_g / max(1.0, effective_price)) * 100.0
        score += min(12.0, protein_per_100_inr * 0.4)
        if "high protein" in dietary_notes and item.is_high_protein:
            score += 8.0
        if ("low calorie" in dietary_notes or "light" in dietary_notes) and item.is_low_calorie:
            score += 8.0
        if item.category.lower() in preferred_cats:
            score += 4.0

        # 4. Rating & speed & offer bonus
        score += (item.rating - 4.0) * 6.0
        if savings > 0:
            score += min(6.0, savings * 0.15)

        final_score = round(max(5.0, min(99.5, score)), 1)

        reasons: list[str] = []
        if suitability == "Ideal Fit":
            reasons.append(f"Fits your ₹{daily_limit:,.0f}/day safe limit")
        elif suitability == "Within Budget":
            reasons.append("Balanced within daily budget")
        elif suitability == "Stretch":
            reasons.append("Slightly above single-meal target")
        else:
            reasons.append("Exceeds remaining balance")

        if item.is_high_protein:
            reasons.append(f"{item.protein_g:.0f}g protein")
        if item.is_low_calorie:
            reasons.append(f"light {item.calories} kcal")
        if offer_code:
            reasons.append(f"save ₹{savings:.0f} with {offer_code}")

        results.append(
            RecommendedMealOut(
                id=item.id,
                restaurant_id=item.restaurant_id,
                restaurant_name=item.restaurant.name,
                restaurant_area=item.restaurant.area,
                delivery_fee=item.restaurant.delivery_fee,
                name=item.name,
                description=item.description,
                category=item.category,
                diet_type=item.diet_type,
                price=item.price,
                calories=item.calories,
                protein_g=item.protein_g,
                carbs_g=item.carbs_g,
                fat_g=item.fat_g,
                rating=item.rating,
                prep_delivery_mins=item.prep_delivery_mins,
                is_high_protein=item.is_high_protein,
                is_low_calorie=item.is_low_calorie,
                tags=item.tags,
                image_url=item.image_url,
                is_combo=item.is_combo,
                match_score=final_score,
                budget_suitability=suitability,
                recommendation_reason=" · ".join(reasons[:3]),
                applicable_offer_code=offer_code,
                estimated_savings=savings,
                effective_price=effective_price,
            )
        )

    results.sort(key=lambda r: (r.match_score, -r.effective_price), reverse=True)
    if limit is not None:
        return results[:limit]
    return results


def build_daily_meal_plan(
    student: Student,
    food_items: list[FoodItem],
    offers: list[Offer],
    remaining_balance: float,
    daily_limit: float,
) -> list[DailyMealPlan]:
    """Generate a 3-day budget-aware AI meal plan covering Breakfast, Lunch, Snacks, and Dinner."""
    diet_filter = student.food_preference if student.food_preference in ("Vegetarian", "Vegan") else "All"
    categories = ["Breakfast", "Lunch", "Snacks", "Dinner"]
    by_cat: dict[str, list[RecommendedMealOut]] = {}
    for cat in categories:
        by_cat[cat] = recommend_meals(
            student=student,
            food_items=food_items,
            offers=offers,
            remaining_balance=remaining_balance,
            daily_limit=daily_limit,
            category=cat,
            diet_filter=diet_filter,
        )

    day_labels = ["Today's Smart Plan", "Tomorrow's Balanced Plan", "Day 3 Saver Plan"]
    plans: list[DailyMealPlan] = []
    for day_idx, label in enumerate(day_labels):
        slots: list[MealPlanSlot] = []
        running_cost = 0.0
        total_cal = 0
        total_prot = 0.0
        for cat in categories:
            candidates = by_cat.get(cat) or []
            if not candidates:
                continue
            # Rotate top 3 candidates across the 3 days while staying budget-conscious
            budget_friendly = [c for c in candidates if c.effective_price <= max(65.0, daily_limit * 0.45)]
            pool = budget_friendly if budget_friendly else candidates
            chosen = pool[day_idx % len(pool)]
            slots.append(MealPlanSlot(category=cat, meal=chosen))  # type: ignore[arg-type]
            running_cost += chosen.effective_price
            total_cal += chosen.calories
            total_prot += chosen.protein_g

        plans.append(
            DailyMealPlan(
                day_label=label,
                total_cost=round(running_cost, 2),
                total_calories=total_cal,
                total_protein_g=round(total_prot, 1),
                within_daily_limit=running_cost <= max(daily_limit, 1.0),
                slots=slots,
            )
        )
    return plans
