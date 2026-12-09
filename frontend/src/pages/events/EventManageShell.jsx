import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  ExternalLink,
  FileText,
  FormInput,
  LayoutTemplate,
  Settings,
  Ticket,
  Users,
} from 'lucide-react';
import { getEventById, updateEventStatus } from '../../api/events.api';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, Spinner } from '../../components/ui';

const STATUS_BADGE = {
  draft: 'neutral',
  published: 'success',
  closed: 'warning',
  cancelled: 'danger',
  taken_down: 'danger',
};

const TABS = [
  { to: '', label: 'Overview', icon: FileText, end: true },
  { to: 'details', label: 'Edit Details', icon: Settings },
  { to: 'landing-page', label: 'Landing Page', icon: LayoutTemplate },
  { to: 'form-builder', label: 'Form Builder', icon: FormInput },
  { to: 'tickets', label: 'Tickets', icon: Ticket },
  { to: 'participants', label: 'Participants', icon: Users },
];

export default function EventManageShell() {
  const { eventId } = useParams();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusLoading, setStatusLoading] = useState(false);

  const reloadEvent = useCallback(async () => {
    try {
      const data = await getEventById(eventId);
      setEvent(data);
    } catch (err) {
      showToast(err.message || 'Event not found', 'error');
      navigate('/events', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [eventId, navigate, showToast]);

  useEffect(() => {
    setLoading(true);
    reloadEvent();
  }, [reloadEvent]);

  async function handleStatusChange(nextStatus) {
    setStatusLoading(true);
    try {
      const updated = await updateEventStatus(event.id, nextStatus);
      setEvent((prev) => ({ ...prev, ...updated }));
      showToast(`Event status updated to ${nextStatus}`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update status', 'error');
    } finally {
      setStatusLoading(false);
    }
  }

  function copyPublicUrl() {
    const url = `${window.location.origin}/event/${event.slug}`;
    navigator.clipboard?.writeText(url);
    if (event.status === 'published' || event.status === 'closed') {
      showToast('Public event URL copied!', 'info');
    } else {
      showToast('URL copied — click "Publish Event" first so visitors can open this link.', 'info');
    }
  }

  if (loading) return <Spinner label="Loading event workspace..." />;
  if (!event) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 w-fit"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to My Events
        </Link>

        <Card padding="p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">
                  {event.title}
                </h1>
                <Badge variant={STATUS_BADGE[event.status] || 'neutral'}>{event.status}</Badge>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                <span>Public URL:</span>
                <code className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono">
                  /event/{event.slug}
                </code>
                <button
                  type="button"
                  onClick={copyPublicUrl}
                  className="inline-flex items-center gap-1 text-indigo-600 hover:underline font-medium"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
                {event.status === 'draft' && (
                  <span className="text-amber-600 font-medium">
                    (Draft — click &ldquo;Publish Event&rdquo; to make live)
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {event.status !== 'taken_down' && (
                <>
                  {event.status !== 'published' ? (
                    <Button
                      size="sm"
                      loading={statusLoading}
                      onClick={() => handleStatusChange('published')}
                    >
                      Publish Event
                    </Button>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={statusLoading}
                        onClick={() => handleStatusChange('closed')}
                      >
                        Close Registrations
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={statusLoading}
                        onClick={() => handleStatusChange('draft')}
                      >
                        Unpublish
                      </Button>
                    </>
                  )}
                </>
              )}
              {event.status === 'published' && (
                <a
                  href={`/event/${event.slug}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button size="sm" variant="secondary">
                    <ExternalLink className="h-3.5 w-3.5" /> View Live
                  </Button>
                </a>
              )}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200 flex items-center gap-1 overflow-x-auto">
            {TABS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={label}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        </Card>
      </div>

      <Outlet context={{ event, reloadEvent }} />
    </div>
  );
}
