import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatDateIST } from '../utils/date';
import type { Page } from '../App';

interface UserData {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  location: string | null;
  isSuspended: boolean;
  payoutVerified: boolean;
  isVerified: boolean;
  createdAt: string | null;
  upiId: string | null;
  companyName: string | null;
  farmSize: string | null;
}

const roleLabels: Record<string, string> = {
  farmer: 'Farmers',
  distributor: 'Distributors',
  consumer: 'Consumers',
  delivery_partner: 'Delivery Partners',
};

export default function Users({ role, onNavigate }: { role?: string; onNavigate: (p: Page) => void }) {
  const { apiFetch } = useAuth();
  const [users, setUsers] = useState<UserData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '20' });
      if (role) params.set('role', role);
      if (search) params.set('search', search);
      const res = await apiFetch(`/api/admin/users?${params}`);
      const data = await res.json();
      setUsers(data.users || []);
      setTotal(data.total || 0);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, [page, role]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); setPage(1); fetchUsers(); };

  const toggleSuspend = async (userId: string, currentlySuspended: boolean) => {
    await apiFetch(`/api/admin/users/${userId}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ suspend: !currentlySuspended }),
    });
    fetchUsers();
  };

  const togglePayout = async (userId: string, currentlyVerified: boolean) => {
    await apiFetch(`/api/admin/users/${userId}/verify-payout`, {
      method: 'POST',
      body: JSON.stringify({ verified: !currentlyVerified }),
    });
    fetchUsers();
  };

  const totalPages = Math.ceil(total / 20);
  const title = role ? roleLabels[role] || 'Users' : 'All Users';

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
        <span className="text-sm text-gray-500">{total} total</span>
      </div>

      <form onSubmit={handleSearch} className="mb-4 flex gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, phone..."
          className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none"
        />
        <button type="submit" className="bg-green-600 text-white px-5 py-2 rounded-lg text-sm hover:bg-green-700 transition">Search</button>
      </form>

      {loading ? (
        <div className="flex justify-center py-10"><div className="spinner" /></div>
      ) : users.length === 0 ? (
        <div className="text-center text-gray-500 py-10">No users found.</div>
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Name</th>
                  <th className="text-left px-4 py-3 font-medium">Email</th>
                  <th className="text-left px-4 py-3 font-medium">Phone</th>
                  <th className="text-left px-4 py-3 font-medium">Role</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Joined</th>
                  <th className="text-left px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">{u.name}</td>
                    <td className="px-4 py-3 text-gray-600">{u.email}</td>
                    <td className="px-4 py-3 text-gray-600">{u.phone || '-'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 capitalize">
                        {u.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {u.isSuspended ? (
                        <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">Suspended</span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">Active</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {formatDateIST(u.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => toggleSuspend(u.id, u.isSuspended)}
                          className={`px-3 py-1 rounded text-xs font-medium transition ${
                            u.isSuspended
                              ? 'bg-green-100 text-green-700 hover:bg-green-200'
                              : 'bg-red-100 text-red-700 hover:bg-red-200'
                          }`}
                        >
                          {u.isSuspended ? 'Activate' : 'Suspend'}
                        </button>
                        {(u.role === 'farmer' || u.role === 'distributor') && (
                          <button
                            onClick={() => togglePayout(u.id, u.payoutVerified)}
                            className={`px-3 py-1 rounded text-xs font-medium transition ${
                              u.payoutVerified
                                ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                                : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                            }`}
                          >
                            {u.payoutVerified ? '✓ Payout Verified' : 'Verify Payout'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 border rounded text-sm disabled:opacity-40">Previous</button>
              <span className="text-sm text-gray-600">Page {page} of {totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 border rounded text-sm disabled:opacity-40">Next</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
