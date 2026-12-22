import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { api, getStoredToken, setStoredToken } from "./api/client";
import { AuthScreen } from "./components/AuthScreen";
import { Layout } from "./components/Layout";
import { AssistantPage } from "./pages/AssistantPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DiscoverMealsPage } from "./pages/DiscoverMealsPage";
import { ExpenseTrackerPage } from "./pages/ExpenseTrackerPage";
import { GroupOrdersPage } from "./pages/GroupOrdersPage";
import { MealPlannerPage } from "./pages/MealPlannerPage";
import { OffersPage } from "./pages/OffersPage";
import { ProfilePage } from "./pages/ProfilePage";
import type { DashboardSummary, NavPage, RecommendedMeal, Student } from "./types";

export default function App() {
  const [student, setStudent] = useState<Student | null>(null);
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [activePage, setActivePage] = useState<NavPage>("dashboard");
  const [bootstrapping, setBootstrapping] = useState(true);
  const [orderingId, setOrderingId] = useState<number | null>(null);
  const [preselectedGroupMeal, setPreselectedGroupMeal] = useState<RecommendedMeal | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 4500);
  }, []);

  const refreshDashboard = useCallback(async () => {
    const data = await api.getDashboard();
    setDashboard(data);
    setStudent(data.student);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setBootstrapping(false);
      return;
    }
    refreshDashboard()
      .catch(() => {
        setStoredToken(null);
        setStudent(null);
        setDashboard(null);
      })
      .finally(() => setBootstrapping(false));
  }, [refreshDashboard]);

  async function handleAuthenticated(loggedInStudent: Student) {
    setStudent(loggedInStudent);
    await refreshDashboard();
    setActivePage("dashboard");
  }

  function handleLogout() {
    setStoredToken(null);
    setStudent(null);
    setDashboard(null);
  }

  async function handleOrderMeal(meal: RecommendedMeal) {
    setOrderingId(meal.id);
    try {
      const order = await api.placeOrder({
        food_item_id: meal.id,
        quantity: 1,
        offer_code: meal.applicable_offer_code,
        meal_category: meal.category,
      });
      await refreshDashboard();
      showToast(
        `Simulated order placed for ${order.food_name} (₹${order.total_amount.toFixed(
          0
        )}) & automatically logged to Expense Tracker!`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not place simulated order.");
    } finally {
      setOrderingId(null);
    }
  }

  function handleAddToGroup(meal: RecommendedMeal) {
    setPreselectedGroupMeal(meal);
    setActivePage("group");
    showToast(`Ready to add "${meal.name}" to a hostel group cart.`);
  }

  if (bootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF9F2]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-orange-200 border-t-[#FC8019]" />
          <p className="mt-3 text-sm font-semibold text-gray-600">Loading CampusBite AI...</p>
        </div>
      </div>
    );
  }

  if (!student || !dashboard) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <Layout
      activePage={activePage}
      onNavigate={setActivePage}
      student={student}
      remainingBalance={dashboard.remaining_balance}
      dailyLimit={dashboard.daily_recommended_limit}
      onLogout={handleLogout}
    >
      {toast && (
        <div className="fixed right-4 top-4 z-50 flex max-w-md items-center gap-2.5 rounded-2xl bg-[#1C1E21] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FC8019]" />
          <span className="flex-1">{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-gray-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {activePage === "dashboard" && (
        <DashboardPage
          dashboard={dashboard}
          onOrderMeal={handleOrderMeal}
          onNavigate={setActivePage}
          orderingId={orderingId}
        />
      )}

      {activePage === "discover" && (
        <DiscoverMealsPage
          remainingBalance={dashboard.remaining_balance}
          dailyLimit={dashboard.daily_recommended_limit}
          onOrderMeal={handleOrderMeal}
          onAddToGroup={handleAddToGroup}
          orderingId={orderingId}
        />
      )}

      {activePage === "planner" && (
        <MealPlannerPage
          prediction={dashboard.prediction}
          budgetHistory={dashboard.budget_history}
          onOrderMeal={handleOrderMeal}
          orderingId={orderingId}
        />
      )}

      {activePage === "group" && (
        <GroupOrdersPage
          student={student}
          preselectedMeal={preselectedGroupMeal}
          onClearPreselected={() => setPreselectedGroupMeal(null)}
          onOrderCompleted={refreshDashboard}
        />
      )}

      {activePage === "expenses" && <ExpenseTrackerPage onBudgetMutated={refreshDashboard} />}

      {activePage === "offers" && <OffersPage onNavigate={setActivePage} />}

      {activePage === "assistant" && (
        <AssistantPage
          remainingBalance={dashboard.remaining_balance}
          dailyLimit={dashboard.daily_recommended_limit}
          onOrderMeal={handleOrderMeal}
          orderingId={orderingId}
        />
      )}

      {activePage === "profile" && (
        <ProfilePage
          student={student}
          onProfileUpdated={async () => {
            await refreshDashboard();
          }}
        />
      )}
    </Layout>
  );
}
