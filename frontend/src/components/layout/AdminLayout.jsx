import { NavLink, useNavigate } from 'react-router-dom';
import { Building2, CalendarDays, LayoutDashboard, LogOut, ShieldCheck } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useToast } from '../../context/ToastContext';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Platform Overview', icon: LayoutDashboard },
  { to: '/admin/organizations', label: 'Organizations', icon: Building2 },
  { to: '/admin/events', label: 'Events & Reports', icon: CalendarDays },
];

export default function AdminLayout({ children }) {
  const { admin, logout } = useAdminAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    showToast('Admin signed out', 'info');
    navigate('/admin/login');
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 bg-slate-900 text-slate-200 flex flex-col shrink-0">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-800">
          <span className="h-8 w-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="font-bold text-white text-sm">EventCraft Admin</p>
            <p className="text-[11px] text-slate-400">Platform Governance</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 flex lg:flex-col gap-1 overflow-x-auto">
          {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 hidden lg:block">
          <p className="text-xs font-semibold text-white truncate">{admin?.name}</p>
          <p className="text-xs text-slate-400 truncate mb-3">{admin?.email}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 text-rose-400 hover:bg-slate-700"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
    </div>
  );
}
