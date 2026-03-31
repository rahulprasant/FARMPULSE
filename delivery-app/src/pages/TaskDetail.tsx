import { useEffect, useState } from 'react';
import api from '../lib/api';
import {
  ArrowLeft, Phone, MapPin, Package, Truck, Navigation, CheckCircle,
  Clock, User, Store, ChevronRight, AlertCircle
} from 'lucide-react';

interface Task {
  id: number;
  orderId: number;
  status: string;
  pickupName: string;
  pickupAddress: string;
  pickupPhone: string;
  pickupLat: number | null;
  pickupLng: number | null;
  dropoffName: string;
  dropoffAddress: string;
  dropoffPhone: string;
  dropoffLat: number | null;
  dropoffLng: number | null;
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

const STEPS = [
  { key: 'accepted', label: 'Accept Task', icon: CheckCircle, color: '#3b82f6', nextAction: 'accept' },
  { key: 'picked_up', label: 'Picked Up', icon: Package, color: '#f97316', nextAction: 'picked_up' },
  { key: 'in_transit', label: 'In Transit', icon: Navigation, color: '#8b5cf6', nextAction: 'in_transit' },
  { key: 'delivered', label: 'Delivered', icon: CheckCircle, color: '#22c55e', nextAction: 'delivered' },
];

function getStepIndex(status: string) {
  if (status === 'available') return -1;
  return STEPS.findIndex(s => s.key === status);
}

export default function TaskDetail({ taskId, onBack }: { taskId: number; onBack: () => void }) {
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTask = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get(`/delivery/tasks/${taskId}`);
      setTask(res.data.task);
    } catch (err: any) {
      if (!silent) setError(err.response?.data?.error || 'Failed to load task');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchTask();
    const interval = setInterval(() => fetchTask(true), 15000);
    return () => clearInterval(interval);
  }, [taskId]);

  const handleAccept = async () => {
    setActionLoading(true);
    setError('');
    try {
      await api.post(`/delivery/tasks/${taskId}/accept`);
      await fetchTask();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to accept');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    setActionLoading(true);
    setError('');
    try {
      await api.post(`/delivery/tasks/${taskId}/status`, { status: newStatus });
      await fetchTask();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const openInMaps = (lat: number | null, lon: number | null, label: string) => {
    if (lat && lon) {
      window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lon}`, '_blank');
    } else {
      window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(label)}`, '_blank');
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="container" style={{ padding: '40px 16px', textAlign: 'center' }}>
        <AlertCircle size={40} color="#ef4444" />
        <p style={{ marginTop: 12, fontWeight: 600 }}>{error || 'Task not found'}</p>
        <button className="btn" onClick={onBack} style={{ marginTop: 16, width: 'auto' }}>Go Back</button>
      </div>
    );
  }

  const currentStep = getStepIndex(task.status);

  const getNextAction = () => {
    if (task.status === 'available') return { label: 'Accept Delivery', action: handleAccept, color: '#3b82f6' };
    if (task.status === 'accepted') return { label: 'Mark as Picked Up', action: () => handleStatusUpdate('picked_up'), color: '#f97316' };
    if (task.status === 'picked_up') return { label: 'Start Transit', action: () => handleStatusUpdate('in_transit'), color: '#8b5cf6' };
    if (task.status === 'in_transit') return { label: 'Mark as Delivered', action: () => handleStatusUpdate('delivered'), color: '#22c55e' };
    return null;
  };

  const nextAction = getNextAction();

  const formatTime = (ts: string | null) => {
    if (!ts) return null;
    return new Date(ts).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' });
  };

  return (
    <div style={{ minHeight: '100vh', paddingBottom: 100 }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #16a34a, #15803d)',
        padding: '16px 16px 24px',
        color: '#fff',
        borderRadius: '0 0 20px 20px',
      }}>
        <div className="container">
          <button onClick={onBack} style={{
            background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: 10, padding: '8px 12px',
            color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 14,
          }}>
            <ArrowLeft size={18} /> Back
          </button>
          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 700 }}>{task.productName}</h1>
              <p style={{ fontSize: 13, opacity: 0.85, marginTop: 2 }}>
                {task.quantity} {task.unit} · Order #{task.orderId}
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ fontSize: 24, fontWeight: 800 }}>₹{task.deliveryFee?.toFixed(0) || '30'}</p>
              <p style={{ fontSize: 12, opacity: 0.85 }}>Delivery Fee</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container" style={{ marginTop: -10 }}>
        {/* Progress Stepper */}
        <div className="card" style={{ padding: 16, marginBottom: 12 }}>
          <p style={{ fontWeight: 600, marginBottom: 14, fontSize: 14, color: '#6b7280' }}>Delivery Progress</p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative' }}>
            {/* Background line */}
            <div style={{
              position: 'absolute', top: 16, left: 20, right: 20, height: 3,
              background: '#e5e7eb', borderRadius: 2, zIndex: 0,
            }} />
            {/* Progress line */}
            <div style={{
              position: 'absolute', top: 16, left: 20, height: 3,
              width: `${Math.max(0, currentStep) / (STEPS.length - 1) * (100 - 15)}%`,
              background: '#22c55e', borderRadius: 2, zIndex: 1, transition: 'width 0.5s',
            }} />
            {STEPS.map((step, i) => {
              const done = i <= currentStep;
              const Icon = step.icon;
              return (
                <div key={step.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 2 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: '50%',
                    background: done ? step.color : '#e5e7eb',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.3s', border: done ? 'none' : '2px solid #d1d5db',
                  }}>
                    <Icon size={16} color={done ? '#fff' : '#9ca3af'} />
                  </div>
                  <p style={{ fontSize: 10, marginTop: 6, fontWeight: done ? 600 : 400, color: done ? '#374151' : '#9ca3af' }}>
                    {step.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Delivery Fee & Distance Card */}
        <div className="card" style={{ padding: 16, marginBottom: 12, background: 'linear-gradient(135deg, #f0fdf4, #ecfdf5)', border: '1px solid #bbf7d0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontWeight: 700, fontSize: 18, color: '#15803d' }}>₹{task.deliveryFee?.toFixed(0) || '20'}</p>
              <p style={{ fontSize: 12, color: '#6b7280' }}>Delivery Earnings</p>
            </div>
            <div style={{ textAlign: 'center', padding: '6px 14px', background: '#fff', borderRadius: 10, border: '1px solid #d1fae5' }}>
              <p style={{ fontWeight: 700, fontSize: 16, color: '#3b82f6' }}>
                {task.distanceKm ? `${task.distanceKm.toFixed(1)} km` : 'N/A'}
              </p>
              <p style={{ fontSize: 11, color: '#6b7280' }}>Distance</p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ fontWeight: 600, fontSize: 14, color: '#374151' }}>₹{task.orderValue?.toFixed(0)}</p>
              <p style={{ fontSize: 12, color: '#6b7280' }}>Order Value</p>
            </div>
          </div>
          <p style={{ fontSize: 11, color: '#6b7280', marginTop: 8, borderTop: '1px solid #d1fae5', paddingTop: 8 }}>
            💡 ₹20 base (up to 3 km) + ₹7 per extra km
          </p>
        </div>

        {/* Pickup Card */}
        <div className="card" style={{ padding: 16, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Store size={18} color="#3b82f6" />
            </div>
            <div>
              <p style={{ fontWeight: 700 }}>Pickup from Seller</p>
              <p style={{ fontSize: 12, color: '#6b7280' }}>{task.pickupName}</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'start', gap: 8, marginBottom: 10, fontSize: 13, color: '#4b5563' }}>
            <MapPin size={16} color="#6b7280" style={{ marginTop: 2, flexShrink: 0 }} />
            <p>{task.pickupAddress || 'Address not provided'}</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {task.pickupPhone && (
              <a href={`tel:${task.pickupPhone}`} className="btn btn-sm" style={{ width: 'auto', padding: '8px 14px', display: 'inline-flex', gap: 6, fontSize: 13 }}>
                <Phone size={14} /> Call Seller
              </a>
            )}
            <button onClick={() => openInMaps(task.pickupLat, task.pickupLng, task.pickupAddress || task.pickupName)}
              className="btn btn-sm" style={{ width: 'auto', padding: '8px 14px', display: 'inline-flex', gap: 6, fontSize: 13, background: '#f3f4f6', color: '#374151' }}>
              <Navigation size={14} /> Navigate
            </button>
          </div>
          {task.acceptedAt && (
            <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 10 }}>
              Accepted at {formatTime(task.acceptedAt)}
            </p>
          )}
        </div>

        {/* Dropoff Card */}
        <div className="card" style={{ padding: 16, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={18} color="#22c55e" />
            </div>
            <div>
              <p style={{ fontWeight: 700 }}>Deliver to Customer</p>
              <p style={{ fontSize: 12, color: '#6b7280' }}>{task.dropoffName}</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'start', gap: 8, marginBottom: 10, fontSize: 13, color: '#4b5563' }}>
            <MapPin size={16} color="#6b7280" style={{ marginTop: 2, flexShrink: 0 }} />
            <p>{task.dropoffAddress || 'Address not provided'}</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {task.dropoffPhone && (
              <a href={`tel:${task.dropoffPhone}`} className="btn btn-sm" style={{ width: 'auto', padding: '8px 14px', display: 'inline-flex', gap: 6, fontSize: 13 }}>
                <Phone size={14} /> Call Customer
              </a>
            )}
            <button onClick={() => openInMaps(task.dropoffLat, task.dropoffLng, task.dropoffAddress || task.dropoffName)}
              className="btn btn-sm" style={{ width: 'auto', padding: '8px 14px', display: 'inline-flex', gap: 6, fontSize: 13, background: '#f3f4f6', color: '#374151' }}>
              <Navigation size={14} /> Navigate
            </button>
          </div>
          {task.pickedUpAt && (
            <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 10 }}>
              Picked up at {formatTime(task.pickedUpAt)}
            </p>
          )}
        </div>

        {/* Delivered confirmation */}
        {task.status === 'delivered' && (
          <div className="card" style={{ padding: 20, textAlign: 'center', background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
            <CheckCircle size={40} color="#22c55e" style={{ margin: '0 auto 10px' }} />
            <p style={{ fontWeight: 700, fontSize: 18, color: '#15803d' }}>Delivery Completed!</p>
            <p style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>
              Delivered at {formatTime(task.deliveredAt)}
            </p>
          </div>
        )}

        {/* Timeline */}
        <div className="card" style={{ padding: 16, marginBottom: 10 }}>
          <p style={{ fontWeight: 600, marginBottom: 12, fontSize: 14, color: '#6b7280' }}>Timeline</p>
          {[
            { label: 'Task Created', time: task.createdAt, icon: Clock, color: '#6b7280' },
            { label: 'Accepted', time: task.acceptedAt, icon: CheckCircle, color: '#3b82f6' },
            { label: 'Picked Up', time: task.pickedUpAt, icon: Package, color: '#f97316' },
            { label: 'Delivered', time: task.deliveredAt, icon: CheckCircle, color: '#22c55e' },
          ].map((evt, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: i < 3 ? 10 : 0, opacity: evt.time ? 1 : 0.4 }}>
              <evt.icon size={16} color={evt.time ? evt.color : '#d1d5db'} />
              <p style={{ flex: 1, fontSize: 13 }}>{evt.label}</p>
              <p style={{ fontSize: 12, color: '#9ca3af' }}>{evt.time ? formatTime(evt.time) : '—'}</p>
            </div>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 10, padding: 12, marginBottom: 12, color: '#dc2626', fontSize: 13 }}>
            {error}
          </div>
        )}
      </div>

      {/* Sticky Action Button */}
      {nextAction && (
        <div style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          padding: '12px 16px 24px', background: 'linear-gradient(transparent, #fff 20%)',
        }}>
          <div className="container">
            <button
              onClick={nextAction.action}
              disabled={actionLoading}
              style={{
                width: '100%', padding: '16px', border: 'none', borderRadius: 14,
                background: actionLoading ? '#9ca3af' : nextAction.color,
                color: '#fff', fontSize: 16, fontWeight: 700, cursor: actionLoading ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: `0 4px 14px ${nextAction.color}40`,
              }}
            >
              {actionLoading ? (
                <>
                  <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
                  Processing...
                </>
              ) : (
                <>
                  {nextAction.label} <ChevronRight size={20} />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
