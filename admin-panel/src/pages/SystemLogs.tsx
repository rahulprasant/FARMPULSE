import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatIST } from '../utils/date';

interface ErrorLog {
  id: number;
  errorType: string;
  endpoint: string | null;
  message: string;
  stackTrace: string | null;
  userId: string | null;
  metadata: string | null;
  createdAt: string;
}

const typeColors: Record<string, string> = {
  api_error: 'bg-red-100 text-red-700',
  payment_failure: 'bg-orange-100 text-orange-700',
  delivery_issue: 'bg-yellow-100 text-yellow-700',
};

export default function SystemLogs() {
  const { apiFetch } = useAuth();
  const [logs, setLogs] = useState<ErrorLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '30' });
      if (typeFilter) params.set('type', typeFilter);
      const res = await apiFetch(`/api/admin/logs/errors?${params}`);
      const data = await res.json();
      setLogs(data.logs || []);
      setTotal(data.total || 0);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchLogs(); }, [page, typeFilter]);

  const totalPages = Math.ceil(total / 30);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">System Error Logs</h2>
        <span className="text-sm text-gray-500">{total} errors</span>
      </div>

      <div className="mb-4 flex gap-3">
        <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} className="border rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">All Types</option>
          <option value="api_error">API Errors</option>
          <option value="payment_failure">Payment Failures</option>
          <option value="delivery_issue">Delivery Issues</option>
        </select>
        <button onClick={fetchLogs} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">Refresh</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="spinner" /></div>
      ) : logs.length === 0 ? (
        <div className="text-center text-gray-500 py-10">No error logs found. 🎉</div>
      ) : (
        <div className="space-y-2">
          {logs.map((l) => (
            <div key={l.id} className="bg-white rounded-lg border overflow-hidden">
              <div
                className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50"
                onClick={() => setExpanded(expanded === l.id ? null : l.id)}
              >
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${typeColors[l.errorType] || 'bg-gray-100'}`}>
                  {l.errorType.replace('_', ' ')}
                </span>
                <span className="text-sm text-gray-700 truncate flex-1">{l.message}</span>
                {l.endpoint && <span className="text-xs text-gray-400 font-mono">{l.endpoint}</span>}
                <span className="text-xs text-gray-400 whitespace-nowrap">{formatIST(l.createdAt)}</span>
                <span className="text-gray-400">{expanded === l.id ? '▲' : '▼'}</span>
              </div>
              {expanded === l.id && (
                <div className="border-t px-4 py-3 bg-gray-50">
                  {l.stackTrace && (
                    <pre className="text-xs text-gray-600 bg-gray-900 text-green-400 p-3 rounded overflow-x-auto mb-2 max-h-60">{l.stackTrace}</pre>
                  )}
                  {l.userId && <p className="text-xs text-gray-500">User ID: {l.userId}</p>}
                  {l.metadata && <p className="text-xs text-gray-500 mt-1">Metadata: {l.metadata}</p>}
                </div>
              )}
            </div>
          ))}
          {totalPages > 1 && (
            <div className="flex items-center justify-between py-3">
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
