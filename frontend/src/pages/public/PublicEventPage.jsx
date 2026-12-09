import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Flag, Ticket } from 'lucide-react';
import {
  fetchPublicEvent,
  reportPublicEvent,
  submitPublicRegistration,
} from '../../api/publicEvents.api';
import { useToast } from '../../context/ToastContext';
import LandingPageRenderer from '../../components/landing-templates/LandingPageRenderer';
import DynamicFormRenderer, {
  validateDynamicFormValues,
} from '../../components/dynamic-form/DynamicFormRenderer';
import { Badge, Button, Card, Input, Modal, Spinner } from '../../components/ui';

export default function PublicEventPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [formValues, setFormValues] = useState({});
  const [formFiles, setFormFiles] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportForm, setReportForm] = useState({ reporter_email: '', reason: '' });
  const [reporting, setReporting] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchPublicEvent(slug);
      setData(res);
      const firstAvailable = (res.tickets || []).find((t) => t.remaining_seats > 0);
      if (firstAvailable) {
        setSelectedTicketId(firstAvailable.id);
      } else if (res.tickets?.[0]) {
        setSelectedTicketId(res.tickets[0].id);
      }
    } catch (err) {
      setError(err.message || 'Event not found');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  async function handleRegister(e) {
    e.preventDefault();
    setSubmitError('');

    if (!selectedTicketId) {
      setSubmitError('Please select a ticket category');
      return;
    }

    const validationErrors = validateDynamicFormValues(data.formFields, formValues, formFiles);
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    const formData = new FormData();
    formData.append('ticket_category_id', selectedTicketId);
    formData.append('form_responses', JSON.stringify(formValues));
    for (const [fieldKey, file] of Object.entries(formFiles)) {
      if (file) {
        formData.append(`file_${fieldKey}`, file);
      }
    }

    setSubmitting(true);
    try {
      const registration = await submitPublicRegistration(slug, formData);
      showToast('Registration confirmed!', 'success');
      navigate(`/registration/${registration.registration_code}?token=${registration.qr_token}`);
    } catch (err) {
      setSubmitError(err.message || 'Could not complete registration');
      loadEvent();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    if (reportForm.reason.trim().length < 5) {
      showToast('Please provide at least 5 characters explaining the issue', 'error');
      return;
    }
    setReporting(true);
    try {
      await reportPublicEvent(slug, reportForm);
      showToast('Report submitted for admin review', 'info');
      setReportOpen(false);
      setReportForm({ reporter_email: '', reason: '' });
    } catch (err) {
      showToast(err.message || 'Failed to submit report', 'error');
    } finally {
      setReporting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner label="Loading event page..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <Card className="max-w-md w-full text-center">
          <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-slate-900">Event Unavailable</h1>
          <p className="mt-1 text-sm text-slate-600">
            {error || 'This event may be unpublished, cancelled, or no longer available.'}
          </p>
          <Link to="/" className="inline-block mt-5">
            <Button variant="secondary">Back to Home</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const { event, landingPage, formFields, tickets, registrationMeta } = data;

  const registrationCard = (
    <Card className="shadow-lg border-slate-200">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Ticket className="h-5 w-5 text-indigo-600" />
          <span>Register for Event</span>
        </h2>
        <Badge variant="success">Free</Badge>
      </div>

      {!registrationMeta.isAcceptingRegistrations ? (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          {event.status === 'closed'
            ? 'Registrations have been closed by the organizer.'
            : registrationMeta.windowStatus === 'not_started'
              ? `Registration opens on ${new Date(event.registration_start_at).toLocaleString()}.`
              : registrationMeta.windowStatus === 'ended'
                ? 'The registration deadline has passed.'
                : tickets.length === 0
                  ? 'Tickets have not been released yet.'
                  : 'All available seats have been claimed.'}
        </div>
      ) : (
        <form onSubmit={handleRegister} noValidate className="space-y-5">
          {/* Ticket Categories */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Select Ticket Category <span className="text-rose-500">*</span>
            </label>
            <div className="space-y-2">
              {tickets.map((t) => {
                const soldOut = t.remaining_seats <= 0;
                const selected = selectedTicketId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={soldOut}
                    onClick={() => setSelectedTicketId(t.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                      soldOut
                        ? 'border-slate-200 bg-slate-100 opacity-60 cursor-not-allowed'
                        : selected
                          ? 'border-indigo-600 bg-indigo-50/70'
                          : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                        {selected && <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />}
                        <span>{t.name}</span>
                      </p>
                      {t.description && (
                        <p className="text-xs text-slate-500 mt-0.5">{t.description}</p>
                      )}
                    </div>
                    <Badge variant={soldOut ? 'danger' : 'info'} className="shrink-0">
                      {soldOut ? 'Sold Out' : `${t.remaining_seats} left`}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </div>

          {submitError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {submitError}
            </div>
          )}

          {/* Dynamic Form Fields */}
          <DynamicFormRenderer
            fields={formFields}
            values={formValues}
            files={formFiles}
            errors={formErrors}
            onChange={(key, val) => {
              setFormValues((prev) => ({ ...prev, [key]: val }));
              setFormErrors((prev) => ({ ...prev, [key]: undefined }));
            }}
            onFileChange={(key, file) => {
              setFormFiles((prev) => ({ ...prev, [key]: file }));
              setFormErrors((prev) => ({ ...prev, [key]: undefined }));
            }}
          />

          <Button type="submit" loading={submitting} className="w-full" size="lg">
            Complete Free Registration
          </Button>
        </form>
      )}
    </Card>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1">
        <LandingPageRenderer
          event={event}
          landingPage={landingPage}
          registrationSlot={registrationCard}
          onRegisterCtaClick={() => {
            document
              .getElementById('registration-section')
              ?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      </div>

      <footer className="bg-white border-t border-slate-200 py-5 px-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Hosted by <strong className="text-slate-700">{event.organization_name}</strong> · Powered by EventCraft
          </span>
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600"
          >
            <Flag className="h-3.5 w-3.5" /> Report Event
          </button>
        </div>
      </footer>

      <Modal isOpen={reportOpen} onClose={() => setReportOpen(false)} title="Report Event">
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <Input
            label="Your Email (Optional)"
            type="email"
            value={reportForm.reporter_email}
            onChange={(e) => setReportForm((f) => ({ ...f, reporter_email: e.target.value }))}
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              placeholder="Describe why this event should be reviewed..."
              value={reportForm.reason}
              onChange={(e) => setReportForm((f) => ({ ...f, reason: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={reporting}>
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
