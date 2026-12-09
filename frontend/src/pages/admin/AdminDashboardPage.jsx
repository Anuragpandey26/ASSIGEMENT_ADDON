import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Building2, CalendarDays, Users } from 'lucide-react';
import { fetchAdminStats } from '../../api/admin.api';
import { Button, Card, Spinner } from '../../components/ui';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminStats()
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading platform metrics..." />;

  const cards = [
    {
      label: 'Total Organizations',
      value: stats?.total_organizations ?? 0,
      sub: `${stats?.active_organizations ?? 0} active`,
      icon: Building2,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Events',
      value: stats?.total_events ?? 0,
      sub: `${stats?.published_events ?? 0} published · ${stats?.taken_down_events ?? 0} taken down`,
      icon: CalendarDays,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Registrations',
      value: stats?.total_registrations ?? 0,
      sub: 'Confirmed across platform',
      icon: Users,
      color: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Open Event Reports',
      value: stats?.open_reports ?? 0,
      sub: 'Awaiting moderation',
      icon: AlertTriangle,
      color: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Overview</h1>
        <p className="mt-1 text-sm text-slate-600">
          Monitor organizations, events, registrations, and flagged content across the platform.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, sub, icon: Icon, color }) => (
          <Card key={label}>
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <span className={`h-9 w-9 rounded-lg flex items-center justify-center ${color}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
            <p className="mt-1 text-xs text-slate-500">{sub}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-900">Manage Organizations</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Review registered organizations and activate or deactivate access.
            </p>
          </div>
          <Link to="/admin/organizations">
            <Button size="sm" variant="secondary">
              View Orgs
            </Button>
          </Link>
        </Card>

        <Card className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-900">Moderate Events</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Inspect reported events and take down inappropriate listings.
            </p>
          </div>
          <Link to="/admin/events">
            <Button size="sm" variant="secondary">
              View Events
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
