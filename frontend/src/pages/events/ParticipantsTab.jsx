import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Download, Eye, Search, Users } from 'lucide-react';
import {
  buildCsvExportUrl,
  getParticipantDetail,
  listEventParticipants,
} from '../../api/registrations.api';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, EmptyState, Input, Modal, Spinner } from '../../components/ui';

export default function ParticipantsTab() {
  const { event } = useOutletContext();
  const { showToast } = useToast();

  const [filters, setFilters] = useState({
    q: '',
    ticketCategoryId: '',
    from: '',
    to: '',
    page: 1,
  });
  const [data, setData] = useState({ items: [], total: 0, ticketCategories: [], limit: 25 });
  const [loading, setLoading] = useState(true);

  const [detailModal, setDetailModal] = useState({ open: false, loading: false, data: null });

  const loadParticipants = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listEventParticipants(event.id, filters);
      setData(res);
    } catch (err) {
      showToast(err.message || 'Failed to load participants', 'error');
    } finally {
      setLoading(false);
    }
  }, [event.id, filters, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadParticipants, 200);
    return () => clearTimeout(timer);
  }, [loadParticipants]);

  async function openParticipantDetail(regId) {
    setDetailModal({ open: true, loading: true, data: null });
    try {
      const res = await getParticipantDetail(event.id, regId);
      setDetailModal({ open: true, loading: false, data: res });
    } catch (err) {
      showToast(err.message || 'Failed to load details', 'error');
      setDetailModal({ open: false, loading: false, data: null });
    }
  }

  function handleExportCsv() {
    const url = buildCsvExportUrl(event.id, {
      q: filters.q,
      ticketCategoryId: filters.ticketCategoryId,
      from: filters.from,
      to: filters.to,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  const totalPages = Math.max(1, Math.ceil((data.total || 0) / (data.limit || 25)));

  return (
    <div className="space-y-5">
      <Card padding="p-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Search</label>
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Name, email, phone, code..."
                  value={filters.q}
                  onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value, page: 1 }))}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Ticket Category
              </label>
              <select
                value={filters.ticketCategoryId}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, ticketCategoryId: e.target.value, page: 1 }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">All Categories</option>
                {(data.ticketCategories || []).map((tc) => (
                  <option key={tc.id} value={tc.id}>
                    {tc.name}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Registered From"
              type="date"
              value={filters.from}
              onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value, page: 1 }))}
            />
            <Input
              label="Registered To"
              type="date"
              value={filters.to}
              onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value, page: 1 }))}
            />
          </div>

          <Button variant="secondary" onClick={handleExportCsv} className="shrink-0">
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </Card>

      <Card padding="p-0" className="overflow-hidden">
        {loading ? (
          <Spinner label="Loading participants..." />
        ) : data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No matching participants"
              description="Try adjusting your search or date filters, or share your public event link to gather registrations."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Code</th>
                    <th className="px-5 py-3 font-semibold">Participant</th>
                    <th className="px-5 py-3 font-semibold">Phone</th>
                    <th className="px-5 py-3 font-semibold">Ticket</th>
                    <th className="px-5 py-3 font-semibold">Registered</th>
                    <th className="px-5 py-3 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-700">
                        {reg.registration_code}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{reg.participant_name}</p>
                        <p className="text-xs text-slate-500">{reg.participant_email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{reg.participant_phone || '—'}</td>
                      <td className="px-5 py-3.5">
                        <Badge variant="info">{reg.ticket_category_name}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {new Date(reg.created_at).toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openParticipantDetail(reg.id)}
                        >
                          <Eye className="h-4 w-4" /> View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Showing page {filters.page} of {totalPages} ({data.total} total)
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={filters.page <= 1}
                    onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={filters.page >= totalPages}
                    onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      <Modal
        isOpen={detailModal.open}
        onClose={() => setDetailModal({ open: false, loading: false, data: null })}
        title="Participant Registration Details"
      >
        {detailModal.loading || !detailModal.data ? (
          <Spinner label="Loading submission..." />
        ) : (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {detailModal.data.registration.participant_name}
                </p>
                <p className="text-xs text-slate-500">
                  {detailModal.data.registration.participant_email}
                </p>
              </div>
              <Badge variant="info">{detailModal.data.registration.ticket_category_name}</Badge>
            </div>

            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Submitted Form Responses
              </h4>
              {Object.entries(detailModal.data.registration.form_responses || {}).map(([key, val]) => {
                const fieldMeta = (detailModal.data.formFields || []).find(
                  (f) => f.field_key === key
                );
                const label = fieldMeta?.label || key;
                const displayVal = Array.isArray(val) ? val.join(', ') : String(val ?? '—');
                const isUpload = typeof val === 'string' && (val.startsWith('/uploads/') || val.startsWith('http'));

                return (
                  <div key={key} className="border-b border-slate-100 pb-2 last:border-b-0">
                    <p className="text-xs text-slate-500">{label}</p>
                    {isUpload && fieldMeta?.field_type === 'file' ? (
                      <a
                        href={val}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium text-indigo-600 hover:underline"
                      >
                        View Uploaded File
                      </a>
                    ) : (
                      <p className="text-sm font-medium text-slate-900">{displayVal || '—'}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
