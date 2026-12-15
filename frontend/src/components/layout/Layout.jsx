import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu, LogOut } from 'lucide-react';
import Sidebar from './Sidebar';
import { useAuth } from '../../context/AuthContext';

const titles = {
  '/': 'Dashboard Overview',
  '/projects': 'Project Management',
  '/labour': 'Labour & Wage Management',
  '/vehicles': 'Vehicle & Lorry Management',
  '/materials': 'Material Management',
  '/employees': 'Employee & Staff Salaries',
  '/company-expenses': 'Other Company Expenses',
  '/income': 'Income Management',
  '/daily-accounting': 'Daily Accounting Ledger',
  '/reports': 'Financial & Operational Reports',
  '/settings': 'Company & System Settings',
};

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { logout, user } = useAuth();
  const location = useLocation();
  const pageTitle = titles[location.pathname] || 'Construction Pro Manager';

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-slate-50">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-base font-bold text-navy-900 sm:text-xl">{pageTitle}</h1>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden rounded-full bg-navy-900/5 px-3 py-1 text-xs font-semibold capitalize text-navy-900 sm:inline-block">
              {user?.role}
            </span>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl min-w-0">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
