import { useEffect, useState } from "react";
import { Filter, Search, SlidersHorizontal, Sparkles, Store } from "lucide-react";
import { api } from "../api/client";
import { MealCard } from "../components/MealCard";
import type { RecommendedMeal, Restaurant } from "../types";

interface DiscoverMealsPageProps {
  remainingBalance: number;
  dailyLimit: number;
  onOrderMeal: (meal: RecommendedMeal) => Promise<void>;
  onAddToGroup: (meal: RecommendedMeal) => void;
  orderingId: number | null;
}

const CATEGORIES = ["All", "Breakfast", "Lunch", "Snacks", "Dinner"];

export function DiscoverMealsPage({
  remainingBalance,
  dailyLimit,
  onOrderMeal,
  onAddToGroup,
  orderingId,
}: DiscoverMealsPageProps) {
  const [meals, setMeals] = useState<RecommendedMeal[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [dietFilter, setDietFilter] = useState("All");
  const [highProtein, setHighProtein] = useState(false);
  const [lowCalorie, setLowCalorie] = useState(false);

  useEffect(() => {
    api.getRestaurants().then(setRestaurants).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getMeals({
        max_price: maxPrice,
        category,
        diet_filter: dietFilter,
        high_protein: highProtein,
        low_calorie: lowCalorie,
        search: search.trim() || undefined,
      })
      .then((res) => {
        if (active) setMeals(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load meals.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [maxPrice, category, dietFilter, highProtein, lowCalorie, search, remainingBalance]);

  function resetFilters() {
    setSearch("");
    setCategory("All");
    setMaxPrice(null);
    setDietFilter("All");
    setHighProtein(false);
    setLowCalorie(false);
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#FC8019]">
            <Sparkles className="h-3.5 w-3.5" />
            AI Budget-Aware Meal Discovery (Simulated Campus Catalog)
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-[#1C1E21] sm:text-3xl">
            Discover Smart Meals
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Ranked for your remaining <strong className="text-[#1C1E21]">₹{remainingBalance.toFixed(0)}</strong> balance &amp;{" "}
            <strong className="text-[#FC8019]">₹{dailyLimit.toFixed(0)}/day</strong> safe target.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dosa, biryani, protein, poha..."
            className="w-full rounded-xl border border-orange-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm focus:border-[#FC8019] focus:outline-none"
          />
        </div>
      </div>

      {/* Campus Partner Strip */}
      {restaurants.length > 0 && (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {restaurants.map((r) => (
            <div
              key={r.id}
              onClick={() => setSearch(r.name.split(" ")[0])}
              className="flex min-w-[200px] cursor-pointer items-center gap-3 rounded-2xl border border-orange-100 bg-white p-2.5 shadow-sm hover:border-[#FC8019] transition-all"
            >
              <Store className="h-8 w-8 shrink-0 rounded-xl bg-orange-50 p-1.5 text-[#FC8019]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#1C1E21]">{r.name}</p>
                <p className="truncate text-[11px] text-gray-500">
                  ★ {r.rating} · {r.delivery_time_mins}m · ₹{r.delivery_fee} fee
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filter Bar */}
      <div className="card-surface space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 mr-1">
            <Filter className="h-3.5 w-3.5" /> Category:
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                category === cat ? "bg-[#FC8019] text-white" : "bg-[#FFF9F2] text-[#282C3F] hover:bg-orange-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-orange-100/80 pt-3">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 mr-1">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Quick Filters:
          </span>

          {[50, 80, 100].map((cap) => (
            <button
              key={cap}
              type="button"
              onClick={() => setMaxPrice(maxPrice === cap ? null : cap)}
              className={`rounded-full border px-3 py-1 text-xs font-bold transition-all ${
                maxPrice === cap
                  ? "border-[#FC8019] bg-orange-50 text-[#FC8019]"
                  : "border-gray-200 bg-white text-gray-700 hover:border-orange-300"
              }`}
            >
              Under ₹{cap}
            </button>
          ))}

          {(["Vegetarian", "Non-Vegetarian"] as const).map((diet) => (
            <button
              key={diet}
              type="button"
              onClick={() => setDietFilter(dietFilter === diet ? "All" : diet)}
              className={`rounded-full border px-3 py-1 text-xs font-bold transition-all ${
                dietFilter === diet
                  ? "border-[#FC8019] bg-orange-50 text-[#FC8019]"
                  : "border-gray-200 bg-white text-gray-700 hover:border-orange-300"
              }`}
            >
              {diet}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setHighProtein((v) => !v)}
            className={`rounded-full border px-3 py-1 text-xs font-bold transition-all ${
              highProtein
                ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                : "border-gray-200 bg-white text-gray-700 hover:border-emerald-300"
            }`}
          >
            High-Protein
          </button>

          <button
            type="button"
            onClick={() => setLowCalorie((v) => !v)}
            className={`rounded-full border px-3 py-1 text-xs font-bold transition-all ${
              lowCalorie
                ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                : "border-gray-200 bg-white text-gray-700 hover:border-emerald-300"
            }`}
          >
            Low-Calorie
          </button>

          {(maxPrice || category !== "All" || dietFilter !== "All" || highProtein || lowCalorie || search) && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto text-xs font-bold text-[#FC8019] hover:underline"
            >
              Reset All
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-2xl bg-orange-100/60" />
          ))}
        </div>
      ) : error ? (
        <div className="card-surface p-8 text-center">
          <p className="text-sm font-semibold text-red-600">{error}</p>
        </div>
      ) : meals.length === 0 ? (
        <div className="card-surface p-10 text-center">
          <p className="text-base font-bold text-[#1C1E21]">No meals matched those strict filters.</p>
          <p className="mt-1 text-xs text-gray-500">Try raising the price cap or clearing dietary toggles.</p>
          <button type="button" onClick={resetFilters} className="btn-primary mt-4 text-xs">
            Show All Campus Meals
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {meals.map((meal) => (
            <MealCard
              key={meal.id}
              meal={meal}
              onOrder={onOrderMeal}
              onAddToGroup={onAddToGroup}
              ordering={orderingId === meal.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
