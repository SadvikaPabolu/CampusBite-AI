import {
  AlertTriangle,
  ArrowUpRight,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  Flame,
  IndianRupee,
  Plus,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MealCard } from "../components/MealCard";
import type { DashboardSummary, NavPage, RecommendedMeal } from "../types";

interface DashboardPageProps {
  dashboard: DashboardSummary;
  onOrderMeal: (meal: RecommendedMeal) => Promise<void>;
  onNavigate: (page: NavPage) => void;
  orderingId: number | null;
}

export function DashboardPage({ dashboard, onOrderMeal, onNavigate, orderingId }: DashboardPageProps) {
  const { prediction } = dashboard;
  const pct = Math.min(100, Math.max(0, dashboard.utilization_percent));

  const riskBadge =
    prediction.risk_level === "Healthy"
      ? { bg: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle2 }
      : prediction.risk_level === "Watch"
      ? { bg: "bg-amber-50 text-amber-700 border-amber-200", icon: TrendingUp }
      : { bg: "bg-red-50 text-red-700 border-red-200", icon: AlertTriangle };

  const RiskIcon = riskBadge.icon;

  const categoryChartData = Object.entries(dashboard.category_breakdown).map(([name, amount]) => ({
    name,
    amount,
  }));

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#1C1E21] via-[#282C3F] to-[#1C1E21] p-6 text-white shadow-lg sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FC8019]/20 px-3 py-1 text-xs font-semibold text-[#FC8019]">
            <Sparkles className="h-3.5 w-3.5" />
            Welcome back, {dashboard.student.name} · {dashboard.student.hostel_or_location}
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
            Smart Food Budget Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-300">
            {dashboard.student.college_name} · Preference:{" "}
            <span className="font-semibold text-white">{dashboard.student.food_preference}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={() => onNavigate("expenses")} className="btn-outline border-white/20 bg-white/10 text-white hover:bg-white hover:text-[#1C1E21]">
            <Plus className="h-4 w-4" />
            Log Expense
          </button>
          <button type="button" onClick={() => onNavigate("discover")} className="btn-primary shadow-glow">
            Discover Smart Meals
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Monthly Budget</span>
            <span className="rounded-xl bg-orange-50 p-2 text-[#FC8019]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#1C1E21]">
            ₹{dashboard.monthly_budget.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Planned ₹{prediction.planned_daily_budget.toFixed(0)}/day · {prediction.days_in_month} days
          </p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Total Spent</span>
            <span className="rounded-xl bg-amber-50 p-2 text-amber-600">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#1C1E21]">
            ₹{dashboard.total_spent.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Weekly spend: <strong className="text-[#1C1E21]">₹{dashboard.weekly_spending.toLocaleString("en-IN")}</strong>
          </p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Remaining Balance</span>
            <span className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p
            className={`mt-2 text-2xl font-extrabold ${
              dashboard.remaining_balance >= 0 ? "text-emerald-600" : "text-red-600"
            }`}
          >
            ₹{dashboard.remaining_balance.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Est. runway: <strong className="text-[#1C1E21]">{prediction.estimated_days_budget_will_last} days</strong>
          </p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Daily Safe Limit</span>
            <span className="rounded-xl bg-orange-50 p-2 text-[#FC8019]">
              <CalendarDays className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#FC8019]">
            ₹{dashboard.daily_recommended_limit.toFixed(0)}/day
          </p>
          <p className="mt-1 text-xs text-gray-500">
            For next {prediction.days_remaining_in_month} days · Today: ₹{dashboard.today_spending.toFixed(0)}
          </p>
        </div>
      </div>

      {/* Budget Utilization Progress + AI Prediction Callout */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1C1E21]">Budget Utilization</h2>
            <span className="text-sm font-extrabold text-[#FC8019]">{dashboard.utilization_percent}% used</span>
          </div>
          <div className="mt-3 h-3.5 w-full overflow-hidden rounded-full bg-orange-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                pct > 90 ? "bg-red-500" : pct > 75 ? "bg-amber-500" : "bg-[#FC8019]"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-gray-500">
            <span>Spent: ₹{dashboard.total_spent.toLocaleString("en-IN")}</span>
            <span>Budget: ₹{dashboard.monthly_budget.toLocaleString("en-IN")}</span>
          </div>

          {/* AI Prediction Box */}
          <div className="mt-5 rounded-2xl border border-orange-200/80 bg-[#FFF9F2] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1C1E21]">
                <BrainCircuit className="h-4 w-4 text-[#FC8019]" />
                AI Budget Predictor
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${riskBadge.bg}`}>
                <RiskIcon className="h-3 w-3" />
                {prediction.risk_level}
              </span>
            </div>

            <p className="mt-2.5 text-sm font-semibold leading-snug text-[#1C1E21]">
              {prediction.headline_insight}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-white p-2.5 shadow-sm">
                <span className="text-gray-500">Projected Month-End</span>
                <p className="mt-0.5 text-base font-extrabold text-[#1C1E21]">
                  ₹{prediction.predicted_month_end_spend.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-xl bg-white p-2.5 shadow-sm">
                <span className="text-gray-500">Actual Daily Pace</span>
                <p className="mt-0.5 text-base font-extrabold text-[#FC8019]">
                  ₹{prediction.actual_daily_avg.toFixed(0)}/day
                </p>
              </div>
            </div>

            <p className="mt-3 text-[11px] text-gray-500">
              Engine: <span className="font-semibold text-gray-700">{prediction.model_used}</span>
              {prediction.r2_confidence !== null && ` · Fit R² ${prediction.r2_confidence}`}
            </p>
          </div>
        </div>

        {/* Cumulative Spend vs Planned Chart */}
        <div className="card-surface p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#1C1E21]">Spending Trajectory vs Planned Budget</h2>
              <p className="text-xs text-gray-500">
                Cumulative expenditure across {prediction.month_label} compared against ideal daily pace
              </p>
            </div>
            <button type="button" onClick={() => onNavigate("planner")} className="text-xs font-bold text-[#FC8019] hover:underline">
              Full ML Forecast →
            </button>
          </div>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={prediction.spend_series} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="actualSpendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FC8019" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#FC8019" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3E8DC" />
                <XAxis dataKey="date_label" tick={{ fontSize: 11, fill: "#6B7280" }} />
                <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} tickFormatter={(v) => `₹${v}`} />
                <Tooltip
                  formatter={(value: number) => [`₹${value.toLocaleString("en-IN")}`, ""]}
                  contentStyle={{ borderRadius: "12px", border: "1px solid #FED7AA" }}
                />
                <Area
                  type="monotone"
                  dataKey="cumulative_spend"
                  name="Actual Cumulative"
                  stroke="#FC8019"
                  strokeWidth={2.5}
                  fill="url(#actualSpendGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="planned_cumulative"
                  name="Planned Budget Pace"
                  stroke="#1C1E21"
                  strokeDasharray="5 5"
                  strokeWidth={2}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Breakdown + Recent Expenses */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface p-5 lg:col-span-5">
          <h2 className="text-base font-bold text-[#1C1E21]">Meal Category Breakdown</h2>
          <p className="text-xs text-gray-500">Current month spend by meal slot</p>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3E8DC" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#4B5563" }} />
                <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} tickFormatter={(v) => `₹${v}`} />
                <Tooltip formatter={(value: number) => [`₹${value.toLocaleString("en-IN")}`, "Spent"]} />
                <Bar dataKey="amount" fill="#FC8019" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#1C1E21]">Recent Food Expense History</h2>
              <p className="text-xs text-gray-500">Updates automatically when you place prototype or group orders</p>
            </div>
            <button type="button" onClick={() => onNavigate("expenses")} className="text-xs font-bold text-[#FC8019] hover:underline">
              Manage All →
            </button>
          </div>

          <div className="mt-4 divide-y divide-orange-100/70">
            {dashboard.recent_expenses.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">No expenses logged yet.</p>
            ) : (
              dashboard.recent_expenses.map((exp) => (
                <div key={exp.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1C1E21]">{exp.title}</p>
                    <p className="text-xs text-gray-500">
                      {exp.category} · {exp.expense_date} ·{" "}
                      <span className="font-medium text-[#FC8019]">{exp.source}</span>
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-extrabold text-[#1C1E21]">-₹{exp.amount.toFixed(0)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Top AI Meal Recommendations */}
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-[#1C1E21]">
              <Flame className="h-5 w-5 text-[#FC8019]" />
              AI Top Picks for Your Remaining ₹{dashboard.remaining_balance.toFixed(0)} Budget
            </h2>
            <p className="text-xs text-gray-500">
              Ranked dynamically by daily limit (₹{dashboard.daily_recommended_limit.toFixed(0)}/day), protein density &amp; simulated offers
            </p>
          </div>
          <button type="button" onClick={() => onNavigate("discover")} className="btn-outline text-xs">
            Explore All 34+ Meals
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {dashboard.top_recommendations.slice(0, 3).map((meal) => (
            <MealCard key={meal.id} meal={meal} onOrder={onOrderMeal} ordering={orderingId === meal.id} />
          ))}
        </div>
      </div>
    </div>
  );
}
