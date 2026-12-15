import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import Labour from './pages/Labour';
import Vehicles from './pages/Vehicles';
import Materials from './pages/Materials';
import Employees from './pages/Employees';
import CompanyExpenses from './pages/CompanyExpenses';
import Income from './pages/Income';
import DailyAccounting from './pages/DailyAccounting';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading...</div>;
  }
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Layout />
              </PrivateRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="projects" element={<Projects />} />
            <Route path="labour" element={<Labour />} />
            <Route path="vehicles" element={<Vehicles />} />
            <Route path="materials" element={<Materials />} />
            <Route path="employees" element={<Employees />} />
            <Route path="company-expenses" element={<CompanyExpenses />} />
            <Route path="income" element={<Income />} />
            <Route path="daily-accounting" element={<DailyAccounting />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
