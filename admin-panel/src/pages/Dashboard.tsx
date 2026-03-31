import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { Page } from '../App';

interface Stats {
  totalFarmers: number;
  totalDistributors: number;
  totalConsumers: number;
  activeDeliveryPartners: number;
  totalOrders: number;
  totalRevenue: number;
  activeDeliveries: number;
  recentOrders: number;
}

export default function Dashboard({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { apiFetch } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/admin/stats')
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="spinner" /></div>;

  if (!stats) return <div className="text-red-500 text-center py-20">Failed to load dashboard.</div>;

  const cards = [
    { label: 'Total Farmers', value: stats.totalFarmers, icon: '🌾', color: 'bg-green-50 border-green-200 text-green-700', click: { name: 'users' as const, role: 'farmer' } },
    { label: 'Distributors', value: stats.totalDistributors, icon: '🏪', color: 'bg-blue-50 border-blue-200 text-blue-700', click: { name: 'users' as const, role: 'distributor' } },
    { label: 'Consumers', value: stats.totalConsumers, icon: '🛒', color: 'bg-purple-50 border-purple-200 text-purple-700', click: { name: 'users' as const, role: 'consumer' } },
    { label: 'Delivery Partners', value: stats.activeDeliveryPartners, icon: '🚚', color: 'bg-orange-50 border-orange-200 text-orange-700', click: { name: 'users' as const, role: 'delivery_partner' } },
    { label: 'Total Orders', value: stats.totalOrders, icon: '📦', color: 'bg-indigo-50 border-indigo-200 text-indigo-700', click: { name: 'orders' as const } },
    { label: 'Total Revenue', value: `₹${stats.totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, icon: '💰', color: 'bg-yellow-50 border-yellow-200 text-yellow-700' },
    { label: 'Active Deliveries', value: stats.activeDeliveries, icon: '🗺️', color: 'bg-teal-50 border-teal-200 text-teal-700', click: { name: 'deliveries' as const } },
    { label: 'Orders (7 days)', value: stats.recentOrders, icon: '📈', color: 'bg-pink-50 border-pink-200 text-pink-700' },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Admin Dashboard</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((c, i) => (
          <div
            key={i}
            onClick={() => c.click && onNavigate(c.click as Page)}
            className={`${c.color} border rounded-xl p-5 ${c.click ? 'cursor-pointer hover:shadow-md transition' : ''}`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl">{c.icon}</span>
            </div>
            <div className="text-2xl font-bold">{c.value}</div>
            <div className="text-sm opacity-75 mt-1">{c.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
