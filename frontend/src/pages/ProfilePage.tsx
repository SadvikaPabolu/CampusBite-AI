import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Layers, Save, ShieldAlert, UserCircle2 } from "lucide-react";
import { api } from "../api/client";
import type { DietType, Student } from "../types";

interface ProfilePageProps {
  student: Student;
  onProfileUpdated: (student: Student) => Promise<void>;
}

export function ProfilePage({ student, onProfileUpdated }: ProfilePageProps) {
  const [name, setName] = useState(student.name);
  const [collegeName, setCollegeName] = useState(student.college_name);
  const [hostel, setHostel] = useState(student.hostel_or_location);
  const [monthlyBudget, setMonthlyBudget] = useState(String(student.monthly_budget));
  const [foodPreference, setFoodPreference] = useState<DietType>(student.food_preference);
  const [dietaryPreferences, setDietaryPreferences] = useState(student.dietary_preferences);
  const [dailyMeals, setDailyMeals] = useState(student.daily_meal_preferences);

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [arch, setArch] = useState<{
    provider_name: string;
    disclaimer: string;
    future_swiggy_integration_points: string[];
  } | null>(null);

  useEffect(() => {
    api.getArchitecture().then(setArch).catch(() => {});
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    const budgetVal = Number(monthlyBudget);
    if (!Number.isFinite(budgetVal) || budgetVal <= 200) {
      setError("Monthly food budget must be greater than ₹200.");
      return;
    }
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const updated = await api.updateProfile({
        name,
        college_name: collegeName,
        hostel_or_location: hostel,
        monthly_budget: budgetVal,
        food_preference: foodPreference,
        dietary_preferences: dietaryPreferences,
        daily_meal_preferences: dailyMeals,
      });
      await onProfileUpdated(updated);
      setSavedMsg("Profile and monthly budget updated! Meal recommendations and ML forecasts have refreshed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#FC8019]">
          <UserCircle2 className="h-3.5 w-3.5" />
          Student Preferences &amp; Integration Architecture
        </span>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-[#1C1E21] sm:text-3xl">
          Profile &amp; Settings
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Changing your monthly budget or food preference immediately recalculates your AI meal rankings and spending forecast.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {savedMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="card-surface space-y-4 p-6 lg:col-span-7">
          <h2 className="text-base font-extrabold text-[#1C1E21]">Student Profile &amp; Budget Settings</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-gray-600">Student Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600">College Email (read-only)</label>
              <input
                disabled
                value={student.email}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600">College Name</label>
              <input
                required
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600">Hostel / Location</label>
              <input
                required
                value={hostel}
                onChange={(e) => setHostel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600">Monthly Food Budget (₹)</label>
              <input
                type="number"
                required
                min={250}
                max={100000}
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-bold text-[#FC8019] focus:border-[#FC8019] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600">Food Preference</label>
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
              <label className="block text-xs font-bold text-gray-600">Dietary Preferences</label>
              <input
                value={dietaryPreferences}
                onChange={(e) => setDietaryPreferences(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600">Daily Meal Preferences</label>
              <input
                value={dailyMeals}
                onChange={(e) => setDailyMeals(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Profile & Recalculate AI"}
          </button>
        </form>

        {/* Future Swiggy API Integration Architecture Card */}
        <div className="card-surface space-y-4 p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#FC8019]" />
            <h2 className="text-base font-extrabold text-[#1C1E21]">Integration Architecture</h2>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              {arch?.disclaimer ??
                "Prototype mode: Restaurants, prices, offers, and checkout flows are simulated locally. No live Swiggy API connection is active."}
            </span>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Pluggable Swiggy API Adapter Points
            </p>
            <ul className="mt-2.5 space-y-2 text-xs text-gray-700">
              {(
                arch?.future_swiggy_integration_points ?? [
                  "Restaurant listings & campus serviceability",
                  "Live menu items & nutritional metadata",
                  "Order placement & status webhooks",
                  "Dynamic delivery charges & surge calculation",
                  "Live promotions and coupon validation",
                ]
              ).map((pt) => (
                <li key={pt} className="flex items-center gap-2 rounded-lg bg-[#FFF9F2] px-3 py-2 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FC8019]" />
                  {pt}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
