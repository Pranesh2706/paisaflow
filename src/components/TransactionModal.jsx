import { useEffect, useState } from "react";
import { Plus, Save } from "lucide-react";
import { useFinance } from "../context/FinanceContext";
import { Modal, FormError } from "./ui";
import { todayISO, currencySymbol } from "../lib/format";

export const PAYMENT_METHODS = ["UPI", "Cash", "Debit Card", "Credit Card", "Net Banking", "Wallet"];

const blank = (type = "expense") => ({
  name: "",
  amount: "",
  type,
  category: "",
  date: todayISO(),
  paymentMethod: "UPI",
  note: "",
});

// Add or edit a transaction. Pass `transaction` to edit an existing one.
export default function TransactionModal({ open, onClose, transaction, defaultType }) {
  const { categories, add, update, settings } = useFinance();
  const [form, setForm] = useState(blank());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const editing = Boolean(transaction?.id);

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(
      transaction
        ? { ...blank(), ...transaction, amount: String(transaction.amount ?? "") }
        : blank(defaultType)
    );
  }, [open, transaction, defaultType]);

  const options = categories.filter((c) => c.type === form.type);
  const category = options.some((c) => c.name === form.category)
    ? form.category
    : options[0]?.name || "Others";

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async () => {
    const amount = Number(form.amount);
    if (!form.name.trim()) return setError("Please enter a title.");
    if (!(amount > 0)) return setError("Amount must be more than 0.");
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        amount,
        type: form.type,
        category,
        date: form.date,
        paymentMethod: form.paymentMethod,
        note: form.note.trim(),
      };
      if (editing) await update("transactions", transaction.id, payload);
      else await add("transactions", payload);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      onSubmit={submit}
      title={editing ? "Edit Transaction" : "Add Transaction"}
      subtitle={editing ? "Update the details below." : "Record your financial activity."}
    >
      <label>Transaction Type</label>
      <div className="type-switch">
        <button
          type="button"
          className={form.type === "expense" ? "selected-expense" : ""}
          onClick={() => setForm({ ...form, type: "expense" })}
        >
          Expense
        </button>
        <button
          type="button"
          className={form.type === "income" ? "selected-income" : ""}
          onClick={() => setForm({ ...form, type: "income" })}
        >
          Income
        </button>
      </div>

      <label>Title</label>
      <input
        autoFocus
        placeholder={form.type === "income" ? "e.g. Monthly salary" : "e.g. Grocery shopping"}
        value={form.name}
        onChange={set("name")}
        maxLength={80}
      />

      <div className="pf-form-row">
        <div>
          <label>Amount ({currencySymbol(settings.currency).trim()})</label>
          <input type="number" min="0.01" step="0.01" placeholder="Enter amount" value={form.amount} onChange={set("amount")} />
        </div>
        <div>
          <label>Date</label>
          <input type="date" required value={form.date} onChange={set("date")} />
        </div>
      </div>

      <div className="pf-form-row">
        <div>
          <label>Category</label>
          <select value={category} onChange={set("category")}>
            {options.map((c) => (
              <option key={c.id}>{c.name}</option>
            ))}
            {!options.length && <option>Others</option>}
          </select>
        </div>
        <div>
          <label>Paid via</label>
          <select value={form.paymentMethod} onChange={set("paymentMethod")}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
      </div>

      <label>Note (optional)</label>
      <input placeholder="Add a short note" value={form.note} onChange={set("note")} maxLength={200} />

      <FormError message={error} />

      <button className="primary-button modal-submit" type="submit" disabled={saving}>
        {editing ? <Save size={18} /> : <Plus size={18} />}
        {saving ? "Saving..." : editing ? "Save Changes" : "Save Transaction"}
      </button>
    </Modal>
  );
}
