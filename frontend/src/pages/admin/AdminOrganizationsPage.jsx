import { useCallback, useEffect, useState } from 'react';
import { Building2, Search } from 'lucide-react';
import {
  fetchAdminOrganizations,
  updateAdminOrganizationStatus,
} from '../../api/admin.api';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, EmptyState, Spinner } from '../../components/ui';

export default function AdminOrganizationsPage() {
  const { showToast } = useToast();
  const [orgs, setOrgs] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadOrgs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminOrganizations({
        ...(search.trim() ? { search: search.trim() } : {}),
        status: statusFilter,
      });
      setOrgs(data);
    } catch (err) {
      showToast(err.message || 'Failed to load organizations', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, showToast]);

  useEffect(() => {
    const t = setTimeout(loadOrgs, 200);
    return () => clearTimeout(t);
  }, [loadOrgs]);

  async function handleToggle(org) {
    try {
      const updated = await updateAdminOrganizationStatus(org.id, !org.is_active);
      setOrgs((prev) =>
        prev.map((item) => (item.id === org.id ? { ...item, is_active: updated.is_active } : item))
      );
      showToast(
        `${org.name} ${updated.is_active ? 'activated' : 'deactivated'}`,
        updated.is_active ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err.message || 'Failed to update status', 'error');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Organizations</h1>
          <p className="text-sm text-slate-600">Activate or deactivate organization accounts.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
          </select>
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            />
          </div>
        </div>
      </div>

      <Card padding="p-0" className="overflow-hidden">
        {loading ? (
          <Spinner label="Loading organizations..." />
        ) : orgs.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={Building2} title="No organizations found" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Organization</th>
                  <th className="px-5 py-3 font-semibold">Events</th>
                  <th className="px-5 py-3 font-semibold">Registrations</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orgs.map((org) => (
                  <tr key={org.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{org.name}</p>
                      <p className="text-xs text-slate-500">{org.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{org.event_count}</td>
                    <td className="px-5 py-3.5 text-slate-700">{org.registration_count}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={org.is_active ? 'success' : 'danger'}>
                        {org.is_active ? 'Active' : 'Deactivated'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        size="sm"
                        variant={org.is_active ? 'danger' : 'secondary'}
                        onClick={() => handleToggle(org)}
                      >
                        {org.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
