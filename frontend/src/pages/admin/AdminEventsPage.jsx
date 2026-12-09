import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Search, ShieldAlert } from 'lucide-react';
import { fetchAdminEvents, moderateAdminEvent } from '../../api/admin.api';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, EmptyState, Modal, Spinner } from '../../components/ui';

const STATUS_BADGE = {
  draft: 'neutral',
  published: 'success',
  closed: 'warning',
  cancelled: 'danger',
  taken_down: 'danger',
};

export default function AdminEventsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [takedownModal, setTakedownModal] = useState({ open: false, event: null, reason: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminEvents({
        ...(search.trim() ? { search: search.trim() } : {}),
        status: statusFilter,
        category: categoryFilter,
        mode: modeFilter,
      });
      setEvents(data);
    } catch (err) {
      showToast(err.message || 'Failed to load events', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter, modeFilter, showToast]);

  useEffect(() => {
    const t = setTimeout(loadEvents, 200);
    return () => clearTimeout(t);
  }, [loadEvents]);

  async function handleTakedown(e) {
    e.preventDefault();
    if (takedownModal.reason.trim().length < 5) {
      showToast('Please enter a reason (at least 5 characters)', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await moderateAdminEvent(takedownModal.event.id, {
        action: 'takedown',
        reason: takedownModal.reason.trim(),
      });
      showToast('Event taken down', 'info');
      setTakedownModal({ open: false, event: null, reason: '' });
      loadEvents();
    } catch (err) {
      showToast(err.message || 'Failed to take down event', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRestore(ev) {
    try {
      await moderateAdminEvent(ev.id, { action: 'restore' });
      showToast('Event restored to draft', 'success');
      loadEvents();
    } catch (err) {
      showToast(err.message || 'Failed to restore event', 'error');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Events &amp; Moderation</h1>
          <p className="text-sm text-slate-600">
            Review platform events, open reports, and take down policy violations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="closed">Closed</option>
            <option value="cancelled">Cancelled</option>
            <option value="taken_down">Taken Down</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="all">All Categories</option>
            <option value="Conference">Conference</option>
            <option value="Workshop">Workshop</option>
            <option value="Hackathon">Hackathon</option>
            <option value="Seminar">Seminar</option>
            <option value="Meetup">Meetup</option>
            <option value="Webinar">Webinar</option>
            <option value="Cultural">Cultural</option>
          </select>
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="all">All Modes</option>
            <option value="offline">Offline</option>
            <option value="online">Online</option>
            <option value="hybrid">Hybrid</option>
          </select>
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search event or org..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            />
          </div>
        </div>
      </div>

      <Card padding="p-0" className="overflow-hidden">
        {loading ? (
          <Spinner label="Loading platform events..." />
        ) : events.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={CalendarDays} title="No events found" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Event</th>
                  <th className="px-5 py-3 font-semibold">Organization</th>
                  <th className="px-5 py-3 font-semibold">Registrations</th>
                  <th className="px-5 py-3 font-semibold">Reports</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{ev.title}</p>
                      <p className="text-xs text-slate-500">
                        {ev.category} · {new Date(ev.event_date).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{ev.organization_name}</td>
                    <td className="px-5 py-3.5 text-slate-700">{ev.registration_count}</td>
                    <td className="px-5 py-3.5">
                      {ev.open_reports_count > 0 ? (
                        <Badge variant="warning">{ev.open_reports_count} open</Badge>
                      ) : (
                        <span className="text-xs text-slate-400">0</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={STATUS_BADGE[ev.status] || 'neutral'}>{ev.status}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {ev.status === 'taken_down' ? (
                        <Button size="sm" variant="secondary" onClick={() => handleRestore(ev)}>
                          Restore
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            setTakedownModal({ open: true, event: ev, reason: '' })
                          }
                        >
                          <ShieldAlert className="h-3.5 w-3.5" /> Take Down
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        isOpen={takedownModal.open}
        onClose={() => setTakedownModal({ open: false, event: null, reason: '' })}
        title={`Take Down Event — ${takedownModal.event?.title || ''}`}
      >
        <form onSubmit={handleTakedown} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Takedown Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              placeholder="Explain why this event is being removed from public access..."
              value={takedownModal.reason}
              onChange={(e) => setTakedownModal((m) => ({ ...m, reason: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setTakedownModal({ open: false, event: null, reason: '' })}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={submitting}>
              Confirm Takedown
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
