import { useState, type FormEvent } from "react";
import { ArrowRight, Sparkles, UtensilsCrossed } from "lucide-react";
import { api, setStoredToken } from "../api/client";
import type { DietType, Student } from "../types";

interface AuthScreenProps {
  onAuthenticated: (student: Student) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login state
  const [email, setEmail] = useState("aarav@campus.edu.in");
  const [password, setPassword] = useState("demo123");

  // Register state
  const [name, setName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [hostel, setHostel] = useState("");
  const [monthlyBudget, setMonthlyBudget] = useState("3200");
  const [foodPreference, setFoodPreference] = useState<DietType>("Vegetarian");
  const [dietaryPreferences, setDietaryPreferences] = useState("Balanced, Low Oil");
  const [dailyMeals, setDailyMeals] = useState("Breakfast, Lunch, Snacks, Dinner");

  async function handleDemoLogin(demoEmail: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await api.demoLogin(demoEmail);
      setStoredToken(res.token);
      onAuthenticated(res.student);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.login(email, password);
      setStoredToken(res.token);
      onAuthenticated(res.student);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    const budgetNum = Number(monthlyBudget);
    if (!Number.isFinite(budgetNum) || budgetNum < 201) {
      setError("Monthly food budget must be greater than ₹200.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.register({
        name,
        email: regEmail,
        password: regPassword,
        college_name: collegeName,
        hostel_or_location: hostel,
        monthly_budget: budgetNum,
        food_preference: foodPreference,
        dietary_preferences: dietaryPreferences,
        daily_meal_preferences: dailyMeals,
      });
      setStoredToken(res.token);
      onAuthenticated(res.student);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FFF9F2] px-4 py-8 sm:px-6 lg:flex lg:items-center lg:justify-center">
      <div className="mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-12">
        {/* Left Hero */}
        <div className="flex flex-col justify-between rounded-3xl bg-[#1C1E21] p-7 text-white shadow-xl lg:col-span-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FC8019]/20 px-3 py-1 text-xs font-semibold text-[#FC8019]">
              <Sparkles className="h-3.5 w-3.5" />
              Student Food Intelligence Platform
            </div>
            <div className="mt-5 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FC8019] text-white shadow-glow">
                <UtensilsCrossed className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-extrabold">CampusBite AI</h1>
                <p className="text-sm text-orange-200">Eat Smart, Spend Smart</p>
              </div>
            </div>

            <p className="mt-6 text-sm leading-relaxed text-gray-300">
              Built for hostelers & college students to stretch every rupee without compromising nutrition. Track meals,
              predict month-end spending with Scikit-learn ML, discover affordable high-protein dishes, and split hostel
              group orders.
            </p>

            <div className="mt-6 space-y-3 rounded-2xl bg-white/5 p-4 text-xs text-gray-200">
              <p className="font-bold text-[#FC8019]">Quick 1-Click Demo Logins (Simulated Data)</p>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin("aarav@campus.edu.in")}
                className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3.5 py-2.5 text-left hover:bg-[#FC8019] transition-colors"
              >
                <div>
                  <p className="font-bold text-white">Aarav Sharma · NIT Surathkal</p>
                  <p className="text-[11px] text-gray-300">₹3,000/mo · Non-Veg · 24 seeded expenses</p>
                </div>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin("ananya@campus.edu.in")}
                className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3.5 py-2.5 text-left hover:bg-[#FC8019] transition-colors"
              >
                <div>
                  <p className="font-bold text-white">Ananya Nair · IIT Madras</p>
                  <p className="text-[11px] text-gray-300">₹3,600/mo · Vegetarian · Low Calorie</p>
                </div>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <p className="mt-6 text-[11px] text-gray-400">
            Prototype note: Food catalog, offers & orders are locally simulated in SQLite/MySQL-ready FastAPI backend.
          </p>
        </div>

        {/* Right Auth Card */}
        <div className="card-surface p-6 sm:p-8 lg:col-span-7">
          <div className="flex gap-2 rounded-xl bg-[#FFF9F2] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-bold transition-all ${
                mode === "login" ? "bg-white text-[#FC8019] shadow-sm" : "text-gray-600"
              }`}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-bold transition-all ${
                mode === "register" ? "bg-white text-[#FC8019] shadow-sm" : "text-gray-600"
              }`}
            >
              Create Student Profile
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700">College Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#FC8019] focus:outline-none"
                  placeholder="aarav@campus.edu.in"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#FC8019] focus:outline-none"
                  placeholder="demo123"
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading ? "Signing in..." : "Sign In to CampusBite AI"}
              </button>
              <p className="text-center text-xs text-gray-500">
                Demo credentials: <code>aarav@campus.edu.in</code> / <code>demo123</code>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="mt-5 grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-gray-700">Student Name</label>
                <input
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
                  placeholder="Riya Deshmukh"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700">Email</label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
                  placeholder="riya@college.edu.in"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700">Password</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
                  placeholder="Min 4 chars"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700">College Name</label>
                <input
                  required
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
                  placeholder="COEP Pune"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700">Hostel / Location</label>
                <input
                  required
                  value={hostel}
                  onChange={(e) => setHostel(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
                  placeholder="Hostel Block C"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700">Monthly Food Budget (₹)</label>
                <input
                  type="number"
                  required
                  min={250}
                  max={100000}
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700">Food Preference</label>
                <select
                  value={foodPreference}
                  onChange={(e) => setFoodPreference(e.target.value as DietType)}
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
                >
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                  <option value="Vegan">Vegan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700">Dietary Preferences</label>
                <input
                  value={dietaryPreferences}
                  onChange={(e) => setDietaryPreferences(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
                  placeholder="High Protein, Low Calorie"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-700">Daily Meal Preferences</label>
                <input
                  value={dailyMeals}
                  onChange={(e) => setDailyMeals(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
                  placeholder="Breakfast, Lunch, Snacks, Dinner"
                />
              </div>
              <div className="sm:col-span-2">
                <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                  {loading ? "Creating Account..." : "Register & Launch Dashboard"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
