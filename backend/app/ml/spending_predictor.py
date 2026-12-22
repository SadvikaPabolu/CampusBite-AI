"""Scikit-learn food expenditure prediction engine with transparent fallback."""

from calendar import monthrange
from collections import defaultdict
from datetime import date
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression

from app.models import Expense, Student
from app.schemas import DailySpendPoint, PredictionResponse


def build_spending_prediction(
    student: Student,
    expenses: list[Expense],
    today: date | None = None,
) -> PredictionResponse:
    """
    Train scikit-learn regression models on the student's current-month expenses
    to project month-end spending, overspend percentage, and budget runway.
    """
    ref_today = today or date.today()
    days_in_month = monthrange(ref_today.year, ref_today.month)[1]
    current_day = max(1, ref_today.day)
    days_remaining_in_month = max(1, days_in_month - current_day + 1)
    month_label = f"{ref_today.year}-{ref_today.month:02d}"

    monthly_budget = float(student.monthly_budget)
    planned_daily_budget = round(monthly_budget / days_in_month, 2)

    # Filter expenses to current month up to today (or all in current month)
    month_expenses = [
        e for e in expenses
        if e.expense_date.year == ref_today.year and e.expense_date.month == ref_today.month
    ]

    daily_totals: dict[int, float] = defaultdict(float)
    for exp in month_expenses:
        daily_totals[exp.expense_date.day] += float(exp.amount)

    max_observed_day = max([current_day] + list(daily_totals.keys()))
    max_observed_day = min(max_observed_day, days_in_month)

    # Build daily cumulative spend series from day 1..current_day
    spend_series: list[DailySpendPoint] = []
    running_total = 0.0
    for d in range(1, current_day + 1):
        day_amt = round(daily_totals.get(d, 0.0), 2)
        running_total = round(running_total + day_amt, 2)
        spend_series.append(
            DailySpendPoint(
                day=d,
                date_label=f"{d:02d} {ref_today.strftime('%b')}",
                daily_spend=day_amt,
                cumulative_spend=running_total,
                planned_cumulative=round(planned_daily_budget * d, 2),
            )
        )

    total_spent = round(sum(float(e.amount) for e in month_expenses), 2)
    remaining_balance = round(monthly_budget - total_spent, 2)
    actual_daily_avg = round(total_spent / current_day, 2)

    active_spend_days = len([d for d, v in daily_totals.items() if v > 0 and d <= current_day])

    # Train scikit-learn models if we have at least 5 active days of data
    if active_spend_days >= 5 and current_day >= 5:
        # Features per day: [day_of_month, is_weekend, rolling_3d_avg]
        X_rows: list[list[float]] = []
        y_vals: list[float] = []
        cum = 0.0
        for d in range(1, current_day + 1):
            day_dt = date(ref_today.year, ref_today.month, d)
            is_weekend = 1.0 if day_dt.weekday() >= 5 else 0.0
            prev_3 = [daily_totals.get(k, 0.0) for k in range(max(1, d - 3), d)]
            rolling_3 = float(np.mean(prev_3)) if prev_3 else actual_daily_avg
            cum += daily_totals.get(d, 0.0)
            X_rows.append([float(d), is_weekend, rolling_3])
            y_vals.append(cum)

        X = np.array(X_rows, dtype=float)
        y = np.array(y_vals, dtype=float)

        lin_model = LinearRegression()
        lin_model.fit(X, y)

        rf_model = RandomForestRegressor(n_estimators=60, max_depth=4, random_state=42)
        rf_model.fit(X, y)

        # Predict month-end cumulative spend by blending Linear trend + RF daily trajectory
        recent_window = [daily_totals.get(k, 0.0) for k in range(max(1, current_day - 2), current_day + 1)]
        recent_avg = float(np.mean(recent_window)) if recent_window else actual_daily_avg
        end_dt = date(ref_today.year, ref_today.month, days_in_month)
        X_end = np.array([[float(days_in_month), 1.0 if end_dt.weekday() >= 5 else 0.0, recent_avg]])

        lin_pred = float(lin_model.predict(X_end)[0])
        # RandomForestRegressor cannot extrapolate cumulative totals beyond max(y),
        # so we also train RF on daily spend to sum future daily predictions!
        y_daily = np.array([daily_totals.get(d, 0.0) for d in range(1, current_day + 1)], dtype=float)
        rf_daily = RandomForestRegressor(n_estimators=60, max_depth=4, random_state=42)
        rf_daily.fit(X, y_daily)

        future_daily_total = 0.0
        sim_rolling = list(recent_window)
        for fd in range(current_day + 1, days_in_month + 1):
            f_dt = date(ref_today.year, ref_today.month, fd)
            f_weekend = 1.0 if f_dt.weekday() >= 5 else 0.0
            f_roll = float(np.mean(sim_rolling[-3:])) if sim_rolling else actual_daily_avg
            pred_d = max(0.0, float(rf_daily.predict(np.array([[float(fd), f_weekend, f_roll]]))[0]))
            future_daily_total += pred_d
            sim_rolling.append(pred_d)

        rf_month_end = total_spent + future_daily_total
        # Weighted ensemble: 55% Linear cumulative trend + 45% RF daily forecast
        predicted_month_end = max(total_spent, round(0.55 * lin_pred + 0.45 * rf_month_end, 2))
        r2_score_val = round(float(max(0.0, min(0.99, lin_model.score(X, y)))), 2)
        model_used = "Scikit-learn Ensemble (LinearRegression + RandomForestRegressor)"
        is_fallback = False
    else:
        # Clearly labeled fallback calculation when historical data is insufficient (< 5 active days)
        if total_spent > 0:
            projected_remaining = actual_daily_avg * (days_in_month - current_day)
            predicted_month_end = round(total_spent + projected_remaining, 2)
        else:
            predicted_month_end = round(planned_daily_budget * days_in_month, 2)
        r2_score_val = None
        model_used = "Linear Run-Rate Fallback (Insufficient historical days < 5)"
        is_fallback = True

    projected_overspend = round(predicted_month_end - monthly_budget, 2)
    overspending_percent = round(
        ((actual_daily_avg - planned_daily_budget) / planned_daily_budget) * 100.0, 1
    ) if planned_daily_budget > 0 else 0.0

    # Recommended daily limit to safely finish the month
    safe_daily_limit = round(max(0.0, remaining_balance) / days_remaining_in_month, 2)

    # Estimated days remaining balance can last at current spending pace
    effective_pace = actual_daily_avg if actual_daily_avg > 0 else planned_daily_budget
    if remaining_balance <= 0:
        days_budget_lasts = 0.0
    elif effective_pace <= 0:
        days_budget_lasts = float(days_remaining_in_month)
    else:
        days_budget_lasts = round(remaining_balance / effective_pace, 1)

    if remaining_balance <= 0 or projected_overspend > monthly_budget * 0.12 or overspending_percent > 15:
        risk_level = "High Risk"
    elif projected_overspend > 0 or overspending_percent > 5:
        risk_level = "Watch"
    else:
        risk_level = "Healthy"

    # Build data-driven headline insight & suggestions
    meal_cap = max(45, int(round(safe_daily_limit * 0.45 / 5.0) * 5))
    if remaining_balance <= 0:
        headline_insight = (
            f"You have exceeded your ₹{monthly_budget:,.0f} monthly budget by ₹{abs(remaining_balance):,.0f}. "
            f"Switch to ultra-affordable campus meals under ₹60 and split group deliveries to recover."
        )
    elif overspending_percent > 5:
        headline_insight = (
            f"You are spending {overspending_percent:.0f}% more than your planned daily budget "
            f"(₹{actual_daily_avg:,.0f}/day vs ₹{planned_daily_budget:,.0f}/day). "
            f"Consider choosing meals below ₹{meal_cap} for the next few days."
        )
    elif projected_overspend > 0:
        headline_insight = (
            f"At your current ML-projected trajectory (₹{predicted_month_end:,.0f} by month-end), "
            f"you may exceed budget by ₹{projected_overspend:,.0f}. Keep daily spending under ₹{safe_daily_limit:,.0f}."
        )
    else:
        headline_insight = (
            f"Great discipline! You are spending {abs(overspending_percent):.0f}% below your planned daily pace. "
            f"Your remaining ₹{remaining_balance:,.0f} can comfortably last {days_budget_lasts:.1f} days."
        )

    # Category insight from actual month expenses
    cat_totals: dict[str, float] = defaultdict(float)
    for exp in month_expenses:
        cat_totals[exp.category] += float(exp.amount)
    top_cat = max(cat_totals.items(), key=lambda kv: kv[1])[0] if cat_totals else "Dinner"
    top_cat_amt = cat_totals.get(top_cat, 0.0)

    suggestions: list[str] = [
        f"Target ₹{safe_daily_limit:,.0f}/day for the remaining {days_remaining_in_month} days of {ref_today.strftime('%B')}.",
    ]
    if top_cat_amt > 0:
        suggestions.append(
            f"Your highest spend category is {top_cat} (₹{top_cat_amt:,.0f}). Swapping 2–3 {top_cat.lower()} orders for ₹60–₹80 hostel combos saves ~₹180/week."
        )
    if days_budget_lasts < days_remaining_in_month:
        suggestions.append(
            f"Runway alert: at ₹{actual_daily_avg:,.0f}/day, your balance lasts ~{days_budget_lasts:.1f} days vs {days_remaining_in_month} days left in the month."
        )
    else:
        suggestions.append(
            f"On track: you are projected to finish the month with ₹{max(0.0, monthly_budget - predicted_month_end):,.0f} saved."
        )

    return PredictionResponse(
        model_used=model_used,
        is_fallback=is_fallback,
        training_days_count=active_spend_days,
        r2_confidence=r2_score_val,
        month_label=month_label,
        days_in_month=days_in_month,
        current_day=current_day,
        days_remaining_in_month=days_remaining_in_month,
        monthly_budget=round(monthly_budget, 2),
        total_spent=total_spent,
        remaining_balance=remaining_balance,
        planned_daily_budget=planned_daily_budget,
        actual_daily_avg=actual_daily_avg,
        recommended_daily_limit=safe_daily_limit,
        predicted_month_end_spend=predicted_month_end,
        projected_overspend_amount=projected_overspend,
        overspending_percent=overspending_percent,
        estimated_days_budget_will_last=days_budget_lasts,
        risk_level=risk_level,
        headline_insight=headline_insight,
        suggestions=suggestions,
        spend_series=spend_series,
    )
