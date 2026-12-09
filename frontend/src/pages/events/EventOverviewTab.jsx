import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Ban,
  BarChart3,
  CalendarDays,
  Globe,
  LayoutTemplate,
  MapPin,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { deleteEvent, updateEventStatus } from '../../api/events.api';
import { getEventRegistrationStats } from '../../api/registrations.api';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, Spinner } from '../../components/ui';

export default function EventOverviewTab() {
  const { event, reloadEvent } = useOutletContext();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingStats(true);
    getEventRegistrationStats(event.id)
      .then((data) => {
        if (active) setStats(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingStats(false);
      });
    return () => {
      active = false;
    };
  }, [event.id, event.status]);

  async function handleCancelEvent() {
    if (!window.confirm('Cancel this event? Visitors will no longer be able to view or register.')) {
      return;
    }
    setActing(true);
    try {
      await updateEventStatus(event.id, 'cancelled');
      await reloadEvent();
      showToast('Event cancelled', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to cancel event', 'error');
    } finally {
      setActing(false);
    }
  }

  async function handleDeleteEvent() {
    if (!window.confirm(`Permanently delete "${event.title}" and all its data?`)) {
      return;
    }
    setActing(true);
    try {
      await deleteEvent(event.id);
      showToast('Event deleted', 'info');
      navigate('/events', { replace: true });
    } catch (err) {
      showToast(err.message || 'Failed to delete event', 'error');
      setActing(false);
    }
  }

  const maxDayCount = Math.max(1, ...(stats?.overTime || []).map((d) => d.count));

  return (
    <div className="space-y-6">
      {/* Event Stats KPIs */}
      {loadingStats ? (
        <Spinner label="Loading event analytics..." />
      ) : (
        stats && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Total Registrations</p>
                <p className="text-2xl font-bold text-slate-900">
                  {stats.summary.totalRegistrations}
                </p>
              </div>
            </Card>

            <Card className="flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Ticket className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Remaining Seats</p>
                <p className="text-2xl font-bold text-slate-900">
                  {stats.summary.remainingSeats}
                  <span className="text-sm font-normal text-slate-400">
                    {' '}
                    / {stats.summary.totalCapacity}
                  </span>
                </p>
              </div>
            </Card>

            <Card className="flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Ticket Categories</p>
                <p className="text-2xl font-bold text-slate-900">{stats.byCategory.length}</p>
              </div>
            </Card>
          </div>
        )
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Registrations Over Time Chart */}
          {stats && (
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Registrations Over Time
                </h2>
                <span className="text-xs text-slate-500">Daily confirmed count</span>
              </div>

              {stats.overTime.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  No registrations recorded yet. Once participants sign up, daily trends appear here.
                </p>
              ) : (
                <div className="flex items-end gap-3 h-44 pt-4 border-b border-slate-200 overflow-x-auto pb-1">
                  {stats.overTime.map((pt) => {
                    const heightPct = Math.max(8, Math.round((pt.count / maxDayCount) * 100));
                    return (
                      <div
                        key={pt.date}
                        className="flex flex-col items-center justify-end gap-1.5 min-w-[44px] h-full"
                      >
                        <span className="text-xs font-semibold text-slate-700">{pt.count}</span>
                        <div
                          className="w-8 rounded-t-md bg-indigo-600 transition-all"
                          style={{ height: `${heightPct}%` }}
                          title={`${pt.date}: ${pt.count}`}
                        />
                        <span className="text-[10px] text-slate-500 whitespace-nowrap">
                          {pt.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          )}

          {/* Event Summary Card */}
          <Card className="space-y-4">
            {event.banner_url && (
              <img
                src={event.banner_url}
                alt={event.title}
                className="w-full h-48 object-cover rounded-lg border border-slate-200"
              />
            )}
            <div>
              <h2 className="text-base font-semibold text-slate-900">Event Details</h2>
              <p className="mt-1.5 text-sm text-slate-600 whitespace-pre-line">{event.description}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-sm">
              <div className="flex items-start gap-2.5">
                <CalendarDays className="h-4 w-4 text-indigo-600 mt-0.5" />
                <div>
                  <p className="font-medium text-slate-900">Date &amp; Time</p>
                  <p className="text-slate-600">
                    {new Date(event.event_date).toLocaleDateString()} ·{' '}
                    {event.start_time?.slice(0, 5)} – {event.end_time?.slice(0, 5)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                {event.mode === 'online' ? (
                  <Globe className="h-4 w-4 text-indigo-600 mt-0.5" />
                ) : (
                  <MapPin className="h-4 w-4 text-indigo-600 mt-0.5" />
                )}
                <div>
                  <p className="font-medium text-slate-900 capitalize">{event.mode} Event</p>
                  <p className="text-slate-600">
                    {event.venue_name || event.online_meeting_url || 'Configured'}
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Ticket Breakdown & Lifecycle Actions */}
        <div className="space-y-5">
          {stats && (
            <Card className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">By Ticket Category</h3>
              {stats.byCategory.length === 0 ? (
                <p className="text-xs text-slate-500">No ticket tiers configured yet.</p>
              ) : (
                <div className="space-y-3">
                  {stats.byCategory.map((cat) => (
                    <div key={cat.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">{cat.name}</span>
                        <Badge variant="neutral">
                          {cat.registered_count} / {cat.quantity}
                        </Badge>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full"
                          style={{
                            width: `${cat.quantity > 0 ? Math.min(100, Math.round((cat.registered_count / cat.quantity) * 100)) : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          <Card className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">Quick Shortcuts</h3>
            <Link to="landing-page" className="block">
              <Button variant="secondary" size="sm" className="w-full justify-start">
                <LayoutTemplate className="h-4 w-4" /> Edit Landing Page
              </Button>
            </Link>
            <Link to="participants" className="block">
              <Button variant="secondary" size="sm" className="w-full justify-start">
                <Users className="h-4 w-4" /> Manage Participants
              </Button>
            </Link>
          </Card>

          <Card className="space-y-2.5 border-rose-200/80">
            <h3 className="text-sm font-semibold text-rose-700">Danger Zone</h3>
            {event.status !== 'cancelled' && event.status !== 'taken_down' && (
              <Button
                variant="secondary"
                size="sm"
                loading={acting}
                onClick={handleCancelEvent}
                className="w-full justify-start text-amber-700 border-amber-200 hover:bg-amber-50"
              >
                <Ban className="h-4 w-4" /> Cancel Event
              </Button>
            )}
            <Button
              variant="danger"
              size="sm"
              loading={acting}
              onClick={handleDeleteEvent}
              className="w-full justify-start"
            >
              <Trash2 className="h-4 w-4" /> Delete Event
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
