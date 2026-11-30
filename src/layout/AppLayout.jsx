import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  ChartNoAxesCombined,
  Target,
  Repeat,
  Tags,
  Settings,
  Bell,
  Search,
  ChevronDown,
  Menu,
  X,
  LogOut,
  User,
  AlertTriangle,
  CalendarClock,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useFinance } from "../context/FinanceContext";
import TransactionModal from "../components/TransactionModal";
import { budgetAlerts } from "../lib/stats";
import { currentMonth, daysUntil } from "../lib/format";

import Dashboard from "../Dashboard";
import Transactions from "../Pages/Transactions";
import Budgets from "../Pages/Budgets";
import Analytics from "../Pages/Analytics";
import Recurring from "../Pages/Recurring";
import Goals from "../Pages/Goals";
import Categories from "../Pages/Categories";
import Profile from "../Pages/Profile";
import SettingsPage from "../Pages/Settings";

import "../App.css";
import "../modules.css";

const navItems = [
  { label: "Overview", icon: LayoutDashboard, to: "/" },
  { label: "Transactions", icon: ArrowLeftRight, to: "/transactions" },
  { label: "Budgets", icon: Wallet, to: "/budgets" },
  { label: "Analytics", icon: ChartNoAxesCombined, to: "/analytics" },
  { label: "Recurring", icon: Repeat, to: "/recurring" },
  { label: "Savings Goals", icon: Target, to: "/goals" },
  { label: "Categories", icon: Tags, to: "/categories" },
];

const titles = {
  "/": "Overview",
  "/transactions": "Transactions",
  "/budgets": "Budgets",
  "/analytics": "Analytics",
  "/recurring": "Recurring",
  "/goals": "Savings Goals",
  "/categories": "Categories",
  "/profile": "My Profile",
  "/settings": "Settings",
};

// Lets any page open the shared Add/Edit Transaction modal.
const LayoutContext = createContext(null);
export const useLayout = () => useContext(LayoutContext);

function useClickOutside(ref, onOutside, active) {
  useEffect(() => {
    if (!active) return;
    const handle = (e) => ref.current && !ref.current.contains(e.target) && onOutside();
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [ref, onOutside, active]);
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const finance = useFinance();
  const { transactions, budgets, recurring, settings, profile, ready, error, reload } = finance;
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [mobileMenu, setMobileMenu] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [modal, setModal] = useState({ open: false, transaction: null, type: "expense" });

  const profileRef = useRef(null);
  const bellRef = useRef(null);
  useClickOutside(profileRef, () => setProfileOpen(false), profileOpen);
  useClickOutside(bellRef, () => setBellOpen(false), bellOpen);

  // Close menus when the page changes.
  useEffect(() => {
    setMobileMenu(false);
    setProfileOpen(false);
    setBellOpen(false);
  }, [pathname]);

  const displayName = profile?.name || user?.name || "My Account";
  const initial = displayName.charAt(0).toUpperCase() || "P";
  const active = titles[pathname] || "Overview";

  const openTransaction = useCallback(
    (transaction = null, type = "expense") => setModal({ open: true, transaction, type }),
    []
  );
  const closeModal = useCallback(() => setModal((m) => ({ ...m, open: false })), []);

  // Notifications: budgets near/over limit + recurring payments due within 3 days.
  const alerts = useMemo(() => {
    const list = budgetAlerts(transactions, budgets, currentMonth(), settings.budgetAlertPercent).map((b) => ({
      id: `b-${b.id}`,
      icon: AlertTriangle,
      tone: b.level,
      text:
        b.level === "over"
          ? `${b.category} budget exceeded (${Math.round(b.pct)}%)`
          : `${b.category} budget at ${Math.round(b.pct)}%`,
      to: "/budgets",
    }));
    recurring
      .filter((r) => r.active !== false && r.nextDate && daysUntil(r.nextDate) <= 3)
      .forEach((r) => {
        const d = daysUntil(r.nextDate);
        list.push({
          id: `r-${r.id}`,
          icon: CalendarClock,
          tone: d < 0 ? "over" : "warn",
          text: `${r.name} ${d < 0 ? `overdue by ${-d} day${d === -1 ? "" : "s"}` : d === 0 ? "due today" : `due in ${d} day${d === 1 ? "" : "s"}`}`,
          to: "/recurring",
        });
      });
    return list;
  }, [transactions, budgets, recurring, settings.budgetAlertPercent]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <LayoutContext.Provider value={{ openTransaction }}>
      <div className="app-shell">
        {/* SIDEBAR */}
        <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
          <div className="brand">
            <div className="brand-icon">
              <Wallet size={21} />
            </div>
            <span>
              Paisa<span>Flow</span>
            </span>
            <button className="mobile-close" onClick={() => setMobileMenu(false)} aria-label="Close menu">
              <X />
            </button>
          </div>

          <div className="workspace-label">WORKSPACE</div>

          <nav>
            {navItems.map(({ label, icon: Icon, to }) => (
              <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
                <Icon size={19} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="sidebar-bottom">
            <div className="upgrade-card">
              <div className="upgrade-icon">✦</div>
              <strong>Your money, your future.</strong>
              <p>Small steps today. Big financial goals tomorrow.</p>
            </div>

            <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
              <Settings size={19} /> Settings
            </NavLink>

            <button className="profile pf-profile-link" onClick={() => navigate("/profile")}>
              <div className="avatar">{initial}</div>
              <div>
                <strong>{displayName}</strong>
                <small>Personal Workspace</small>
              </div>
              <User size={17} />
            </button>
          </div>
        </aside>

        {mobileMenu && <div className="sidebar-overlay" onClick={() => setMobileMenu(false)} />}

        {/* MAIN */}
        <main className="main-content">
          <header className="topbar">
            <div className="topbar-left">
              <button className="menu-toggle" onClick={() => setMobileMenu(true)} aria-label="Open menu">
                <Menu />
              </button>
              <div className="breadcrumb">
                Workspace <span>/</span> <strong>{active}</strong>
              </div>
            </div>

            <div className="topbar-right">
              <button
                className="icon-button"
                title="Search transactions"
                aria-label="Search transactions"
                onClick={() => navigate("/transactions?search=1")}
              >
                <Search size={19} />
              </button>

              <div className="profile-menu" ref={bellRef}>
                <button
                  className="icon-button notification"
                  aria-label={`Notifications (${alerts.length})`}
                  onClick={() => setBellOpen((o) => !o)}
                >
                  <Bell size={19} />
                  {alerts.length > 0 && <i className={alerts.some((a) => a.tone === "over") ? "pf-dot-red" : ""} />}
                </button>
                {bellOpen && (
                  <div className="profile-dropdown pf-bell-dropdown">
                    <strong className="pf-dropdown-title">Notifications</strong>
                    <div className="dropdown-divider" />
                    {alerts.length === 0 ? (
                      <p className="pf-muted-small">You're all caught up. No budget or bill alerts.</p>
                    ) : (
                      alerts.map(({ id, icon: Icon, tone, text, to }) => (
                        <button key={id} onClick={() => navigate(to)} className={`pf-alert pf-alert-${tone}`}>
                          <Icon size={15} /> {text}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="profile-menu" ref={profileRef}>
                <button className="top-profile" onClick={() => setProfileOpen(!profileOpen)}>
                  <div className="avatar">{initial}</div>
                  <span>{displayName}</span>
                  <ChevronDown size={15} />
                </button>

                {profileOpen && (
                  <div className="profile-dropdown">
                    <div className="dropdown-user">
                      <div className="avatar">{initial}</div>
                      <div>
                        <strong>{displayName}</strong>
                        <small>{user?.email}</small>
                      </div>
                    </div>
                    <div className="dropdown-divider" />
                    <button onClick={() => navigate("/profile")}>
                      <User size={16} /> My Profile
                    </button>
                    <button onClick={() => navigate("/settings")}>
                      <Settings size={16} /> Account Settings
                    </button>
                    <button className="logout-button" onClick={handleLogout}>
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <div className="dashboard">
            {!ready ? (
              <div className="pf-loading">Loading your data...</div>
            ) : error ? (
              <div className="panel pf-load-error">
                <strong>Couldn't load your data</strong>
                <p>{error}</p>
                <button className="primary-button" onClick={reload}>
                  <RefreshCw size={16} /> Try again
                </button>
              </div>
            ) : (
              <Routes>
                <Route index element={<Dashboard />} />
                <Route path="transactions" element={<Transactions />} />
                <Route path="budgets" element={<Budgets />} />
                <Route path="analytics" element={<Analytics />} />
                <Route path="recurring" element={<Recurring />} />
                <Route path="goals" element={<Goals />} />
                <Route path="categories" element={<Categories />} />
                <Route path="profile" element={<Profile />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            )}

            <footer className="footer">
              © {new Date().getFullYear()} PaisaFlow. Made for smarter money decisions.
              <span>Personal Finance Dashboard</span>
            </footer>
          </div>
        </main>

        <TransactionModal
          open={modal.open}
          transaction={modal.transaction}
          defaultType={modal.type}
          onClose={closeModal}
        />
      </div>
    </LayoutContext.Provider>
  );
}
