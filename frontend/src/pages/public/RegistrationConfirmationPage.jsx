import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CalendarDays, CheckCircle2, Download, FileText, Globe, MapPin, Printer } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  buildTicketHtmlUrl,
  fetchRegistrationConfirmation,
} from '../../api/publicEvents.api';
import { Badge, Button, Card, Spinner } from '../../components/ui';

export default function RegistrationConfirmationPage() {
  const { code } = useParams();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const qrWrapperRef = useRef(null);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchRegistrationConfirmation(code, token)
      .then((res) => {
        if (active) setDetails(res.confirmation);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Ticket not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [code, token]);

  function handleDownloadQr() {
    const canvas = qrWrapperRef.current?.querySelector('canvas');
    if (!canvas || !details) return;
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `${details.registration_code}-ticket.png`;
    a.click();
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner label="Loading your event ticket..." />
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <Card className="max-w-md w-full text-center">
          <h1 className="text-xl font-bold text-slate-900">Ticket Not Found</h1>
          <p className="mt-1 text-sm text-slate-600">{error}</p>
          <Link to="/" className="inline-block mt-4">
            <Button variant="secondary">Return Home</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const qrPayload = JSON.stringify({
    code: details.registration_code,
    token: details.qr_token,
  });

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            You&apos;re Registered!
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Confirmation details have been sent to <strong>{details.participant_email}</strong>.
          </p>
        </div>

        <Card className="print:shadow-none">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="success">{details.ticket_category_name}</Badge>
                <Badge variant="neutral" className="font-mono">
                  {details.registration_code}
                </Badge>
              </div>
              <h2 className="text-xl font-bold text-slate-900">{details.event_title}</h2>
              <p className="text-sm text-slate-600">
                Attendee: <strong className="text-slate-900">{details.participant_name}</strong>
              </p>

              <div className="space-y-1.5 text-sm text-slate-600 pt-2">
                <p className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span>
                    {new Date(details.event_date).toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}{' '}
                    · {details.start_time?.slice(0, 5)} – {details.end_time?.slice(0, 5)}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  {details.mode === 'online' ? (
                    <>
                      <Globe className="h-4 w-4 text-indigo-600 shrink-0" />
                      <a
                        href={details.online_meeting_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-600 hover:underline truncate"
                      >
                        {details.online_meeting_url || 'Online Event'}
                      </a>
                    </>
                  ) : (
                    <>
                      <MapPin className="h-4 w-4 text-indigo-600 shrink-0" />
                      <span>
                        {[details.venue_name, details.venue_address].filter(Boolean).join(', ')}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div
              ref={qrWrapperRef}
              className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col items-center shrink-0"
            >
              <QRCodeCanvas value={qrPayload} size={160} includeMargin />
              <span className="mt-2 text-[11px] font-mono text-slate-500">
                {details.registration_code}
              </span>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <Link
              to={`/event/${details.event_slug}`}
              className="text-sm font-medium text-indigo-600 hover:underline"
            >
              Back to Event Page
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={buildTicketHtmlUrl(details.registration_code, details.qr_token, {
                  autoprint: true,
                })}
                target="_blank"
                rel="noreferrer"
              >
                <Button variant="secondary" size="sm">
                  <Printer className="h-4 w-4" /> Save / Print PDF Ticket
                </Button>
              </a>
              <a
                href={buildTicketHtmlUrl(details.registration_code, details.qr_token, {
                  download: true,
                })}
              >
                <Button variant="secondary" size="sm">
                  <FileText className="h-4 w-4" /> Download HTML Ticket
                </Button>
              </a>
              <Button size="sm" onClick={handleDownloadQr}>
                <Download className="h-4 w-4" /> Download QR PNG
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
