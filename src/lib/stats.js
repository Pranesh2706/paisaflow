// Money calculations used by Dashboard, Budgets, Analytics and the bell alerts.

export const inMonth = (t, key) => t.date?.startsWith(key);

export function totals(transactions, key) {
  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    if (key && !inMonth(t, key)) continue;
    if (t.type === "income") income += Number(t.amount) || 0;
    else expense += Number(t.amount) || 0;
  }
  const savings = income - expense;
  return { income, expense, savings, rate: income > 0 ? (savings / income) * 100 : null };
}

export function byCategory(transactions, key, type = "expense") {
  const map = {};
  for (const t of transactions) {
    if (t.type !== type || (key && !inMonth(t, key))) continue;
    const name = t.category || "Others";
    map[name] = (map[name] || 0) + (Number(t.amount) || 0);
  }
  return Object.entries(map)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function spentFor(transactions, category, key) {
  return transactions
    .filter((t) => t.type === "expense" && t.category === category && inMonth(t, key))
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);
}

export function budgetLevel(spent, limit, alertPercent = 80) {
  const pct = limit > 0 ? (spent / limit) * 100 : 0;
  return { pct, level: pct >= 100 ? "over" : pct >= alertPercent ? "warn" : "ok" };
}

// Budgets that are near or over their limit this month, for the bell.
export function budgetAlerts(transactions, budgets, key, alertPercent) {
  return budgets
    .map((b) => {
      const spent = spentFor(transactions, b.category, key);
      return { ...b, spent, ...budgetLevel(spent, Number(b.limit), alertPercent) };
    })
    .filter((b) => b.level !== "ok")
    .sort((a, b) => b.pct - a.pct);
}
