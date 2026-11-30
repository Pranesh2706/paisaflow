import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "./AuthContext";
import { api } from "../lib/api";
import { uid, makeMoney, makeDate, advanceDate, todayISO } from "../lib/format";

/*
  All PaisaFlow money data lives here: transactions, categories, budgets,
  savings goals, recurring payments, profile and settings.

  Storage mode (set in the frontend .env):
    VITE_DATA_MODE=api    -> saved in PostgreSQL through /api/finance (default)
    VITE_DATA_MODE=local  -> saved in this browser only (for offline demos)
*/

const MODE = import.meta.env.VITE_DATA_MODE || "api";

export const COLLECTIONS = ["transactions", "categories", "budgets", "goals", "recurring"];

export const DEFAULT_CATEGORIES = [
  { name: "Salary", type: "income", color: "#10b981", icon: "Briefcase" },
  { name: "Freelance", type: "income", color: "#34d399", icon: "Laptop" },
  { name: "Other Income", type: "income", color: "#6ee7b7", icon: "PiggyBank" },
  { name: "Food & Dining", type: "expense", color: "#f59e0b", icon: "Utensils" },
  { name: "Groceries", type: "expense", color: "#fbbf24", icon: "ShoppingCart" },
  { name: "Transportation", type: "expense", color: "#60a5fa", icon: "Car" },
  { name: "Shopping", type: "expense", color: "#f472b6", icon: "ShoppingBag" },
  { name: "Rent", type: "expense", color: "#a78bfa", icon: "Home" },
  { name: "Utilities", type: "expense", color: "#818cf8", icon: "Zap" },
  { name: "Healthcare", type: "expense", color: "#f87171", icon: "HeartPulse" },
  { name: "Entertainment", type: "expense", color: "#c084fc", icon: "Film" },
  { name: "Education", type: "expense", color: "#38bdf8", icon: "GraduationCap" },
  { name: "Others", type: "expense", color: "#94a3b8", icon: "Wallet" },
];

export const DEFAULT_SETTINGS = {
  currency: "INR",
  dateFormat: "DD MMM YYYY",
  budgetAlertPercent: 80,
  openingBalance: 0,
};

const emptyData = () => ({
  transactions: [],
  categories: DEFAULT_CATEGORIES.map((c) => ({ ...c, id: uid() })),
  budgets: [],
  goals: [],
  recurring: [],
  profile: {},
  settings: { ...DEFAULT_SETTINGS },
});

const normalise = (d = {}) => {
  const base = emptyData();
  return {
    ...base,
    ...d,
    categories: d.categories?.length ? d.categories : base.categories,
    profile: d.profile || {},
    settings: { ...DEFAULT_SETTINGS, ...(d.settings || {}) },
  };
};

const FinanceContext = createContext(null);

export function FinanceProvider({ children }) {
  const { user } = useAuth();
  const userKey = user?.id || user?._id || user?.email || "guest";
  const storageKey = `paisaflow_data_${userKey}`;

  const [data, setData] = useState(emptyData);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  // ---------- load ----------
  const load = useCallback(async () => {
    setError("");
    try {
      if (MODE === "api") {
        setData(normalise(await api("/finance/bootstrap")));
      } else {
        const raw = localStorage.getItem(storageKey);
        setData(raw ? normalise(JSON.parse(raw)) : emptyData());
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setReady(true);
    }
  }, [storageKey]);

  useEffect(() => {
    setReady(false);
    load();
  }, [load]);

  // ---------- persist (local mode only) ----------
  useEffect(() => {
    if (MODE === "local" && ready) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(data));
      } catch {
        /* storage full or blocked */
      }
    }
  }, [data, ready, storageKey]);

  // ---------- generic CRUD ----------
  const add = useCallback(async (collection, item) => {
    const saved =
      MODE === "api"
        ? await api(`/finance/${collection}`, { method: "POST", body: item })
        : { ...item, id: uid(), createdAt: new Date().toISOString() };
    setData((d) => ({ ...d, [collection]: [saved, ...d[collection]] }));
    return saved;
  }, []);

  const update = useCallback(async (collection, id, changes) => {
    const saved =
      MODE === "api"
        ? await api(`/finance/${collection}/${id}`, { method: "PUT", body: changes })
        : null;
    setData((d) => {
      const before = d[collection].find((x) => x.id === id);
      const next = {
        ...d,
        [collection]: d[collection].map((x) => (x.id === id ? saved || { ...x, ...changes } : x)),
      };
      // Renaming a category also renames it everywhere it is used.
      if (collection === "categories" && before && changes.name && changes.name !== before.name) {
        const rename = (x) => (x.category === before.name ? { ...x, category: changes.name } : x);
        next.transactions = next.transactions.map(rename);
        next.budgets = next.budgets.map(rename);
        next.recurring = next.recurring.map(rename);
      }
      return next;
    });
  }, []);

  const remove = useCallback(async (collection, id) => {
    if (MODE === "api") await api(`/finance/${collection}/${id}`, { method: "DELETE" });
    setData((d) => {
      const next = { ...d, [collection]: d[collection].filter((x) => x.id !== id) };
      if (collection === "categories") {
        const gone = d.categories.find((c) => c.id === id);
        if (gone) next.budgets = next.budgets.filter((b) => b.category !== gone.name);
      }
      return next;
    });
  }, []);

  // ---------- profile & settings ----------
  const updateProfile = useCallback(async (changes) => {
    const saved =
      MODE === "api" ? await api("/finance/profile", { method: "PUT", body: changes }) : null;
    setData((d) => ({ ...d, profile: saved || { ...d.profile, ...changes } }));
  }, []);

  const updateSettings = useCallback(async (changes) => {
    const saved =
      MODE === "api" ? await api("/finance/settings", { method: "PUT", body: changes }) : null;
    setData((d) => ({ ...d, settings: { ...d.settings, ...(saved || changes) } }));
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    if (MODE !== "api") throw new Error("Password changes need the backend (VITE_DATA_MODE=api).");
    await api("/finance/password", { method: "PUT", body: { currentPassword, newPassword } });
  }, []);

  const resetAll = useCallback(async () => {
    if (MODE === "api") {
      await api("/finance/reset", { method: "DELETE" });
      await load();
    } else {
      setData(emptyData());
    }
  }, [load]);

  // ---------- goals & recurring helpers ----------
  const contributeToGoal = useCallback(
    async (goal, amount) => {
      const saved = Math.max(0, (Number(goal.saved) || 0) + Number(amount));
      await update("goals", goal.id, { saved });
    },
    [update]
  );

  // Records the recurring item as a real transaction and moves it to its next date.
  const postRecurring = useCallback(
    async (item) => {
      await add("transactions", {
        name: item.name,
        amount: Number(item.amount),
        type: item.type,
        category: item.category,
        date: item.nextDate || todayISO(),
        paymentMethod: item.paymentMethod || "",
        note: "Recurring",
      });
      await update("recurring", item.id, { nextDate: advanceDate(item.nextDate, item.frequency) });
    },
    [add, update]
  );

  // ---------- derived helpers ----------
  const categoryByName = useMemo(() => {
    const map = {};
    data.categories.forEach((c) => (map[c.name] = c));
    return map;
  }, [data.categories]);

  const money = useMemo(() => makeMoney(data.settings.currency), [data.settings.currency]);
  const fmtDate = useMemo(() => makeDate(data.settings.dateFormat), [data.settings.dateFormat]);

  const value = {
    ...data,
    mode: MODE,
    ready,
    error,
    reload: load,
    categoryByName,
    money,
    fmtDate,
    add,
    update,
    remove,
    updateProfile,
    updateSettings,
    changePassword,
    resetAll,
    contributeToGoal,
    postRecurring,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used inside <FinanceProvider>");
  return ctx;
}
