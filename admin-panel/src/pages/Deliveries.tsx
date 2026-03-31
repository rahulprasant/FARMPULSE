import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatIST } from '../utils/date';

interface DeliveryData {
  id: number;
  orderId: number;
  status: string;
  partnerName: string;
  pickupAddress: string;
  dropoffAddress: string;
  productName: string;
  quantity: number | null;
  deliveryFee: number;
  distanceKm: number | null;
  delayMinutes: number;
  createdAt: string;
  acceptedAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
}

const statusColors: Record<string, string> = {
  available: 'bg-yellow-100 text-yellow-700',
  accepted: 'bg-blue-100 text-blue-700',
  picked_up: 'bg-indigo-100 text-indigo-700',
  in_transit: 'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function Deliveries() {
  const { apiFetch } = useAuth();
  const [deliveries, setDeliveries] = useState<DeliveryData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchDeliveries = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '20' });
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiFetch(`/api/admin/deliveries?${params}`);
      const data = await res.json();
      setDeliveries(data.deliveries || []);
      setTotal(data.total || 0);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchDeliveries(); }, [page, statusFilter]);

  const totalPages = Math.ceil(total / 20);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Delivery Monitoring</h2>
        <span className="text-sm text-gray-500">{total} deliveries</span>
      </div>

      <div className="mb-4">
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="border rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">All Statuses</option>
          <option value="available">Available</option>
          <option value="accepted">Accepted</option>
          <option value="picked_up">Picked Up</option>
          <option value="in_transit">In Transit</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="spinner" /></div>
      ) : deliveries.length === 0 ? (
        <div className="text-center text-gray-500 py-10">No deliveries found.</div>
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">#</th>
                  <th className="text-left px-4 py-3 font-medium">Product</th>
                  <th className="text-left px-4 py-3 font-medium">Partner</th>
                  <th className="text-left px-4 py-3 font-medium">Pickup</th>
                  <th className="text-left px-4 py-3 font-medium">Dropoff</th>
                  <th className="text-left px-4 py-3 font-medium">Dist.</th>
                  <th className="text-left px-4 py-3 font-medium">Fee</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Delay</th>
                  <th className="text-left px-4 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {deliveries.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">#{d.id}</td>
                    <td className="px-4 py-3">{d.productName}</td>
                    <td className="px-4 py-3">{d.partnerName}</td>
                    <td className="px-4 py-3 text-xs max-w-[160px] truncate" title={d.pickupAddress}>{d.pickupAddress || '-'}</td>
                    <td className="px-4 py-3 text-xs max-w-[160px] truncate" title={d.dropoffAddress}>{d.dropoffAddress || '-'}</td>
                    <td className="px-4 py-3">{d.distanceKm ? `${d.distanceKm} km` : '-'}</td>
                    <td className="px-4 py-3">₹{d.deliveryFee}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium capitalize ${statusColors[d.status] || 'bg-gray-100'}`}>
                        {d.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {d.delayMinutes > 30 ? (
                        <span className="text-red-600 font-medium">{d.delayMinutes}m</span>
                      ) : d.delayMinutes > 0 ? (
                        <span className="text-yellow-600">{d.delayMinutes}m</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatIST(d.createdAt)}</td>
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
