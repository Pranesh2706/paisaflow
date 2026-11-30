import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Search, Download, Pencil, Trash2, ArrowLeftRight, X } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { useLayout } from "../layout/AppLayout";
import CategoryIcon from "../components/CategoryIcon";
import { PageHeader, EmptyState } from "../components/ui";
import { PAYMENT_METHODS } from "../components/TransactionModal";
import { totals } from "../lib/stats";
import { toCSV, downloadFile, todayISO } from "../lib/format";

const PAGE = 25;

export default function Transactions() {
  const { transactions, categories, categoryByName, money, fmtDate, remove } = useFinance();
  const { openTransaction } = useLayout();
  const [params, setParams] = useSearchParams();
  const searchRef = useRef(null);

  const [query, setQuery] = useState("");
  const [month, setMonth] = useState(params.get("month") || "");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [method, setMethod] = useState("all");
  const [sort, setSort] = useState("newest");
  const [shown, setShown] = useState(PAGE);
  const [confirmId, setConfirmId] = useState(null);
  const [error, setError] = useState("");

  // Topbar search icon opens this page with ?search=1
  useEffect(() => {
    if (params.get("search")) {
      searchRef.current?.focus();
      params.delete("search");
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  useEffect(() => setShown(PAGE), [query, month, type, category, method, sort]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = transactions.filter(
      (t) =>
        (!month || t.date?.startsWith(month)) &&
        (type === "all" || t.type === type) &&
        (category === "all" || t.category === category) &&
        (method === "all" || t.paymentMethod === method) &&
        (!q ||
          t.name?.toLowerCase().includes(q) ||
          t.category?.toLowerCase().includes(q) ||
          t.note?.toLowerCase().includes(q) ||
          String(t.amount).includes(q))
    );
    const by = {
      newest: (a, b) => b.date.localeCompare(a.date),
      oldest: (a, b) => a.date.localeCompare(b.date),
      high: (a, b) => b.amount - a.amount,
      low: (a, b) => a.amount - b.amount,
    }[sort];
    return list.sort(by);
  }, [transactions, query, month, type, category, method, sort]);

  const sum = totals(filtered);
  const hasFilters = query || month || type !== "all" || category !== "all" || method !== "all";

  const clearFilters = () => {
    setQuery("");
    setMonth("");
    setType("all");
    setCategory("all");
    setMethod("all");
  };

  const exportCSV = () => {
    const rows = filtered.map((t) => ({
      Date: t.date,
      Title: t.name,
      Type: t.type,
      Category: t.category,
      Amount: t.amount,
      "Paid via": t.paymentMethod || "",
      Note: t.note || "",
    }));
    downloadFile(`paisaflow-transactions-${todayISO()}.csv`, toCSV(rows));
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await remove("transactions", id);
      setConfirmId(null);
    } catch (e) {
      setError(e.message);
    }
  };

  // Group the visible rows by date for easier scanning.
  const groups = [];
  filtered.slice(0, shown).forEach((t) => {
    const last = groups[groups.length - 1];
    if (sort.startsWith("new") || sort.startsWith("old")) {
      if (last && last.date === t.date) last.items.push(t);
      else groups.push({ date: t.date, items: [t] });
    } else if (last) last.items.push(t);
    else groups.push({ date: null, items: [t] });
  });

  return (
    <>
      <PageHeader eyebrow="ALL ACTIVITY" title="Transactions" subtitle="Search, filter, edit and export every rupee in and out.">
        <button className="pf-btn" onClick={exportCSV} disabled={!filtered.length}>
          <Download size={16} /> Export CSV
        </button>
        <button className="primary-button" onClick={() => openTransaction()}>
          <Plus size={18} /> Add Transaction
        </button>
      </PageHeader>

      <div className="monthly-stats">
        <div className="monthly-card">
          <span>Income {hasFilters ? "(filtered)" : ""}</span>
          <h2 className="amount-income">{money(sum.income)}</h2>
          <small>{filtered.filter((t) => t.type === "income").length} entries</small>
        </div>
        <div className="monthly-card">
          <span>Expenses {hasFilters ? "(filtered)" : ""}</span>
          <h2>{money(sum.expense)}</h2>
          <small className="trend-negative">{filtered.filter((t) => t.type === "expense").length} entries</small>
        </div>
        <div className="monthly-card">
          <span>Net</span>
          <h2 className={sum.savings < 0 ? "trend-negative" : ""}>{money(sum.savings)}</h2>
          <small>{filtered.length} transactions</small>
        </div>
      </div>

      <section className="panel">
        <div className="pf-filters">
          <div className="pf-search">
            <Search size={16} />
            <input
              ref={searchRef}
              placeholder="Search title, category, note or amount"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <input className="pf-input" type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month" />
          <select className="pf-input" value={type} onChange={(e) => setType(e.target.value)} aria-label="Type">
            <option value="all">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          <select className="pf-input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <select className="pf-input" value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Payment method">
            <option value="all">All methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <select className="pf-input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="high">Highest amount</option>
            <option value="low">Lowest amount</option>
          </select>
          {hasFilters && (
            <button className="pf-btn pf-btn-ghost" onClick={clearFilters}>
              <X size={14} /> Clear
            </button>
          )}
        </div>

        {error && <div className="pf-form-error">{error}</div>}

        {filtered.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title={hasFilters ? "No transactions match these filters" : "No transactions yet"}
            text={hasFilters ? "Try clearing a filter or searching for something else." : "Add your income and expenses to start tracking."}
            action={
              hasFilters ? (
                <button className="pf-btn" onClick={clearFilters}>Clear filters</button>
              ) : (
                <button className="primary-button" onClick={() => openTransaction()}>
                  <Plus size={16} /> Add Transaction
                </button>
              )
            }
          />
        ) : (
          <div className="transaction-list">
            {groups.map((g, gi) => (
              <div key={g.date || gi}>
                {g.date && <div className="pf-date-group">{fmtDate(g.date)}</div>}
                {g.items.map((t) => (
                  <div className="transaction-row" key={t.id}>
                    <CategoryIcon category={t.category} categoryByName={categoryByName} />
                    <div className="transaction-info">
                      <strong>{t.name}</strong>
                      <span>
                        {t.category}
                        {!g.date && ` · ${fmtDate(t.date)}`}
                        {t.paymentMethod ? ` · ${t.paymentMethod}` : ""}
                        {t.note ? ` · ${t.note}` : ""}
                      </span>
                    </div>
                    <strong className={t.type === "income" ? "amount-income" : "amount-expense"}>
                      {t.type === "income" ? "+" : "-"}
                      {money(t.amount)}
                    </strong>
                    <div className="pf-row-actions">
                      {confirmId === t.id ? (
                        <>
                          <button className="pf-btn pf-btn-danger pf-btn-sm" onClick={() => handleDelete(t.id)}>
                            Delete
                          </button>
                          <button className="pf-btn pf-btn-sm" onClick={() => setConfirmId(null)}>
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button className="pf-icon-btn" title="Edit" aria-label="Edit" onClick={() => openTransaction(t)}>
                            <Pencil size={15} />
                          </button>
                          <button className="pf-icon-btn pf-icon-danger" title="Delete" aria-label="Delete" onClick={() => setConfirmId(t.id)}>
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ))}
            {shown < filtered.length && (
              <button className="pf-btn pf-load-more" onClick={() => setShown((s) => s + PAGE)}>
                Show more ({filtered.length - shown} left)
              </button>
            )}
          </div>
        )}
      </section>
    </>
  );
}
