export type NavPage =
  | "dashboard"
  | "discover"
  | "planner"
  | "group"
  | "expenses"
  | "offers"
  | "assistant"
  | "profile";

export type DietType = "Vegetarian" | "Non-Vegetarian" | "Vegan";
export type MealCategory = "Breakfast" | "Lunch" | "Dinner" | "Snacks";

export interface Student {
  id: number;
  name: string;
  email: string;
  college_name: string;
  hostel_or_location: string;
  monthly_budget: number;
  food_preference: DietType;
  dietary_preferences: string;
  daily_meal_preferences: string;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  student: Student;
  is_demo: boolean;
}

export interface DailySpendPoint {
  day: number;
  date_label: string;
  daily_spend: number;
  cumulative_spend: number;
  planned_cumulative: number;
}

export interface PredictionResponse {
  model_used: string;
  is_fallback: boolean;
  training_days_count: number;
  r2_confidence: number | null;
  month_label: string;
  days_in_month: number;
  current_day: number;
  days_remaining_in_month: number;
  monthly_budget: number;
  total_spent: number;
  remaining_balance: number;
  planned_daily_budget: number;
  actual_daily_avg: number;
  recommended_daily_limit: number;
  predicted_month_end_spend: number;
  projected_overspend_amount: number;
  overspending_percent: number;
  estimated_days_budget_will_last: number;
  risk_level: "Healthy" | "Watch" | "High Risk";
  headline_insight: string;
  suggestions: string[];
  spend_series: DailySpendPoint[];
}

export interface RecommendedMeal {
  id: number;
  restaurant_id: number;
  restaurant_name: string;
  restaurant_area: string;
  delivery_fee: number;
  name: string;
  description: string;
  category: MealCategory;
  diet_type: DietType;
  price: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  rating: number;
  prep_delivery_mins: number;
  is_high_protein: boolean;
  is_low_calorie: boolean;
  tags: string;
  image_url: string;
  is_combo: boolean;
  match_score: number;
  budget_suitability: "Ideal Fit" | "Within Budget" | "Stretch" | "Over Limit";
  recommendation_reason: string;
  applicable_offer_code: string | null;
  estimated_savings: number;
  effective_price: number;
}

export interface Expense {
  id: number;
  student_id: number;
  title: string;
  category: MealCategory;
  amount: number;
  expense_date: string;
  source: string;
  notes: string;
  created_at: string;
}

export interface BudgetHistoryItem {
  month_label: string;
  monthly_budget: number;
  total_spent: number;
  savings: number;
}

export interface DashboardSummary {
  student: Student;
  monthly_budget: number;
  total_spent: number;
  remaining_balance: number;
  utilization_percent: number;
  daily_recommended_limit: number;
  weekly_spending: number;
  today_spending: number;
  category_breakdown: Record<string, number>;
  recent_expenses: Expense[];
  prediction: PredictionResponse;
  top_recommendations: RecommendedMeal[];
  budget_history: BudgetHistoryItem[];
}

export interface Restaurant {
  id: number;
  name: string;
  cuisine: string;
  area: string;
  rating: number;
  delivery_time_mins: number;
  delivery_fee: number;
  is_pure_veg: boolean;
  image_url: string;
  is_simulated: boolean;
}

export interface Offer {
  id: number;
  restaurant_id: number | null;
  restaurant_name: string | null;
  code: string;
  title: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_order_amount: number;
  max_discount: number;
  valid_until: string;
  badge: string;
  is_simulated: boolean;
  estimated_savings_on_avg_meal: number;
  recommended_for_budget: boolean;
}

export interface GroupMember {
  id: number;
  member_name: string;
  student_id: number | null;
  food_item_id: number | null;
  item_name: string;
  item_price: number;
  quantity: number;
  line_total: number;
  joined_at: string;
}

export interface GroupOrder {
  id: number;
  code: string;
  title: string;
  hostel_drop_point: string;
  creator_student_id: number;
  restaurant_id: number | null;
  delivery_fee: number;
  discount_amount: number;
  status: string;
  created_at: string;
  participant_count: number;
  subtotal: number;
  total_amount: number;
  per_person_cost: number;
  delivery_fee_per_person: number;
  members: GroupMember[];
  is_simulated_checkout: boolean;
}

export interface DailyMealPlan {
  day_label: string;
  total_cost: number;
  total_calories: number;
  total_protein_g: number;
  within_daily_limit: boolean;
  slots: {
    category: MealCategory;
    meal: RecommendedMeal;
  }[];
}

export interface AssistantResponse {
  answer: string;
  suggested_meals: RecommendedMeal[];
  metrics_used: Record<string, number | string>;
  quick_followups: string[];
}

export interface ExpenseReports {
  weekly_daily: { date: string; label: string; amount: number }[];
  category_breakdown: { category: string; amount: number }[];
  monthly_weeks: { week: string; amount: number }[];
  total_month_spent: number;
  transaction_count: number;
}
