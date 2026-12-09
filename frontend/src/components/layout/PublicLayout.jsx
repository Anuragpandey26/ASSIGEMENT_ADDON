import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';

export default function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg text-slate-900">
            <span className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <CalendarDays className="h-5 w-5" />
            </span>
            <span>EventCraft</span>
          </Link>

          <nav className="flex items-center gap-3 text-sm font-medium">
            <Link to="/login" className="text-slate-600 hover:text-slate-900 px-3 py-1.5">
              Organization Login
            </Link>
            <Link
              to="/register"
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500 flex flex-wrap items-center justify-center gap-4">
        <span>EventCraft — Event Management &amp; Registration Platform</span>
        <Link to="/admin/login" className="text-slate-400 hover:text-slate-700">
          Admin Portal
        </Link>
      </footer>
    </div>
  );
}
