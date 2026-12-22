import { useState, type FormEvent } from "react";
import { Bot, Send, Sparkles, User } from "lucide-react";
import { api } from "../api/client";
import { MealCard } from "../components/MealCard";
import type { AssistantResponse, RecommendedMeal } from "../types";

interface AssistantPageProps {
  remainingBalance: number;
  dailyLimit: number;
  onOrderMeal: (meal: RecommendedMeal) => Promise<void>;
  orderingId: number | null;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  meals?: RecommendedMeal[];
  metrics?: Record<string, number | string>;
}

const SAMPLE_PROMPTS = [
  "What can I eat today under ₹70?",
  "Can I manage the remaining month with ₹800?",
  "Which meal is affordable and high in protein?",
  "How much should I spend tomorrow?",
  "Suggest a dinner within my budget.",
];

export function AssistantPage({
  remainingBalance,
  dailyLimit,
  onOrderMeal,
  orderingId,
}: AssistantPageProps) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: `Hi! I'm your CampusBite AI Food Assistant. Your current remaining balance is ₹${remainingBalance.toFixed(
        0
      )} (recommended daily limit: ₹${dailyLimit.toFixed(
        0
      )}/day). Ask me anything about meals, protein-rich budget combos, or monthly runway!`,
    },
  ]);

  async function sendQuestion(question: string) {
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);
    try {
      const res: AssistantResponse = await api.askAssistant(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res.answer,
          meals: res.suggested_meals,
          metrics: res.metrics_used,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: err instanceof Error ? err.message : "Sorry, could not process that query right now.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendQuestion(input);
  }

  return (
    <div className="space-y-5 animate-fade-up">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#FC8019]">
          <Bot className="h-3.5 w-3.5" />
          Live Budget &amp; Meal Grounded Assistant
        </span>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-[#1C1E21] sm:text-3xl">
          AI Student Food Assistant
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Every answer uses your live SQLite balance, ML forecast, and campus meal nutrition database.
        </p>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {SAMPLE_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => sendQuestion(q)}
            className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1C1E21] hover:border-[#FC8019] hover:text-[#FC8019] transition-all"
          >
            <Sparkles className="h-3 w-3 text-[#FC8019]" />
            {q}
          </button>
        ))}
      </div>

      {/* Chat Container */}
      <div className="card-surface flex flex-col overflow-hidden">
        <div className="max-h-[60vh] min-h-[360px] space-y-5 overflow-y-auto p-5">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "assistant" && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FC8019] text-white">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div className={`max-w-3xl space-y-3 ${msg.role === "user" ? "items-end" : ""}`}>
                <div
                  className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#1C1E21] text-white"
                      : "border border-orange-100 bg-[#FFF9F2] text-[#1C1E21]"
                  }`}
                >
                  {msg.text}
                </div>

                {msg.meals && msg.meals.length > 0 && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {msg.meals.slice(0, 2).map((meal) => (
                      <MealCard
                        key={meal.id}
                        meal={meal}
                        onOrder={onOrderMeal}
                        ordering={orderingId === meal.id}
                      />
                    ))}
                  </div>
                )}
              </div>

              {msg.role === "user" && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1C1E21] text-white">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FC8019]">
              <Bot className="h-4 w-4 animate-bounce" />
              Analyzing your budget and campus meals...
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-orange-100 bg-white p-3.5">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask e.g., 'What can I eat today under ₹70?' or 'Suggest a high-protein dinner'"
            className="flex-1 rounded-xl border border-orange-200 bg-[#FFF9F2] px-4 py-2.5 text-sm focus:border-[#FC8019] focus:outline-none"
          />
          <button type="submit" disabled={loading || !input.trim()} className="btn-primary px-5 py-2.5">
            <Send className="h-4 w-4" />
            Ask AI
          </button>
        </form>
      </div>
    </div>
  );
}
