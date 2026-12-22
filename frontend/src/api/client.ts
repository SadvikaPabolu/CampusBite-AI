import type {
  AssistantResponse,
  AuthResponse,
  DailyMealPlan,
  DashboardSummary,
  Expense,
  ExpenseReports,
  GroupOrder,
  MealCategory,
  Offer,
  PredictionResponse,
  RecommendedMeal,
  Restaurant,
  Student,
} from "../types";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://127.0.0.1:8000";

const TOKEN_STORAGE_KEY = "campusbite_auth_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) {
        detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(detail);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const api = {
  demoLogin: (email = "aarav@campus.edu.in") =>
    request<AuthResponse>(`/api/auth/demo-login?email=${encodeURIComponent(email)}`, { method: "POST" }),

  login: (email: string, password: string) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    college_name: string;
    hostel_or_location: string;
    monthly_budget: number;
    food_preference: string;
    dietary_preferences: string;
    daily_meal_preferences: string;
  }) =>
    request<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMe: () => request<Student>("/api/auth/me"),

  updateProfile: (payload: Partial<Student>) =>
    request<Student>("/api/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  getDashboard: () => request<DashboardSummary>("/api/dashboard"),
  getPredictions: () => request<PredictionResponse>("/api/predictions"),
  getRestaurants: () => request<Restaurant[]>("/api/restaurants"),

  getMeals: (params: {
    max_price?: number | null;
    category?: string;
    diet_filter?: string;
    high_protein?: boolean;
    low_calorie?: boolean;
    search?: string;
  } = {}) => {
    const qs = new URLSearchParams();
    if (params.max_price) qs.set("max_price", String(params.max_price));
    if (params.category && params.category !== "All") qs.set("category", params.category);
    if (params.diet_filter && params.diet_filter !== "All") qs.set("diet_filter", params.diet_filter);
    if (params.high_protein) qs.set("high_protein", "true");
    if (params.low_calorie) qs.set("low_calorie", "true");
    if (params.search) qs.set("search", params.search);
    const query = qs.toString();
    return request<RecommendedMeal[]>(`/api/meals/recommend${query ? `?${query}` : ""}`);
  },

  getMealPlanner: () => request<DailyMealPlan[]>("/api/meal-planner"),

  placeOrder: (payload: { food_item_id: number; quantity?: number; offer_code?: string | null; meal_category?: MealCategory }) =>
    request<{ id: number; total_amount: number; food_name: string; status: string }>("/api/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getExpenses: (params: { category?: string; start_date?: string; end_date?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.category && params.category !== "All") qs.set("category", params.category);
    if (params.start_date) qs.set("start_date", params.start_date);
    if (params.end_date) qs.set("end_date", params.end_date);
    const query = qs.toString();
    return request<Expense[]>(`/api/expenses${query ? `?${query}` : ""}`);
  },

  createExpense: (payload: {
    title: string;
    category: MealCategory;
    amount: number;
    expense_date: string;
    notes?: string;
  }) =>
    request<Expense>("/api/expenses", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateExpense: (
    id: number,
    payload: Partial<{ title: string; category: MealCategory; amount: number; expense_date: string; notes: string }>
  ) =>
    request<Expense>(`/api/expenses/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteExpense: (id: number) =>
    request<void>(`/api/expenses/${id}`, {
      method: "DELETE",
    }),

  getExpenseReports: () => request<ExpenseReports>("/api/expenses/reports"),
  getOffers: () => request<Offer[]>("/api/offers"),

  getGroupOrders: () => request<GroupOrder[]>("/api/group-orders"),

  createGroupOrder: (payload: { title: string; hostel_drop_point: string; restaurant_id?: number | null }) =>
    request<GroupOrder>("/api/group-orders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  joinGroupOrder: (payload: { code: string; member_name: string }) =>
    request<GroupOrder>("/api/group-orders/join", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  addGroupItem: (code: string, payload: { member_name: string; food_item_id: number; quantity: number }) =>
    request<GroupOrder>(`/api/group-orders/${encodeURIComponent(code)}/items`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  removeGroupItem: (code: string, memberEntryId: number) =>
    request<GroupOrder>(`/api/group-orders/${encodeURIComponent(code)}/items/${memberEntryId}`, {
      method: "DELETE",
    }),

  checkoutGroupOrder: (code: string) =>
    request<GroupOrder>(`/api/group-orders/${encodeURIComponent(code)}/checkout`, {
      method: "POST",
    }),

  askAssistant: (question: string) =>
    request<AssistantResponse>("/api/assistant/ask", {
      method: "POST",
      body: JSON.stringify({ question }),
    }),

  getArchitecture: () =>
    request<{
      provider_name: string;
      is_simulated: boolean;
      capabilities: string[];
      disclaimer: string;
      future_swiggy_integration_points: string[];
    }>("/api/platform/architecture"),
};
