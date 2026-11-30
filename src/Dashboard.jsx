import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Wallet,
  Target,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  CalendarDays,
  Pencil,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import { useAuth } from "./context/AuthContext";
import { useFinance } from "./context/FinanceContext";
import { useLayout } from "./layout/AppLayout";
import CategoryIcon from "./components/CategoryIcon";
import { Progress } from "./components/ui";
import { totals, byCategory, budgetAlerts, spentFor, budgetLevel } from "./lib/stats";
import { currentMonth, shiftMonth, monthName, lastMonths, compact, currencySymbol } from "./lib/format";

const fallbackColors = ["#10b981", "#818cf8", "#f59e0b", "#f472b6", "#60a5fa", "#a78bfa"];

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

function TransactionRow({ t, categoryByName, money, fmtDate, onEdit }) {
  return (
    <div className="transaction-row pf-clickable" onClick={() => onEdit(t)} title="Edit transaction">
      <CategoryIcon category={t.category} categoryByName={categoryByName} />
      <div className="transaction-info">
        <strong>{t.name}</strong>
        <span>
          {t.category} · {fmtDate(t.date)}
          {t.paymentMethod ? ` · ${t.paymentMethod}` : ""}
        </span>
      </div>
      <strong className={t.type === "income" ? "amount-income" : "amount-expense"}>
        {t.type === "income" ? "+" : "-"}
        {money(t.amount)}
      </strong>
      <Pencil size={13} className="pf-row-edit" />
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { openTransaction } = useLayout();
  const { transactions, budgets, goals, settings, profile, categoryByName, money, fmtDate } = useFinance();

  const [selectedMonth, setSelectedMonth] = useState(currentMonth());
  const thisMonth = currentMonth();
  const symbol = currencySymbol(settings.currency).trim();
  const colorOf = (name, i) => categoryByName[name]?.color || fallbackColors[i % fallbackColors.length];

  // ---------- current month stats ----------
  const now = totals(transactions, thisMonth);
  const allTime = totals(transactions);
  const opening = Number(settings.openingBalance) || 0;
  const balance = opening + allTime.income - allTime.expense;

  const eightMonths = lastMonths(8);
  const miniIncome = eightMonths.map((m) => totals(transactions, m).income);
  const miniExpense = eightMonths.map((m) => totals(transactions, m).expense);
  const bars = (values) => {
    const max = Math.max(...values, 1);
    return values.map((v) => Math.max(8, (v / max) * 100));
  };

  // ---------- selected month ----------
  const monthlyTransactions = useMemo(
    () => transactions.filter((t) => t.date?.startsWith(selectedMonth)).sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, selectedMonth]
  );
  const month = totals(transactions, selectedMonth);
  const previousExpense = totals(transactions, shiftMonth(selectedMonth, -1)).expense;
  const expenseDifference = month.expense - previousExpense;
  const expenseChange = previousExpense > 0 ? ((expenseDifference / previousExpense) * 100).toFixed(1) : null;
  const monthlyCategories = byCategory(transactions, selectedMonth);
  const monthlyTrend = lastMonths(6, selectedMonth).map((m) => ({
    month: monthName(m, true),
    expense: totals(transactions, m).expense,
    income: totals(transactions, m).income,
  }));
  const selectedMonthName = monthName(selectedMonth);

  const recent = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => b.date.localeCompare(a.date) || String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
        .slice(0, 5),
    [transactions]
  );

  const alerts = budgetAlerts(transactions, budgets, thisMonth, settings.budgetAlertPercent);
  const topBudgets = budgets
    .map((b) => {
      const spent = spentFor(transactions, b.category, thisMonth);
      return { ...b, spent, ...budgetLevel(spent, Number(b.limit), settings.budgetAlertPercent) };
    })
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 4);
  const activeGoals = goals.filter((g) => Number(g.saved) < Number(g.target)).slice(0, 3);

  const firstName = (profile?.name || user?.name || "").split(" ")[0] || "there";

  return (
    <>
      {/* WELCOME */}
      <section className="welcome-row">
        <div>
          <p className="eyebrow">PERSONAL FINANCE DASHBOARD</p>
          <h1>
            {greeting()}, {firstName} 👋
          </h1>
          <p className="welcome-subtitle">
            {alerts.length
              ? `Heads up: ${alerts.length} budget${alerts.length > 1 ? "s need" : " needs"} your attention this month.`
              : "Here's what's happening with your money today."}
          </p>
        </div>
        <button className="primary-button" onClick={() => openTransaction()}>
          <Plus size={18} /> Add Transaction
        </button>
      </section>

      {/* MAIN STATS */}
      <section className="stats-grid">
        <div className="balance-card">
          <div className="card-top">
            <span>Total Balance</span>
            <Wallet size={20} />
          </div>
          <h2>{money(balance)}</h2>
          <div className="balance-footer">
            <span className={now.savings >= 0 ? "trend-positive" : "trend-negative"}>
              {now.savings >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
              {now.savings >= 0 ? "+" : "-"}
              {money(Math.abs(now.savings))}
            </span>
            <span>
              this month{opening ? ` · includes opening ${money(opening)}` : ""}
            </span>
          </div>
          <div className="balance-decoration" />
        </div>

        <div className="stat-card">
          <div className="stat-heading">
            <span>This Month Income</span>
            <div className="stat-icon income-icon">
              <ArrowDownRight />
            </div>
          </div>
          <h2>{money(now.income)}</h2>
          <p>{monthName(thisMonth)}</p>
          <div className="mini-bars" title="Last 8 months">
            {bars(miniIncome).map((v, i) => (
              <i key={i} style={{ height: `${v}%` }} />
            ))}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-heading">
            <span>This Month Expenses</span>
            <div className="stat-icon expense-icon">
              <ArrowUpRight />
            </div>
          </div>
          <h2>{money(now.expense)}</h2>
          <p>{monthName(thisMonth)}</p>
          <div className="mini-bars expense-bars" title="Last 8 months">
            {bars(miniExpense).map((v, i) => (
              <i key={i} style={{ height: `${v}%` }} />
            ))}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-heading">
            <span>This Month Savings</span>
            <div className="stat-icon savings-icon">
              <Target />
            </div>
          </div>
          <h2>{money(now.savings)}</h2>
          <p>{now.rate === null ? "No income yet this month" : `${now.rate.toFixed(1)}% of income saved`}</p>
          <div className="savings-track">
            <span style={{ width: `${Math.max(0, Math.min(100, now.rate || 0))}%` }} />
          </div>
        </div>
      </section>

      {/* BUDGETS + GOALS SNAPSHOT */}
      <section className="pf-two-col pf-section-gap">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Budgets This Month</h3>
              <p>Spending against your monthly limits</p>
            </div>
            <button className="text-button pf-text-button" onClick={() => navigate("/budgets")}>
              Manage <ArrowUpRight size={15} />
            </button>
          </div>
          {topBudgets.length === 0 ? (
            <p className="empty-month">
              No budgets yet.{" "}
              <button className="pf-link" onClick={() => navigate("/budgets")}>
                Set your first budget
              </button>
            </p>
          ) : (
            <div className="monthly-category-list">
              {topBudgets.map((b) => (
                <div key={b.id}>
                  <div className="monthly-category-info">
                    <span>{b.category}</span>
                    <strong className={b.level === "over" ? "trend-negative" : ""}>
                      {money(b.spent)} / {money(b.limit)}
                    </strong>
                  </div>
                  <Progress pct={b.pct} level={b.level} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Savings Goals</h3>
              <p>Progress towards what matters</p>
            </div>
            <button className="text-button pf-text-button" onClick={() => navigate("/goals")}>
              View all <ArrowUpRight size={15} />
            </button>
          </div>
          {activeGoals.length === 0 ? (
            <p className="empty-month">
              No active goals.{" "}
              <button className="pf-link" onClick={() => navigate("/goals")}>
                Create a savings goal
              </button>
            </p>
          ) : (
            <div className="monthly-category-list">
              {activeGoals.map((g) => {
                const pct = Number(g.target) > 0 ? (Number(g.saved) / Number(g.target)) * 100 : 0;
                return (
                  <div key={g.id}>
                    <div className="monthly-category-info">
                      <span>{g.name}</span>
                      <strong>
                        {money(g.saved)} / {money(g.target)}
                      </strong>
                    </div>
                    <Progress pct={pct} color={g.color || "#a5a0ff"} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* MONTHLY EXPENSE TRACKER */}
      <section className="monthly-section">
        <div className="monthly-header">
          <div>
            <p className="eyebrow">FINANCIAL REPORT</p>
            <h2>Monthly Expenses</h2>
            <p className="welcome-subtitle">Your complete spending overview for {selectedMonthName}.</p>
          </div>
          <div className="month-picker">
            <CalendarDays size={17} />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
            />
          </div>
        </div>

        <div className="monthly-stats">
          <div className="monthly-card">
            <span>Total Expenses</span>
            <h2>{money(month.expense)}</h2>
            <small className={expenseDifference > 0 ? "trend-negative" : "trend-positive"}>
              {expenseChange === null
                ? "No previous month data"
                : `${expenseDifference > 0 ? "↑" : expenseDifference < 0 ? "↓" : "→"} ${Math.abs(Number(expenseChange))}% vs previous month`}
            </small>
          </div>
          <div className="monthly-card">
            <span>Total Income</span>
            <h2>{money(month.income)}</h2>
            <small>Income received in {selectedMonthName}</small>
          </div>
          <div className="monthly-card">
            <span>Monthly Savings</span>
            <h2>{money(month.savings)}</h2>
            <small className={month.savings < 0 ? "trend-negative" : ""}>
              {month.rate === null ? "No income recorded" : `${month.rate.toFixed(1)}% savings rate`}
            </small>
          </div>
        </div>

        <div className="monthly-content">
          <div className="panel monthly-chart-panel">
            <div className="panel-heading">
              <div>
                <h3>Expense Trend</h3>
                <p>Last 6 months spending</p>
              </div>
            </div>
            <div className="monthly-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrend}>
                  <defs>
                    <linearGradient id="monthlyGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#27313d" vertical={false} strokeDasharray="4 5" />
                  <XAxis dataKey="month" stroke="#758293" tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#758293"
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${symbol}${compact(v)}`}
                  />
                  <Tooltip
                    formatter={(value) => money(value)}
                    contentStyle={{ background: "#1b2530", border: "1px solid #344252", borderRadius: 10 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="Expenses"
                    stroke="#10b981"
                    strokeWidth={3}
                    fill="url(#monthlyGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="panel monthly-category-panel">
            <div className="panel-heading">
              <div>
                <h3>Category Breakdown</h3>
                <p>{selectedMonthName} spending</p>
              </div>
            </div>

            {monthlyCategories.length === 0 ? (
              <p className="empty-month">No expenses recorded for this month.</p>
            ) : (
              <>
                <div className="monthly-donut">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={monthlyCategories}
                        dataKey="amount"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={72}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {monthlyCategories.map((item, i) => (
                          <Cell key={item.name} fill={colorOf(item.name, i)} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => money(value)}
                        contentStyle={{ background: "#1b2530", border: "1px solid #344252", borderRadius: 10 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="donut-center">
                    <strong>{money(month.expense)}</strong>
                    <span>Total spent</span>
                  </div>
                </div>

                <div className="monthly-category-list">
                  {monthlyCategories.map((category, index) => (
                    <div className="monthly-category" key={category.name}>
                      <div className="monthly-category-info">
                        <span>
                          <i style={{ background: colorOf(category.name, index) }} />
                          {category.name}
                        </span>
                        <strong>{money(category.amount)}</strong>
                      </div>
                      <div className="monthly-progress">
                        <span
                          style={{
                            width: `${month.expense ? (category.amount / month.expense) * 100 : 0}%`,
                            background: colorOf(category.name, index),
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* MONTH TRANSACTIONS */}
        <div className="panel monthly-transactions">
          <div className="panel-heading">
            <div>
              <h3>Transactions This Month</h3>
              <p>
                {monthlyTransactions.length} transaction{monthlyTransactions.length === 1 ? "" : "s"} found
              </p>
            </div>
            {monthlyTransactions.length > 6 && (
              <button
                className="text-button pf-text-button"
                onClick={() => navigate(`/transactions?month=${selectedMonth}`)}
              >
                See all <ArrowUpRight size={15} />
              </button>
            )}
          </div>

          {monthlyTransactions.length === 0 ? (
            <p className="empty-month">
              No transactions found for {selectedMonthName}. Add your first transaction to get started.
            </p>
          ) : (
            monthlyTransactions
              .slice(0, 6)
              .map((t) => (
                <TransactionRow
                  key={t.id}
                  t={t}
                  categoryByName={categoryByName}
                  money={money}
                  fmtDate={fmtDate}
                  onEdit={openTransaction}
                />
              ))
          )}
        </div>
      </section>

      {/* RECENT TRANSACTIONS */}
      <section className="panel transactions-panel pf-section-gap">
        <div className="panel-heading">
          <div>
            <h3>Recent Transactions</h3>
            <p>Your latest financial activity</p>
          </div>
          <button className="text-button pf-text-button" onClick={() => navigate("/transactions")}>
            View all <ArrowUpRight size={15} />
          </button>
        </div>

        <div className="transaction-list">
          {recent.length === 0 ? (
            <p className="empty-month">Nothing here yet. Tap “Add Transaction” to record your first one.</p>
          ) : (
            recent.map((t) => (
              <TransactionRow
                key={t.id}
                t={t}
                categoryByName={categoryByName}
                money={money}
                fmtDate={fmtDate}
                onEdit={openTransaction}
              />
            ))
          )}
        </div>
      </section>
    </>
  );
}
