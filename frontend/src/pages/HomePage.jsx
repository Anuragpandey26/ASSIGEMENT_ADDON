import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Ticket, LayoutTemplate, CheckCircle2, AlertTriangle } from 'lucide-react';
import apiClient from '../api/client';
import { Badge, Button, Card } from '../components/ui';

export default function HomePage() {
  const [health, setHealth] = useState({ status: 'checking', data: null, error: null });

  useEffect(() => {
    let active = true;
    apiClient
      .get('/health')
      .then((res) => {
        if (active) setHealth({ status: 'connected', data: res.data, error: null });
      })
      .catch((err) => {
        if (active) setHealth({ status: 'error', data: null, error: err.message });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="text-center max-w-3xl mx-auto">
        <div className="flex justify-center mb-4">
          {health.status === 'checking' && <Badge variant="info">Checking API &amp; Database...</Badge>}
          {health.status === 'connected' && (
            <Badge variant="success" className="gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Backend &amp; PostgreSQL Connected
            </Badge>
          )}
          {health.status === 'error' && (
            <Badge variant="danger" className="gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" />
              API Offline: {health.error}
            </Badge>
          )}
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
          Build &amp; launch event landing pages in minutes
        </h1>
        <p className="mt-4 text-lg text-slate-600">
          Create custom event pages without code, configure dynamic registration forms, manage free ticket
          categories, and track participants from one dashboard.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/register">
            <Button size="lg">Register Organization</Button>
          </Link>
          <Link to="/login">
            <Button size="lg" variant="secondary">
              Organization Sign In
            </Button>
          </Link>
        </div>
      </div>

      <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <LayoutTemplate className="h-7 w-7 text-indigo-600 mb-3" />
          <h3 className="font-semibold text-slate-900">No-Code Landing Builder</h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Choose templates, customize colors and fonts, reorder event sections, and preview live before publishing.
          </p>
        </Card>
        <Card>
          <Layers className="h-7 w-7 text-indigo-600 mb-3" />
          <h3 className="font-semibold text-slate-900">Dynamic Form Builder</h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Collect exactly the participant data you need with custom field types and end-to-end validation.
          </p>
        </Card>
        <Card>
          <Ticket className="h-7 w-7 text-indigo-600 mb-3" />
          <h3 className="font-semibold text-slate-900">Capacity &amp; QR Tickets</h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Manage multi-tier free tickets, live seat limits, instant confirmation emails, and downloadable QR passes.
          </p>
        </Card>
      </div>
    </div>
  );
}
