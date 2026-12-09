import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useToast } from '../../context/ToastContext';
import { Button, Card, Input } from '../../components/ui';

export default function AdminLoginPage() {
  const { login } = useAdminAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      showToast('Admin authenticated', 'success');
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid admin credentials');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <div className="flex items-center gap-2.5 mb-2">
          <span className="h-9 w-9 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <h1 className="text-xl font-bold text-slate-900">Platform Admin Login</h1>
        </div>
        <p className="text-sm text-slate-600">
          Restricted portal for platform moderators and administrators.
        </p>

        {error && (
          <div className="mt-4 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            label="Admin Email"
            type="email"
            required
            placeholder="admin@eventplatform.local"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />
          <Input
            label="Password"
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          />
          <Button type="submit" loading={submitting} className="w-full">
            Sign In to Admin Console
          </Button>
        </form>

        <p className="mt-4 text-center text-xs text-slate-500">
          <Link to="/" className="hover:underline">
            Back to EventCraft Home
          </Link>
        </p>
      </Card>
    </div>
  );
}
