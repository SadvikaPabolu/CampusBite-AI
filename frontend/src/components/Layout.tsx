import { useState, type ReactNode } from "react";
import {
  BadgePercent,
  Bot,
  CalendarClock,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptIndianRupee,
  UserCircle2,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { NavPage, Student } from "../types";

interface LayoutProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  student: Student;
  remainingBalance: number;
  dailyLimit: number;
  onLogout: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavPage; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
  { id: "discover", label: "Discover Meals", shortLabel: "Meals", icon: Compass },
  { id: "planner", label: "AI Meal Planner", shortLabel: "Planner", icon: CalendarClock },
  { id: "group", label: "Group Orders", shortLabel: "Group", icon: Users },
  { id: "expenses", label: "Expense Tracker", shortLabel: "Expenses", icon: ReceiptIndianRupee },
  { id: "offers", label: "Offers", shortLabel: "Offers", icon: BadgePercent },
  { id: "assistant", label: "AI Food Assistant", shortLabel: "AI Chat", icon: Bot },
  { id: "profile", label: "Profile & Settings", shortLabel: "Profile", icon: UserCircle2 },
];

export function Layout({
  activePage,
  onNavigate,
  student,
  remainingBalance,
  dailyLimit,
  onLogout,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryMobileItems = NAV_ITEMS.slice(0, 4);

  return (
    <div className="min-h-screen bg-[#FFF9F2] text-[#1C1E21]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-orange-100 bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-orange-100 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FC8019] text-white shadow-glow">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#1C1E21]">
              CampusBite <span className="text-[#FC8019]">AI</span>
            </span>
            <p className="text-[11px] font-medium text-gray-500">Eat Smart, Spend Smart</p>
          </div>
        </div>

        {/* Mini Budget Pill */}
        <div className="mx-4 mt-4 rounded-2xl bg-[#1C1E21] p-4 text-white">
          <div className="flex items-center justify-between text-[11px] text-orange-200">
            <span>Remaining Balance</span>
            <span className="rounded-full bg-[#FC8019]/20 px-2 py-0.5 font-semibold text-[#FC8019]">
              Simulated Demo
            </span>
          </div>
          <p className="mt-1 text-2xl font-extrabold">₹{remainingBalance.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</p>
          <p className="mt-1 text-xs text-gray-300">
            Safe daily target: <span className="font-bold text-[#FC8019]">₹{dailyLimit.toFixed(0)}/day</span>
          </p>
        </div>

        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? "bg-[#FC8019] text-white shadow-sm"
                    : "text-[#282C3F] hover:bg-orange-50 hover:text-[#FC8019]"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-orange-100 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#1C1E21]">{student.name}</p>
              <p className="truncate text-xs text-gray-500">{student.college_name}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-orange-100 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FC8019] text-white">
            <UtensilsCrossed className="h-[18px] w-[18px]" />
          </div>
          <div>
            <span className="font-display text-base font-extrabold text-[#1C1E21]">
              CampusBite <span className="text-[#FC8019]">AI</span>
            </span>
            <p className="text-[10px] text-gray-500">
              Bal: <strong className="text-[#1C1E21]">₹{remainingBalance.toFixed(0)}</strong> · Limit{" "}
              <strong className="text-[#FC8019]">₹{dailyLimit.toFixed(0)}/d</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-xl border border-orange-100 bg-[#FFF9F2] p-2 text-[#1C1E21]"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Slide-down Menu (all 8 pages) */}
      {mobileMenuOpen && (
        <div className="fixed inset-x-0 top-[61px] z-40 border-b border-orange-100 bg-white p-4 shadow-xl lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold ${
                    active ? "bg-[#FC8019] text-white" : "bg-[#FFF9F2] text-[#282C3F]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-orange-100 pt-3">
            <span className="text-xs font-medium text-gray-600">
              {student.name} · {student.hostel_or_location}
            </span>
            <button type="button" onClick={onLogout} className="text-xs font-semibold text-red-600">
              Logout
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="min-h-screen pb-24 lg:pb-10 lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-orange-100 bg-white/95 px-2 py-2 backdrop-blur lg:hidden">
        {primaryMobileItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-semibold ${
                active ? "text-[#FC8019]" : "text-gray-500"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onNavigate("assistant")}
          className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-semibold ${
            activePage === "assistant" ? "text-[#FC8019]" : "text-gray-500"
          }`}
        >
          <Bot className="h-5 w-5" />
          <span>AI Chat</span>
        </button>
      </nav>
    </div>
  );
}
