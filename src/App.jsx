import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { FinanceProvider } from "./context/FinanceContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./Pages/Login";
import Register from "./Pages/Register";
import AppLayout from "./layout/AppLayout";

function AppRoutes() {
  const { user, loading } = useAuth();

  // Wait until the saved session has been read, so the login page
  // doesn't flash for someone who is already signed in.
  if (loading) return null;

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to="/" replace /> : <Register />}
      />
      {/* Every signed-in page: Overview, Transactions, Budgets, Analytics,
          Recurring, Savings Goals, Categories, Profile and Settings. */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <FinanceProvider>
              <AppLayout />
            </FinanceProvider>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
