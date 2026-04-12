// @ts-nocheck
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  PiggyBank,
  Target,
  Wallet,
  TrendingUp,
  PlusCircle,
  Trash2,
  Banknote,
  CalendarDays,
  Pencil,
  Save,
  X,
  BarChart3,
  BadgePercent,
  History,
  Download,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Info,
  LayoutGrid,
  Rows3,
  Sparkles,
  DollarSign,  Menu,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell } from "recharts";

const initialGoals = [
  {
    id: 1,
    name: "Fundusz awaryjny",
    target: 20000,
    current: 0,
    color: "from-cyan-500 via-sky-500 to-blue-600",
    monthlyContribution: 0,
    contributions: [],
  },
  {
    id: 2,
    name: "Podróż marzeń",
    target: 12000,
    current: 0,
    color: "from-fuchsia-500 via-violet-500 to-purple-600",
    monthlyContribution: 0,
    contributions: [],
  },
];

const initialIncome = [
  {
    id: 1,
    month: "Styczeń 2026",
    amount: 3100,
    saved: 0,
  },
];

const STABLECOIN_OPTIONS = ["USDT", "USDC", "DAI", "FDUSD", "PYUSD", "USDE"];

const initialCrypto = [
  {
    id: 1,
    symbol: "USDT",
    amount: 0,
    currency: "USD",
  },
  {
    id: 2,
    symbol: "USDC",
    amount: 0,
    currency: "USD",
  },
];

const goalBarColors = ["#22d3ee", "#8b5cf6", "#f59e0b", "#10b981", "#f43f5e", "#38bdf8"];
const incomeBarColors = ["#06b6d4", "#a855f7", "#14b8a6", "#f97316", "#eab308", "#ec4899"];
const lineColors = ["#22d3ee", "#c084fc", "#2dd4bf", "#f59e0b"];

const GOALS_STORAGE_KEY = "savings-tracker-goals";
const INCOME_STORAGE_KEY = "savings-tracker-income";
const CRYPTO_STORAGE_KEY = "savings-tracker-crypto";

const MONTH_INDEX = {
  styczeń: 0,
  styczen: 0,
  luty: 1,
  marzec: 2,
  kwiecień: 3,
  kwiecien: 3,
  maj: 4,
  czerwiec: 5,
  lipiec: 6,
  sierpień: 7,
  sierpien: 7,
  wrzesień: 8,
  wrzesien: 8,
  październik: 9,
  pazdziernik: 9,
  listopad: 10,
  grudzień: 11,
  grudzien: 11,
};

const MONTH_OPTIONS = [
  "Styczeń",
  "Luty",
  "Marzec",
  "Kwiecień",
  "Maj",
  "Czerwiec",
  "Lipiec",
  "Sierpień",
  "Wrzesień",
  "Październik",
  "Listopad",
  "Grudzień",
];

const YEAR_OPTIONS = [2026, 2027, 2028, 2029, 2030];

function convertFromPLN(value, currency, usdRate) {
  const numericValue = Number(value) || 0;
  if (currency === "USD" && usdRate && usdRate > 0) {
    return numericValue / usdRate;
  }
  return numericValue;
}

function formatDisplayCurrency(value, currency = "PLN", usdRate = null) {
  const converted = convertFromPLN(value, currency, usdRate);
  const locale = currency === "USD" ? "en-US" : "pl-PL";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(converted);
}

function formatExchangeRate(rate) {
  if (!rate) return "—";
  return new Intl.NumberFormat("pl-PL", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  }).format(rate);
}

function formatCompactNumber(value) {
  return new Intl.NumberFormat("pl-PL", {
    maximumFractionDigits: 0,
    notation: "compact",
  }).format(Number(value) || 0);
}

function formatDate(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function normalizeMonthLabel(label) {
  return String(label || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function parseMonthLabel(label) {
  const normalized = normalizeMonthLabel(label);
  const match = normalized.match(/^([a-ząćęłńóśźż]+)\s+(\d{4})$/i);

  if (!match) {
    return { year: Number.MAX_SAFE_INTEGER, month: Number.MAX_SAFE_INTEGER, valid: false };
  }

  const [, monthName, yearText] = match;
  const month = MONTH_INDEX[monthName];
  const year = Number(yearText);

  if (month === undefined || Number.isNaN(year)) {
    return { year: Number.MAX_SAFE_INTEGER, month: Number.MAX_SAFE_INTEGER, valid: false };
  }

  return { year, month, valid: true };
}

function sortIncomeChronologically(items) {
  return [...items].sort((a, b) => {
    const parsedA = parseMonthLabel(a.month);
    const parsedB = parseMonthLabel(b.month);

    if (parsedA.valid && parsedB.valid) {
      if (parsedA.year !== parsedB.year) return parsedA.year - parsedB.year;
      return parsedA.month - parsedB.month;
    }

    if (parsedA.valid) return -1;
    if (parsedB.valid) return 1;
    return String(a.month).localeCompare(String(b.month), "pl");
  });
}

function calculateCurrentFromContributions(goal) {
  if (!Array.isArray(goal.contributions)) return Number(goal.current) || 0;
  return goal.contributions.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
}

function normalizeGoals(rawGoals) {
  if (!Array.isArray(rawGoals)) return initialGoals;

  return rawGoals.map((goal) => {
    const contributions = Array.isArray(goal.contributions)
      ? goal.contributions.map((item) => ({
          id: item.id ?? Date.now() + Math.random(),
          amount: Number(item.amount) || 0,
          date: item.date || new Date().toISOString(),
          sourceType: item.sourceType || "manual",
          sourceLabel: item.sourceLabel || "",
        }))
      : [];

    const current = contributions.length > 0 ? calculateCurrentFromContributions({ contributions }) : Number(goal.current) || 0;

    return {
      ...goal,
      current,
      contributions,
    };
  });
}

function normalizeIncome(rawIncome) {
  if (!Array.isArray(rawIncome)) return initialIncome;
  return rawIncome.map((item, index) => ({
    id: item.id ?? Date.now() + index,
    month: item.month,
    amount: Number(item.amount) || 0,
    saved: Number(item.saved) || 0,
    allocations: Array.isArray(item.allocations)
      ? item.allocations.map((allocation) => ({
          goalId: Number(allocation.goalId),
          amount: Number(allocation.amount) || 0,
        }))
      : [],
  }));
}

function incomeMonthToIsoDate(monthLabel) {
  const parsed = parseMonthLabel(monthLabel);
  if (!parsed.valid) return new Date().toISOString();
  const month = String(parsed.month + 1).padStart(2, "0");
  return `${parsed.year}-${month}-01T00:00:00.000Z`;
}

function rebuildGoalsWithIncomeAllocations(goals, income) {
  return goals.map((goal) => {
    const manualContributions = (goal.contributions || []).filter((item) => item.sourceType !== "income_allocation");
    const allocationContributions = income.flatMap((month) =>
      (month.allocations || [])
        .filter((allocation) => allocation.goalId === goal.id && Number(allocation.amount) > 0)
        .map((allocation) => ({
          id: `income-${month.id}-${goal.id}`,
          amount: Number(allocation.amount) || 0,
          date: incomeMonthToIsoDate(month.month),
          sourceType: "income_allocation",
          sourceLabel: month.month,
        }))
    );

    const contributions = [...manualContributions, ...allocationContributions];

    return {
      ...goal,
      contributions,
      current: calculateCurrentFromContributions({ contributions }),
    };
  });
}

function getProgress(current, target) {
  if (!target || target <= 0) return 0;
  return Math.min((current / target) * 100, 100);
}

function getMonthsLeft(current, target, monthlyContribution) {
  const remaining = Math.max(target - current, 0);
  if (remaining === 0) return 0;
  if (!monthlyContribution || monthlyContribution <= 0) return null;
  return Math.ceil(remaining / monthlyContribution);
}

function getGoalStatus(goal) {
  const progress = getProgress(goal.current, goal.target);
  if (progress >= 100) {
    return {
      label: "Ukończony",
      className: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    };
  }
  if ((goal.monthlyContribution || 0) > 0 && progress >= 60) {
    return {
      label: "Na dobrej drodze",
      className: "border-cyan-400/20 bg-cyan-400/10 text-cyan-300",
    };
  }
  if ((goal.monthlyContribution || 0) > 0) {
    return {
      label: "Do poprawy",
      className: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    };
  }
  return {
    label: "Bez planu",
    className: "border-rose-400/20 bg-rose-400/10 text-rose-300",
  };
}

function getEstimatedCompletionLabel(goal) {
  const monthsLeft = getMonthsLeft(goal.current, goal.target, goal.monthlyContribution);
  if (monthsLeft === null) return "Brak prognozy";
  if (monthsLeft === 0) return "Cel osiągnięty";

  const date = new Date();
  date.setMonth(date.getMonth() + monthsLeft);
  return new Intl.DateTimeFormat("pl-PL", { month: "long", year: "numeric" }).format(date);
}

function getRequiredMonthlyToFinish(goal, targetMonths = 6) {
  const remaining = Math.max(goal.target - goal.current, 0);
  if (remaining === 0) return 0;
  return remaining / targetMonths;
}

function validateGoalForm(goal) {
  const name = String(goal.name || "").trim();
  const target = Number(goal.target);
  const current = Number(goal.current || 0);
  const monthlyContribution = Number(goal.monthlyContribution || 0);

  if (!name) return "Podaj nazwę celu.";
  if (!Number.isFinite(target) || target <= 0) return "Kwota docelowa musi być większa od 0.";
  if (current < 0) return "Startowo odłożone nie może być ujemne.";
  if (monthlyContribution < 0) return "Miesięczna wpłata nie może być ujemna.";
  if (current > target) return "Startowo odłożone nie może być większe niż kwota docelowa.";
  return "";
}

function validateGoalEditValues(editValues) {
  const name = String(editValues.name || "").trim();
  const target = Number(editValues.target);
  const monthlyContribution = Number(editValues.monthlyContribution || 0);

  if (!name) return "Podaj nazwę celu.";
  if (!Number.isFinite(target) || target <= 0) return "Kwota docelowa musi być większa od 0.";
  if (monthlyContribution < 0) return "Miesięczna wpłata nie może być ujemna.";
  return "";
}

function validateIncomeValues(amountValue, savedValue) {
  const amount = Number(amountValue);
  const saved = Number(savedValue || 0);

  if (!Number.isFinite(amount) || amount <= 0) return "Zarobki muszą być większe od 0.";
  if (saved < 0) return "Odłożona kwota nie może być ujemna.";
  if (saved > amount) return "Odłożone nie może być większe niż zarobki.";
  return "";
}

function validateCryptoAmount(amountValue) {
  const amount = Number(amountValue);
  if (!Number.isFinite(amount) || amount <= 0) return "Ilość stablecoina musi być większa od 0.";
  return "";
}

function SavingsGrowthTooltip({ active, payload, label, displayMoney }) {
  if (!active || !payload || payload.length === 0) return null;

  const visibleItems = payload.filter((item) => item.value !== null && item.value !== undefined);
  if (visibleItems.length === 0) return null;

  return (
    <div className="min-w-[240px] rounded-[18px] border border-white/10 bg-slate-900/95 px-4 py-3 text-slate-100 shadow-[0_18px_44px_rgba(2,6,23,0.5)] backdrop-blur-xl">
      <p className="mb-3 text-base font-semibold text-white">{label}</p>
      <div className="space-y-2">
        {visibleItems.map((item) => (
          <div key={item.dataKey} className="flex items-center justify-between gap-4 rounded-xl bg-white/5 px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color || item.stroke || "#22d3ee" }} />
              <span className="text-sm text-slate-300">{item.name || item.dataKey}</span>
            </div>
            <span className="text-sm font-semibold text-white">{displayMoney(item.value || 0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function GoalComparisonTooltip({ active, payload, label, displayMoney }) {
  if (!active || !payload || payload.length === 0) return null;

  const savedItem = payload.find((item) => item.dataKey === "saved");
  const targetItem = payload.find((item) => item.dataKey === "target");

  return (
    <div className="min-w-[220px] rounded-[18px] border border-white/10 bg-slate-900/95 px-4 py-3 text-slate-100 shadow-[0_18px_44px_rgba(2,6,23,0.5)] backdrop-blur-xl">
      <p className="mb-3 text-base font-semibold text-white">{label}</p>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4 rounded-xl bg-white/5 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
            <span className="text-sm text-slate-300">Odłożone</span>
          </div>
          <span className="text-sm font-semibold text-white">{displayMoney(savedItem?.value || 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-xl bg-white/5 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
            <span className="text-sm text-slate-300">Cel</span>
          </div>
          <span className="text-sm font-semibold text-white">{displayMoney(targetItem?.value || 0)}</span>
        </div>
      </div>
    </div>
  );
}

function SingleBarTooltip({ active, payload, label, displayMoney, labelName = "Wartość" }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];

  return (
    <div className="min-w-[220px] rounded-[18px] border border-white/10 bg-slate-900/95 px-4 py-3 text-slate-100 shadow-[0_18px_44px_rgba(2,6,23,0.5)] backdrop-blur-xl">
      <p className="mb-3 text-base font-semibold text-white">{label}</p>
      <div className="rounded-xl bg-white/5 px-3 py-2">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item?.fill || item?.color || "#22d3ee" }} />
            <span className="text-sm text-slate-300">{labelName}</span>
          </div>
          <span className="text-sm font-semibold text-white">{displayMoney(item?.value || 0)}</span>
        </div>
      </div>
    </div>
  );
}

function IncomeVsSavingsTooltip({ active, payload, label, displayMoney }) {
  if (!active || !payload || payload.length === 0) return null;

  const incomeItem = payload.find((item) => item.dataKey === "income");
  const savedItem = payload.find((item) => item.dataKey === "saved");

  return (
    <div className="min-w-[220px] rounded-[18px] border border-white/10 bg-slate-900/95 px-4 py-3 text-slate-100 shadow-[0_18px_44px_rgba(2,6,23,0.5)] backdrop-blur-xl">
      <p className="mb-3 text-base font-semibold text-white">{label}</p>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4 rounded-xl bg-white/5 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
            <span className="text-sm text-slate-300">Zarobki</span>
          </div>
          <span className="text-sm font-semibold text-white">{displayMoney(incomeItem?.value || 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-xl bg-white/5 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
            <span className="text-sm text-slate-300">Odłożone</span>
          </div>
          <span className="text-sm font-semibold text-white">{displayMoney(savedItem?.value || 0)}</span>
        </div>
      </div>
    </div>
  );
}

function AnimatedNumber({ value, formatter = null }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    let frameId;
    let start;
    const duration = 650;

    const tick = (timestamp) => {
      if (!start) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(target * eased);
      if (progress < 1) frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [value]);

  return <>{formatter ? formatter(displayValue) : Math.round(displayValue)}</>;
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="relative flex min-h-[220px] flex-col items-center justify-center overflow-hidden rounded-[28px] border border-dashed border-white/10 bg-slate-950/25 px-6 text-center">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.10),_transparent_45%)]" />
      <div className="relative rounded-[20px] border border-cyan-400/15 bg-cyan-400/10 p-3 shadow-[0_0_24px_rgba(34,211,238,0.12)]">
        <Icon className="h-6 w-6 text-cyan-300" />
      </div>
      <h3 className="relative mt-4 text-lg font-semibold text-white">{title}</h3>
      <p className="relative mt-2 max-w-md text-sm leading-6 text-slate-400">{description}</p>
    </div>
  );
}

function getIncomeAllocationStatus(item) {
  const saved = Number(item.saved) || 0;
  const allocated = (item.allocations || []).reduce((sum, allocation) => sum + (Number(allocation.amount) || 0), 0);
  const free = Math.max(saved - allocated, 0);
  const ratio = saved > 0 ? (allocated / saved) * 100 : 0;

  if (saved <= 0) {
    return {
      label: "Brak oszczędności",
      className: "border-slate-500/20 bg-slate-500/10 text-slate-300",
      ratio: 0,
      free,
      allocated,
    };
  }
  if (free === 0 && allocated > 0) {
    return {
      label: "W pełni rozdysponowane",
      className: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
      ratio,
      free,
      allocated,
    };
  }
  if (allocated > 0) {
    return {
      label: "Częściowo rozdysponowane",
      className: "border-cyan-400/20 bg-cyan-400/10 text-cyan-300",
      ratio,
      free,
      allocated,
    };
  }
  return {
    label: "Nierozdysponowane",
    className: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    ratio,
    free,
    allocated,
  };
}

function SectionHeader({ eyebrow, title, description, action = null }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow ? <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300/80">{eyebrow}</p> : null}
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">{title}</h2>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

function StatCard({ label, value, icon: Icon, accent = "cyan", valueFormatter = null }) {
  const accentMap = {
    cyan: {
      glow: "shadow-[0_0_24px_rgba(34,211,238,0.14)]",
      text: "text-cyan-300",
      bg: "from-cyan-400/18 via-sky-400/10 to-transparent",
    },
    violet: {
      glow: "shadow-[0_0_24px_rgba(168,85,247,0.14)]",
      text: "text-violet-300",
      bg: "from-violet-400/18 via-fuchsia-400/10 to-transparent",
    },
    emerald: {
      glow: "shadow-[0_0_24px_rgba(16,185,129,0.14)]",
      text: "text-emerald-300",
      bg: "from-emerald-400/18 via-teal-400/10 to-transparent",
    },
    amber: {
      glow: "shadow-[0_0_24px_rgba(245,158,11,0.14)]",
      text: "text-amber-300",
      bg: "from-amber-300/18 via-orange-400/10 to-transparent",
    },
  };

  const currentAccent = accentMap[accent] || accentMap.cyan;

  return (
    <Card className="group relative overflow-hidden rounded-[28px] border border-white/10 bg-slate-900/55 shadow-[0_10px_40px_rgba(2,6,23,0.35)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/15">
      <div className={`absolute inset-0 bg-gradient-to-br ${currentAccent.bg}`} />
      <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />
      <CardContent className="relative p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.26em] text-slate-400">{label}</p>
            <p className="mt-4 text-3xl font-semibold tracking-tight text-white">
              {typeof value === "number" ? <AnimatedNumber value={value} formatter={valueFormatter || formatCompactNumber} /> : value}
            </p>
          </div>
          {Icon ? (
            <div className={`rounded-2xl border border-white/10 bg-white/5 p-2.5 backdrop-blur-md ${currentAccent.glow}`}>
              <Icon className={`h-5 w-5 ${currentAccent.text}`} />
            </div>
                          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function ConfirmDialog({ open, title, description, confirmLabel = "Potwierdź", cancelLabel = "Anuluj", onConfirm, onCancel }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[28px] border border-white/10 bg-slate-900/95 p-6 shadow-[0_20px_60px_rgba(2,6,23,0.55)]">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-2.5">
            <AlertTriangle className="h-5 w-5 text-amber-300" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">{description}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel} className="rounded-2xl border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white">
            {cancelLabel}
          </Button>
          <Button onClick={onConfirm} className="rounded-2xl border border-rose-400/20 bg-rose-400/10 text-rose-200 hover:bg-rose-400/20 hover:text-white">
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ToastViewport({ toasts, onRemove }) {
  return (
    <div className="fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-3">
      {toasts.map((toast) => {
        const Icon = toast.type === "success" ? CheckCircle2 : Info;
        const iconColor = toast.type === "success" ? "text-emerald-300" : "text-cyan-300";
        return (
          <div
            key={toast.id}
            className="rounded-[24px] border border-white/10 bg-slate-900/90 p-4 shadow-[0_20px_40px_rgba(2,6,23,0.45)] backdrop-blur-xl"
          >
            <div className="flex items-start gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-2">
                <Icon className={`h-5 w-5 ${iconColor}`} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-white">{toast.title}</p>
                {toast.description ? <p className="mt-1 text-sm text-slate-300">{toast.description}</p> : null}
              </div>
              <button onClick={() => onRemove(toast.id)} className="text-slate-500 hover:text-white" aria-label="Zamknij toast">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ProgressRing({ value }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safeValue / 100) * circumference;

  return (
    <div className="relative flex h-24 w-24 items-center justify-center">
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="url(#goalRingGradient)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 300ms ease" }}
        />
        <defs>
          <linearGradient id="goalRingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="55%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-semibold text-white">{safeValue.toFixed(0)}%</span>
        <span className="text-[10px] uppercase tracking-[0.18em] text-white/70">postęp</span>
      </div>
    </div>
  );
}

function GoalCard({ goal, onAddMoney, onUpdateGoal, onRequestDeleteGoal, onRequestDeleteContribution, viewMode = "expanded", displayMoney }) {
  const [amount, setAmount] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [editValues, setEditValues] = useState({
    name: goal.name,
    target: String(goal.target),
    monthlyContribution: String(goal.monthlyContribution),
  });

  useEffect(() => {
    setEditValues({
      name: goal.name,
      target: String(goal.target),
      monthlyContribution: String(goal.monthlyContribution),
    });
  }, [goal]);

  const progress = getProgress(goal.current, goal.target);
  const monthsLeft = getMonthsLeft(goal.current, goal.target, goal.monthlyContribution);
  const remaining = Math.max(goal.target - goal.current, 0);
  const status = getGoalStatus(goal);
  const estimatedCompletion = getEstimatedCompletionLabel(goal);
  const suggestedMonthly = getRequiredMonthlyToFinish(goal);

  const handleSave = () => {
    const validationError = validateGoalEditValues(editValues);
    if (validationError) return;

    onUpdateGoal(goal.id, {
      name: editValues.name.trim(),
      target: Number(editValues.target) || 0,
      monthlyContribution: Number(editValues.monthlyContribution) || 0,
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditValues({
      name: goal.name,
      target: String(goal.target),
      monthlyContribution: String(goal.monthlyContribution),
    });
    setIsEditing(false);
  };

  return (
    <Card className="group relative overflow-hidden rounded-[30px] border border-white/10 bg-slate-900/55 text-white shadow-[0_10px_40px_rgba(2,6,23,0.38)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/15">
      <CardHeader className="relative pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            {isEditing ? (
              <div className="space-y-3">
                <Input
                  value={editValues.name}
                  onChange={(e) => setEditValues((prev) => ({ ...prev, name: e.target.value }))}
                  className="rounded-2xl border-white/10 bg-slate-950/55 text-white placeholder:text-slate-500"
                />
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  <Input
                    type="number"
                    value={editValues.target}
                    onChange={(e) => setEditValues((prev) => ({ ...prev, target: e.target.value }))}
                    className="rounded-2xl border-white/10 bg-slate-950/55 text-white placeholder:text-slate-500"
                    placeholder="Cel"
                  />
                  <Input
                    type="number"
                    value={editValues.monthlyContribution}
                    onChange={(e) => setEditValues((prev) => ({ ...prev, monthlyContribution: e.target.value }))}
                    className="rounded-2xl border-white/10 bg-slate-950/55 text-white placeholder:text-slate-500"
                    placeholder="Miesięczna wpłata"
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="flex items-center gap-2 text-xl font-semibold tracking-tight text-white">
                    <Target className="h-5 w-5 text-cyan-300" />
                    {goal.name}
                  </CardTitle>
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-wide ${status.className}`}>
                    {status.label}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-400">Cel: {displayMoney(goal.target)}</p>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <button onClick={handleSave} className="text-slate-400 transition hover:text-emerald-400" aria-label="Zapisz cel">
                  <Save className="h-5 w-5" />
                </button>
                <button onClick={handleCancel} className="text-slate-400 transition hover:text-amber-300" aria-label="Anuluj edycję">
                  <X className="h-5 w-5" />
                </button>
              </>
            ) : (
              <button onClick={() => setIsEditing(true)} className="text-slate-500 transition hover:text-cyan-300" aria-label="Edytuj cel">
                <Pencil className="h-5 w-5" />
              </button>
            )}
            <button onClick={() => onRequestDeleteGoal(goal)} className="text-slate-500 transition hover:text-rose-400" aria-label="Usuń cel">
              <Trash2 className="h-5 w-5" />
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className={`relative overflow-hidden rounded-[26px] bg-gradient-to-r p-5 text-white shadow-[0_12px_30px_rgba(34,211,238,0.16)] ${goal.color}`}>
          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.18),transparent_38%)]" />
          <div className="relative flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.18em] text-white/80">Odłożono</p>
              <p className="mt-2 text-3xl font-bold"><AnimatedNumber value={goal.current} formatter={displayMoney} /></p>
              <p className="mt-2 text-sm text-white/75">Pozostało: {displayMoney(remaining)}</p>
            </div>
            <ProgressRing value={progress} />
          </div>
        </div>

        <div className={`grid gap-3 ${viewMode === "compact" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 xl:grid-cols-4"}`}>
          <div className="rounded-[22px] border border-white/10 bg-slate-950/50 p-4 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <p className="text-sm text-slate-400">Miesięczna wpłata</p>
            <p className="mt-1 text-lg font-semibold text-white">{displayMoney(goal.monthlyContribution)}</p>
          </div>
          <div className="rounded-[22px] border border-white/10 bg-slate-950/50 p-4 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <p className="text-sm text-slate-400">Szacowany czas</p>
            <p className="mt-1 text-lg font-semibold text-white">
              {monthsLeft === null ? "Dodaj kwotę" : monthsLeft === 0 ? "Cel osiągnięty" : `${monthsLeft} mies.`}
            </p>
          </div>
          <div className="rounded-[22px] border border-white/10 bg-slate-950/50 p-4 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <p className="text-sm text-slate-400">Prognoza ukończenia</p>
            <p className="mt-1 text-lg font-semibold text-white">{estimatedCompletion}</p>
          </div>
          <div className="rounded-[22px] border border-white/10 bg-slate-950/50 p-4 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <p className="text-sm text-slate-400">Sugestia / 6 mies.</p>
            <p className="mt-1 text-lg font-semibold text-white">{displayMoney(suggestedMonthly)}</p>
          </div>
        </div>

        <div className="flex gap-2">
          <Input
            type="number"
            placeholder="Dodaj wpłatę"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-2xl border-white/10 bg-slate-950/55 text-white placeholder:text-slate-500 backdrop-blur-sm"
          />
          <Button
            className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-cyan-400/20 hover:text-white hover:shadow-[0_0_24px_rgba(34,211,238,0.18)]"
            onClick={() => {
              const numeric = Number(amount);
              if (!numeric || numeric <= 0) return;
              onAddMoney(goal.id, numeric);
              setAmount("");
              setShowHistory(true);
            }}
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Dodaj
          </Button>
          <Button
            variant="outline"
            className="rounded-2xl border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white"
            onClick={() => setShowHistory((prev) => !prev)}
          >
            <History className="mr-2 h-4 w-4" />
            {showHistory ? "Ukryj historię" : "Pokaż historię"}
          </Button>
        </div>

        {showHistory ? (
          <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/35 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-white">Historia wpłat</p>
              <p className="text-xs text-slate-400">Najnowsze na górze</p>
            </div>
            {goal.contributions.length === 0 ? (
              <p className="text-sm text-slate-400">Brak wpłat dla tego celu.</p>
            ) : (
              [...goal.contributions]
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map((item) => {
                  const sourceBadge =
                    item.sourceType === "income_allocation"
                      ? {
                          label: item.sourceLabel ? `z miesiąca: ${item.sourceLabel}` : "z alokacji",
                          className: "border-cyan-400/20 bg-cyan-400/10 text-cyan-300",
                        }
                      : {
                          label: "manualna",
                          className: "border-violet-400/20 bg-violet-400/10 text-violet-300",
                        };

                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/55 px-4 py-3 transition-colors hover:border-white/15"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-white">{displayMoney(item.amount)}</p>
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-medium tracking-wide ${sourceBadge.className}`}>
                            {sourceBadge.label}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-400">{formatDate(item.date)}</p>
                      </div>
                      <button
                        onClick={() => onRequestDeleteContribution(goal, item)}
                        className="text-slate-500 transition hover:text-rose-400"
                        aria-label="Usuń wpłatę"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  );
                })
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function CryptoRowEditor({ item, onSave, onCancel }) {
  const [form, setForm] = useState({
    symbol: item.symbol,
    amount: String(item.amount),
  });

  return (
    <div className="space-y-3 rounded-2xl border border-cyan-400/15 bg-slate-950/45 px-4 py-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <select
          value={form.symbol}
          onChange={(e) => setForm((prev) => ({ ...prev, symbol: e.target.value }))}
          className="h-10 rounded-2xl border border-white/10 bg-slate-950/55 px-3 text-white outline-none"
        >
          {STABLECOIN_OPTIONS.map((coin) => (
            <option key={coin} value={coin} className="bg-slate-950 text-white">
              {coin}
            </option>
          ))}
        </select>
        <Input
          type="number"
          value={form.amount}
          onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
          placeholder="Ilość"
          className="rounded-2xl border-white/10 bg-slate-950/55 text-white"
        />
      </div>
      <div className="rounded-2xl border border-white/10 bg-slate-950/35 px-3 py-2 text-xs text-slate-300">
        Stablecoin liczony jest 1:1 do USD.
      </div>
      <div className="flex gap-2">
        <Button
          className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20 hover:text-white"
          onClick={() =>
            onSave(item.id, {
              symbol: form.symbol || "USDT",
              amount: Number(form.amount) || 0,
              currency: "USD",
            })
          }
        >
          <Save className="mr-2 h-4 w-4" />
          Zapisz
        </Button>
        <Button variant="outline" className="rounded-2xl border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white" onClick={onCancel}>
          <X className="mr-2 h-4 w-4" />
          Anuluj
        </Button>
      </div>
    </div>
  );
}

function IncomeRowEditor({ item, onSave, onCancel, income, setIncomeError }) {
  const parsed = parseMonthLabel(item.month);
  const initialMonthName = MONTH_OPTIONS[parsed.month] ?? "Styczeń";
  const initialYear = parsed.valid ? String(parsed.year) : "2026";
  const [form, setForm] = useState({
    monthName: initialMonthName,
    year: initialYear,
    amount: String(item.amount),
    saved: String(item.saved || 0),
  });

  const handleSubmit = () => {
    const month = `${form.monthName} ${form.year}`;
    const duplicate = income.some(
      (entry) => entry.id !== item.id && normalizeMonthLabel(entry.month) === normalizeMonthLabel(month)
    );

    if (duplicate) {
      setIncomeError(`Miesiąc ${month} już istnieje.`);
      return;
    }

    const validationError = validateIncomeValues(form.amount, form.saved);
    if (validationError) {
      setIncomeError(validationError);
      return;
    }

    setIncomeError("");
    onSave(item.id, {
      month,
      amount: Number(form.amount) || 0,
      saved: Number(form.saved) || 0,
    });
  };

  return (
    <div className="space-y-3 rounded-2xl border border-cyan-400/15 bg-slate-950/45 px-4 py-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <select
          value={form.monthName}
          onChange={(e) => setForm((prev) => ({ ...prev, monthName: e.target.value }))}
          className="h-10 rounded-2xl border border-white/10 bg-slate-950/55 px-3 text-white outline-none"
        >
          {MONTH_OPTIONS.map((month) => (
            <option key={month} value={month} className="bg-slate-950 text-white">
              {month}
            </option>
          ))}
        </select>
        <select
          value={form.year}
          onChange={(e) => setForm((prev) => ({ ...prev, year: e.target.value }))}
          className="h-10 rounded-2xl border border-white/10 bg-slate-950/55 px-3 text-white outline-none"
        >
          {YEAR_OPTIONS.map((year) => (
            <option key={year} value={String(year)} className="bg-slate-950 text-white">
              {year}
            </option>
          ))}
        </select>
        <Input
          type="number"
          value={form.amount}
          onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
          placeholder="Zarobki"
          className="rounded-2xl border-white/10 bg-slate-950/55 text-white"
        />
        <Input
          type="number"
          value={form.saved}
          onChange={(e) => setForm((prev) => ({ ...prev, saved: e.target.value }))}
          placeholder="Odłożone"
          className="rounded-2xl border-white/10 bg-slate-950/55 text-white"
        />
      </div>
      <div className="flex gap-2">
        <Button
          className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20 hover:text-white"
          onClick={handleSubmit}
        >
          <Save className="mr-2 h-4 w-4" />
          Zapisz
        </Button>
        <Button variant="outline" className="rounded-2xl border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white" onClick={onCancel}>
          <X className="mr-2 h-4 w-4" />
          Anuluj
        </Button>
      </div>
    </div>
  );
}

export default function SavingsTrackerApp() {
  const fileInputRef = useRef(null);
  const [goals, setGoals] = useState(initialGoals);
  const [income, setIncome] = useState(initialIncome);
  const [crypto, setCrypto] = useState(initialCrypto);
  const [isLoadedFromStorage, setIsLoadedFromStorage] = useState(false);
  const [incomeError, setIncomeError] = useState("");
  const [goalFormError, setGoalFormError] = useState("");
  const [cryptoError, setCryptoError] = useState("");
  const [editingIncomeId, setEditingIncomeId] = useState(null);
  const [expandedAllocationMonthId, setExpandedAllocationMonthId] = useState(null);
  const [editingCryptoId, setEditingCryptoId] = useState(null);
  const [newGoal, setNewGoal] = useState({
    name: "",
    target: "",
    current: "",
    monthlyContribution: "",
  });
  const [newIncome, setNewIncome] = useState({
    monthName: "Styczeń",
    year: "2026",
    amount: "",
    saved: "",
  });
  const [newCrypto, setNewCrypto] = useState({
    symbol: "USDT",
    amount: "",
    currency: "USD",
  });
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: "",
    description: "",
    confirmLabel: "Potwierdź",
    action: null,
  });
  const [toasts, setToasts] = useState([]);
  const [viewMode, setViewMode] = useState("expanded");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [displayCurrency, setDisplayCurrency] = useState("PLN");
  const [showControlsPanel, setShowControlsPanel] = useState(false);
  const [usdRate, setUsdRate] = useState(null);
  const [usdRateDate, setUsdRateDate] = useState("");
  const [usdRateLoading, setUsdRateLoading] = useState(false);
  const controlsPanelRef = useRef(null);
  const controlsButtonRef = useRef(null);
  const [controlsPanelPosition, setControlsPanelPosition] = useState({ top: 0, left: 0, width: 320 });

  const splitIncomeAllocationsEvenly = (incomeId) => {
    const activeGoals = goals.filter((goal) => getProgress(goal.current, goal.target) < 100);
    if (activeGoals.length === 0) return;

    setIncome((prev) =>
      prev.map((month) => {
        if (month.id !== incomeId) return month;
        const saved = Number(month.saved) || 0;
        if (saved <= 0) return { ...month, allocations: [] };

        const base = Math.floor((saved / activeGoals.length) * 100) / 100;
        const remainder = Math.round((saved - base * activeGoals.length) * 100) / 100;

        const allocations = activeGoals.map((goal, index) => {
          const extra = remainder > 0 ? (index === 0 ? remainder : 0) : 0;
          return {
            goalId: goal.id,
            amount: Math.round((base + extra) * 100) / 100,
          };
        }).filter((item) => item.amount > 0);

        return { ...month, allocations };
      })
    );
    showToast("Rozdzielono oszczędności", "Kwota została rozdzielona równo między aktywne cele.", "success");
  };

  const clearIncomeAllocations = (incomeId) => {
    setIncome((prev) => prev.map((month) => (month.id !== incomeId ? month : { ...month, allocations: [] })));
    showToast("Wyczyszczono alokację", "Usunięto przypisanie oszczędności do celów dla wybranego miesiąca.", "success");
  };

  useEffect(() => {
    try {
      const storedGoals = window.localStorage.getItem(GOALS_STORAGE_KEY);
      const storedIncome = window.localStorage.getItem(INCOME_STORAGE_KEY);
      const storedCrypto = window.localStorage.getItem(CRYPTO_STORAGE_KEY);

      if (storedGoals) {
        const parsedGoals = JSON.parse(storedGoals);
        setGoals(normalizeGoals(parsedGoals));
      }

      if (storedIncome) {
        const parsedIncome = JSON.parse(storedIncome);
        if (Array.isArray(parsedIncome)) {
          setIncome(sortIncomeChronologically(normalizeIncome(parsedIncome)));
        }
      }

      if (storedCrypto) {
        const parsedCrypto = JSON.parse(storedCrypto);
        if (Array.isArray(parsedCrypto)) {
          setCrypto(
            parsedCrypto.map((item, index) => ({
              id: item.id ?? Date.now() + index,
              symbol: String(item.symbol || "USDT").toUpperCase(),
              amount: Number(item.amount) || 0,
              currency: item.currency === "PLN" ? "PLN" : "USD",
            }))
          );
        }
      }
    } catch (error) {
      console.error("Błąd odczytu localStorage:", error);
    } finally {
      setIsLoadedFromStorage(true);
    }
  }, []);

  useEffect(() => {
    const updateControlsPanelPosition = () => {
      if (!controlsButtonRef.current) return;
      const rect = controlsButtonRef.current.getBoundingClientRect();
      setControlsPanelPosition({
        top: rect.bottom + 10,
        left: rect.right - 320,
        width: 320,
      });
    };

    const handleClickOutside = (event) => {
      if (!showControlsPanel) return;
      const clickedInsidePanel = controlsPanelRef.current?.contains(event.target);
      const clickedButton = controlsButtonRef.current?.contains(event.target);
      if (!clickedInsidePanel && !clickedButton) {
        setShowControlsPanel(false);
      }
    };

    if (showControlsPanel) {
      updateControlsPanelPosition();
      window.addEventListener("resize", updateControlsPanelPosition);
      window.addEventListener("scroll", updateControlsPanelPosition, true);
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("resize", updateControlsPanelPosition);
      window.removeEventListener("scroll", updateControlsPanelPosition, true);
    };
  }, [showControlsPanel]);

  useEffect(() => {
    document.title = "Tracker oszczędzania";

    let metaTheme = document.querySelector('meta[name="theme-color"]');
    if (!metaTheme) {
      metaTheme = document.createElement("meta");
      metaTheme.setAttribute("name", "theme-color");
      document.head.appendChild(metaTheme);
    }
    metaTheme.setAttribute("content", "#020617");
  }, []);

  useEffect(() => {
    let isMounted = true;

    const fetchUsdRate = async () => {
      setUsdRateLoading(true);
      try {
        const response = await fetch("https://api.nbp.pl/api/exchangerates/rates/a/usd/?format=json");
        if (!response.ok) throw new Error("Nie udało się pobrać kursu USD");
        const data = await response.json();
        const rate = data?.rates?.[0]?.mid;
        const date = data?.rates?.[0]?.effectiveDate;
        if (isMounted) {
          setUsdRate(typeof rate === "number" ? rate : null);
          setUsdRateDate(date || "");
        }
      } catch (error) {
        console.error("Błąd pobierania kursu USD:", error);
        if (isMounted) {
          setUsdRate(null);
          setUsdRateDate("");
        }
      } finally {
        if (isMounted) setUsdRateLoading(false);
      }
    };

    fetchUsdRate();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoadedFromStorage) return;
    setGoals((prev) => rebuildGoalsWithIncomeAllocations(prev, income));
  }, [income, isLoadedFromStorage]);

  useEffect(() => {
    if (!isLoadedFromStorage) return;
    try {
      window.localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(goals));
    } catch (error) {
      console.error("Błąd zapisu celów do localStorage:", error);
    }
  }, [goals, isLoadedFromStorage]);

  useEffect(() => {
    if (!isLoadedFromStorage) return;
    try {
      window.localStorage.setItem(INCOME_STORAGE_KEY, JSON.stringify(income));
    } catch (error) {
      console.error("Błąd zapisu zarobków do localStorage:", error);
    }
  }, [income, isLoadedFromStorage]);

  useEffect(() => {
    if (!isLoadedFromStorage) return;
    try {
      window.localStorage.setItem(CRYPTO_STORAGE_KEY, JSON.stringify(crypto));
    } catch (error) {
      console.error("Błąd zapisu crypto do localStorage:", error);
    }
  }, [crypto, isLoadedFromStorage]);

  const showToast = (title, description = "", type = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, title, description, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 2600);
  };

  const openConfirm = ({ title, description, confirmLabel = "Potwierdź", action }) => {
    setConfirmState({ open: true, title, description, confirmLabel, action });
  };

  const closeConfirm = () => {
    setConfirmState({ open: false, title: "", description: "", confirmLabel: "Potwierdź", action: null });
  };

  const displayMoney = (value) => formatDisplayCurrency(value, displayCurrency, usdRate);

  const totalMonthlyGoalContribution = useMemo(
    () => goals.reduce((sum, goal) => sum + (Number(goal.monthlyContribution) || 0), 0),
    [goals]
  );

  const totals = useMemo(() => {
    const totalSaved = goals.reduce((sum, goal) => sum + goal.current, 0);
    const totalTarget = goals.reduce((sum, goal) => sum + goal.target, 0);
    const overallProgress = totalTarget ? (totalSaved / totalTarget) * 100 : 0;
    return { totalSaved, totalTarget, overallProgress };
  }, [goals]);

  const goalInsights = useMemo(() => {
    const completed = goals.filter((goal) => getProgress(goal.current, goal.target) >= 100).length;
    const activeGoals = goals.filter((goal) => getProgress(goal.current, goal.target) < 100);
    const nearestGoal = [...activeGoals].sort((a, b) => (a.target - a.current) - (b.target - b.current))[0] || null;
    const largestGapGoal = [...activeGoals].sort((a, b) => (b.target - b.current) - (a.target - a.current))[0] || null;
    return { completed, nearestGoal, largestGapGoal };
  }, [goals]);

  const incomeStats = useMemo(() => {
    const totalIncome = income.reduce((sum, item) => sum + item.amount, 0);
    const totalSavedFromIncome = income.reduce((sum, item) => sum + (item.saved || 0), 0);
    const avgIncome = income.length ? totalIncome / income.length : 0;
    const highestIncome = income.length ? Math.max(...income.map((item) => item.amount)) : 0;
    const savingRate = totalIncome > 0 ? (totalSavedFromIncome / totalIncome) * 100 : 0;
    return { totalIncome, totalSavedFromIncome, avgIncome, highestIncome, savingRate };
  }, [income]);

  const cryptoStats = useMemo(() => {
    const totalUSD = crypto.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const totalPLN = totalUSD * (usdRate || 0);
    return {
      totalPLN,
      totalUSD,
      positions: crypto.length,
    };
  }, [crypto, usdRate]);

  const capitalStats = useMemo(() => {
    const totalCapitalPLN = totals.totalSaved + cryptoStats.totalPLN;
    const totalCapitalUSD = usdRate && usdRate > 0 ? totalCapitalPLN / usdRate : 0;
    return {
      goalsPLN: totals.totalSaved,
      cryptoPLN: cryptoStats.totalPLN,
      totalCapitalPLN,
      totalCapitalUSD,
    };
  }, [totals.totalSaved, cryptoStats.totalPLN, usdRate]);

  const comparisonData = goals.map((goal, index) => ({
    name: goal.name,
    saved: goal.current,
    target: goal.target,
    savedColor: goalBarColors[index % goalBarColors.length],
    targetColor: goalBarColors[(index + 2) % goalBarColors.length],
  }));

  const incomeVsSavingsChartData = income.map((item, index) => ({
    month: item.month,
    income: item.amount,
    saved: item.saved || 0,
    incomeColor: incomeBarColors[index % incomeBarColors.length],
    savedColor: goalBarColors[index % goalBarColors.length],
  }));

  const combinedHistory = useMemo(() => {
    const labels = new Set();
    goals.forEach((goal) => {
      (goal.contributions || []).forEach((item) => labels.add(item.date));
    });

    return [...labels]
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
      .map((date) => {
        const row = { month: formatDate(date) };
        goals.forEach((goal) => {
          const sortedContributions = [...(goal.contributions || [])].sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
          );
          let runningTotal = 0;
          sortedContributions.forEach((item) => {
            if (new Date(item.date).getTime() <= new Date(date).getTime()) {
              runningTotal += Number(item.amount) || 0;
            }
          });
          row[goal.name] = runningTotal || null;
        });
        return row;
      });
  }, [goals]);

  const addMoneyToGoal = (goalId, amount) => {
    setGoals((prev) =>
      prev.map((goal) => {
        if (goal.id !== goalId) return goal;
        const contribution = {
          id: Date.now() + Math.random(),
          amount,
          date: new Date().toISOString(),
        };
        const contributions = [...(goal.contributions || []), contribution];
        return {
          ...goal,
          contributions,
          current: calculateCurrentFromContributions({ contributions }),
        };
      })
    );
    showToast("Dodano wpłatę", "Wpłata została zapisana w historii celu.", "success");
  };

  const deleteContribution = (goalId, contributionId) => {
    setGoals((prev) =>
      prev.map((goal) => {
        if (goal.id !== goalId) return goal;
        const contributions = (goal.contributions || []).filter((item) => item.id !== contributionId);
        return {
          ...goal,
          contributions,
          current: calculateCurrentFromContributions({ contributions }),
        };
      })
    );
    showToast("Usunięto wpłatę", "Wpłata została usunięta z historii celu.", "success");
  };

  const updateGoal = (goalId, updates) => {
    const validationError = validateGoalEditValues(updates);
    if (validationError) {
      showToast("Nie zapisano celu", validationError, "info");
      return;
    }

    setGoals((prev) =>
      prev.map((goal) => {
        if (goal.id !== goalId) return goal;
        return { ...goal, ...updates };
      })
    );
    showToast("Zapisano cel", "Zmiany w celu zostały zapisane.", "success");
  };

  const addNewGoal = () => {
    const validationError = validateGoalForm(newGoal);
    if (validationError) {
      setGoalFormError(validationError);
      return;
    }

    setGoalFormError("");

    const gradients = [
      "from-cyan-500 via-sky-500 to-blue-600",
      "from-fuchsia-500 via-violet-500 to-purple-600",
      "from-emerald-500 via-teal-500 to-cyan-600",
      "from-amber-400 via-orange-500 to-rose-500",
    ];

    const initialAmount = Number(newGoal.current) || 0;
    const contributions =
      initialAmount > 0
        ? [
            {
              id: Date.now() + Math.random(),
              amount: initialAmount,
              date: new Date().toISOString(),
            },
          ]
        : [];

    const goal = {
      id: Date.now(),
      name: newGoal.name,
      target: Number(newGoal.target),
      current: initialAmount,
      monthlyContribution: Number(newGoal.monthlyContribution) || 0,
      color: gradients[goals.length % gradients.length],
      contributions,
    };

    setGoals((prev) => [...prev, goal]);
    setNewGoal({ name: "", target: "", current: "", monthlyContribution: "" });
    showToast("Dodano cel", `Cel „${goal.name}” został dodany.`, "success");
  };

  const addIncomeMonth = () => {
    const monthLabel = `${newIncome.monthName} ${newIncome.year}`;
    const amount = Number(newIncome.amount);
    const saved = Number(newIncome.saved) || 0;

    const validationError = validateIncomeValues(amount, saved);
    if (validationError) {
      setIncomeError(validationError);
      return;
    }

    const monthExists = income.some((item) => normalizeMonthLabel(item.month) === normalizeMonthLabel(monthLabel));
    if (monthExists) {
      setIncomeError(`Miesiąc ${monthLabel} już istnieje.`);
      return;
    }

    setIncomeError("");
    setIncome((prev) => sortIncomeChronologically([...prev, { id: Date.now(), month: monthLabel, amount, saved }]));
    setNewIncome({ monthName: "Styczeń", year: "2026", amount: "", saved: "" });
    showToast("Dodano miesiąc", `Dodano wpis dla ${monthLabel}.`, "success");
  };

  const updateIncomeMonth = (incomeId, updates) => {
    setIncome((prev) =>
      sortIncomeChronologically(
        prev.map((item) => {
          if (item.id !== incomeId) return item;
          return { ...item, ...updates, allocations: item.allocations || [] };
        })
      )
    );
    setEditingIncomeId(null);
    showToast("Zapisano miesiąc", "Zmiany w miesięcznym wpisie zostały zapisane.", "success");
  };

  const updateIncomeAllocation = (incomeId, goalId, value) => {
    setIncome((prev) =>
      prev.map((month) => {
        if (month.id !== incomeId) return month;
        const allocations = [...(month.allocations || [])];
        const otherSum = allocations.filter((item) => item.goalId !== goalId).reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
        const safeAmount = Math.max(0, Math.min(Number(value) || 0, Math.max((month.saved || 0) - otherSum, 0)));
        const existingIndex = allocations.findIndex((item) => item.goalId === goalId);

        if (existingIndex >= 0) {
          if (safeAmount === 0) {
            allocations.splice(existingIndex, 1);
          } else {
            allocations[existingIndex] = { ...allocations[existingIndex], amount: safeAmount };
          }
        } else if (safeAmount > 0) {
          allocations.push({ goalId, amount: safeAmount });
        }

        return { ...month, allocations };
      })
    );
  };

  const deleteIncomeMonth = (incomeId) => {
    setIncome((prev) => prev.filter((item) => item.id !== incomeId));
    if (editingIncomeId === incomeId) setEditingIncomeId(null);
    if (expandedAllocationMonthId === incomeId) setExpandedAllocationMonthId(null);
    showToast("Usunięto miesiąc", "Wpis miesięczny został usunięty.", "success");
  };

  const deleteGoal = (goalId) => {
    setGoals((prev) => prev.filter((goal) => goal.id !== goalId));
    showToast("Usunięto cel", "Cel został usunięty z trackera.", "success");
  };

  const addCryptoPosition = () => {
    const validationError = validateCryptoAmount(newCrypto.amount);
    if (validationError) {
      setCryptoError(validationError);
      return;
    }

    setCryptoError("");
    const amount = Number(newCrypto.amount);

    const position = {
      id: Date.now(),
      symbol: newCrypto.symbol || "USDT",
      amount,
      currency: "USD",
    };

    setCrypto((prev) => [...prev, position]);
    setNewCrypto({ symbol: "USDT", amount: "", currency: "USD" });
    showToast("Dodano pozycję crypto", `Dodano ${position.symbol}.`, "success");
  };

  const updateCryptoPosition = (cryptoId, updates) => {
    setCrypto((prev) => prev.map((item) => (item.id !== cryptoId ? item : { ...item, ...updates })));
    setEditingCryptoId(null);
    showToast("Zapisano pozycję crypto", "Zmiany zostały zapisane.", "success");
  };

  const deleteCryptoPosition = (cryptoId) => {
    setCrypto((prev) => prev.filter((item) => item.id !== cryptoId));
    if (editingCryptoId === cryptoId) setEditingCryptoId(null);
    showToast("Usunięto pozycję crypto", "Pozycja została usunięta.", "success");
  };

  const resetAllData = () => {
    setGoals(initialGoals);
    setIncome(initialIncome);
    setCrypto(initialCrypto);
    setIncomeError("");
    setEditingIncomeId(null);
    setEditingCryptoId(null);
    window.localStorage.removeItem(GOALS_STORAGE_KEY);
    window.localStorage.removeItem(INCOME_STORAGE_KEY);
    window.localStorage.removeItem(CRYPTO_STORAGE_KEY);
    showToast("Zresetowano dane", "Wszystkie dane zostały przywrócone do stanu początkowego.", "success");
  };

  const exportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      goals,
      income,
      crypto,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `savings-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.URL.revokeObjectURL(url);
    showToast("Wyeksportowano dane", "Backup JSON został pobrany na komputer.", "success");
  };

  const importData = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const importedGoals = normalizeGoals(parsed.goals ?? []);
      const importedIncome = sortIncomeChronologically(normalizeIncome(parsed.income || []));
      const importedCrypto = Array.isArray(parsed.crypto)
        ? parsed.crypto.map((item, index) => ({
            id: item.id ?? Date.now() + index,
            symbol: String(item.symbol || "USDT").toUpperCase(),
            amount: Number(item.amount) || 0,
            currency: item.currency === "PLN" ? "PLN" : "USD",
          }))
        : [];

      setGoals(importedGoals);
      setIncome(importedIncome);
      setCrypto(importedCrypto);
      setEditingIncomeId(null);
      setIncomeError("");
      showToast("Zaimportowano dane", "Backup JSON został wczytany poprawnie.", "success");
    } catch (error) {
      console.error("Błąd importu danych:", error);
      showToast("Błąd importu", "Nie udało się wczytać pliku JSON.", "info");
    } finally {
      event.target.value = "";
    }
  };

  return (
    <>
      <ToastViewport toasts={toasts} onRemove={(id) => setToasts((prev) => prev.filter((toast) => toast.id !== id))} />
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        onCancel={closeConfirm}
        onConfirm={() => {
          confirmState.action?.();
          closeConfirm();
        }}
      />

      <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.18),_transparent_22%),radial-gradient(circle_at_top_right,_rgba(168,85,247,0.16),_transparent_24%),radial-gradient(circle_at_bottom_left,_rgba(16,185,129,0.08),_transparent_28%),linear-gradient(145deg,_#020617_0%,_#081120_38%,_#0f172a_62%,_#020617_100%)] p-6 font-sans text-white">
        <div className="relative mx-auto max-w-7xl space-y-7 pb-10">
          <div className="absolute inset-x-0 top-0 -z-10 h-48 bg-[radial-gradient(circle,_rgba(34,211,238,0.10),_transparent_62%)] blur-3xl" />

          <section className="relative rounded-[30px] border border-white/10 bg-slate-900/45 px-6 py-5 shadow-[0_18px_50px_rgba(2,6,23,0.42)] backdrop-blur-2xl">
            <div className="pointer-events-none absolute inset-0 rounded-[30px] bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.12),_transparent_28%),radial-gradient(circle_at_top_right,_rgba(168,85,247,0.10),_transparent_24%)]" />
            <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
            <div className="relative flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/8 px-3 py-1 text-[10px] uppercase tracking-[0.24em] text-cyan-300/90">
                  <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.8)]" />
                  Personal finance cockpit
                </div>
                <h1 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-white md:text-4xl">Tracker oszczędzania</h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
                  Prywatny panel do śledzenia celów oszczędnościowych, historii wpłat i miesięcznych zarobków.
                </p>
              </div>

              <div className="relative z-30 flex w-full max-w-[500px] flex-col gap-3 xl:items-end">
                <div className="flex w-full items-start gap-3 xl:justify-end">
                  <div className="rounded-[20px] border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-xl">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">Waluta widoku</p>
                    <div className="mt-2 flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setDisplayCurrency("PLN")}
                        className={`h-9 rounded-xl border-white/10 px-3 ${displayCurrency === "PLN" ? "bg-cyan-400/10 text-cyan-200" : "bg-white/5 text-slate-200"} hover:bg-white/10 hover:text-white`}
                      >
                        PLN
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setDisplayCurrency("USD")}
                        className={`h-9 rounded-xl border-white/10 px-3 ${displayCurrency === "USD" ? "bg-cyan-400/10 text-cyan-200" : "bg-white/5 text-slate-200"} hover:bg-white/10 hover:text-white`}
                      >
                        <DollarSign className="mr-1.5 h-4 w-4" />
                        USD
                      </Button>
                    </div>
                  </div>

                  <div className="rounded-[20px] border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-xl">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">Kurs USD</p>
                    <div className="mt-2 text-sm font-medium text-white">
                      {usdRateLoading ? (
                        <span>Pobieranie…</span>
                      ) : usdRate ? (
                        <span>1 USD = {formatExchangeRate(usdRate)} PLN</span>
                      ) : (
                        <span>Brak kursu</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{usdRateDate || "NBP"}</p>
                  </div>

                  <div className="relative">
                    <Button
                      ref={controlsButtonRef}
                      type="button"
                      variant="outline"
                      onClick={() => setShowControlsPanel((prev) => !prev)}
                      className="h-[62px] rounded-[20px] border-white/10 bg-white/5 px-4 text-slate-200 hover:bg-white/10 hover:text-white"
                      aria-label="Otwórz ustawienia"
                    >
                      <Menu className="h-5 w-5" />
                    </Button>

                    {showControlsPanel && typeof document !== "undefined"
                      ? createPortal(
                          <div
                            ref={controlsPanelRef}
                            className="fixed z-[9999] animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 rounded-[24px] border border-white/10 bg-slate-900/95 p-4 shadow-[0_24px_60px_rgba(2,6,23,0.65)] backdrop-blur-2xl duration-200"
                            style={{
                              top: controlsPanelPosition.top,
                              left: controlsPanelPosition.left,
                              width: controlsPanelPosition.width,
                            }}
                          >
                            <p className="text-sm leading-6 text-slate-300">
                              Eksportuj backup JSON, zaimportuj dane z pliku albo przełącz układ dashboardu.
                            </p>
                            <div className="mt-4 flex flex-col gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setViewMode("compact");
                                  setShowControlsPanel(false);
                                }}
                                className={`justify-start rounded-2xl border-white/10 ${viewMode === "compact" ? "bg-cyan-400/10 text-cyan-200" : "bg-white/5 text-slate-200"} hover:bg-white/10 hover:text-white`}
                              >
                                <Rows3 className="mr-2 h-4 w-4" />
                                Compact
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setViewMode("expanded");
                                  setShowControlsPanel(false);
                                }}
                                className={`justify-start rounded-2xl border-white/10 ${viewMode === "expanded" ? "bg-cyan-400/10 text-cyan-200" : "bg-white/5 text-slate-200"} hover:bg-white/10 hover:text-white`}
                              >
                                <LayoutGrid className="mr-2 h-4 w-4" />
                                Expanded
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  exportData();
                                  setShowControlsPanel(false);
                                }}
                                className="justify-start rounded-2xl border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white"
                              >
                                <Download className="mr-2 h-4 w-4" />
                                Eksport
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  fileInputRef.current?.click();
                                  setShowControlsPanel(false);
                                }}
                                className="justify-start rounded-2xl border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white"
                              >
                                <Upload className="mr-2 h-4 w-4" />
                                Import
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setShowControlsPanel(false);
                                  openConfirm({
                                    title: "Zresetować wszystkie dane?",
                                    description: "Ta operacja usunie cele, historię wpłat i miesięczne wpisy. Tego nie da się cofnąć bez backupu.",
                                    confirmLabel: "Resetuj",
                                    action: resetAllData,
                                  });
                                }}
                                className="justify-start rounded-2xl border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white"
                              >
                                Reset danych
                              </Button>
                            </div>
                            <input ref={fileInputRef} type="file" accept="application/json" className="hidden" onChange={importData} />
                          </div>,
                          document.body
                        )
                      : null}
                  </div>
                </div>

                <div className="w-full rounded-[22px] border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-slate-400">Łącznie odłożone</p>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-3xl font-semibold tracking-tight text-white"><AnimatedNumber value={totals.totalSaved} formatter={displayMoney} /></p>
                      <p className="mt-1 text-sm text-slate-400">Suma wszystkich aktywnych celów</p>
                    </div>
                    <div className="rounded-2xl border border-cyan-400/15 bg-cyan-400/10 p-3">
                      <Wallet className="h-6 w-6 text-cyan-300" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <div className="sticky top-3 z-20 -mt-1 rounded-[24px] border border-white/10 bg-slate-900/55 px-4 py-3 shadow-[0_10px_24px_rgba(2,6,23,0.22)] backdrop-blur-xl">
              <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <TabsList className="grid w-full max-w-4xl grid-cols-4 gap-4 bg-transparent p-0 shadow-none">
                  <TabsTrigger value="dashboard" className="relative flex h-11 w-full items-center justify-center rounded-2xl border-0 bg-transparent px-4 text-center text-sm font-semibold tracking-wide text-slate-400 transition-all duration-200 hover:bg-white/[0.03] hover:text-white data-[state=active]:bg-white/[0.035] data-[state=active]:text-cyan-200 data-[state=active]:shadow-none data-[state=active]:border-0 focus-visible:ring-0 focus-visible:ring-offset-0 after:absolute after:bottom-0 after:left-1/2 after:h-[2px] after:w-0 after:-translate-x-1/2 after:rounded-full after:bg-cyan-300 after:shadow-[0_0_12px_rgba(34,211,238,0.75)] after:transition-all after:duration-200 data-[state=active]:after:w-[70%]">
                    Dashboard
                  </TabsTrigger>
                  <TabsTrigger value="analytics" className="relative flex h-11 w-full items-center justify-center rounded-2xl border-0 bg-transparent px-4 text-center text-sm font-semibold tracking-wide text-slate-400 transition-all duration-200 hover:bg-white/[0.03] hover:text-white data-[state=active]:bg-white/[0.035] data-[state=active]:text-cyan-200 data-[state=active]:shadow-none data-[state=active]:border-0 focus-visible:ring-0 focus-visible:ring-offset-0 after:absolute after:bottom-0 after:left-1/2 after:h-[2px] after:w-0 after:-translate-x-1/2 after:rounded-full after:bg-cyan-300 after:shadow-[0_0_12px_rgba(34,211,238,0.75)] after:transition-all after:duration-200 data-[state=active]:after:w-[70%]">
                    Analiza
                  </TabsTrigger>
                  <TabsTrigger value="income" className="relative flex h-11 w-full items-center justify-center rounded-2xl border-0 bg-transparent px-4 text-center text-sm font-semibold tracking-wide text-slate-400 transition-all duration-200 hover:bg-white/[0.03] hover:text-white data-[state=active]:bg-white/[0.035] data-[state=active]:text-cyan-200 data-[state=active]:shadow-none data-[state=active]:border-0 focus-visible:ring-0 focus-visible:ring-offset-0 after:absolute after:bottom-0 after:left-1/2 after:h-[2px] after:w-0 after:-translate-x-1/2 after:rounded-full after:bg-cyan-300 after:shadow-[0_0_12px_rgba(34,211,238,0.75)] after:transition-all after:duration-200 data-[state=active]:after:w-[70%]">
                    Zarobki
                  </TabsTrigger>
                  <TabsTrigger value="crypto" className="relative flex h-11 w-full items-center justify-center rounded-2xl border-0 bg-transparent px-4 text-center text-sm font-semibold tracking-wide text-slate-400 transition-all duration-200 hover:bg-white/[0.03] hover:text-white data-[state=active]:bg-white/[0.035] data-[state=active]:text-cyan-200 data-[state=active]:shadow-none data-[state=active]:border-0 focus-visible:ring-0 focus-visible:ring-offset-0 after:absolute after:bottom-0 after:left-1/2 after:h-[2px] after:w-0 after:-translate-x-1/2 after:rounded-full after:bg-cyan-300 after:shadow-[0_0_12px_rgba(34,211,238,0.75)] after:transition-all after:duration-200 data-[state=active]:after:w-[70%]">
                    Crypto
                  </TabsTrigger>
                </TabsList>

                <div className="flex justify-end xl:min-w-[220px]">
                  <Button
                    type="button"
                    onClick={() => setActiveTab("add-goal")}
                    className={`group inline-flex h-11 items-center justify-center rounded-2xl border px-5 text-sm font-semibold tracking-wide transition-all duration-200 hover:-translate-y-0.5 ${
                      activeTab === "add-goal"
                        ? "border-cyan-300/35 bg-cyan-400/18 text-white shadow-[0_0_30px_rgba(34,211,238,0.2)]"
                        : "border-cyan-400/20 bg-gradient-to-r from-cyan-400/14 via-sky-400/10 to-violet-400/14 text-cyan-100 shadow-[0_0_24px_rgba(34,211,238,0.14)] hover:border-cyan-300/30 hover:bg-cyan-400/20 hover:text-white hover:shadow-[0_0_30px_rgba(34,211,238,0.2)]"
                    }`}
                  >
                    <PlusCircle className="mr-2 h-4 w-4 transition-transform duration-200 group-hover:rotate-90" />
                    Dodaj cel
                  </Button>
                </div>
              </div>
            </div>

            {activeTab === "dashboard" ? (
              <>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                  <StatCard label="Łączny kapitał" value={capitalStats.totalCapitalPLN} valueFormatter={displayMoney} icon={Wallet} accent="cyan" />
                  <StatCard label="Kapitał celów" value={capitalStats.goalsPLN} valueFormatter={displayMoney} icon={Target} accent="violet" />
                  <StatCard label="Kapitał crypto" value={capitalStats.cryptoPLN} valueFormatter={displayMoney} icon={DollarSign} accent="emerald" />
                  <StatCard label="Całość w USD" value={capitalStats.totalCapitalPLN} valueFormatter={(v) => formatDisplayCurrency(v, "USD", usdRate)} icon={BadgePercent} accent="amber" />
                </div>

                <div className="mt-3 grid grid-cols-1 gap-4 xl:grid-cols-3">
                  <Card className="rounded-[28px] border border-white/10 bg-slate-900/55 text-white backdrop-blur-2xl">
                    <CardContent className="p-6">
                      <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">Najbliższy cel</p>
                      <p className="mt-3 text-xl font-semibold text-white">{goalInsights.nearestGoal ? goalInsights.nearestGoal.name : "Brak"}</p>
                      <p className="mt-2 text-sm text-slate-400">
                        {goalInsights.nearestGoal ? `Pozostało ${displayMoney(goalInsights.nearestGoal.target - goalInsights.nearestGoal.current)}` : "Dodaj aktywny cel, aby zobaczyć insight."}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="rounded-[28px] border border-white/10 bg-slate-900/55 text-white backdrop-blur-2xl">
                    <CardContent className="p-6">
                      <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">Największa luka</p>
                      <p className="mt-3 text-xl font-semibold text-white">{goalInsights.largestGapGoal ? goalInsights.largestGapGoal.name : "Brak"}</p>
                      <p className="mt-2 text-sm text-slate-400">
                        {goalInsights.largestGapGoal ? `Brakuje ${displayMoney(goalInsights.largestGapGoal.target - goalInsights.largestGapGoal.current)}` : "Wszystkie cele są domknięte lub brak danych."}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="rounded-[28px] border border-white/10 bg-slate-900/55 text-white backdrop-blur-2xl">
                    <CardContent className="p-6">
                      <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">Ukończone cele</p>
                      <p className="mt-3 text-3xl font-semibold text-white">{goalInsights.completed}</p>
                      <p className="mt-2 text-sm text-slate-400">Liczba celów z postępem 100% lub więcej.</p>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                  <StatCard label="Łączny target" value={totals.totalTarget} valueFormatter={displayMoney} icon={Target} accent="violet" />
                  <Card className="group relative overflow-hidden rounded-[30px] border border-white/10 bg-slate-900/55 shadow-[0_10px_40px_rgba(2,6,23,0.38)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/15">
                    <CardContent className="relative p-6">
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Postęp całości</p>
                      <p className="mt-3 text-3xl font-bold text-white"><AnimatedNumber value={totals.overallProgress} formatter={(v) => `${v.toFixed(1)}%`} /></p>
                      <Progress value={totals.overallProgress} className="mt-4 h-3 bg-white/15 [&>div]:bg-gradient-to-r [&>div]:from-cyan-400 [&>div]:via-sky-400 [&>div]:to-violet-500 [&>div]:shadow-[0_0_12px_rgba(34,211,238,0.35)]" />
                    </CardContent>
                  </Card>
                  <StatCard label="Plan miesięczny" value={totalMonthlyGoalContribution} valueFormatter={displayMoney} icon={CalendarDays} accent="emerald" />
                  <StatCard label="Stopa oszczędzania" value={`${incomeStats.savingRate.toFixed(1)}%`} icon={BadgePercent} accent="amber" />
                </div>
              </>
            ) : null}

            <TabsContent value="dashboard" className="space-y-6 animate-in fade-in-0 duration-300">
              <div className="mt-3 animate-in fade-in-0 slide-in-from-bottom-1 duration-300">
                <SectionHeader
                  eyebrow="Przegląd"
                  title="Twój finansowy kokpit"
                  description="Najważniejsze wskaźniki, insighty i postęp celów w jednym miejscu."
                />
                {goals.length === 0 ? (
                  <EmptyState icon={Sparkles} title="Brak celów oszczędnościowych" description="Dodaj pierwszy cel, aby zacząć budować dashboard i śledzić postęp oszczędzania." />
                ) : (
                  <div className={`grid gap-6 ${viewMode === "compact" ? "grid-cols-1" : "grid-cols-1 xl:grid-cols-2"}`}>
                    {goals.map((goal) => (
                      <GoalCard
                        key={goal.id}
                        goal={goal}
                        onAddMoney={addMoneyToGoal}
                        onUpdateGoal={updateGoal}
                        viewMode={viewMode}
                        displayMoney={displayMoney}
                        onRequestDeleteGoal={(goalToDelete) =>
                          openConfirm({
                            title: "Usunąć ten cel?",
                            description: `Usunięcie celu „${goalToDelete.name}” skasuje też historię jego wpłat.`,
                            confirmLabel: "Usuń cel",
                            action: () => deleteGoal(goalToDelete.id),
                          })
                        }
                        onRequestDeleteContribution={(goalForContribution, contribution) =>
                          openConfirm({
                            title: "Usunąć tę wpłatę?",
                            description: `Wpłata ${displayMoney(contribution.amount)} z dnia ${formatDate(contribution.date)} zostanie usunięta.`,
                            confirmLabel: "Usuń wpłatę",
                            action: () => deleteContribution(goalForContribution.id, contribution.id),
                          })
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="analytics" className="space-y-6 animate-in fade-in-0 duration-300">
              <div className="mt-3 animate-in fade-in-0 slide-in-from-bottom-1 duration-300">
                <SectionHeader
                  eyebrow="Analiza"
                  title="Wizualizacja postępu"
                  description="Sprawdź, jak rosną Twoje oszczędności i jak wypadasz względem planu."
                />
                <div className="mt-3 grid grid-cols-1 gap-6 xl:grid-cols-2">
                  <Card className="group relative overflow-hidden rounded-[30px] border border-white/10 bg-slate-900/55 text-white shadow-[0_10px_40px_rgba(2,6,23,0.38)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/15">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
                        <TrendingUp className="h-5 w-5 text-cyan-300" />
                        Wzrost oszczędności
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {combinedHistory.length === 0 ? (
                        <EmptyState icon={TrendingUp} title="Brak danych do wykresu" description="Dodaj pierwszą wpłatę do któregoś celu, aby zobaczyć linię wzrostu oszczędności." />
                      ) : (
                        <div className="h-80">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={combinedHistory}>
                              <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                              <XAxis dataKey="month" stroke="#94a3b8" />
                              <YAxis stroke="#94a3b8" />
                              <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<SavingsGrowthTooltip displayMoney={displayMoney} />} />
                              {goals.map((goal, index) => (
                                <Line key={goal.id} type="monotone" dataKey={goal.name} stroke={lineColors[index % lineColors.length]} strokeWidth={3} dot={{ r: 4, fill: lineColors[index % lineColors.length] }} />
                              ))}
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="group relative overflow-hidden rounded-[30px] border border-white/10 bg-slate-900/55 text-white shadow-[0_10px_40px_rgba(2,6,23,0.38)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/15">
                    <CardHeader>
                      <CardTitle className="text-lg font-semibold tracking-tight text-white">Odłożone vs cel</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {goals.length === 0 ? (
                        <EmptyState icon={Target} title="Brak celów do porównania" description="Dodaj cele oszczędnościowe, aby porównać aktualny stan z targetem." />
                      ) : (
                        <div className="h-80">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={comparisonData}>
                              <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                              <XAxis dataKey="name" stroke="#94a3b8" />
                              <YAxis stroke="#94a3b8" />
                              <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<GoalComparisonTooltip displayMoney={displayMoney} />} />
                              <Bar dataKey="saved" name="Odłożone" fill="#a855f7" radius={[8, 8, 0, 0]}>
                                {comparisonData.map((entry, index) => (
                                  <Cell key={`saved-${index}`} fill={entry.savedColor} />
                                ))}
                              </Bar>
                              <Bar dataKey="target" name="Cel" radius={[8, 8, 0, 0]}>
                                {comparisonData.map((entry, index) => (
                                  <Cell key={`target-${index}`} fill={entry.targetColor} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                <Card className="mt-3 group relative overflow-hidden rounded-[30px] border border-white/10 bg-slate-900/55 text-white shadow-[0_10px_40px_rgba(2,6,23,0.38)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/15">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
                      <BarChart3 className="h-5 w-5 text-cyan-300" />
                      Zarobki vs odłożone miesiąc do miesiąca
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {incomeVsSavingsChartData.length === 0 ? (
                      <EmptyState icon={BarChart3} title="Brak miesięcznych danych" description="Dodaj miesięczne zarobki i odłożoną kwotę, aby zobaczyć porównanie miesiąc do miesiąca." />
                    ) : (
                      <div className="h-96">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={incomeVsSavingsChartData}>
                            <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                            <XAxis dataKey="month" stroke="#94a3b8" />
                            <YAxis stroke="#94a3b8" />
                            <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<IncomeVsSavingsTooltip displayMoney={displayMoney} />} />
                            <Bar dataKey="income" name="Zarobki" fill="#22d3ee" radius={[8, 8, 0, 0]}>
                              {incomeVsSavingsChartData.map((entry, index) => (
                                <Cell key={`income-bar-${index}`} fill={entry.incomeColor} />
                              ))}
                            </Bar>
                            <Bar dataKey="saved" name="Odłożone" radius={[8, 8, 0, 0]}>
                              {incomeVsSavingsChartData.map((entry, index) => (
                                <Cell key={`saved-bar-${index}`} fill={entry.savedColor} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="income" className="space-y-6 animate-in fade-in-0 duration-300">
              <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300">
                <SectionHeader
                  eyebrow="Cashflow"
                  title="Zarobki i alokacja oszczędności"
                  description="Śledź miesięczne wpływy i przypisuj odłożone środki bezpośrednio do celów."
                />
                <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
                  <StatCard label="Łączne zarobki" value={incomeStats.totalIncome} valueFormatter={displayMoney} icon={Banknote} />
                  <StatCard label="Łącznie odłożone" value={incomeStats.totalSavedFromIncome} valueFormatter={displayMoney} icon={PiggyBank} />
                  <StatCard label="Średnia miesięczna" value={incomeStats.avgIncome} valueFormatter={displayMoney} icon={TrendingUp} />
                  <StatCard label="Najlepszy miesiąc" value={incomeStats.highestIncome} valueFormatter={displayMoney} icon={Wallet} />
                </div>

                <div className="mt-3 grid grid-cols-1 gap-7 xl:grid-cols-3">
                  <Card className="group relative overflow-hidden rounded-[30px] border border-white/10 bg-slate-900/55 text-white shadow-[0_10px_40px_rgba(2,6,23,0.38)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/15 xl:col-span-2">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
                        <Banknote className="h-5 w-5 text-cyan-300" />
                        Historia zarobków miesięcznych
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {income.length === 0 ? (
                        <EmptyState icon={Banknote} title="Brak historii zarobków" description="Dodaj pierwszy miesiąc, aby zobaczyć wykres zarobków, oszczędności i trendów." />
                      ) : (
                        <div className="h-80">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={income}>
                              <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                              <XAxis dataKey="month" stroke="#94a3b8" />
                              <YAxis stroke="#94a3b8" />
                              <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<SingleBarTooltip displayMoney={displayMoney} labelName="Zarobki" />} />
                              <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                                {income.map((entry, index) => (
                                  <Cell key={`income-${index}`} fill={incomeBarColors[index % incomeBarColors.length]} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="group relative overflow-hidden rounded-[30px] border border-white/10 bg-slate-900/55 text-white shadow-[0_10px_40px_rgba(2,6,23,0.38)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/15">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
                        <CalendarDays className="h-5 w-5 text-cyan-300" />
                        Dodaj miesiąc
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="relative space-y-5">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label className="text-slate-300">Miesiąc</Label>
                          <select
                            value={newIncome.monthName}
                            onChange={(e) => {
                              setIncomeError("");
                              setNewIncome((prev) => ({ ...prev, monthName: e.target.value }));
                            }}
                            className="h-10 w-full rounded-2xl border border-white/10 bg-slate-950/55 px-3 text-white outline-none"
                          >
                            {MONTH_OPTIONS.map((month) => (
                              <option key={month} value={month} className="bg-slate-950 text-white">
                                {month}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-slate-300">Rok</Label>
                          <select
                            value={newIncome.year}
                            onChange={(e) => {
                              setIncomeError("");
                              setNewIncome((prev) => ({ ...prev, year: e.target.value }));
                            }}
                            className="h-10 w-full rounded-2xl border border-white/10 bg-slate-950/55 px-3 text-white outline-none"
                          >
                            {YEAR_OPTIONS.map((year) => (
                              <option key={year} value={String(year)} className="bg-slate-950 text-white">
                                {year}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-300">Zarobki</Label>
                        <Input
                          type="number"
                          placeholder="np. 10000"
                          value={newIncome.amount}
                          onChange={(e) => {
                            setIncomeError("");
                            setNewIncome((prev) => ({ ...prev, amount: e.target.value }));
                          }}
                          className="rounded-2xl border-white/10 bg-slate-950/55 text-white placeholder:text-slate-500 backdrop-blur-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-300">Odłożone w tym miesiącu</Label>
                        <Input
                          type="number"
                          placeholder="np. 2500"
                          value={newIncome.saved}
                          onChange={(e) => {
                            setIncomeError("");
                            setNewIncome((prev) => ({ ...prev, saved: e.target.value }));
                          }}
                          className="rounded-2xl border-white/10 bg-slate-950/55 text-white placeholder:text-slate-500 backdrop-blur-sm"
                        />
                      </div>
                      {incomeError ? <p className="text-sm text-rose-400">{incomeError}</p> : null}
                      <Button
                        className="w-full rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-cyan-400/20 hover:text-white hover:shadow-[0_0_24px_rgba(34,211,238,0.18)]"
                        onClick={addIncomeMonth}
                      >
                        Dodaj wpis
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                <Card className="group relative overflow-hidden rounded-[30px] border border-white/10 bg-slate-900/55 text-white shadow-[0_10px_40px_rgba(2,6,23,0.38)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/15">
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold tracking-tight text-white">Lista miesięcy</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {income.length === 0 ? (
                      <EmptyState icon={CalendarDays} title="Brak wpisów miesięcznych" description="Dodaj pierwszy miesiąc, aby zacząć budować historię zarobków i oszczędności." />
                    ) : (
                      income.map((item) => {
                        const savingRate = item.amount > 0 ? ((item.saved || 0) / item.amount) * 100 : 0;
                        const isEditing = editingIncomeId === item.id;
                        const allocationStatus = getIncomeAllocationStatus(item);

                        if (isEditing) {
                          return (
                            <IncomeRowEditor
                              key={item.id}
                              item={item}
                              income={income}
                              setIncomeError={setIncomeError}
                              onSave={updateIncomeMonth}
                              onCancel={() => {
                                setEditingIncomeId(null);
                                setIncomeError("");
                              }}
                            />
                          );
                        }

                        return (
                          <React.Fragment key={item.id}>
                            <div className="rounded-2xl border border-white/10 bg-slate-950/45 px-4 py-3 transition-colors hover:border-white/15">
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="font-medium text-white">{item.month}</p>
                                    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-medium tracking-wide ${allocationStatus.className}`}>
                                      {allocationStatus.label}
                                    </span>
                                  </div>
                                  <p className="mt-2 text-sm text-slate-400">
                                    Zarobki: {displayMoney(item.amount)} · Odłożone: {displayMoney(item.saved || 0)} · {savingRate.toFixed(1)}%
                                  </p>
                                  <p className="mt-1 text-xs text-slate-500">
                                    Rozdzielone na cele: {displayMoney(allocationStatus.allocated)} · Wolne: {displayMoney(allocationStatus.free)}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => setExpandedAllocationMonthId((prev) => (prev === item.id ? null : item.id))}
                                    className="text-slate-500 transition hover:text-cyan-300"
                                    aria-label={`Alokacja ${item.month}`}
                                  >
                                    <Target className="h-5 w-5" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      setIncomeError("");
                                      setExpandedAllocationMonthId(null);
                                      setEditingIncomeId(item.id);
                                    }}
                                    className="text-slate-500 transition hover:text-cyan-300"
                                    aria-label={`Edytuj ${item.month}`}
                                  >
                                    <Pencil className="h-5 w-5" />
                                  </button>
                                  <button
                                    onClick={() =>
                                      openConfirm({
                                        title: "Usunąć wpis miesięczny?",
                                        description: `Wpis ${item.month} zostanie usunięty z historii zarobków.`,
                                        confirmLabel: "Usuń wpis",
                                        action: () => deleteIncomeMonth(item.id),
                                      })
                                    }
                                    className="text-slate-500 transition hover:text-rose-400"
                                    aria-label={`Usuń ${item.month}`}
                                  >
                                    <Trash2 className="h-5 w-5" />
                                  </button>
                                </div>
                              </div>
                              <div className="mt-3">
                                <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-slate-500">
                                  <span>Rozdysponowanie</span>
                                  <span>{allocationStatus.ratio.toFixed(0)}%</span>
                                </div>
                                <Progress value={allocationStatus.ratio} className="h-2.5 bg-white/10 [&>div]:bg-gradient-to-r [&>div]:from-cyan-400 [&>div]:via-sky-400 [&>div]:to-violet-500" />
                              </div>
                            </div>

                            {expandedAllocationMonthId === item.id ? (
                                <div className="mt-3 animate-in fade-in-0 slide-in-from-top-1 overflow-hidden rounded-2xl border border-white/10 bg-slate-950/35 p-4 duration-200">
                                  <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                                    <div>
                                      <p className="text-sm font-semibold text-white">Przypisz oszczędności do celów</p>
                                      <p className="mt-1 text-xs text-slate-500">Możesz wpisać ręcznie, rozdzielić równo albo wyczyścić cały miesiąc.</p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => splitIncomeAllocationsEvenly(item.id)}
                                        className="h-9 rounded-xl border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white"
                                      >
                                        Rozdziel równo
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => clearIncomeAllocations(item.id)}
                                        className="h-9 rounded-xl border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white"
                                      >
                                        Wyczyść
                                      </Button>
                                    </div>
                                    <p className="text-xs text-slate-400">
                                      Wolne: {displayMoney(Math.max((item.saved || 0) - (item.allocations || []).reduce((sum, allocation) => sum + (allocation.amount || 0), 0), 0))}
                                    </p>
                                  </div>
                                  <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/25 p-3">
                                    {goals.map((goal) => {
                                      const allocation = (item.allocations || []).find((entry) => entry.goalId === goal.id);
                                      return (
                                        <div key={`${item.id}-${goal.id}`} className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_180px] md:items-center">
                                          <div>
                                            <p className="text-sm font-medium text-white">{goal.name}</p>
                                            <p className="text-xs text-slate-400">Aktualnie przypisane: {displayMoney(allocation?.amount || 0)}</p>
                                          </div>
                                          <Input
                                            type="number"
                                            value={allocation?.amount || ""}
                                            onChange={(e) => updateIncomeAllocation(item.id, goal.id, e.target.value)}
                                            placeholder="0"
                                            className="rounded-2xl border-white/10 bg-slate-950/55 text-white"
                                          />
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              ) : null}
                          </React.Fragment>
                        );
                      })
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="add-goal" className="space-y-6 animate-in fade-in-0 duration-300">
              <div className="mt-3 animate-in fade-in-0 slide-in-from-bottom-1 duration-300">
                <SectionHeader
                  eyebrow="Nowy cel"
                  title="Dodaj kolejny cel oszczędzania"
                  description="Ustal nazwę, target i tempo odkładania, a aplikacja zacznie liczyć postęp i prognozę ukończenia."
                />

                <Card className="group relative overflow-hidden max-w-3xl rounded-[30px] border border-white/10 bg-slate-900/55 text-white shadow-[0_10px_40px_rgba(2,6,23,0.38)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/15">
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.12),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(168,85,247,0.10),_transparent_26%)]" />
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold tracking-tight text-white">Dodaj nowy cel oszczędzania</CardTitle>
                  </CardHeader>
                  <CardContent className="relative space-y-5">
                    <div className="space-y-2">
                      <Label className="text-slate-300">Nazwa celu</Label>
                      <Input
                        placeholder="Np. Wkład własny"
                        value={newGoal.name}
                        onChange={(e) => {
                          setGoalFormError("");
                          setNewGoal((prev) => ({ ...prev, name: e.target.value }));
                        }}
                        className="rounded-2xl border-white/10 bg-slate-950/55 text-white placeholder:text-slate-500 backdrop-blur-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div className="space-y-2">
                        <Label className="text-slate-300">Kwota docelowa</Label>
                        <Input
                          type="number"
                          placeholder="15000"
                          value={newGoal.target}
                          onChange={(e) => {
                            setGoalFormError("");
                            setNewGoal((prev) => ({ ...prev, target: e.target.value }));
                          }}
                          className="rounded-2xl border-white/10 bg-slate-950/55 text-white placeholder:text-slate-500 backdrop-blur-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-300">Startowo odłożone</Label>
                        <Input
                          type="number"
                          placeholder="2000"
                          value={newGoal.current}
                          onChange={(e) => {
                            setGoalFormError("");
                            setNewGoal((prev) => ({ ...prev, current: e.target.value }));
                          }}
                          className="rounded-2xl border-white/10 bg-slate-950/55 text-white placeholder:text-slate-500 backdrop-blur-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-300">Miesięczna wpłata</Label>
                        <Input
                          type="number"
                          placeholder="800"
                          value={newGoal.monthlyContribution}
                          onChange={(e) => {
                            setGoalFormError("");
                            setNewGoal((prev) => ({ ...prev, monthlyContribution: e.target.value }));
                          }}
                          className="rounded-2xl border-white/10 bg-slate-950/55 text-white placeholder:text-slate-500 backdrop-blur-sm"
                        />
                      </div>
                    </div>
                    {goalFormError ? <p className="text-sm text-rose-400">{goalFormError}</p> : null}
                    <div className="rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3 text-sm text-slate-300">
                      Tip: ustaw miesięczną wpłatę od razu, a karta celu pokaże prognozę ukończenia i status realizacji.
                    </div>
                    <Button
                      onClick={addNewGoal}
                      className="rounded-2xl border border-cyan-400/20 bg-gradient-to-r from-cyan-400/18 via-sky-400/10 to-violet-400/18 px-6 text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-cyan-400/20 hover:text-white hover:shadow-[0_0_24px_rgba(34,211,238,0.18)]"
                    >
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Dodaj cel
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="crypto" className="space-y-6 animate-in fade-in-0 duration-300">
              <div className="mt-3 animate-in fade-in-0 slide-in-from-bottom-1 duration-300">
                <SectionHeader
                  eyebrow="Stablecoiny"
                  title="Kapitał crypto"
                  description="Prosty widok Twoich stablecoinów z przeliczeniem na PLN i USD."
                />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                  <StatCard label="Kapitał stablecoin" value={cryptoStats.totalPLN} valueFormatter={displayMoney} icon={DollarSign} accent="cyan" />
                  <StatCard label="Pozycje" value={cryptoStats.positions} icon={Wallet} accent="violet" />
                  <StatCard label="Łącznie w PLN" value={cryptoStats.totalPLN} valueFormatter={(v) => formatDisplayCurrency(v, "PLN", usdRate)} icon={Banknote} accent="emerald" />
                  <StatCard label="Łącznie w USD" value={cryptoStats.totalPLN} valueFormatter={(v) => formatDisplayCurrency(v, "USD", usdRate)} icon={DollarSign} accent="amber" />
                </div>

                <div className="mt-3 grid grid-cols-1 gap-6 xl:grid-cols-3">
                  <Card className="group relative overflow-hidden rounded-[30px] border border-white/10 bg-slate-900/55 text-white shadow-[0_10px_40px_rgba(2,6,23,0.38)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/15">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
                        <DollarSign className="h-5 w-5 text-cyan-300" />
                        Dodaj stablecoina
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-slate-300">Stablecoin</Label>
                        <select
                          value={newCrypto.symbol}
                          onChange={(e) => {
                            setCryptoError("");
                            setNewCrypto((prev) => ({ ...prev, symbol: e.target.value }));
                          }}
                          className="h-10 w-full rounded-2xl border border-white/10 bg-slate-950/55 px-3 text-white outline-none"
                        >
                          {STABLECOIN_OPTIONS.map((coin) => (
                            <option key={coin} value={coin} className="bg-slate-950 text-white">
                              {coin}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-300">Ilość</Label>
                        <Input
                          type="number"
                          placeholder="1000"
                          value={newCrypto.amount}
                          onChange={(e) => {
                            setCryptoError("");
                            setNewCrypto((prev) => ({ ...prev, amount: e.target.value }));
                          }}
                          className="rounded-2xl border-white/10 bg-slate-950/55 text-white placeholder:text-slate-500 backdrop-blur-sm"
                        />
                      </div>
                      {cryptoError ? <p className="text-sm text-rose-400">{cryptoError}</p> : null}
                      <div className="rounded-2xl border border-white/10 bg-slate-950/35 px-3 py-2 text-xs text-slate-300">
                        Stablecoin liczony jest 1:1 do USD. W PLN przeliczamy go tylko po kursie NBP.
                      </div>
                      <Button
                        className="w-full rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-cyan-400/20 hover:text-white hover:shadow-[0_0_24px_rgba(34,211,238,0.18)]"
                        onClick={addCryptoPosition}
                      >
                        Dodaj pozycję
                      </Button>
                    </CardContent>
                  </Card>

                  <Card className="group relative overflow-hidden rounded-[30px] border border-white/10 bg-slate-900/55 text-white shadow-[0_10px_40px_rgba(2,6,23,0.38)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/15 xl:col-span-2">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
                        <Wallet className="h-5 w-5 text-cyan-300" />
                        Lista stablecoinów
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {crypto.length === 0 ? (
                        <EmptyState icon={DollarSign} title="Brak pozycji crypto" description="Dodaj pierwszą pozycję stablecoinową, aby śledzić jej wartość w PLN i USD." />
                      ) : (
                        crypto.map((item) => {
                          const isEditing = editingCryptoId === item.id;
                          const valueUSD = Number(item.amount) || 0;
                          const valuePLN = valueUSD * (usdRate || 0);

                          if (isEditing) {
                            return <CryptoRowEditor key={item.id} item={item} onSave={updateCryptoPosition} onCancel={() => setEditingCryptoId(null)} />;
                          }

                          return (
                            <div key={item.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/45 px-4 py-3">
                              <div>
                                <p className="font-medium text-white">{item.symbol}</p>
                                <p className="text-sm text-slate-400">
                                  Ilość: {item.amount} {item.symbol} · {formatDisplayCurrency(valuePLN, "PLN", usdRate)} · {formatDisplayCurrency(valuePLN, "USD", usdRate)}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <button onClick={() => setEditingCryptoId(item.id)} className="text-slate-500 transition hover:text-cyan-300" aria-label={`Edytuj ${item.symbol}`}>
                                  <Pencil className="h-5 w-5" />
                                </button>
                                <button
                                  onClick={() =>
                                    openConfirm({
                                      title: "Usunąć pozycję crypto?",
                                      description: `Pozycja ${item.symbol} zostanie usunięta z listy stablecoinów.`,
                                      confirmLabel: "Usuń pozycję",
                                      action: () => deleteCryptoPosition(item.id),
                                    })
                                  }
                                  className="text-slate-500 transition hover:text-rose-400"
                                  aria-label={`Usuń ${item.symbol}`}
                                >
                                  <Trash2 className="h-5 w-5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  );
}
