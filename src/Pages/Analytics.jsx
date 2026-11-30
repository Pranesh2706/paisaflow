import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { ChartNoAxesCombined, TrendingUp, TrendingDown, Award, Download } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { PageHeader, Panel, EmptyState } from "../components/ui";
import { totals } from "../lib/stats";
import { lastMonths, monthName, currentMonth, compact, currencySymbol, toCSV, downloadFile, todayISO } from "../lib/format";

const fallback = ["#10b981", "#818cf8", "#f59e0b", "#f472b6", "#60a5fa", "#a78bfa", "#f87171", "#38bdf8"];
const tooltipStyle = { background: "#1b2530", border: "1px solid #344252", borderRadius: 10 };

export default function Analytics() {
  const { transactions, categoryByName, settings, money } = useFinance();
  const [range, setRange] = useState(6);
  const [endMonth, setEndMonth] = useState(currentMonth());
  const symbol = currencySymbol(settings.currency).trim();

  const months = useMemo(() => lastMonths(range, endMonth), [range, endMonth]);
  const inRange = useMemo(
    () => transactions.filter((t) => months.includes(t.date?.slice(0, 7))),
    [transactions, months]
  );

  const series = months.map((m) => {
    const s = totals(transactions, m);
    return { key: m, month: monthName(m, true), income: s.income, expense: s.expense, savings: s.savings };
  });

  const sum = totals(inRange);
  const avgExpense = sum.expense / range;
  const avgIncome = sum.income / range;
  const withSpend = series.filter((s) => s.expense > 0);
  const peak = withSpend.length ? withSpend.reduce((a, b) => (b.expense > a.expense ? b : a)) : null;
  const lowest = withSpend.length ? withSpend.reduce((a, b) => (b.expense < a.expense ? b : a)) : null;

  const categories = useMemo(() => {
    const map = {};
    inRange
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        const k = t.category || "Others";
        map[k] = map[k] || { name: k, amount: 0, count: 0 };
        map[k].amount += Number(t.amount) || 0;
        map[k].count += 1;
      });
    return Object.values(map).sort((a, b) => b.amount - a.amount);
  }, [inRange]);

  const methods = useMemo(() => {
    const map = {};
    inRange
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        const k = t.paymentMethod || "Not set";
        map[k] = (map[k] || 0) + (Number(t.amount) || 0);
      });
    return Object.entries(map)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [inRange]);

  const biggest = [...inRange]
    .filter((t) => t.type === "expense")
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  const colorOf = (name, i) => categoryByName[name]?.color || fallback[i % fallback.length];

  const exportReport = () => {
    const rows = series.map((s) => ({
      Month: monthName(s.key),
      Income: s.income,
      Expenses: s.expense,
      Savings: s.savings,
      "Savings rate %": s.income ? ((s.savings / s.income) * 100).toFixed(1) : "",
    }));
    downloadFile(`paisaflow-report-${todayISO()}.csv`, toCSV(rows));
  };

  return (
    <>
      <PageHeader eyebrow="INSIGHTS" title="Analytics" subtitle={`${monthName(months[0])} – ${monthName(endMonth)}`}>
        <div className="pf-segment">
          {[3, 6, 12].map((n) => (
            <button key={n} className={range === n ? "active" : ""} onClick={() => setRange(n)}>
              {n}M
            </button>
          ))}
        </div>
        <input
          className="pf-input"
          type="month"
          value={endMonth}
          onChange={(e) => e.target.value && setEndMonth(e.target.value)}
          aria-label="End month"
        />
        <button className="pf-btn" onClick={exportReport}>
          <Download size={16} /> Export
        </button>
      </PageHeader>

      {inRange.length === 0 ? (
        <Panel>
          <EmptyState
            icon={ChartNoAxesCombined}
            title="No data for this period"
            text="Add some transactions or pick a different date range to see your analytics."
          />
        </Panel>
      ) : (
        <>
          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-heading">
                <span>Total Income</span>
                <div className="stat-icon income-icon">
                  <TrendingUp size={17} />
                </div>
              </div>
              <h2>{money(sum.income)}</h2>
              <p>Avg {money(avgIncome)} / month</p>
            </div>
            <div className="stat-card">
              <div className="stat-heading">
                <span>Total Expenses</span>
                <div className="stat-icon expense-icon">
                  <TrendingDown size={17} />
                </div>
              </div>
              <h2>{money(sum.expense)}</h2>
              <p>Avg {money(avgExpense)} / month</p>
            </div>
            <div className="stat-card">
              <div className="stat-heading">
                <span>Net Savings</span>
                <div className="stat-icon savings-icon">
                  <Award size={17} />
                </div>
              </div>
              <h2 className={sum.savings < 0 ? "trend-negative" : ""}>{money(sum.savings)}</h2>
              <p>{sum.rate === null ? "No income in range" : `${sum.rate.toFixed(1)}% savings rate`}</p>
            </div>
            <div className="stat-card">
              <div className="stat-heading">
                <span>Highest Spend Month</span>
              </div>
              <h2>{peak ? peak.month : "—"}</h2>
              <p>
                {peak ? money(peak.expense) : ""}
                {lowest && lowest !== peak ? ` · lowest ${lowest.month} (${money(lowest.expense)})` : ""}
              </p>
            </div>
          </section>

          <section className="monthly-content pf-section-gap">
            <Panel title="Income vs Expenses" subtitle="Month by month">
              <div className="monthly-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series} barGap={4}>
                    <CartesianGrid stroke="#27313d" vertical={false} strokeDasharray="4 5" />
                    <XAxis dataKey="month" stroke="#758293" tickLine={false} axisLine={false} />
                    <YAxis stroke="#758293" tickLine={false} axisLine={false} tickFormatter={(v) => `${symbol}${compact(v)}`} />
                    <Tooltip formatter={(v) => money(v)} contentStyle={tooltipStyle} cursor={{ fill: "#ffffff08" }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="income" name="Income" fill="#10b981" radius={[5, 5, 0, 0]} maxBarSize={26} />
                    <Bar dataKey="expense" name="Expenses" fill="#e77b88" radius={[5, 5, 0, 0]} maxBarSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel title="Where It Went" subtitle="Expenses by category">
              {categories.length === 0 ? (
                <p className="empty-month">No expenses in this period.</p>
              ) : (
                <>
                  <div className="monthly-donut">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={categories} dataKey="amount" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={3} stroke="none">
                          {categories.map((c, i) => (
                            <Cell key={c.name} fill={colorOf(c.name, i)} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => money(v)} contentStyle={tooltipStyle} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-center">
                      <strong>{money(sum.expense)}</strong>
                      <span>{range} months</span>
                    </div>
                  </div>
                  <div className="monthly-category-list">
                    {categories.slice(0, 6).map((c, i) => (
                      <div key={c.name}>
                        <div className="monthly-category-info">
                          <span>
                            <i style={{ background: colorOf(c.name, i) }} />
                            {c.name}
                          </span>
                          <strong>
                            {money(c.amount)} · {((c.amount / sum.expense) * 100).toFixed(0)}%
                          </strong>
                        </div>
                        <div className="monthly-progress">
                          <span style={{ width: `${(c.amount / sum.expense) * 100}%`, background: colorOf(c.name, i) }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Panel>
          </section>

          <Panel className="pf-section-gap" title="Savings Trend" subtitle="Income minus expenses each month">
            <div className="monthly-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series}>
                  <CartesianGrid stroke="#27313d" vertical={false} strokeDasharray="4 5" />
                  <XAxis dataKey="month" stroke="#758293" tickLine={false} axisLine={false} />
                  <YAxis stroke="#758293" tickLine={false} axisLine={false} tickFormatter={(v) => `${symbol}${compact(v)}`} />
                  <Tooltip formatter={(v) => money(v)} contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="savings" name="Savings" stroke="#a5a0ff" strokeWidth={3} dot={{ r: 4, fill: "#a5a0ff" }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <section className="pf-two-col pf-section-gap">
            <Panel title="Category Details" subtitle="Total, number of payments and monthly average">
              <table className="pf-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Payments</th>
                    <th>Avg / month</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c, i) => (
                    <tr key={c.name}>
                      <td>
                        <span className="pf-dot" style={{ background: colorOf(c.name, i) }} />
                        {c.name}
                      </td>
                      <td>{c.count}</td>
                      <td>{money(c.amount / range)}</td>
                      <td className="pf-strong">{money(c.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>

            <div className="pf-stack">
              <Panel title="Payment Methods" subtitle="How you pay for expenses">
                <div className="monthly-category-list">
                  {methods.map((m, i) => (
                    <div key={m.name}>
                      <div className="monthly-category-info">
                        <span>{m.name}</span>
                        <strong>
                          {money(m.amount)} · {sum.expense ? ((m.amount / sum.expense) * 100).toFixed(0) : 0}%
                        </strong>
                      </div>
                      <div className="monthly-progress">
                        <span style={{ width: `${sum.expense ? (m.amount / sum.expense) * 100 : 0}%`, background: fallback[i % fallback.length] }} />
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel title="Biggest Expenses" subtitle="Top 5 in this period">
                <div className="transaction-list">
                  {biggest.map((t) => (
                    <div className="transaction-row" key={t.id}>
                      <div className="transaction-info">
                        <strong>{t.name}</strong>
                        <span>
                          {t.category} · {monthName(t.date.slice(0, 7), true)}
                        </span>
                      </div>
                      <strong className="amount-expense">{money(t.amount)}</strong>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          </section>
        </>
      )}
    </>
  );
}
