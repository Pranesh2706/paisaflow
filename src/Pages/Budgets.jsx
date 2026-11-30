import { useState } from "react";
import { Plus, CalendarDays, Pencil, Trash2, Wallet } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import CategoryIcon from "../components/CategoryIcon";
import { PageHeader, Panel, EmptyState, Progress, Modal, FormError } from "../components/ui";
import { spentFor, budgetLevel, byCategory } from "../lib/stats";
import { currentMonth, monthName, currencySymbol } from "../lib/format";

export default function Budgets() {
  const { transactions, budgets, categories, categoryByName, settings, money, add, update, remove } = useFinance();
  const [month, setMonth] = useState(currentMonth());
  const [modal, setModal] = useState(null); // { id?, category, limit }
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmId, setConfirmId] = useState(null);

  const alertAt = Number(settings.budgetAlertPercent) || 80;
  const rows = budgets
    .map((b) => {
      const spent = spentFor(transactions, b.category, month);
      return { ...b, spent, remaining: Number(b.limit) - spent, ...budgetLevel(spent, Number(b.limit), alertAt) };
    })
    .sort((a, b) => b.pct - a.pct);

  const totalLimit = rows.reduce((s, b) => s + Number(b.limit), 0);
  const totalSpent = rows.reduce((s, b) => s + b.spent, 0);
  const overall = budgetLevel(totalSpent, totalLimit, alertAt);

  const budgeted = new Set(budgets.map((b) => b.category));
  const unbudgeted = byCategory(transactions, month).filter((c) => !budgeted.has(c.name));
  const freeCategories = categories.filter((c) => c.type === "expense" && (!budgeted.has(c.name) || c.name === modal?.originalCategory));

  // Days left, for the "per day" hint on the current month.
  const isCurrent = month === currentMonth();
  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const daysLeft = isCurrent ? daysInMonth - new Date().getDate() + 1 : 0;

  const openNew = (category) => {
    setError("");
    setModal({ category: category || freeCategories[0]?.name || "", limit: "" });
  };
  const openEdit = (b) => {
    setError("");
    setModal({ id: b.id, category: b.category, originalCategory: b.category, limit: String(b.limit) });
  };

  const save = async () => {
    const limit = Number(modal.limit);
    if (!modal.category) return setError("Pick a category.");
    if (!(limit > 0)) return setError("Limit must be more than 0.");
    setSaving(true);
    setError("");
    try {
      if (modal.id) await update("budgets", modal.id, { category: modal.category, limit });
      else await add("budgets", { category: modal.category, limit });
      setModal(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="SPENDING LIMITS" title="Budgets" subtitle="Monthly limits per category. They repeat every month automatically.">
        <div className="month-picker">
          <CalendarDays size={17} />
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </div>
        <button className="primary-button" onClick={() => openNew()} disabled={!freeCategories.length}>
          <Plus size={18} /> New Budget
        </button>
      </PageHeader>

      <div className="monthly-stats">
        <div className="monthly-card">
          <span>Total Budget</span>
          <h2>{money(totalLimit)}</h2>
          <small>{rows.length} categor{rows.length === 1 ? "y" : "ies"} budgeted</small>
        </div>
        <div className="monthly-card">
          <span>Spent in {monthName(month)}</span>
          <h2>{money(totalSpent)}</h2>
          <small className={overall.level === "over" ? "trend-negative" : overall.level === "warn" ? "pf-warn-text" : ""}>
            {totalLimit ? `${overall.pct.toFixed(0)}% of total budget` : "No budgets set"}
          </small>
        </div>
        <div className="monthly-card">
          <span>Remaining</span>
          <h2 className={totalLimit - totalSpent < 0 ? "trend-negative" : ""}>{money(totalLimit - totalSpent)}</h2>
          <small>
            {isCurrent && totalLimit - totalSpent > 0
              ? `≈ ${money((totalLimit - totalSpent) / daysLeft)} per day for ${daysLeft} day${daysLeft === 1 ? "" : "s"}`
              : isCurrent
                ? "Budget fully used"
                : "Month closed"}
          </small>
        </div>
      </div>

      <Panel title="Category Budgets" subtitle={`Alerts at ${alertAt}% (change in Settings)`}>
        {rows.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No budgets yet"
            text="Set a monthly limit for categories like Food or Shopping and PaisaFlow will warn you before you overspend."
            action={
              <button className="primary-button" onClick={() => openNew()}>
                <Plus size={16} /> Create a budget
              </button>
            }
          />
        ) : (
          <div className="pf-budget-list">
            {rows.map((b) => (
              <div className="pf-budget-row" key={b.id}>
                <CategoryIcon category={b.category} categoryByName={categoryByName} />
                <div className="pf-budget-main">
                  <div className="monthly-category-info">
                    <span className="pf-strong">{b.category}</span>
                    <strong>
                      {money(b.spent)} <span className="pf-muted-inline">of {money(b.limit)}</span>
                    </strong>
                  </div>
                  <Progress pct={b.pct} level={b.level} />
                  <div className="pf-budget-foot">
                    <span className={b.level === "over" ? "trend-negative" : b.level === "warn" ? "pf-warn-text" : "pf-muted-inline"}>
                      {b.level === "over"
                        ? `Over by ${money(-b.remaining)}`
                        : `${money(b.remaining)} left · ${b.pct.toFixed(0)}% used`}
                    </span>
                  </div>
                </div>
                <div className="pf-row-actions">
                  {confirmId === b.id ? (
                    <>
                      <button className="pf-btn pf-btn-danger pf-btn-sm" onClick={() => remove("budgets", b.id).then(() => setConfirmId(null))}>
                        Delete
                      </button>
                      <button className="pf-btn pf-btn-sm" onClick={() => setConfirmId(null)}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="pf-icon-btn" aria-label="Edit budget" onClick={() => openEdit(b)}>
                        <Pencil size={15} />
                      </button>
                      <button className="pf-icon-btn pf-icon-danger" aria-label="Delete budget" onClick={() => setConfirmId(b.id)}>
                        <Trash2 size={15} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {unbudgeted.length > 0 && (
        <Panel className="pf-section-gap" title="Spending Without a Budget" subtitle={`Categories you spent on in ${monthName(month)} with no limit set`}>
          <div className="transaction-list">
            {unbudgeted.map((c) => (
              <div className="transaction-row" key={c.name}>
                <CategoryIcon category={c.name} categoryByName={categoryByName} />
                <div className="transaction-info">
                  <strong>{c.name}</strong>
                  <span>{money(c.amount)} spent</span>
                </div>
                {categoryByName[c.name] && (
                  <button className="pf-btn pf-btn-sm" onClick={() => openNew(c.name)}>
                    <Plus size={14} /> Set budget
                  </button>
                )}
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        onSubmit={save}
        title={modal?.id ? "Edit Budget" : "New Budget"}
        subtitle="This limit applies to every month."
      >
        {modal && (
          <>
            <label>Category</label>
            <select value={modal.category} onChange={(e) => setModal({ ...modal, category: e.target.value })}>
              {freeCategories.map((c) => (
                <option key={c.id}>{c.name}</option>
              ))}
            </select>
            <label>Monthly limit ({currencySymbol(settings.currency).trim()})</label>
            <input
              autoFocus
              type="number"
              min="1"
              step="1"
              placeholder="e.g. 8000"
              value={modal.limit}
              onChange={(e) => setModal({ ...modal, limit: e.target.value })}
            />
            {modal.category && (
              <small className="pf-muted-small">
                Last month you spent {money(spentFor(transactions, modal.category, prevMonth()))} on {modal.category}.
              </small>
            )}
            <FormError message={error} />
            <button className="primary-button modal-submit" type="submit" disabled={saving}>
              {saving ? "Saving..." : modal.id ? "Save Changes" : "Create Budget"}
            </button>
          </>
        )}
      </Modal>
    </>
  );
}

function prevMonth() {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
