import { useEffect, useState } from "react";
import { Save, KeyRound, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useFinance } from "../context/FinanceContext";
import { PageHeader, Panel, FormError, Notice } from "../components/ui";
import { totals } from "../lib/stats";

export default function Profile() {
  const { user } = useAuth();
  const { profile, transactions, goals, updateProfile, changePassword, money, fmtDate, mode } = useFinance();

  const [form, setForm] = useState({ name: "", phone: "", occupation: "", city: "", monthlyIncome: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    setForm({
      name: profile?.name || user?.name || "",
      phone: profile?.phone || "",
      occupation: profile?.occupation || "",
      city: profile?.city || "",
      monthlyIncome: profile?.monthlyIncome ? String(profile.monthlyIncome) : "",
    });
  }, [profile, user]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const displayName = form.name || user?.name || "My Account";

  const all = totals(transactions);
  const monthsTracked = new Set(transactions.map((t) => t.date?.slice(0, 7))).size;
  const firstDate = transactions.reduce((min, t) => (!min || t.date < min ? t.date : min), null);

  const saveProfile = async () => {
    if (!form.name.trim()) return setError("Name can't be empty.");
    if (form.phone && !/^[+\d][\d\s-]{6,16}$/.test(form.phone.trim())) return setError("Enter a valid phone number.");
    setSaving(true);
    setError("");
    try {
      await updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        occupation: form.occupation.trim(),
        city: form.city.trim(),
        monthlyIncome: form.monthlyIncome ? Number(form.monthlyIncome) : null,
      });
      setNotice("Profile saved.");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async () => {
    if (!pw.current) return setPwError("Enter your current password.");
    if (pw.next.length < 6) return setPwError("New password must be at least 6 characters.");
    if (pw.next !== pw.confirm) return setPwError("New passwords don't match.");
    if (pw.next === pw.current) return setPwError("New password must be different from the current one.");
    setPwSaving(true);
    setPwError("");
    try {
      await changePassword(pw.current, pw.next);
      setPw({ current: "", next: "", confirm: "" });
      setNotice("Password changed.");
    } catch (e) {
      setPwError(e.message);
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="ACCOUNT" title="My Profile" subtitle="Your personal details and sign-in security." />

      <section className="pf-profile-hero panel">
        <div className="avatar pf-avatar-lg">{displayName.charAt(0).toUpperCase()}</div>
        <div className="pf-profile-hero-text">
          <h2>{displayName}</h2>
          <span>{user?.email}</span>
          {(user?.created_at || user?.createdAt) && (
            <small>Member since {fmtDate(user.created_at || user.createdAt)}</small>
          )}
        </div>
        <div className="pf-profile-stats">
          <div>
            <strong>{transactions.length}</strong>
            <span>Transactions</span>
          </div>
          <div>
            <strong>{monthsTracked}</strong>
            <span>Months tracked</span>
          </div>
          <div>
            <strong>{goals.length}</strong>
            <span>Goals</span>
          </div>
          <div>
            <strong>{money(all.savings)}</strong>
            <span>Saved all-time</span>
          </div>
        </div>
      </section>

      <section className="pf-two-col pf-section-gap">
        <Panel title="Personal Details" subtitle={firstDate ? `Tracking since ${fmtDate(firstDate)}` : "Tell us a little about you"}>
          <form
            className="pf-form"
            onSubmit={(e) => {
              e.preventDefault();
              saveProfile();
            }}
          >
            <div className="pf-form-row">
              <label className="pf-field">
                <span>Full name</span>
                <input className="pf-input" value={form.name} onChange={set("name")} maxLength={60} />
              </label>
              <label className="pf-field">
                <span>Email</span>
                <input className="pf-input" value={user?.email || ""} disabled />
              </label>
            </div>
            <div className="pf-form-row">
              <label className="pf-field">
                <span>Phone</span>
                <input className="pf-input" value={form.phone} onChange={set("phone")} placeholder="+91 98765 43210" />
              </label>
              <label className="pf-field">
                <span>City</span>
                <input className="pf-input" value={form.city} onChange={set("city")} placeholder="e.g. Bengaluru" maxLength={40} />
              </label>
            </div>
            <div className="pf-form-row">
              <label className="pf-field">
                <span>Occupation</span>
                <input className="pf-input" value={form.occupation} onChange={set("occupation")} placeholder="e.g. Software engineer" maxLength={60} />
              </label>
              <label className="pf-field">
                <span>Usual monthly income</span>
                <input className="pf-input" type="number" min="0" value={form.monthlyIncome} onChange={set("monthlyIncome")} placeholder="Optional" />
              </label>
            </div>
            <FormError message={error} />
            <button className="primary-button pf-align-start" type="submit" disabled={saving}>
              <Save size={16} /> {saving ? "Saving..." : "Save Profile"}
            </button>
          </form>
        </Panel>

        <Panel title="Change Password" subtitle="Use at least 6 characters">
          {mode !== "api" ? (
            <p className="empty-month">Password changes need the backend. Set VITE_DATA_MODE=api in your .env.</p>
          ) : (
            <form
              className="pf-form"
              onSubmit={(e) => {
                e.preventDefault();
                savePassword();
              }}
            >
              <label className="pf-field">
                <span>Current password</span>
                <input className="pf-input" type={showPw ? "text" : "password"} autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
              </label>
              <label className="pf-field">
                <span>New password</span>
                <input className="pf-input" type={showPw ? "text" : "password"} autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
              </label>
              <label className="pf-field">
                <span>Confirm new password</span>
                <input className="pf-input" type={showPw ? "text" : "password"} autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
              </label>
              <button type="button" className="pf-link pf-align-start" onClick={() => setShowPw((s) => !s)}>
                {showPw ? <EyeOff size={14} /> : <Eye size={14} />} {showPw ? "Hide" : "Show"} passwords
              </button>
              <FormError message={pwError} />
              <button className="primary-button pf-align-start" type="submit" disabled={pwSaving}>
                <KeyRound size={16} /> {pwSaving ? "Updating..." : "Update Password"}
              </button>
            </form>
          )}
        </Panel>
      </section>

      <Notice message={notice} onDone={() => setNotice("")} />
    </>
  );
}
