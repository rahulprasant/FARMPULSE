import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatIST } from '../utils/date';

interface Reply {
  id: number;
  message: string;
  isAdmin: boolean;
  userName: string;
  createdAt: string;
}

interface TicketDetail {
  id: number;
  subject: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  userName: string;
  userEmail: string;
  userRole: string;
  createdAt: string;
  resolvedAt: string | null;
  replies: Reply[];
}

export default function TicketDetail({ ticketId, onBack }: { ticketId: number; onBack: () => void }) {
  const { apiFetch } = useAuth();
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [sending, setSending] = useState(false);

  const fetchTicket = async () => {
    try {
      const res = await apiFetch(`/api/admin/tickets/${ticketId}`);
      const data = await res.json();
      setTicket(data);
      setNewStatus(data.status);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchTicket(); }, [ticketId]);

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return;
    setSending(true);
    try {
      await apiFetch(`/api/admin/tickets/${ticketId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ message: reply, status: newStatus }),
      });
      setReply('');
      fetchTicket();
    } catch {}
    setSending(false);
  };

  const updateStatus = async (status: string) => {
    await apiFetch(`/api/admin/tickets/${ticketId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    fetchTicket();
  };

  if (loading) return <div className="flex justify-center py-20"><div className="spinner" /></div>;
  if (!ticket) return <div className="text-red-500 text-center py-20">Ticket not found.</div>;

  const statusColors: Record<string, string> = {
    open: 'bg-yellow-100 text-yellow-700',
    in_progress: 'bg-blue-100 text-blue-700',
    resolved: 'bg-green-100 text-green-700',
    closed: 'bg-gray-200 text-gray-600',
  };

  const conversationThread = [
    {
      id: `ticket-${ticket.id}`,
      isAdmin: false,
      userName: ticket.userName,
      message: ticket.description,
      createdAt: ticket.createdAt,
    },
    ...(ticket.replies || []).map((r) => ({
      id: `reply-${r.id}`,
      isAdmin: r.isAdmin,
      userName: r.userName,
      message: r.message,
      createdAt: r.createdAt,
    })),
  ].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  return (
    <div>
      <button onClick={onBack} className="text-sm text-green-600 hover:text-green-700 mb-4 flex items-center gap-1">
        ← Back to Tickets
      </button>

      <div className="bg-white rounded-xl border p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-800">#{ticket.id} — {ticket.subject}</h2>
            <p className="text-sm text-gray-500 mt-1">
              by {ticket.userName} ({ticket.userEmail}) · {ticket.userRole} · {formatIST(ticket.createdAt)}
            </p>
          </div>
          <div className="flex gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${statusColors[ticket.status] || 'bg-gray-100'}`}>
              {ticket.status.replace('_', ' ')}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 capitalize">{ticket.category}</span>
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-700">Original user message is shown in the conversation thread below.</div>

        {/* Status quick actions */}
        <div className="flex gap-2 mt-4 pt-4 border-t">
          <span className="text-sm text-gray-500 py-1">Set status:</span>
          {['open', 'in_progress', 'resolved', 'closed'].map((s) => (
            <button
              key={s}
              onClick={() => updateStatus(s)}
              disabled={ticket.status === s}
              className={`px-3 py-1 rounded text-xs font-medium capitalize transition ${
                ticket.status === s ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Replies */}
      <div className="space-y-3 mb-6">
        {conversationThread.map((r) => (
          <div key={r.id} className={`rounded-xl p-4 text-sm ${r.isAdmin ? 'bg-green-50 border border-green-200 ml-8' : 'bg-white border mr-8'}`}>
            <div className="flex items-center gap-2 mb-2">
              <span className={`font-medium ${r.isAdmin ? 'text-green-700' : 'text-gray-700'}`}>
                {r.isAdmin ? '🛡️ Admin' : '👤 User'} — {r.userName}
              </span>
              <span className="text-xs text-gray-400">{formatIST(r.createdAt)}</span>
            </div>
            <div className="text-gray-700 whitespace-pre-wrap">{r.message}</div>
          </div>
        ))}
      </div>

      {/* Reply form */}
      <form onSubmit={handleReply} className="bg-white rounded-xl border p-4">
        <textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder="Write a reply..."
          rows={4}
          className="w-full border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none resize-none"
        />
        <div className="flex items-center justify-between mt-3">
          <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="border rounded-lg px-3 py-2 text-sm bg-white">
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
          <button type="submit" disabled={sending || !reply.trim()} className="bg-green-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition disabled:opacity-50">
            {sending ? 'Sending...' : 'Send Reply'}
          </button>
        </div>
      </form>
    </div>
  );
}
