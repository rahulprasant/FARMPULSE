import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatIST } from '../utils/date';

interface ActionLog {
  id: number;
  adminId: string;
  adminName: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  details: string | null;
  createdAt: string;
}

const actionLabels: Record<string, string> = {
  suspend_user: '🚫 Suspended user',
  unsuspend_user: '✅ Activated user',
  verify_payout: '💰 Verified payout',
  unverify_payout: '❌ Unverified payout',
  reply_ticket: '💬 Replied to ticket',
  update_ticket_status: '🔄 Updated ticket status',
};

export default function AdminLogs() {
  const { apiFetch } = useAuth();
  const [logs, setLogs] = useState<ActionLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '30' });
      const res = await apiFetch(`/api/admin/logs/actions?${params}`);
      const data = await res.json();
      setLogs(data.logs || []);
      setTotal(data.total || 0);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchLogs(); }, [page]);

  const totalPages = Math.ceil(total / 30);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Admin Action Logs</h2>
        <span className="text-sm text-gray-500">{total} actions</span>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="spinner" /></div>
      ) : logs.length === 0 ? (
        <div className="text-center text-gray-500 py-10">No admin actions logged yet.</div>
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Action</th>
                  <th className="text-left px-4 py-3 font-medium">Admin</th>
                  <th className="text-left px-4 py-3 font-medium">Target</th>
                  <th className="text-left px-4 py-3 font-medium">Details</th>
                  <th className="text-left px-4 py-3 font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map((l) => {
                  let parsedDetails: Record<string, any> = {};
                  try { if (l.details) parsedDetails = JSON.parse(l.details); } catch {}
                  return (
                    <tr key={l.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{actionLabels[l.action] || l.action}</td>
                      <td className="px-4 py-3 text-gray-600">{l.adminName}</td>
                      <td className="px-4 py-3">
                        {l.targetType && (
                          <span className="text-xs bg-gray-100 rounded px-2 py-0.5">
                            {l.targetType}:{l.targetId}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 max-w-[200px] truncate">
                        {Object.entries(parsedDetails).map(([k, v]) => `${k}: ${v}`).join(', ') || '-'}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{formatIST(l.createdAt)}</td>
                    </tr>
                  );
                })}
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
