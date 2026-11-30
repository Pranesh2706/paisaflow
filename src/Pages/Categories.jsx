import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import CategoryIcon, { ICONS, IconByName } from "../components/CategoryIcon";
import { PageHeader, Panel, Modal, FormError } from "../components/ui";
import { currentMonth } from "../lib/format";

const COLORS = ["#10b981", "#34d399", "#f59e0b", "#fbbf24", "#60a5fa", "#38bdf8", "#818cf8", "#a78bfa", "#c084fc", "#f472b6", "#f87171", "#94a3b8"];

export default function Categories() {
  const { categories, transactions, budgets, recurring, categoryByName, money, add, update, remove } = useFinance();
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);

  const month = currentMonth();
  const usage = (name) => transactions.filter((t) => t.category === name).length;
  const thisMonth = (name) =>
    transactions.filter((t) => t.category === name && t.date?.startsWith(month)).reduce((s, t) => s + Number(t.amount), 0);

  const save = async () => {
    const name = modal.name.trim();
    if (!name) return setError("Enter a category name.");
    const clash = categories.find((c) => c.name.toLowerCase() === name.toLowerCase() && c.id !== modal.id);
    if (clash) return setError(`“${clash.name}” already exists.`);
    setSaving(true);
    setError("");
    try {
      const payload = { name, type: modal.type, icon: modal.icon, color: modal.color };
      if (modal.id) await update("categories", modal.id, payload);
      else await add("categories", payload);
      setModal(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    try {
      await remove("categories", confirm.id);
      setConfirm(null);
    } catch (e) {
      setError(e.message);
    }
  };

  const List = ({ type, title }) => {
    const list = categories.filter((c) => c.type === type).sort((a, b) => a.name.localeCompare(b.name));
    return (
      <Panel
        title={title}
        subtitle={`${list.length} categor${list.length === 1 ? "y" : "ies"}`}
        action={
          <button className="pf-btn pf-btn-sm" onClick={() => { setError(""); setModal({ name: "", type, icon: "Wallet", color: COLORS[0] }); }}>
            <Plus size={14} /> Add
          </button>
        }
      >
        <div className="transaction-list">
          {list.map((c) => (
            <div className="transaction-row" key={c.id}>
              <CategoryIcon category={c.name} categoryByName={categoryByName} />
              <div className="transaction-info">
                <strong>{c.name}</strong>
                <span>
                  {usage(c.name)} transaction{usage(c.name) === 1 ? "" : "s"} · {money(thisMonth(c.name))} this month
                </span>
              </div>
              <div className="pf-row-actions">
                <button className="pf-icon-btn" aria-label={`Edit ${c.name}`} onClick={() => { setError(""); setModal({ ...c }); }}>
                  <Pencil size={15} />
                </button>
                <button className="pf-icon-btn pf-icon-danger" aria-label={`Delete ${c.name}`} onClick={() => setConfirm(c)}>
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    );
  };

  return (
    <>
      <PageHeader eyebrow="ORGANISE" title="Categories" subtitle="Rename, recolour or add your own categories. Renaming updates every past transaction too.">
        <button className="primary-button" onClick={() => { setError(""); setModal({ name: "", type: "expense", icon: "Wallet", color: COLORS[0] }); }}>
          <Plus size={18} /> New Category
        </button>
      </PageHeader>

      <section className="pf-two-col">
        <List type="expense" title="Expense Categories" />
        <List type="income" title="Income Categories" />
      </section>

      <Modal open={Boolean(modal)} onClose={() => setModal(null)} onSubmit={save} title={modal?.id ? "Edit Category" : "New Category"}>
        {modal && (
          <>
            <label>Type</label>
            <div className="type-switch">
              <button type="button" className={modal.type === "expense" ? "selected-expense" : ""} onClick={() => setModal({ ...modal, type: "expense" })} disabled={Boolean(modal.id && usage(modal.name))}>
                Expense
              </button>
              <button type="button" className={modal.type === "income" ? "selected-income" : ""} onClick={() => setModal({ ...modal, type: "income" })} disabled={Boolean(modal.id && usage(modal.name))}>
                Income
              </button>
            </div>
            <label>Name</label>
            <input autoFocus value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} maxLength={40} placeholder="e.g. Pets" />
            <label>Icon</label>
            <div className="pf-icon-picker">
              {Object.keys(ICONS).map((name) => (
                <button type="button" key={name} className={modal.icon === name ? "active" : ""} onClick={() => setModal({ ...modal, icon: name })} aria-label={name} style={modal.icon === name ? { color: modal.color } : undefined}>
                  <IconByName name={name} size={17} />
                </button>
              ))}
            </div>
            <label>Colour</label>
            <div className="pf-color-picker">
              {COLORS.map((c) => (
                <button type="button" key={c} style={{ background: c }} className={modal.color === c ? "active" : ""} onClick={() => setModal({ ...modal, color: c })} aria-label={c} />
              ))}
            </div>
            <FormError message={error} />
            <button className="primary-button modal-submit" type="submit" disabled={saving}>
              {saving ? "Saving..." : modal.id ? "Save Changes" : "Create Category"}
            </button>
          </>
        )}
      </Modal>

      <Modal open={Boolean(confirm)} onClose={() => setConfirm(null)} onSubmit={doDelete} title={`Delete “${confirm?.name}”?`}>
        {confirm && (
          <>
            <p className="pf-confirm-text">
              {usage(confirm.name) > 0
                ? `${usage(confirm.name)} transaction${usage(confirm.name) === 1 ? "" : "s"} will keep the name “${confirm.name}” but it won't appear in the category list.`
                : "This category isn't used by any transactions."}
              {budgets.some((b) => b.category === confirm.name) && " Its budget will also be removed."}
              {recurring.some((r) => r.category === confirm.name) && " Recurring items using it will keep the old name."}
            </p>
            <FormError message={error} />
            <div className="pf-form-row">
              <button type="button" className="pf-btn" onClick={() => setConfirm(null)}>
                Cancel
              </button>
              <button type="submit" className="pf-btn pf-btn-danger">
                Delete category
              </button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
