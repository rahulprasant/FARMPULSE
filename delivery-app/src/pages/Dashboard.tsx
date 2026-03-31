import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import {
  Truck, Package, MapPin, Clock, CheckCircle, ArrowRight, LogOut,
  RefreshCw, Zap, CircleDot, Navigation, Wallet
} from 'lucide-react';

interface Task {
  id: number;
  orderId: number;
  status: string;
  pickupName: string;
  pickupAddress: string;
  dropoffName: string;
  dropoffAddress: string;
  productName: string;
  quantity: number;
  unit: string;
  orderValue: number;
  deliveryFee: number;
  distanceKm: number | null;
  createdAt: string;
  acceptedAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
}

interface Stats {
  availableTasks: number;
  activeDeliveries: number;
  totalDelivered: number;
  totalEarnings: number;
}

const STATUS_LABELS: Record<string, string> = {
  available: 'Available',
  accepted: 'Accepted',
  picked_up: 'Picked Up',
  in_transit: 'In Transit',
  delivered: 'Delivered',
};

const STATUS_ICONS: Record<string, any> = {
  available: CircleDot,
  accepted: Clock,
  picked_up: Package,
  in_transit: Navigation,
  delivered: CheckCircle,
};

export default function Dashboard({ onOpenTask }: { onOpenTask: (id: number) => void }) {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'available' | 'active' | 'completed'>('available');

  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [tasksRes, statsRes] = await Promise.all([
        api.get('/delivery/tasks'),
        api.get('/delivery/stats'),
      ]);
      setTasks(tasksRes.data.tasks || []);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(true), 15000);
    return () => clearInterval(interval);
  }, []);

  const filteredTasks = tasks.filter(t => {
    if (tab === 'available') return t.status === 'available';
    if (tab === 'active') return ['accepted', 'picked_up', 'in_transit'].includes(t.status);
    return t.status === 'delivered';
  });

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <div style={{ minHeight: '100vh', paddingBottom: 32 }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #16a34a, #15803d)',
        padding: '20px 16px 28px',
        color: '#fff',
        borderRadius: '0 0 24px 24px',
      }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontSize: 14, opacity: 0.85 }}>{getGreeting()}</p>
            <h1 style={{ fontSize: 22, fontWeight: 700 }}>{user?.name || 'Partner'} 🚚</h1>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => fetchData()} className="btn btn-sm" style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', width: 'auto', padding: '8px 12px' }}>
              <RefreshCw size={16} />
            </button>
            <button onClick={logout} className="btn btn-sm" style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', width: 'auto', padding: '8px 12px' }}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="container" style={{ marginTop: -16 }}>
        {/* Stats Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 20 }}>
          <div className="card" style={{ textAlign: 'center', padding: 14 }}>
            <Zap size={20} color="#f97316" style={{ margin: '0 auto 6px' }} />
            <p style={{ fontSize: 22, fontWeight: 800 }}>{stats?.availableTasks ?? '-'}</p>
            <p style={{ fontSize: 11, color: '#6b7280' }}>Available</p>
          </div>
          <div className="card" style={{ textAlign: 'center', padding: 14 }}>
            <Truck size={20} color="#3b82f6" style={{ margin: '0 auto 6px' }} />
            <p style={{ fontSize: 22, fontWeight: 800 }}>{stats?.activeDeliveries ?? '-'}</p>
            <p style={{ fontSize: 11, color: '#6b7280' }}>Active</p>
          </div>
          <div className="card" style={{ textAlign: 'center', padding: 14 }}>
            <CheckCircle size={20} color="#22c55e" style={{ margin: '0 auto 6px' }} />
            <p style={{ fontSize: 22, fontWeight: 800 }}>{stats?.totalDelivered ?? '-'}</p>
            <p style={{ fontSize: 11, color: '#6b7280' }}>Delivered</p>
          </div>
        </div>

        {/* Earnings Banner */}
        <div className="card" style={{
          padding: '12px 16px', marginBottom: 16,
          background: 'linear-gradient(135deg, #f0fdf4, #ecfdf5)',
          border: '1px solid #bbf7d0',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wallet size={18} color="#16a34a" />
            <span style={{ fontSize: 13, color: '#6b7280' }}>Total Earnings</span>
          </div>
          <span style={{ fontSize: 20, fontWeight: 800, color: '#15803d' }}>
            ₹{stats?.totalEarnings?.toFixed(0) ?? '0'}
          </span>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 16, background: '#f3f4f6', borderRadius: 12, padding: 4 }}>
          {(['available', 'active', 'completed'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                flex: 1, padding: '10px 0', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 600,
                cursor: 'pointer', transition: 'all 0.2s',
                background: tab === t ? '#fff' : 'transparent',
                color: tab === t ? '#16a34a' : '#6b7280',
                boxShadow: tab === t ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              {t === 'available' ? `Available (${stats?.availableTasks ?? 0})`
                : t === 'active' ? `Active (${stats?.activeDeliveries ?? 0})`
                : `Done (${stats?.totalDelivered ?? 0})`}
            </button>
          ))}
        </div>

        {/* Task List */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <div className="spinner" style={{ margin: '0 auto 12px' }} />
            <p style={{ color: '#6b7280' }}>Loading tasks...</p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 40 }}>
            <Package size={40} color="#d1d5db" style={{ margin: '0 auto 12px' }} />
            <p style={{ fontSize: 16, fontWeight: 600, color: '#9ca3af' }}>
              {tab === 'available' ? 'No deliveries available right now' :
               tab === 'active' ? 'No active deliveries' : 'No completed deliveries yet'}
            </p>
            <p style={{ fontSize: 13, color: '#d1d5db', marginTop: 4 }}>
              {tab === 'available' ? 'New tasks appear when orders are paid' : 'Accept tasks to get started'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredTasks.map(task => {
              const StatusIcon = STATUS_ICONS[task.status] || Package;
              return (
                <div key={task.id} className="card" style={{ cursor: 'pointer', transition: 'transform 0.15s' }}
                  onClick={() => onOpenTask(task.id)}
                  onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-2px)')}
                  onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                    <div>
                      <p style={{ fontWeight: 700, fontSize: 16 }}>{task.productName}</p>
                      <p style={{ fontSize: 13, color: '#6b7280' }}>
                        {task.quantity} {task.unit} · Order #{task.orderId}
                      </p>
                    </div>
                    <span className={`badge badge-${task.status}`}>
                      <StatusIcon size={12} /> {STATUS_LABELS[task.status] || task.status}
                    </span>
                  </div>

                  {/* Pickup → Dropoff */}
                  <div style={{ display: 'flex', alignItems: 'start', gap: 12, fontSize: 13 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, paddingTop: 2 }}>
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#3b82f6' }} />
                      <div style={{ width: 2, height: 24, background: '#e5e7eb' }} />
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#22c55e' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <p><span style={{ color: '#6b7280' }}>Pickup:</span> <strong>{task.pickupName}</strong></p>
                      <p style={{ color: '#9ca3af', fontSize: 12, marginBottom: 6 }}>{task.pickupAddress || 'Address not set'}</p>
                      <p><span style={{ color: '#6b7280' }}>Drop:</span> <strong>{task.dropoffName}</strong></p>
                      <p style={{ color: '#9ca3af', fontSize: 12 }}>{task.dropoffAddress || 'Address not set'}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontWeight: 800, fontSize: 16, color: '#16a34a' }}>₹{task.deliveryFee?.toFixed(0) || '20'}</p>
                      <p style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                        {task.distanceKm ? `${task.distanceKm.toFixed(1)} km` : 'Distance N/A'}
                      </p>
                      <ArrowRight size={16} color="#d1d5db" style={{ marginTop: 4 }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
