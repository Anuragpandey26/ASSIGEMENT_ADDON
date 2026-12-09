import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  CalendarPlus,
  ExternalLink,
  Globe,
  MapPin,
  Search,
  Trash2,
} from 'lucide-react';
import { deleteEvent, listEvents } from '../../api/events.api';
import { EVENT_CATEGORIES } from './EventFormShared';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, EmptyState, Spinner } from '../../components/ui';

const STATUS_BADGE = {
  draft: 'neutral',
  published: 'success',
  closed: 'warning',
  cancelled: 'danger',
  taken_down: 'danger',
};

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'published', label: 'Published' },
  { key: 'draft', label: 'Draft' },
  { key: 'closed', label: 'Closed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'taken_down', label: 'Taken Down' },
];

export default function EventsListPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [search, setSearch] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listEvents({
        status: statusFilter,
        category: categoryFilter,
        mode: modeFilter,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setEvents(data);
    } catch (err) {
      showToast(err.message || 'Failed to load events', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, modeFilter, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadEvents, 200);
    return () => clearTimeout(timer);
  }, [loadEvents]);

  async function handleDelete(ev) {
    if (!window.confirm(`Delete "${ev.title}"? This will remove its landing page, form, and registrations.`)) {
      return;
    }
    try {
      await deleteEvent(ev.id);
      showToast('Event deleted', 'info');
      setEvents((prev) => prev.filter((item) => item.id !== ev.id));
    } catch (err) {
      showToast(err.message || 'Failed to delete event', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Events</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, customize, publish, and manage all your organization events.
          </p>
        </div>
        <Link to="/events/new">
          <Button>
            <CalendarPlus className="h-4 w-4" />
            Create Event
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card padding="p-4" className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white font-medium text-slate-700"
            >
              {STATUS_TABS.map((tab) => (
                <option key={tab.key} value={tab.key}>
                  Status: {tab.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white font-medium text-slate-700"
            >
              <option value="all">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by mode"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white font-medium text-slate-700"
            >
              <option value="all">All Modes</option>
              <option value="offline">Offline</option>
              <option value="online">Online</option>
              <option value="hybrid">Hybrid</option>
            </select>

            <div className="relative w-full sm:w-56">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search title or category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>
      </Card>

      {loading ? (
        <Spinner label="Loading events..." />
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No events found"
          description="Create your first event to start building its landing page and registration form."
          action={
            <Link to="/events/new">
              <Button>Create Event</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((ev) => (
            <Card key={ev.id} padding="p-0" className="overflow-hidden flex flex-col">
              <div className="h-36 bg-gradient-to-br from-indigo-500 to-purple-600 relative">
                {ev.banner_url && (
                  <img
                    src={ev.banner_url}
                    alt={ev.title}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute top-3 right-3">
                  <Badge variant={STATUS_BADGE[ev.status] || 'neutral'}>{ev.status}</Badge>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  {ev.category}
                </span>
                <Link
                  to={`/events/${ev.id}`}
                  className="mt-1 text-lg font-bold text-slate-900 hover:text-indigo-600 line-clamp-1"
                >
                  {ev.title}
                </Link>
                <p className="mt-1 text-sm text-slate-600 line-clamp-2 flex-1">{ev.description}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                  <div className="flex items-center justify-between">
                    <span>
                      {new Date(ev.event_date).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}{' '}
                      · {ev.start_time?.slice(0, 5)}
                    </span>
                    <span className="font-semibold text-slate-700">
                      {ev.registration_count} registered
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {ev.mode === 'online' ? (
                      <>
                        <Globe className="h-3.5 w-3.5" /> Online
                      </>
                    ) : (
                      <>
                        <MapPin className="h-3.5 w-3.5" /> {ev.venue_name || ev.mode}
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <Link to={`/events/${ev.id}`} className="flex-1">
                    <Button size="sm" className="w-full">
                      Manage Event
                    </Button>
                  </Link>
                  {ev.status === 'published' && (
                    <a
                      href={`/event/${ev.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      title="View Public Page"
                      className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(ev)}
                    title="Delete Event"
                    className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
