import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import TaskDetail from './pages/TaskDetail';

type Page = { name: 'dashboard' } | { name: 'task'; id: number };

function AppContent() {
  const { user, loading } = useAuth();
  const [page, setPage] = useState<Page>({ name: 'dashboard' });

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!user) return <Login />;

  if (page.name === 'task') {
    return <TaskDetail taskId={page.id} onBack={() => setPage({ name: 'dashboard' })} />;
  }

  return <Dashboard onOpenTask={(id) => setPage({ name: 'task', id })} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
