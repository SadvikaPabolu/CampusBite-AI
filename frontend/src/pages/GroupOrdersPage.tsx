import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Copy, Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import { api } from "../api/client";
import type { GroupOrder, RecommendedMeal, Student } from "../types";

interface GroupOrdersPageProps {
  student: Student;
  preselectedMeal: RecommendedMeal | null;
  onClearPreselected: () => void;
  onOrderCompleted: () => Promise<void>;
}

export function GroupOrdersPage({
  student,
  preselectedMeal,
  onClearPreselected,
  onOrderCompleted,
}: GroupOrdersPageProps) {
  const [groups, setGroups] = useState<GroupOrder[]>([]);
  const [activeGroup, setActiveGroup] = useState<GroupOrder | null>(null);
  const [meals, setMeals] = useState<RecommendedMeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Create form
  const [title, setTitle] = useState("");
  const [dropPoint, setDropPoint] = useState(student.hostel_or_location);

  // Join form
  const [joinCode, setJoinCode] = useState("");
  const [memberName, setMemberName] = useState(student.name);

  // Add item form
  const [selectedFoodId, setSelectedFoodId] = useState<number>(0);
  const [itemQuantity, setItemQuantity] = useState(1);
  const [itemOwnerName, setItemOwnerName] = useState(student.name);

  async function loadAll() {
    setLoading(true);
    try {
      const [grpList, mealList] = await Promise.all([api.getGroupOrders(), api.getMeals()]);
      setGroups(grpList);
      setMeals(mealList);
      if (mealList.length > 0 && selectedFoodId === 0) {
        setSelectedFoodId(mealList[0].id);
      }
      if (!activeGroup && grpList.length > 0) {
        setActiveGroup(grpList[0]);
      } else if (activeGroup) {
        const updated = grpList.find((g) => g.code === activeGroup.code);
        if (updated) setActiveGroup(updated);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load group orders.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (preselectedMeal) {
      setSelectedFoodId(preselectedMeal.id);
    }
  }, [preselectedMeal]);

  async function handleCreateGroup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const created = await api.createGroupOrder({ title, hostel_drop_point: dropPoint });
      setTitle("");
      setActiveGroup(created);
      setGroups((prev) => [created, ...prev]);
      setStatusMsg(`Group created! Share code ${created.code} with your hostel friends.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create group order.");
    }
  }

  async function handleJoinGroup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const joined = await api.joinGroupOrder({ code: joinCode, member_name: memberName });
      setActiveGroup(joined);
      setItemOwnerName(memberName);
      setJoinCode("");
      setStatusMsg(`Joined group ${joined.code} (${joined.title}). Add your meal below!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid group code.");
    }
  }

  async function handleAddItem(e: FormEvent) {
    e.preventDefault();
    if (!activeGroup || !selectedFoodId) return;
    setError(null);
    try {
      const updated = await api.addGroupItem(activeGroup.code, {
        member_name: itemOwnerName,
        food_item_id: selectedFoodId,
        quantity: itemQuantity,
      });
      setActiveGroup(updated);
      setGroups((prev) => prev.map((g) => (g.code === updated.code ? updated : g)));
      if (preselectedMeal) onClearPreselected();
      setStatusMsg(`Added item for ${itemOwnerName} to ${updated.code}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add item.");
    }
  }

  async function handleRemoveItem(entryId: number) {
    if (!activeGroup) return;
    try {
      const updated = await api.removeGroupItem(activeGroup.code, entryId);
      setActiveGroup(updated);
      setGroups((prev) => prev.map((g) => (g.code === updated.code ? updated : g)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove item.");
    }
  }

  async function handleCheckout() {
    if (!activeGroup) return;
    setError(null);
    try {
      const checkedOut = await api.checkoutGroupOrder(activeGroup.code);
      setActiveGroup(checkedOut);
      setGroups((prev) => prev.map((g) => (g.code === checkedOut.code ? checkedOut : g)));
      await onOrderCompleted();
      setStatusMsg(
        `Simulated checkout complete for ${checkedOut.code}! Your share has been added to your Expense Tracker.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
    }
  }

  function copyCode(code: string) {
    navigator.clipboard?.writeText(code);
    setStatusMsg(`Copied group code ${code} to clipboard.`);
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#FC8019]">
          <Users className="h-3.5 w-3.5" />
          Split Delivery Fees · Simulated Local Backend
        </span>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-[#1C1E21] sm:text-3xl">
          Hostel Group Ordering
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Create a shared hostel cart, invite roommates via code, and automatically split delivery charges &amp; total cost.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Create & Join Forms */}
      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={handleCreateGroup} className="card-surface space-y-3 p-5">
          <h2 className="text-base font-bold text-[#1C1E21]">Create a New Group Order</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-gray-600">Group Order Name</label>
              <input
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Wing B Midnight Cravings"
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600">Hostel Drop Point</label>
              <input
                required
                value={dropPoint}
                onChange={(e) => setDropPoint(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary text-xs">
            <Plus className="h-4 w-4" />
            Create &amp; Generate Share Code
          </button>
        </form>

        <form onSubmit={handleJoinGroup} className="card-surface space-y-3 p-5">
          <h2 className="text-base font-bold text-[#1C1E21]">Join Existing Group via Code</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-gray-600">Group Code</label>
              <input
                required
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g., HOSTEL4B"
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm uppercase focus:border-[#FC8019] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600">Your Name / Friend Name</label>
              <input
                required
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
              />
            </div>
          </div>
          <button type="submit" className="btn-secondary text-xs">
            Join Group Cart
          </button>
        </form>
      </div>

      {/* Group Selector Pills */}
      {groups.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <button
              key={g.code}
              type="button"
              onClick={() => setActiveGroup(g)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                activeGroup?.code === g.code
                  ? "border-[#FC8019] bg-[#FC8019] text-white"
                  : "border-orange-200 bg-white text-[#1C1E21] hover:border-[#FC8019]"
              }`}
            >
              {g.code} · {g.title} ({g.participant_count} members)
            </button>
          ))}
        </div>
      )}

      {/* Active Group Details */}
      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-orange-100/60" />
      ) : activeGroup ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card-surface space-y-5 p-5 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-orange-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-orange-100 px-2.5 py-1 text-xs font-extrabold text-[#FC8019]">
                    {activeGroup.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyCode(activeGroup.code)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-[#FC8019]"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Code
                  </button>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      activeGroup.status === "Open"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {activeGroup.status}
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-extrabold text-[#1C1E21]">{activeGroup.title}</h3>
                <p className="text-xs text-gray-500">Drop point: {activeGroup.hostel_drop_point}</p>
              </div>
            </div>

            {/* Add Meal to Shared Cart */}
            {activeGroup.status === "Open" && (
              <form onSubmit={handleAddItem} className="rounded-2xl bg-[#FFF9F2] p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#FC8019]">
                  Add Meal to Shared Cart {preselectedMeal ? `(Pre-selected: ${preselectedMeal.name})` : ""}
                </p>
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <input
                      required
                      value={itemOwnerName}
                      onChange={(e) => setItemOwnerName(e.target.value)}
                      placeholder="Student name"
                      className="w-full rounded-xl border border-orange-200 bg-white px-3 py-2 text-xs font-semibold focus:border-[#FC8019] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <select
                      value={selectedFoodId}
                      onChange={(e) => setSelectedFoodId(Number(e.target.value))}
                      className="w-full rounded-xl border border-orange-200 bg-white px-3 py-2 text-xs font-semibold focus:border-[#FC8019] focus:outline-none"
                    >
                      {meals.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} — ₹{m.price} ({m.restaurant_name})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={itemQuantity}
                      onChange={(e) => setItemQuantity(Number(e.target.value))}
                      className="w-full rounded-xl border border-orange-200 bg-white px-3 py-2 text-xs font-semibold focus:border-[#FC8019] focus:outline-none"
                    />
                  </div>
                </div>
                <button type="submit" className="btn-primary text-xs">
                  <Plus className="h-3.5 w-3.5" />
                  Add to Group Cart
                </button>
              </form>
            )}

            {/* Shared Cart Items */}
            <div>
              <h4 className="text-sm font-bold text-[#1C1E21]">Shared Cart Items ({activeGroup.members.length})</h4>
              {activeGroup.members.length === 0 ? (
                <p className="py-6 text-center text-xs text-gray-500">
                  No meals added yet. Add the first meal above!
                </p>
              ) : (
                <div className="mt-2 divide-y divide-orange-100">
                  {activeGroup.members.map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-bold text-[#1C1E21]">
                          {m.item_name} <span className="text-xs font-normal text-gray-500">×{m.quantity}</span>
                        </p>
                        <p className="text-xs text-gray-500">Ordered by: {m.member_name}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-extrabold text-[#1C1E21]">₹{m.line_total.toFixed(0)}</span>
                        {activeGroup.status === "Open" && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(m.id)}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                            title="Remove item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Cost & Split Summary */}
          <div className="card-surface flex flex-col justify-between p-5 lg:col-span-5">
            <div>
              <h3 className="text-base font-extrabold text-[#1C1E21]">Split &amp; Savings Summary</h3>
              <p className="mt-0.5 text-xs text-gray-500">
                Sharing among <strong className="text-[#1C1E21]">{activeGroup.participant_count}</strong> campus members
              </p>

              <div className="mt-4 space-y-2.5 rounded-2xl bg-[#FFF9F2] p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Combined Food Subtotal</span>
                  <span className="font-bold">₹{activeGroup.subtotal.toFixed(0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Delivery Fee</span>
                  <span className="font-bold">₹{activeGroup.delivery_fee.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-emerald-600">
                  <span>Simulated Group Discount (₹160+)</span>
                  <span className="font-bold">-₹{activeGroup.discount_amount.toFixed(0)}</span>
                </div>
                <div className="flex justify-between border-t border-orange-200 pt-2.5 text-base font-extrabold text-[#1C1E21]">
                  <span>Combined Total</span>
                  <span>₹{activeGroup.total_amount.toFixed(0)}</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#1C1E21] p-4 text-white">
                  <p className="text-[11px] text-orange-200">Per-Person Cost</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#FC8019]">
                    ₹{activeGroup.per_person_cost.toFixed(0)}
                  </p>
                </div>
                <div className="rounded-2xl border border-orange-200 bg-white p-4">
                  <p className="text-[11px] text-gray-500">Delivery / Person</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#1C1E21]">
                    ₹{activeGroup.delivery_fee_per_person.toFixed(0)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-[11px] text-amber-800">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Simulated Checkout Notice:</strong> Payment and order dispatch are simulated locally for demo
                  purposes and will record your share in the Expense Tracker.
                </span>
              </div>

              {activeGroup.status === "Open" ? (
                <button
                  type="button"
                  disabled={activeGroup.members.length === 0}
                  onClick={handleCheckout}
                  className="btn-primary w-full py-3"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Simulated Group Checkout
                </button>
              ) : (
                <div className="rounded-xl bg-emerald-50 py-3 text-center text-xs font-bold text-emerald-700">
                  Group Order Simulated Checked Out ✓
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="card-surface p-8 text-center text-sm text-gray-500">
          Create or join a group order to start splitting meals with your hostel friends.
        </div>
      )}
    </div>
  );
}
