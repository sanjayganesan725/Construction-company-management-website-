import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  HardHat,
  Truck,
  Package,
  Users,
  Receipt,
  IndianRupee,
  BookOpen,
  FileBarChart2,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: Building2 },
  { to: '/labour', label: 'Labour & Wages', icon: HardHat },
  { to: '/vehicles', label: 'Vehicles & Lorry', icon: Truck },
  { to: '/materials', label: 'Materials', icon: Package },
  { to: '/employees', label: 'Staff Salaries', icon: Users },
  { to: '/company-expenses', label: 'Company Expenses', icon: Receipt },
  { to: '/income', label: 'Income', icon: IndianRupee },
  { to: '/daily-accounting', label: 'Daily Accounting', icon: BookOpen },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const { settings, user } = useAuth();
  const companyName = settings?.companyName || 'SSS Construction';

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-navy-900 text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-navy-800 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-500 font-bold text-white shadow">
              CP
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-white">{companyName}</p>
              <p className="text-[11px] text-slate-400">Pro Manager</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-navy-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-accent-500 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-navy-800 p-4">
          <div className="flex items-center gap-3 rounded-lg bg-navy-800/70 px-3 py-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-500/20 text-xs font-bold uppercase text-accent-500">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
              <p className="text-[11px] capitalize text-slate-400">{user?.role} Account</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
