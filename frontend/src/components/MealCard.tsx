import { Clock, Flame, Plus, ShoppingBag, Sparkles, Star, Users } from "lucide-react";
import type { RecommendedMeal } from "../types";
import { FoodImage } from "./FoodImage";

interface MealCardProps {
  meal: RecommendedMeal;
  onOrder: (meal: RecommendedMeal) => void;
  onAddToGroup?: (meal: RecommendedMeal) => void;
  ordering?: boolean;
}

export function DietBadge({ diet }: { diet: string }) {
  const isVeg = diet === "Vegetarian" || diet === "Vegan";
  const color = isVeg ? "border-emerald-600 text-emerald-600" : "border-red-600 text-red-600";
  const dotColor = isVeg ? "bg-emerald-600" : "bg-red-600";

  return (
    <span
      title={diet}
      className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border ${color} bg-white/95`}
    >
      <span className={`h-2 w-2 rounded-full ${dotColor}`} />
    </span>
  );
}

const suitabilityStyles: Record<RecommendedMeal["budget_suitability"], string> = {
  "Ideal Fit": "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Within Budget": "bg-amber-50 text-amber-700 border-amber-200",
  Stretch: "bg-orange-50 text-orange-700 border-orange-200",
  "Over Limit": "bg-red-50 text-red-700 border-red-200",
};

export function MealCard({ meal, onOrder, onAddToGroup, ordering }: MealCardProps) {
  return (
    <div className="card-surface card-hover flex flex-col overflow-hidden">
      <div className="relative h-44 w-full overflow-hidden bg-orange-50">
        <FoodImage src={meal.image_url} alt={meal.name} className="h-full w-full object-cover transition-transform duration-300 hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

        <div className="absolute left-3 top-3 flex items-center gap-2">
          <DietBadge diet={meal.diet_type} />
          <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#1C1E21] shadow-sm">
            {meal.category}
          </span>
        </div>

        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-[#1C1E21]/90 px-2.5 py-1 text-xs font-bold text-white">
          <Sparkles className="h-3 w-3 text-[#FC8019]" />
          {Math.round(meal.match_score)}% Match
        </div>

        <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between text-white">
          <div>
            <p className="text-[11px] font-medium text-orange-200 line-clamp-1">{meal.restaurant_name}</p>
            <h3 className="text-base font-bold leading-snug line-clamp-1">{meal.name}</h3>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-0.5 text-xs font-bold shadow">
            <Star className="h-3 w-3 fill-white" />
            {meal.rating.toFixed(1)}
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-extrabold text-[#1C1E21]">₹{meal.effective_price.toFixed(0)}</span>
              {meal.estimated_savings > 0 && (
                <>
                  <span className="text-xs text-gray-400 line-through">₹{meal.price.toFixed(0)}</span>
                  <span className="rounded-md bg-orange-50 px-1.5 py-0.5 text-[11px] font-bold text-[#FC8019]">
                    {meal.applicable_offer_code} (-₹{meal.estimated_savings.toFixed(0)})
                  </span>
                </>
              )}
            </div>

            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${suitabilityStyles[meal.budget_suitability]}`}
            >
              {meal.budget_suitability}
            </span>
          </div>

          <p className="mt-2 text-xs text-gray-600 line-clamp-2">{meal.description}</p>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-600">
            <span className="inline-flex items-center gap-1 font-medium">
              <Flame className="h-3.5 w-3.5 text-[#FC8019]" />
              {meal.calories} kcal
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
              {meal.protein_g}g protein
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-gray-400" />
              {meal.prep_delivery_mins}m
            </span>
          </div>

          <p className="mt-2.5 rounded-lg bg-[#FFF9F2] px-2.5 py-1.5 text-[11px] font-medium text-[#282C3F]">
            AI Pick: {meal.recommendation_reason}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            disabled={ordering}
            onClick={() => onOrder(meal)}
            className="btn-primary flex-1 py-2 text-xs"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {ordering ? "Placing..." : "Order (Simulated)"}
          </button>
          {onAddToGroup && (
            <button
              type="button"
              onClick={() => onAddToGroup(meal)}
              title="Add to active Group Order"
              className="btn-outline px-3 py-2 text-xs"
            >
              <Users className="h-3.5 w-3.5" />
              <Plus className="h-3 w-3 -ml-1" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
