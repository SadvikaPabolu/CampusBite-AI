import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, ReceiptIndianRupee, Trash2, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client";
import type { Expense, ExpenseReports, MealCategory } from "../types";

interface ExpenseTrackerPageProps {
  onBudgetMutated: () => Promise<void>;
}

const CATEGORIES: MealCategory[] = ["Breakfast", "Lunch", "Snacks", "Dinner"];

export function ExpenseTrackerPage({ onBudgetMutated }: ExpenseTrackerPageProps) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [reports, setReports] = useState<ExpenseReports | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [filterCat, setFilterCat] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Add / Edit form
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<MealCategory>("Lunch");
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function fetchExpensesAndReports() {
    setLoading(true);
    setError(null);
    try {
      const [expList, rep] = await Promise.all([
        api.getExpenses({
          category: filterCat,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
        }),
        api.getExpenseReports(),
      ]);
      setExpenses(expList);
      setReports(rep);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load expenses.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchExpensesAndReports();
  }, [filterCat, startDate, endDate]);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setCategory("Lunch");
    setAmount("");
    setExpenseDate(new Date().toISOString().slice(0, 10));
    setNotes("");
  }

  function startEdit(exp: Expense) {
    setEditingId(exp.id);
    setTitle(exp.title);
    setCategory(exp.category);
    setAmount(String(exp.amount));
    setExpenseDate(exp.expense_date);
    setNotes(exp.notes);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const numericAmt = Number(amount);
    if (!Number.isFinite(numericAmt) || numericAmt <= 0) {
      setError("Please enter a valid positive amount in ₹.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editingId !== null) {
        await api.updateExpense(editingId, {
          title,
          category,
          amount: numericAmt,
          expense_date: expenseDate,
          notes,
        });
      } else {
        await api.createExpense({
          title,
          category,
          amount: numericAmt,
          expense_date: expenseDate,
          notes,
        });
      }
      resetForm();
      await fetchExpensesAndReports();
      await onBudgetMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save expense.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      await api.deleteExpense(id);
      await fetchExpensesAndReports();
      await onBudgetMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#FC8019]">
          <ReceiptIndianRupee className="h-3.5 w-3.5" />
          Persistent SQLite Expense Ledger
        </span>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-[#1C1E21] sm:text-3xl">
          Expense Tracker &amp; Reports
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Add manual meals, inspect auto-recorded prototype &amp; group orders, and monitor weekly/monthly reports.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* Weekly & Monthly Reports */}
      {reports && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="card-surface p-5">
            <h2 className="text-base font-bold text-[#1C1E21]">Last 7 Days Spending Report</h2>
            <p className="text-xs text-gray-500">Daily food outlay across the past week</p>
            <div className="mt-4 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reports.weekly_daily} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3E8DC" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6B7280" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip formatter={(v: number) => [`₹${v}`, "Spent"]} />
                  <Bar dataKey="amount" fill="#FC8019" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card-surface p-5">
            <h2 className="text-base font-bold text-[#1C1E21]">Monthly Weekly-Bucket Report</h2>
            <p className="text-xs text-gray-500">
              Total this month: <strong>₹{reports.total_month_spent.toLocaleString("en-IN")}</strong> (
              {reports.transaction_count} transactions)
            </p>
            <div className="mt-4 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reports.monthly_weeks} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3E8DC" />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#6B7280" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip formatter={(v: number) => [`₹${v}`, "Spent"]} />
                  <Bar dataKey="amount" fill="#1C1E21" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Form + Expense List */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="card-surface h-fit space-y-3.5 p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1C1E21]">
              {editingId !== null ? "Edit Food Expense" : "Add Food Expense"}
            </h2>
            {editingId !== null && (
              <button type="button" onClick={resetForm} className="text-xs font-semibold text-gray-500 hover:text-red-600">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600">Meal / Expense Title</label>
            <input
              required
              minLength={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Canteen Masala Dosa"
              className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-600">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MealCategory)}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600">Amount (₹)</label>
              <input
                type="number"
                required
                min={1}
                step="0.5"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="65"
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600">Date</label>
            <input
              type="date"
              required
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600">Notes (optional)</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Hostel night canteen"
              className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full py-2.5 text-xs">
            <Plus className="h-4 w-4" />
            {saving ? "Saving..." : editingId !== null ? "Update Expense" : "Record Expense"}
          </button>
        </form>

        {/* Expense Table + Filters */}
        <div className="card-surface p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-orange-100 pb-4">
            <div className="flex flex-wrap gap-1.5">
              {["All", ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCat(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    filterCat === cat ? "bg-[#FC8019] text-white" : "bg-[#FFF9F2] text-gray-600 hover:bg-orange-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-lg border border-gray-200 px-2 py-1"
              />
              <span className="text-gray-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-lg border border-gray-200 px-2 py-1"
              />
              {(startDate || endDate || filterCat !== "All") && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterCat("All");
                    setStartDate("");
                    setEndDate("");
                  }}
                  className="font-bold text-[#FC8019] hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="mt-4 space-y-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-orange-50" />
              ))}
            </div>
          ) : expenses.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">No expenses found for these filters.</p>
          ) : (
            <div className="mt-3 divide-y divide-orange-100">
              {expenses.map((exp) => (
                <div key={exp.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-[#1C1E21]">{exp.title}</p>
                      <span className="rounded-md bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#FC8019]">
                        {exp.category}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">
                      {exp.expense_date} · {exp.source} {exp.notes ? `· ${exp.notes}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-extrabold text-[#1C1E21]">₹{exp.amount.toFixed(0)}</span>
                    <button
                      type="button"
                      onClick={() => startEdit(exp)}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-orange-50 hover:text-[#FC8019]"
                      title="Edit expense"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(exp.id)}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                      title="Delete expense"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
