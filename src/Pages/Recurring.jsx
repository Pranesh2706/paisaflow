import { useState } from "react";
import { Plus, Repeat, Pencil, Trash2, CheckCircle2, Pause, Play } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import CategoryIcon from "../components/CategoryIcon";
import { PageHeader, Panel, EmptyState, Modal, FormError, Notice } from "../components/ui";
import { PAYMENT_METHODS } from "../components/TransactionModal";
import { FREQUENCIES, daysUntil, todayISO, currencySymbol } from "../lib/format";

// Converts any frequency to a monthly amount for the summary cards.
const perMonth = (amount, frequency) =>
  Number(amount) * ({ weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 }[frequency] || 1);

const blank = { name: "", amount: "", type: "expense", category: "", frequency: "monthly", nextDate: todayISO(), paymentMethod: "UPI", active: true };

function dueLabel(iso) {
  const d = daysUntil(iso);
  if (d < 0) return { text: `Overdue by ${-d} day${d === -1 ? "" : "s"}`, tone: "over" };
  if (d === 0) return { text: "Due today", tone: "warn" };
  if (d <= 3) return { text: `Due in ${d} day${d === 1 ? "" : "s"}`, tone: "warn" };
  return { text: `In ${d} days`, tone: "ok" };
}

export default function Recurring() {
  const { recurring, categories, categoryByName, settings, money, fmtDate, add, update, remove, postRecurring } = useFinance();
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [notice, setNotice] = useState("");

  const active = recurring.filter((r) => r.active !== false);
  const monthlyOut = active.filter((r) => r.type === "expense").reduce((s, r) => s + perMonth(r.amount, r.frequency), 0);
  const monthlyIn = active.filter((r) => r.type === "income").reduce((s, r) => s + perMonth(r.amount, r.frequency), 0);
  const due = active.filter((r) => daysUntil(r.nextDate) <= 0);

  const sorted = [...recurring].sort(
    (a, b) => (a.active === false) - (b.active === false) || String(a.nextDate).localeCompare(String(b.nextDate))
  );

  const options = categories.filter((c) => c.type === (modal?.type || "expense"));

  const save = async () => {
    const amount = Number(modal.amount);
    if (!modal.name.trim()) return setError("Please enter a name.");
    if (!(amount > 0)) return setError("Amount must be more than 0.");
    if (!modal.nextDate) return setError("Pick the next due date.");
    const category = options.some((c) => c.name === modal.category) ? modal.category : options[0]?.name || "Others";
    const payload = {
      name: modal.name.trim(),
      amount,
      type: modal.type,
      category,
      frequency: modal.frequency,
      nextDate: modal.nextDate,
      paymentMethod: modal.paymentMethod,
      active: modal.active !== false,
    };
    setSaving(true);
    setError("");
    try {
      if (modal.id) await update("recurring", modal.id, payload);
      else await add("recurring", payload);
      setModal(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const record = async (r) => {
    setBusyId(r.id);
    try {
      await postRecurring(r);
      setNotice(`${r.name} recorded as a transaction.`);
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const recordAllDue = async () => {
    for (const r of due) await record(r);
    setNotice(`${due.length} due item${due.length === 1 ? "" : "s"} recorded.`);
  };

  return (
    <>
      <PageHeader eyebrow="BILLS & SUBSCRIPTIONS" title="Recurring" subtitle="Rent, EMIs, subscriptions, salary: anything that repeats.">
        {due.length > 0 && (
          <button className="pf-btn" onClick={recordAllDue}>
            <CheckCircle2 size={16} /> Record {due.length} due
          </button>
        )}
        <button
          className="primary-button"
          onClick={() => {
            setError("");
            setModal({ ...blank, nextDate: todayISO() });
          }}
        >
          <Plus size={18} /> Add Recurring
        </button>
      </PageHeader>

      <div className="monthly-stats">
        <div className="monthly-card">
          <span>Monthly Commitments</span>
          <h2>{money(monthlyOut)}</h2>
          <small className="trend-negative">{active.filter((r) => r.type === "expense").length} active bills & subscriptions</small>
        </div>
        <div className="monthly-card">
          <span>Monthly Recurring Income</span>
          <h2 className="amount-income">{money(monthlyIn)}</h2>
          <small>{active.filter((r) => r.type === "income").length} income sources</small>
        </div>
        <div className="monthly-card">
          <span>Left After Commitments</span>
          <h2 className={monthlyIn - monthlyOut < 0 ? "trend-negative" : ""}>{money(monthlyIn - monthlyOut)}</h2>
          <small>Yearly bills ≈ {money(monthlyOut * 12)}</small>
        </div>
      </div>

      <Panel title="All Recurring Items" subtitle="“Record” adds it to Transactions and moves the due date forward">
        {sorted.length === 0 ? (
          <EmptyState
            icon={Repeat}
            title="Nothing recurring yet"
            text="Add rent, Netflix, phone recharge, SIPs or your salary to see them coming and record them in one tap."
            action={
              <button className="primary-button" onClick={() => setModal({ ...blank })}>
                <Plus size={16} /> Add your first one
              </button>
            }
          />
        ) : (
          <div className="transaction-list">
            {sorted.map((r) => {
              const paused = r.active === false;
              const dueInfo = dueLabel(r.nextDate);
              return (
                <div className={`transaction-row ${paused ? "pf-paused" : ""}`} key={r.id}>
                  <CategoryIcon category={r.category} categoryByName={categoryByName} />
                  <div className="transaction-info">
                    <strong>{r.name}</strong>
                    <span>
                      {FREQUENCIES.find((f) => f.value === r.frequency)?.label} · {r.category}
                      {paused ? " · Paused" : ` · Next ${fmtDate(r.nextDate)}`}
                    </span>
                  </div>
                  {!paused && <span className={`pf-chip pf-chip-${dueInfo.tone}`}>{dueInfo.text}</span>}
                  <strong className={r.type === "income" ? "amount-income" : "amount-expense"}>
                    {r.type === "income" ? "+" : "-"}
                    {money(r.amount)}
                  </strong>
                  <div className="pf-row-actions">
                    {confirmId === r.id ? (
                      <>
                        <button className="pf-btn pf-btn-danger pf-btn-sm" onClick={() => remove("recurring", r.id).then(() => setConfirmId(null))}>
                          Delete
                        </button>
                        <button className="pf-btn pf-btn-sm" onClick={() => setConfirmId(null)}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        {!paused && (
                          <button className="pf-btn pf-btn-sm" disabled={busyId === r.id} onClick={() => record(r)} title="Add as a transaction">
                            <CheckCircle2 size={14} /> Record
                          </button>
                        )}
                        <button
                          className="pf-icon-btn"
                          aria-label={paused ? "Resume" : "Pause"}
                          title={paused ? "Resume" : "Pause"}
                          onClick={() => update("recurring", r.id, { active: paused })}
                        >
                          {paused ? <Play size={15} /> : <Pause size={15} />}
                        </button>
                        <button
                          className="pf-icon-btn"
                          aria-label="Edit"
                          onClick={() => {
                            setError("");
                            setModal({ ...blank, ...r, amount: String(r.amount) });
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                        <button className="pf-icon-btn pf-icon-danger" aria-label="Delete" onClick={() => setConfirmId(r.id)}>
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <Modal open={Boolean(modal)} onClose={() => setModal(null)} onSubmit={save} title={modal?.id ? "Edit Recurring" : "Add Recurring"} subtitle="Bills, subscriptions, EMIs or regular income.">
        {modal && (
          <>
            <label>Type</label>
            <div className="type-switch">
              <button type="button" className={modal.type === "expense" ? "selected-expense" : ""} onClick={() => setModal({ ...modal, type: "expense" })}>
                Expense
              </button>
              <button type="button" className={modal.type === "income" ? "selected-income" : ""} onClick={() => setModal({ ...modal, type: "income" })}>
                Income
              </button>
            </div>
            <label>Name</label>
            <input autoFocus placeholder="e.g. House rent, Netflix, Salary" value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} maxLength={80} />
            <div className="pf-form-row">
              <div>
                <label>Amount ({currencySymbol(settings.currency).trim()})</label>
                <input type="number" min="0.01" step="0.01" value={modal.amount} onChange={(e) => setModal({ ...modal, amount: e.target.value })} />
              </div>
              <div>
                <label>Repeats</label>
                <select value={modal.frequency} onChange={(e) => setModal({ ...modal, frequency: e.target.value })}>
                  {FREQUENCIES.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="pf-form-row">
              <div>
                <label>Category</label>
                <select value={options.some((c) => c.name === modal.category) ? modal.category : options[0]?.name} onChange={(e) => setModal({ ...modal, category: e.target.value })}>
                  {options.map((c) => (
                    <option key={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label>Next due date</label>
                <input type="date" value={modal.nextDate} onChange={(e) => setModal({ ...modal, nextDate: e.target.value })} />
              </div>
            </div>
            <label>Paid via</label>
            <select value={modal.paymentMethod} onChange={(e) => setModal({ ...modal, paymentMethod: e.target.value })}>
              {PAYMENT_METHODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <FormError message={error} />
            <button className="primary-button modal-submit" type="submit" disabled={saving}>
              {saving ? "Saving..." : modal.id ? "Save Changes" : "Add Recurring"}
            </button>
          </>
        )}
      </Modal>

      <Notice message={notice} onDone={() => setNotice("")} />
    </>
  );
}
