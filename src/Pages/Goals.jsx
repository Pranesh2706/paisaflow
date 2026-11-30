import { useState } from "react";
import { Plus, Target, Pencil, Trash2, PlusCircle, MinusCircle, PartyPopper } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { IconByName } from "../components/CategoryIcon";
import { PageHeader, Panel, EmptyState, Progress, Modal, FormError, Notice } from "../components/ui";
import { daysUntil, currencySymbol } from "../lib/format";

const GOAL_ICONS = ["Target", "Home", "Car", "Plane", "GraduationCap", "Smartphone", "Laptop", "Shield", "Gift", "Baby", "PiggyBank", "HeartPulse"];
const GOAL_COLORS = ["#a5a0ff", "#10b981", "#60a5fa", "#f59e0b", "#f472b6", "#38bdf8", "#f87171", "#c084fc"];

const blank = { name: "", target: "", saved: "", deadline: "", icon: "Target", color: "#a5a0ff" };

export default function Goals() {
  const { goals, settings, money, fmtDate, add, update, remove, contributeToGoal } = useFinance();
  const [modal, setModal] = useState(null);
  const [money_, setMoney_] = useState(null); // { goal, mode: "add" | "withdraw", amount }
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmId, setConfirmId] = useState(null);
  const [notice, setNotice] = useState("");
  const symbol = currencySymbol(settings.currency).trim();

  const pctOf = (g) => (Number(g.target) > 0 ? (Number(g.saved) / Number(g.target)) * 100 : 0);
  const activeGoals = goals.filter((g) => pctOf(g) < 100);
  const doneGoals = goals.filter((g) => pctOf(g) >= 100);
  const totalTarget = goals.reduce((s, g) => s + Number(g.target), 0);
  const totalSaved = goals.reduce((s, g) => s + Number(g.saved || 0), 0);
  const monthlyNeeded = activeGoals.reduce((s, g) => s + (monthlyFor(g) || 0), 0);

  function monthlyFor(g) {
    if (!g.deadline) return null;
    const left = Number(g.target) - Number(g.saved || 0);
    const months = Math.max(1, Math.ceil(daysUntil(g.deadline) / 30.4));
    return left > 0 ? left / months : 0;
  }

  const save = async () => {
    const target = Number(modal.target);
    const saved = Number(modal.saved || 0);
    if (!modal.name.trim()) return setError("Give your goal a name.");
    if (!(target > 0)) return setError("Target amount must be more than 0.");
    if (saved < 0) return setError("Saved amount can't be negative.");
    setSaving(true);
    setError("");
    try {
      const payload = { name: modal.name.trim(), target, saved, deadline: modal.deadline || null, icon: modal.icon, color: modal.color };
      if (modal.id) await update("goals", modal.id, payload);
      else await add("goals", payload);
      setModal(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const saveMoney = async () => {
    const amount = Number(money_.amount);
    if (!(amount > 0)) return setError("Enter an amount more than 0.");
    if (money_.mode === "withdraw" && amount > Number(money_.goal.saved || 0)) return setError("You can't withdraw more than you've saved.");
    setSaving(true);
    setError("");
    try {
      const delta = money_.mode === "add" ? amount : -amount;
      await contributeToGoal(money_.goal, delta);
      const reached = money_.mode === "add" && Number(money_.goal.saved || 0) + amount >= Number(money_.goal.target);
      setNotice(reached ? `🎉 You reached your “${money_.goal.name}” goal!` : `${money(amount)} ${money_.mode === "add" ? "added to" : "withdrawn from"} ${money_.goal.name}.`);
      setMoney_(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const GoalCard = ({ g }) => {
    const pct = pctOf(g);
    const left = Math.max(0, Number(g.target) - Number(g.saved || 0));
    const monthly = monthlyFor(g);
    const days = g.deadline ? daysUntil(g.deadline) : null;
    const done = pct >= 100;
    return (
      <div className="panel pf-goal-card">
        <div className="pf-goal-top">
          <div className="pf-goal-icon" style={{ color: g.color, background: `${g.color}22` }}>
            <IconByName name={g.icon} size={20} />
          </div>
          <div className="pf-goal-title">
            <strong>{g.name}</strong>
            <span>
              {g.deadline
                ? days < 0 && !done
                  ? `Deadline passed (${fmtDate(g.deadline)})`
                  : `By ${fmtDate(g.deadline)}`
                : "No deadline"}
            </span>
          </div>
          <div className="pf-row-actions">
            {confirmId === g.id ? (
              <>
                <button className="pf-btn pf-btn-danger pf-btn-sm" onClick={() => remove("goals", g.id).then(() => setConfirmId(null))}>
                  Delete
                </button>
                <button className="pf-btn pf-btn-sm" onClick={() => setConfirmId(null)}>
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button className="pf-icon-btn" aria-label="Edit goal" onClick={() => { setError(""); setModal({ ...blank, ...g, target: String(g.target), saved: String(g.saved || 0), deadline: g.deadline || "" }); }}>
                  <Pencil size={15} />
                </button>
                <button className="pf-icon-btn pf-icon-danger" aria-label="Delete goal" onClick={() => setConfirmId(g.id)}>
                  <Trash2 size={15} />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="pf-goal-amounts">
          <h2>{money(g.saved || 0)}</h2>
          <span>of {money(g.target)}</span>
        </div>
        <Progress pct={pct} color={done ? "#10b981" : g.color} />
        <div className="pf-goal-meta">
          <span>{pct.toFixed(0)}% saved</span>
          <span>{done ? "Goal reached 🎉" : `${money(left)} to go`}</span>
        </div>
        {!done && monthly !== null && days >= 0 && (
          <p className="pf-goal-hint">
            Save about <strong>{money(monthly)}</strong> a month to reach it on time.
          </p>
        )}

        <div className="pf-goal-actions">
          <button className="pf-btn" onClick={() => { setError(""); setMoney_({ goal: g, mode: "add", amount: "" }); }}>
            <PlusCircle size={15} /> Add money
          </button>
          <button className="pf-btn pf-btn-ghost" disabled={!Number(g.saved)} onClick={() => { setError(""); setMoney_({ goal: g, mode: "withdraw", amount: "" }); }}>
            <MinusCircle size={15} /> Withdraw
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <PageHeader eyebrow="PLAN AHEAD" title="Savings Goals" subtitle="Emergency fund, a new phone, a trip to Goa: save for it step by step.">
        <button className="primary-button" onClick={() => { setError(""); setModal({ ...blank }); }}>
          <Plus size={18} /> New Goal
        </button>
      </PageHeader>

      <div className="monthly-stats">
        <div className="monthly-card">
          <span>Total Saved</span>
          <h2 className="amount-income">{money(totalSaved)}</h2>
          <small>Across {goals.length} goal{goals.length === 1 ? "" : "s"}</small>
        </div>
        <div className="monthly-card">
          <span>Total Target</span>
          <h2>{money(totalTarget)}</h2>
          <small>{totalTarget ? `${((totalSaved / totalTarget) * 100).toFixed(0)}% complete overall` : "No goals yet"}</small>
        </div>
        <div className="monthly-card">
          <span>Needed Per Month</span>
          <h2>{money(monthlyNeeded)}</h2>
          <small>To hit every deadline on time</small>
        </div>
      </div>

      {goals.length === 0 ? (
        <Panel>
          <EmptyState
            icon={Target}
            title="No savings goals yet"
            text="Create a goal with a target and a deadline. PaisaFlow will tell you how much to save each month."
            action={
              <button className="primary-button" onClick={() => setModal({ ...blank })}>
                <Plus size={16} /> Create a goal
              </button>
            }
          />
        </Panel>
      ) : (
        <>
          {activeGoals.length > 0 && (
            <div className="pf-goal-grid">
              {activeGoals.map((g) => (
                <GoalCard key={g.id} g={g} />
              ))}
            </div>
          )}
          {doneGoals.length > 0 && (
            <>
              <h3 className="pf-section-title">
                <PartyPopper size={17} /> Completed
              </h3>
              <div className="pf-goal-grid">
                {doneGoals.map((g) => (
                  <GoalCard key={g.id} g={g} />
                ))}
              </div>
            </>
          )}
        </>
      )}

      <Modal open={Boolean(modal)} onClose={() => setModal(null)} onSubmit={save} title={modal?.id ? "Edit Goal" : "New Savings Goal"} subtitle="What are you saving for?">
        {modal && (
          <>
            <label>Goal name</label>
            <input autoFocus placeholder="e.g. Emergency fund" value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} maxLength={60} />
            <div className="pf-form-row">
              <div>
                <label>Target ({symbol})</label>
                <input type="number" min="1" value={modal.target} onChange={(e) => setModal({ ...modal, target: e.target.value })} />
              </div>
              <div>
                <label>Already saved ({symbol})</label>
                <input type="number" min="0" value={modal.saved} onChange={(e) => setModal({ ...modal, saved: e.target.value })} placeholder="0" />
              </div>
            </div>
            <label>Target date (optional)</label>
            <input type="date" value={modal.deadline} onChange={(e) => setModal({ ...modal, deadline: e.target.value })} />
            <label>Icon</label>
            <div className="pf-icon-picker">
              {GOAL_ICONS.map((name) => (
                <button type="button" key={name} className={modal.icon === name ? "active" : ""} onClick={() => setModal({ ...modal, icon: name })} aria-label={name}>
                  <IconByName name={name} size={17} />
                </button>
              ))}
            </div>
            <label>Colour</label>
            <div className="pf-color-picker">
              {GOAL_COLORS.map((c) => (
                <button type="button" key={c} style={{ background: c }} className={modal.color === c ? "active" : ""} onClick={() => setModal({ ...modal, color: c })} aria-label={c} />
              ))}
            </div>
            <FormError message={error} />
            <button className="primary-button modal-submit" type="submit" disabled={saving}>
              {saving ? "Saving..." : modal.id ? "Save Changes" : "Create Goal"}
            </button>
          </>
        )}
      </Modal>

      <Modal
        open={Boolean(money_)}
        onClose={() => setMoney_(null)}
        onSubmit={saveMoney}
        title={money_?.mode === "withdraw" ? "Withdraw Money" : "Add Money"}
        subtitle={money_ ? `${money_.goal.name}: ${money(money_.goal.saved || 0)} saved so far` : ""}
      >
        {money_ && (
          <>
            <label>Amount ({symbol})</label>
            <input autoFocus type="number" min="1" value={money_.amount} onChange={(e) => setMoney_({ ...money_, amount: e.target.value })} />
            <FormError message={error} />
            <button className="primary-button modal-submit" type="submit" disabled={saving}>
              {saving ? "Saving..." : money_.mode === "withdraw" ? "Withdraw" : "Add to Goal"}
            </button>
          </>
        )}
      </Modal>

      <Notice message={notice} onDone={() => setNotice("")} />
    </>
  );
}
