import { useEffect, useState } from "react";
import { X } from "lucide-react";

// Page title row, styled like the dashboard's welcome row.
export function PageHeader({ eyebrow, title, subtitle, children }) {
  return (
    <section className="welcome-row">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {subtitle && <p className="welcome-subtitle">{subtitle}</p>}
      </div>
      {children && <div className="pf-header-actions">{children}</div>}
    </section>
  );
}

export function Panel({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={`panel ${className}`}>
      {(title || action) && (
        <div className="panel-heading">
          <div>
            {title && <h3>{title}</h3>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="pf-empty">
      {Icon && (
        <div className="pf-empty-icon">
          <Icon size={22} />
        </div>
      )}
      <strong>{title}</strong>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function Progress({ pct, color, level }) {
  const width = Math.max(0, Math.min(100, pct || 0));
  const bg =
    color || (level === "over" ? "#f18c8c" : level === "warn" ? "#f59e0b" : "#10b981");
  return (
    <div className="monthly-progress">
      <span style={{ width: `${width}%`, background: bg }} />
    </div>
  );
}

// Modal that reuses the look of the "Add Transaction" modal.
export function Modal({ open, title, subtitle, onClose, onSubmit, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form
        className={`transaction-modal ${wide ? "pf-modal-wide" : ""}`}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit?.(e);
        }}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="modal-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </form>
    </div>
  );
}

// Asks once before deleting; second click confirms.
export function DeleteButton({ onConfirm, label = "Delete", className = "" }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      className={`pf-btn pf-btn-danger ${className}`}
      onClick={() => (armed ? onConfirm() : setArmed(true))}
    >
      {armed ? "Click again to confirm" : label}
    </button>
  );
}

export function FormError({ message }) {
  if (!message) return null;
  return <div className="pf-form-error">{message}</div>;
}

export function Notice({ message, onDone }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return <div className="pf-toast">{message}</div>;
}
