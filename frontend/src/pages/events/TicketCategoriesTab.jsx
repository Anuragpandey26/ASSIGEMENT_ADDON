import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Edit2, Plus, Save, Ticket, Trash2 } from 'lucide-react';
import {
  createTicketCategory,
  deleteTicketCategory,
  getEventTickets,
  updateTicketCategory,
  updateTicketSettings,
} from '../../api/tickets.api';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, EmptyState, Input, Modal, Spinner } from '../../components/ui';

function toLocalDateTimeInput(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function TicketCategoriesTab() {
  const { event, reloadEvent } = useOutletContext();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState({
    max_capacity: '',
    registration_start_at: '',
    registration_end_at: '',
    total_registered: 0,
    event_remaining: null,
    window_status: 'open',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState(null);
  const [ticketForm, setTicketForm] = useState({
    name: '',
    description: '',
    quantity: 50,
    is_active: true,
  });
  const [savingTicket, setSavingTicket] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getEventTickets(event.id);
      setCategories(data.categories || []);
      setSettings({
        max_capacity: data.settings.max_capacity ?? '',
        registration_start_at: toLocalDateTimeInput(data.settings.registration_start_at),
        registration_end_at: toLocalDateTimeInput(data.settings.registration_end_at),
        total_registered: data.settings.total_registered || 0,
        event_remaining: data.settings.event_remaining,
        window_status: data.settings.window_status || 'open',
      });
    } catch (err) {
      showToast(err.message || 'Failed to load tickets', 'error');
    } finally {
      setLoading(false);
    }
  }, [event.id, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSaveSettings(e) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateTicketSettings(event.id, {
        max_capacity: settings.max_capacity === '' ? null : Number(settings.max_capacity),
        registration_start_at: settings.registration_start_at
          ? new Date(settings.registration_start_at).toISOString()
          : null,
        registration_end_at: settings.registration_end_at
          ? new Date(settings.registration_end_at).toISOString()
          : null,
      });
      await loadData();
      await reloadEvent();
      showToast('Capacity & registration window saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save settings', 'error');
    } finally {
      setSavingSettings(false);
    }
  }

  function openCreateModal() {
    setEditingTicket(null);
    setTicketForm({ name: '', description: '', quantity: 100, is_active: true });
    setModalOpen(true);
  }

  function openEditModal(ticket) {
    setEditingTicket(ticket);
    setTicketForm({
      name: ticket.name,
      description: ticket.description || '',
      quantity: ticket.quantity,
      is_active: ticket.is_active,
    });
    setModalOpen(true);
  }

  async function handleTicketSubmit(e) {
    e.preventDefault();
    if (!ticketForm.name.trim()) {
      showToast('Ticket name is required', 'error');
      return;
    }

    setSavingTicket(true);
    try {
      const payload = {
        name: ticketForm.name.trim(),
        description: ticketForm.description.trim(),
        quantity: Number(ticketForm.quantity),
        is_active: Boolean(ticketForm.is_active),
      };

      if (editingTicket) {
        await updateTicketCategory(event.id, editingTicket.id, payload);
        showToast('Ticket category updated', 'success');
      } else {
        await createTicketCategory(event.id, payload);
        showToast('Ticket category created', 'success');
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to save ticket category', 'error');
    } finally {
      setSavingTicket(false);
    }
  }

  async function handleDelete(ticket) {
    if (!window.confirm(`Delete ticket category "${ticket.name}"?`)) return;
    try {
      await deleteTicketCategory(event.id, ticket.id);
      showToast('Ticket category deleted', 'info');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to delete ticket category', 'error');
    }
  }

  if (loading) return <Spinner label="Loading ticket categories..." />;

  return (
    <div className="space-y-6">
      {/* Capacity & Registration Window */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Event Capacity &amp; Registration Window
            </h2>
            <p className="text-xs text-slate-500">
              All registrations are free. Control overall event capacity and registration dates.
            </p>
          </div>
          <Badge
            variant={
              settings.window_status === 'open'
                ? 'success'
                : settings.window_status === 'not_started'
                  ? 'info'
                  : 'warning'
            }
          >
            Window: {settings.window_status.replace('_', ' ')}
          </Badge>
        </div>

        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Max Event Capacity (Optional)"
            type="number"
            min="1"
            placeholder="Leave blank for sum of tickets"
            value={settings.max_capacity}
            helperText={
              settings.event_remaining !== null
                ? `${settings.event_remaining} overall seats remaining`
                : `${settings.total_registered} registered so far`
            }
            onChange={(e) => setSettings((s) => ({ ...s, max_capacity: e.target.value }))}
          />
          <Input
            label="Registration Opens At"
            type="datetime-local"
            value={settings.registration_start_at}
            onChange={(e) =>
              setSettings((s) => ({ ...s, registration_start_at: e.target.value }))
            }
          />
          <Input
            label="Registration Closes At"
            type="datetime-local"
            value={settings.registration_end_at}
            onChange={(e) =>
              setSettings((s) => ({ ...s, registration_end_at: e.target.value }))
            }
          />
          <div className="md:col-span-3 flex justify-end">
            <Button type="submit" size="sm" loading={savingSettings}>
              <Save className="h-3.5 w-3.5" /> Save Capacity Settings
            </Button>
          </div>
        </form>
      </Card>

      {/* Ticket Categories List */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Ticket Categories</h2>
            <p className="text-xs text-slate-500">
              Visitors pick one ticket category when registering on your public page.
            </p>
          </div>
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="h-4 w-4" /> Add Ticket Category
          </Button>
        </div>

        {categories.length === 0 ? (
          <EmptyState
            icon={Ticket}
            title="No ticket categories yet"
            description="Create at least one free ticket tier (e.g. General Admission, Student Pass, VIP) before publishing."
            action={
              <Button size="sm" onClick={openCreateModal}>
                Create First Ticket
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {categories.map((cat) => {
              const pct = cat.quantity > 0 ? Math.min(100, Math.round((cat.registered_count / cat.quantity) * 100)) : 0;
              return (
                <div
                  key={cat.id}
                  className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-slate-900">{cat.name}</h3>
                      <Badge variant="info">Free</Badge>
                      <Badge variant={cat.is_active ? 'success' : 'neutral'}>
                        {cat.is_active ? 'Active' : 'Paused'}
                      </Badge>
                    </div>
                    {cat.description && (
                      <p className="mt-1 text-xs text-slate-600">{cat.description}</p>
                    )}
                    <div className="mt-2.5 max-w-sm">
                      <div className="flex justify-between text-xs text-slate-600 mb-1">
                        <span>
                          {cat.registered_count} / {cat.quantity} claimed
                        </span>
                        <span className="font-semibold text-slate-900">
                          {cat.remaining_seats} left
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button size="sm" variant="secondary" onClick={() => openEditModal(cat)}>
                      <Edit2 className="h-3.5 w-3.5" /> Edit
                    </Button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                      title="Delete Category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTicket ? `Edit ${editingTicket.name}` : 'New Ticket Category'}
      >
        <form onSubmit={handleTicketSubmit} className="space-y-4">
          <Input
            label="Category Name"
            required
            placeholder="e.g. Student Pass, VIP, General"
            value={ticketForm.name}
            onChange={(e) => setTicketForm((f) => ({ ...f, name: e.target.value }))}
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Includes workshop access and certificate..."
              value={ticketForm.description}
              onChange={(e) => setTicketForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <Input
            label="Ticket Quantity"
            type="number"
            min={editingTicket ? editingTicket.registered_count : 1}
            required
            value={ticketForm.quantity}
            onChange={(e) => setTicketForm((f) => ({ ...f, quantity: e.target.value }))}
          />
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={ticketForm.is_active}
              onChange={(e) => setTicketForm((f) => ({ ...f, is_active: e.target.checked }))}
              className="rounded text-indigo-600"
            />
            <span>Active (visible for public registration)</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingTicket}>
              {editingTicket ? 'Save Ticket' : 'Create Ticket'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
