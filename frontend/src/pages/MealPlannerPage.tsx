import { useEffect, useState } from "react";
import { BrainCircuit, CheckCircle2, Flame, ShieldAlert, ShoppingBag, Sparkles } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api/client";
import type { BudgetHistoryItem, DailyMealPlan, PredictionResponse, RecommendedMeal } from "../types";

interface MealPlannerPageProps {
  prediction: PredictionResponse;
  budgetHistory: BudgetHistoryItem[];
  onOrderMeal: (meal: RecommendedMeal) => Promise<void>;
  orderingId: number | null;
}

export function MealPlannerPage({
  prediction,
  budgetHistory,
  onOrderMeal,
  orderingId,
}: MealPlannerPageProps) {
  const [plans, setPlans] = useState<DailyMealPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getMealPlanner()
      .then(setPlans)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to generate AI meal plans."))
      .finally(() => setLoading(false));
  }, [prediction.remaining_balance, prediction.recommended_daily_limit]);

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#FC8019]">
          <BrainCircuit className="h-3.5 w-3.5" />
          ML Expenditure Forecast &amp; AI Daily Meal Planner
        </span>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-[#1C1E21] sm:text-3xl">
          AI Meal Planner &amp; Budget Forecast
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Combines your Scikit-learn spending forecast with balanced nutrition plans inside your{" "}
          <strong className="text-[#FC8019]">₹{prediction.recommended_daily_limit.toFixed(0)}/day</strong> limit.
        </p>
      </div>

      {/* ML Prediction Deep Dive */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#1C1E21]">ML Spending Prediction Breakdown</h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                prediction.is_fallback ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {prediction.is_fallback ? "Fallback Calculation" : "Trained ML Model"}
            </span>
          </div>

          <p className="mt-2 text-xs text-gray-500">
            Model: <strong className="text-[#1C1E21]">{prediction.model_used}</strong> · Active days analyzed:{" "}
            <strong>{prediction.training_days_count}</strong>
            {prediction.r2_confidence !== null && ` · R² Confidence: ${prediction.r2_confidence}`}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-[#FFF9F2] p-3">
              <p className="text-[11px] text-gray-500">Month-End Forecast</p>
              <p className="mt-0.5 text-lg font-extrabold text-[#1C1E21]">
                ₹{prediction.predicted_month_end_spend.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-xl bg-[#FFF9F2] p-3">
              <p className="text-[11px] text-gray-500">Overspend vs Plan</p>
              <p
                className={`mt-0.5 text-lg font-extrabold ${
                  prediction.overspending_percent > 0 ? "text-red-600" : "text-emerald-600"
                }`}
              >
                {prediction.overspending_percent > 0 ? "+" : ""}
                {prediction.overspending_percent}%
              </p>
            </div>
            <div className="rounded-xl bg-[#FFF9F2] p-3 col-span-2 sm:col-span-1">
              <p className="text-[11px] text-gray-500">Budget Runway</p>
              <p className="mt-0.5 text-lg font-extrabold text-[#FC8019]">
                {prediction.estimated_days_budget_will_last} days
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {prediction.suggestions.map((tip, idx) => (
              <div key={idx} className="flex items-start gap-2 rounded-xl bg-orange-50/70 px-3 py-2 text-xs text-[#282C3F]">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FC8019]" />
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Budget History Comparison Chart */}
        <div className="card-surface p-5 lg:col-span-6">
          <h2 className="text-base font-bold text-[#1C1E21]">Monthly Budget vs Actual Spend History</h2>
          <p className="text-xs text-gray-500">Multi-month performance tracked in budget_history</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetHistory} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3E8DC" />
                <XAxis dataKey="month_label" tick={{ fontSize: 12, fill: "#4B5563" }} />
                <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} tickFormatter={(v) => `₹${v}`} />
                <Tooltip formatter={(val: number) => [`₹${val.toLocaleString("en-IN")}`, ""]} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="monthly_budget" name="Monthly Budget" fill="#1C1E21" radius={[6, 6, 0, 0]} />
                <Bar dataKey="total_spent" name="Total Spent" fill="#FC8019" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3-Day AI Meal Plans */}
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#1C1E21]">
          3-Day Personalized Meal Plans
        </h2>
        <p className="mt-1 text-xs text-gray-500">
          Each day balances Breakfast, Lunch, Snacks &amp; Dinner around your budget and food preference.
        </p>

        {loading ? (
          <div className="mt-4 grid gap-5 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 animate-pulse rounded-2xl bg-orange-100/60" />
            ))}
          </div>
        ) : error ? (
          <div className="card-surface mt-4 p-6 text-center text-sm font-semibold text-red-600">{error}</div>
        ) : (
          <div className="mt-4 grid gap-5 lg:grid-cols-3">
            {plans.map((plan) => (
              <div key={plan.day_label} className="card-surface flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between border-b border-orange-100 pb-3">
                    <div>
                      <h3 className="text-base font-extrabold text-[#1C1E21]">{plan.day_label}</h3>
                      <p className="text-xs text-gray-500">
                        <Flame className="inline h-3.5 w-3.5 text-[#FC8019]" /> {plan.total_calories} kcal ·{" "}
                        {plan.total_protein_g}g protein
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-extrabold text-[#FC8019]">₹{plan.total_cost.toFixed(0)}</p>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                          plan.within_daily_limit ? "text-emerald-600" : "text-amber-600"
                        }`}
                      >
                        {plan.within_daily_limit ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" /> Under Limit
                          </>
                        ) : (
                          <>
                            <ShieldAlert className="h-3 w-3" /> Stretch Day
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {plan.slots.map((slot) => (
                      <div
                        key={slot.category}
                        className="flex items-center justify-between gap-3 rounded-xl bg-[#FFF9F2] p-3"
                      >
                        <div className="min-w-0">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FC8019]">
                            {slot.category}
                          </span>
                          <p className="truncate text-sm font-bold text-[#1C1E21]">{slot.meal.name}</p>
                          <p className="truncate text-[11px] text-gray-500">
                            {slot.meal.restaurant_name} · {slot.meal.protein_g}g protein
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="text-sm font-extrabold text-[#1C1E21]">
                            ₹{slot.meal.effective_price.toFixed(0)}
                          </span>
                          <button
                            type="button"
                            disabled={orderingId === slot.meal.id}
                            onClick={() => onOrderMeal(slot.meal)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#FC8019] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#E66B04]"
                          >
                            <ShoppingBag className="h-3 w-3" />
                            Order
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
