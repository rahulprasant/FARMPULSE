import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import Orders from './pages/Orders';
import Deliveries from './pages/Deliveries';
import Tickets from './pages/Tickets';
import TicketDetail from './pages/TicketDetail';
import SystemLogs from './pages/SystemLogs';
import AdminLogs from './pages/AdminLogs';

export type Page =
  | { name: 'dashboard' }
  | { name: 'users'; role?: string }
  | { name: 'orders' }
  | { name: 'deliveries' }
  | { name: 'tickets' }
  | { name: 'ticket-detail'; id: number }
  | { name: 'system-logs' }
  | { name: 'admin-logs' };

function Sidebar({ current, onNavigate }: { current: Page; onNavigate: (p: Page) => void }) {
  const { user, logout } = useAuth();
  const items: { label: string; icon: string; page: Page }[] = [
    { label: 'Dashboard', icon: '📊', page: { name: 'dashboard' } },
    { label: 'Farmers', icon: '🌾', page: { name: 'users', role: 'farmer' } },
    { label: 'Distributors', icon: '🏪', page: { name: 'users', role: 'distributor' } },
    { label: 'Consumers', icon: '🛒', page: { name: 'users', role: 'consumer' } },
    { label: 'Delivery Partners', icon: '🚚', page: { name: 'users', role: 'delivery_partner' } },
    { label: 'Orders', icon: '📦', page: { name: 'orders' } },
    { label: 'Deliveries', icon: '🗺️', page: { name: 'deliveries' } },
    { label: 'Support Tickets', icon: '🎫', page: { name: 'tickets' } },
    { label: 'System Logs', icon: '⚠️', page: { name: 'system-logs' } },
    { label: 'Admin Logs', icon: '📋', page: { name: 'admin-logs' } },
  ];

  const isActive = (item: Page) => {
    if (item.name !== current.name) return false;
    if (item.name === 'users' && current.name === 'users') {
      return (item as any).role === (current as any).role;
    }
    return true;
  };

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col min-h-screen fixed left-0 top-0 bottom-0 z-30">
      <div className="p-5 border-b border-gray-700">
        <h1 className="text-xl font-bold text-green-400">🌾 FarmPulse</h1>
        <p className="text-xs text-gray-400 mt-1">Admin Panel</p>
      </div>
      <nav className="flex-1 overflow-y-auto py-4">
        {items.map((item, i) => (
          <button
            key={i}
            onClick={() => onNavigate(item.page)}
            className={`w-full text-left px-5 py-3 flex items-center gap-3 text-sm transition-colors ${
              isActive(item.page) ? 'bg-green-600/20 text-green-400 border-r-2 border-green-400' : 'text-gray-300 hover:bg-gray-800 hover:text-white'
            }`}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="p-4 border-t border-gray-700">
        <div className="text-sm text-gray-300 mb-2 truncate">{user?.name}</div>
        <button onClick={logout} className="w-full bg-red-600/20 text-red-400 text-sm py-2 rounded hover:bg-red-600/30 transition">
          Logout
        </button>
      </div>
    </aside>
  );
}

function AppContent() {
  const { user, loading } = useAuth();
  const [page, setPage] = useState<Page>({ name: 'dashboard' });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="spinner" />
      </div>
    );
  }

  if (!user) return <Login />;

  const renderPage = () => {
    switch (page.name) {
      case 'dashboard': return <Dashboard onNavigate={setPage} />;
      case 'users': return <Users role={(page as any).role} onNavigate={setPage} />;
      case 'orders': return <Orders />;
      case 'deliveries': return <Deliveries />;
      case 'tickets': return <Tickets onNavigate={setPage} />;
      case 'ticket-detail': return <TicketDetail ticketId={(page as any).id} onBack={() => setPage({ name: 'tickets' })} />;
      case 'system-logs': return <SystemLogs />;
      case 'admin-logs': return <AdminLogs />;
      default: return <Dashboard onNavigate={setPage} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar current={page} onNavigate={setPage} />
      <main className="flex-1 ml-64 p-6 overflow-auto">
        {renderPage()}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
