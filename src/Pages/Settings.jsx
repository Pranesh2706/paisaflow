import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Save, Download, FileJson, AlertTriangle, LogOut, Tags } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useFinance, DEFAULT_SETTINGS } from "../context/FinanceContext";
import { PageHeader, Panel, FormError, Notice, Modal } from "../components/ui";
import { CURRENCIES, DATE_FORMATS, makeDate, makeMoney, toCSV, downloadFile, todayISO } from "../lib/format";

export default function Settings() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const finance = useFinance();
  const { settings, updateSettings, resetAll, transactions, mode } = finance;

  const [form, setForm] = useState(DEFAULT_SETTINGS);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState("");
  const [resetError, setResetError] = useState("");

  useEffect(() => setForm({ ...DEFAULT_SETTINGS, ...settings }), [settings]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    const alert = Number(form.budgetAlertPercent);
    if (!(alert >= 50 && alert <= 100)) return setError("Budget alert must be between 50% and 100%.");
    setSaving(true);
    setError("");
    try {
      await updateSettings({
        currency: form.currency,
        dateFormat: form.dateFormat,
        budgetAlertPercent: alert,
        openingBalance: Number(form.openingBalance) || 0,
      });
      setNotice("Settings saved.");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const exportCSV = () => {
    const rows = [...transactions]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((t) => ({
        Date: t.date,
        Title: t.name,
        Type: t.type,
        Category: t.category,
        Amount: t.amount,
        "Paid via": t.paymentMethod || "",
        Note: t.note || "",
      }));
    downloadFile(`paisaflow-all-transactions-${todayISO()}.csv`, toCSV(rows));
  };

  const exportJSON = () => {
    const { transactions, categories, budgets, goals, recurring, profile, settings } = finance;
    const backup = { app: "PaisaFlow", exportedAt: new Date().toISOString(), transactions, categories, budgets, goals, recurring, profile, settings };
    downloadFile(`paisaflow-backup-${todayISO()}.json`, JSON.stringify(backup, null, 2), "application/json");
  };

  const doReset = async () => {
    if (resetText !== "RESET") return setResetError("Type RESET in capitals to confirm.");
    try {
      await resetAll();
      setResetOpen(false);
      setResetText("");
      setNotice("All your finance data was deleted.");
    } catch (e) {
      setResetError(e.message);
    }
  };

  const preview = makeMoney(form.currency)(125000);
  const datePreview = makeDate(form.dateFormat)(todayISO());

  return (
    <>
      <PageHeader eyebrow="PREFERENCES" title="Settings" subtitle="Currency, formats, alerts and your data." />

      <section className="pf-two-col">
        <Panel title="Preferences" subtitle="How amounts and dates appear across PaisaFlow">
          <form
            className="pf-form"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <div className="pf-form-row">
              <label className="pf-field">
                <span>Currency</span>
                <select className="pf-input" value={form.currency} onChange={set("currency")}>
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <small>Preview: {preview}</small>
              </label>
              <label className="pf-field">
                <span>Date format</span>
                <select className="pf-input" value={form.dateFormat} onChange={set("dateFormat")}>
                  {DATE_FORMATS.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
                <small>Preview: {datePreview}</small>
              </label>
            </div>
            <div className="pf-form-row">
              <label className="pf-field">
                <span>Budget alert at</span>
                <div className="pf-range">
                  <input type="range" min="50" max="100" step="5" value={form.budgetAlertPercent} onChange={set("budgetAlertPercent")} />
                  <strong>{form.budgetAlertPercent}%</strong>
                </div>
                <small>Warn me when a budget reaches this much</small>
              </label>
              <label className="pf-field">
                <span>Opening balance</span>
                <input className="pf-input" type="number" value={form.openingBalance} onChange={set("openingBalance")} />
                <small>Money you had before you started tracking</small>
              </label>
            </div>
            <FormError message={error} />
            <button className="primary-button pf-align-start" type="submit" disabled={saving}>
              <Save size={16} /> {saving ? "Saving..." : "Save Settings"}
            </button>
          </form>
        </Panel>

        <div className="pf-stack">
          <Panel title="Your Data" subtitle={`${transactions.length} transactions · stored ${mode === "api" ? "on the PaisaFlow server" : "in this browser"}`}>
            <div className="pf-settings-actions">
              <button className="pf-btn" onClick={exportCSV} disabled={!transactions.length}>
                <Download size={15} /> Export transactions (CSV)
              </button>
              <button className="pf-btn" onClick={exportJSON}>
                <FileJson size={15} /> Download full backup (JSON)
              </button>
              <button className="pf-btn" onClick={() => navigate("/categories")}>
                <Tags size={15} /> Manage categories
              </button>
            </div>
          </Panel>

          <Panel title="Account" subtitle="Sign out of PaisaFlow on this device">
            <button
              className="pf-btn"
              onClick={() => {
                logout();
                navigate("/login", { replace: true });
              }}
            >
              <LogOut size={15} /> Log out
            </button>
          </Panel>

          <Panel className="pf-danger-zone" title="Danger Zone" subtitle="This can't be undone">
            <p className="pf-muted-small">
              Deletes all transactions, budgets, goals and recurring items, and restores the default categories. Your login stays.
            </p>
            <button
              className="pf-btn pf-btn-danger"
              onClick={() => {
                setResetError("");
                setResetText("");
                setResetOpen(true);
              }}
            >
              <AlertTriangle size={15} /> Reset all data
            </button>
          </Panel>
        </div>
      </section>

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} onSubmit={doReset} title="Reset all data?" subtitle="This permanently deletes your finance data.">
        <p className="pf-confirm-text">
          Download a backup first if you might want it later. Type <strong>RESET</strong> to confirm.
        </p>
        <input autoFocus value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="RESET" />
        <FormError message={resetError} />
        <button type="submit" className="pf-btn pf-btn-danger modal-submit" disabled={resetText !== "RESET"}>
          Delete everything
        </button>
      </Modal>

      <Notice message={notice} onDone={() => setNotice("")} />
    </>
  );
}
