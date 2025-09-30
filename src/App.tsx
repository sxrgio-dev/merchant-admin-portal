import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { Layout } from "./components/Layout";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { UsersPage } from "./pages/UsersPage";
import { AuditLogsPage } from "./pages/AuditLogsPage";
import { ErrorLogsPage } from "./pages/ErrorLogsPage";
import NewClientsPage from "./pages/NewClientsPage";
import NewAccountsPage from "./pages/NewAccountsPage";
import NewTransactionsPage from "./pages/NewTransactionsPage";
import AdminPanel from "./pages/AdminPanel";
import { ProtectedRoute } from "./components/ProtectedRoute";
import TokensListPage from "./pages/TokensListPage";
import TokenReprintPage from "./pages/TokenReprintPage";
import AirtimeListPage from "./pages/AirtimeListPage";

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="clients" element={<NewClientsPage />} />
          <Route path="accounts" element={<NewAccountsPage />} />
          <Route path="transactions" element={<NewTransactionsPage />} />
          <Route path="tokens" element={<TokensListPage />} />
          <Route path="/tokens/reprint" element={<TokenReprintPage />} />
          <Route path="airtime" element={<AirtimeListPage />} />
          <Route
            path="admin-panel"
            element={
              <ProtectedRoute requireRole="super_admin">
                <AdminPanel />
              </ProtectedRoute>
            }
          />
          <Route
            path="users"
            element={
              <ProtectedRoute requireRole="super_admin">
                <UsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="audit-logs"
            element={
              <ProtectedRoute requireRole="super_admin">
                <AuditLogsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="error-logs"
            element={
              <ProtectedRoute requireRole="super_admin">
                <ErrorLogsPage />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
