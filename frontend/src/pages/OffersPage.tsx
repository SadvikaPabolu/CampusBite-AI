import { useEffect, useState } from "react";
import { ArrowRight, BadgePercent, Check, Copy, Info, Sparkles } from "lucide-react";
import { api } from "../api/client";
import type { NavPage, Offer } from "../types";

interface OffersPageProps {
  onNavigate: (page: NavPage) => void;
}

export function OffersPage({ onNavigate }: OffersPageProps) {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    api
      .getOffers()
      .then(setOffers)
      .finally(() => setLoading(false));
  }, []);

  function handleCopy(code: string) {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#FC8019]">
          <BadgePercent className="h-3.5 w-3.5" />
          Smart Offer Finder (Simulated Demo Offers)
        </span>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-[#1C1E21] sm:text-3xl">
          Student Discounts &amp; Combo Deals
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Automatically matched against your daily spending limit to maximize savings per meal.
        </p>
      </div>

      {/* Explicit Simulation Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div>
          <p className="font-bold">Simulated Prototype Offers</p>
          <p className="mt-0.5">
            All coupon codes, restaurant discounts, and combo savings shown below are locally simulated demo offers for
            CampusBite AI. This prototype does not connect to Swiggy&apos;s live offer APIs.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-orange-100/60" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => (
            <div key={offer.id} className="card-surface card-hover flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-[#FC8019]">
                    {offer.badge}
                  </span>
                  {offer.recommended_for_budget && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <Sparkles className="h-3 w-3" /> Budget Fit
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-base font-extrabold text-[#1C1E21]">{offer.title}</h3>
                <p className="mt-1 text-xs font-semibold text-[#FC8019]">{offer.restaurant_name}</p>
                <p className="mt-2 text-xs leading-relaxed text-gray-600">{offer.description}</p>
              </div>

              <div className="mt-4 space-y-3 border-t border-orange-100 pt-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">Min order ₹{offer.min_order_amount.toFixed(0)}</span>
                  <span className="font-bold text-emerald-600">
                    Est. savings ~₹{offer.estimated_savings_on_avg_meal.toFixed(0)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(offer.code)}
                    className="flex flex-1 items-center justify-between rounded-xl border border-dashed border-[#FC8019] bg-[#FFF9F2] px-3 py-2 text-xs font-extrabold text-[#1C1E21]"
                  >
                    <span>{offer.code}</span>
                    {copiedCode === offer.code ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[#FC8019]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("discover")}
                    className="btn-primary px-3 py-2 text-xs"
                  >
                    Use <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
