import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  MapPin,
  Ticket,
  Users,
  Globe,
  RefreshCw,
} from 'lucide-react';
import { fetchDashboardSummary } from '../../api/dashboard.api';
import { useAuth } from '../../context/AuthContext';
import { Badge, Button, Card, EmptyState, Spinner } from '../../components/ui';

const STATUS_BADGE = {
  draft: 'neutral',
  published: 'success',
  closed: 'warning',
  cancelled: 'danger',
  taken_down: 'danger',
};

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function OrgDashboardPage() {
  const { organization } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('upcoming');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  if (loading) {
    return <Spinner label="Loading organization dashboard..." />;
  }

  if (error) {
    return (
      <Card className="text-center py-10">
        <p className="text-sm text-rose-600 font-medium">{error}</p>
        <Button variant="secondary" className="mt-4" onClick={loadSummary}>
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </Card>
    );
  }

  const metrics = summary?.metrics || { totalEvents: 0, activeEvents: 0, totalRegistrations: 0 };
  const displayedEvents =
    activeTab === 'upcoming' ? summary?.upcomingEvents || [] : summary?.pastEvents || [];
  const recentRegistrations = summary?.recentRegistrations || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {organization?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your events, active landing pages, and incoming participant registrations.
          </p>
        </div>
        <Link to="/events/new">
          <Button>
            <CalendarPlus className="h-4 w-4" />
            Create Event
          </Button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <CalendarDays className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Events</p>
            <p className="text-2xl font-bold text-slate-900">{metrics.totalEvents}</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Active (Published) Events</p>
            <p className="text-2xl font-bold text-slate-900">{metrics.activeEvents}</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Registrations</p>
            <p className="text-2xl font-bold text-slate-900">{metrics.totalRegistrations}</p>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming & Past Events */}
        <Card className="lg:col-span-2" padding="p-0">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">Your Events</h2>
            <div className="inline-flex rounded-lg bg-slate-100 p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setActiveTab('upcoming')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  activeTab === 'upcoming'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Upcoming ({summary?.upcomingEvents?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('past')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  activeTab === 'past'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Past ({summary?.pastEvents?.length || 0})
              </button>
            </div>
          </div>

          <div className="p-6">
            {displayedEvents.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title={activeTab === 'upcoming' ? 'No upcoming events yet' : 'No past events'}
                description={
                  activeTab === 'upcoming'
                    ? 'Create your first event to build a landing page and start accepting registrations.'
                    : 'Completed events will appear here after their event date.'
                }
                action={
                  activeTab === 'upcoming' ? (
                    <Link to="/events/new">
                      <Button size="sm">Create Event</Button>
                    </Link>
                  ) : null
                }
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {displayedEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={`/events/${ev.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600 truncate"
                        >
                          {ev.title}
                        </Link>
                        <Badge variant={STATUS_BADGE[ev.status] || 'neutral'}>{ev.status}</Badge>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span>{formatDate(ev.event_date)}</span>
                        <span className="inline-flex items-center gap-1">
                          {ev.mode === 'online' ? (
                            <>
                              <Globe className="h-3.5 w-3.5" /> Online
                            </>
                          ) : (
                            <>
                              <MapPin className="h-3.5 w-3.5" /> {ev.venue_name || ev.mode}
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-900">
                          {ev.registration_count}
                        </p>
                        <p className="text-xs text-slate-500">Registrations</p>
                      </div>
                      <Link to={`/events/${ev.id}`}>
                        <Button size="sm" variant="secondary">
                          Manage
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Recent Registrations */}
        <Card padding="p-0">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Recent Registrations</h2>
          </div>
          <div className="p-6">
            {recentRegistrations.length === 0 ? (
              <EmptyState
                icon={Ticket}
                title="No registrations yet"
                description="Once visitors register for your published events, they will show up here."
              />
            ) : (
              <div className="space-y-4">
                {recentRegistrations.map((reg) => (
                  <div
                    key={reg.id}
                    className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {reg.participant_name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{reg.participant_email}</p>
                      <p className="mt-1 text-xs text-indigo-600 font-medium truncate">
                        {reg.event_title} · {reg.ticket_category_name}
                      </p>
                    </div>
                    <Badge variant="neutral" className="shrink-0 font-mono">
                      {reg.registration_code}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
