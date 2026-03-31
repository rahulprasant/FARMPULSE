import React, { useState, useContext, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supportAPI, authAPI } from '../lib/api';
import { AuthContext } from '../context/AuthContext';
import { LogOut, MessageSquare, X } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

interface OrderData {
  id: number;
  buyerName: string;
  buyerEmail: string;
  sellerName: string;
  sellerEmail: string;
  productName: string;
  quantity: number;
  pricePerKg: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  createdAt: string;
  deliveryAddress: string | null;
}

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

const orderStatusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  accepted: 'bg-blue-100 text-blue-700',
  confirmed: 'bg-indigo-100 text-indigo-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
  rejected: 'bg-red-100 text-red-700',
};

const paymentStatusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  paid: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
};

const deliveryStatusColors: Record<string, string> = {
  available: 'bg-yellow-100 text-yellow-700',
  accepted: 'bg-blue-100 text-blue-700',
  picked_up: 'bg-indigo-100 text-indigo-700',
  in_transit: 'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function DashboardPage() {
  const { setUser } = useContext(AuthContext);
  const queryClient = useQueryClient();
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const [managerView, setManagerView] = useState<'order' | 'delivery'>('order');
  const conversationSectionRef = useRef<HTMLDivElement | null>(null);
  const [orderPage, setOrderPage] = useState(1);
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState('');
  const [deliveryPage, setDeliveryPage] = useState(1);
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState('');
  const [leftPaneWidth, setLeftPaneWidth] = useState(50);
  const [isDesktop, setIsDesktop] = useState<boolean>(() => window.innerWidth >= 1024);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const isResizingRef = useRef(false);

  // Fetch all tickets
  const { data: ticketsData, isLoading } = useQuery({
    queryKey: ['support-tickets', statusFilter],
    queryFn: () => supportAPI.listAllTickets({ status: statusFilter || undefined }),
  });

  // Fetch selected ticket details
  const {
    data: ticketDetail,
    isLoading: ticketDetailLoading,
    isError: ticketDetailError,
    refetch: refetchTicketDetail,
  } = useQuery({
    queryKey: ['support-ticket', selectedTicketId],
    queryFn: () => (selectedTicketId ? supportAPI.getTicketDetail(selectedTicketId) : null),
    enabled: !!selectedTicketId,
  });

  const { data: ordersData, isLoading: ordersLoading } = useQuery({
    queryKey: ['admin-orders', orderPage, orderStatusFilter, orderPaymentFilter],
    queryFn: () =>
      supportAPI.listOrders({
        page: orderPage,
        status: orderStatusFilter || undefined,
        paymentStatus: orderPaymentFilter || undefined,
      }),
    enabled: managerView === 'order',
  });

  const { data: deliveriesData, isLoading: deliveriesLoading } = useQuery({
    queryKey: ['admin-deliveries', deliveryPage, deliveryStatusFilter],
    queryFn: () =>
      supportAPI.listDeliveries({
        page: deliveryPage,
        status: deliveryStatusFilter || undefined,
      }),
    enabled: managerView === 'delivery',
  });

  // Reply mutation
  const replyMutation = useMutation({
    mutationFn: (payload: { ticketId: number; message: string; status?: string }) =>
      supportAPI.replyToTicket(payload.ticketId, {
        message: payload.message,
        status: payload.status,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['support-ticket', selectedTicketId] });
      setReplyMessage('');
      setNewStatus('');
    },
  });

  const handleReply = async () => {
    if (!selectedTicketId || !replyMessage.trim()) return;

    setReplyLoading(true);
    try {
      await replyMutation.mutateAsync({
        ticketId: selectedTicketId,
        message: replyMessage,
        status: newStatus || undefined,
      });
    } finally {
      setReplyLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authAPI.logout();
      setUser(null);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open':
        return 'bg-blue-100 text-blue-800';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'resolved':
        return 'bg-green-100 text-green-800';
      case 'closed':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-100 text-red-800';
      case 'high':
        return 'bg-orange-100 text-orange-800';
      case 'medium':
        return 'bg-blue-100 text-blue-800';
      case 'low':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  useEffect(() => {
    if (!selectedTicketId) return;
    const timer = window.setTimeout(() => {
      conversationSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);

    return () => window.clearTimeout(timer);
  }, [selectedTicketId]);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onMouseMove = (event: MouseEvent) => {
      if (!isResizingRef.current || !splitContainerRef.current || !isDesktop) return;

      const rect = splitContainerRef.current.getBoundingClientRect();
      const percent = ((event.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(70, Math.max(30, percent));
      setLeftPaneWidth(clamped);
    };

    const onMouseUp = () => {
      isResizingRef.current = false;
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [isDesktop]);

  const startResize = (event: React.MouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    isResizingRef.current = true;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  const tickets = ticketsData?.data?.tickets || [];
  const conversationThread = selectedTicketId && ticketDetail?.data
    ? [
        {
          id: `ticket-${ticketDetail.data.id}`,
          isAdmin: false,
          userName: ticketDetail.data.userName,
          message: ticketDetail.data.description,
          createdAt: ticketDetail.data.createdAt,
        },
        ...((ticketDetail.data.replies || []).map((reply: any) => ({
          id: `reply-${reply.id}`,
          isAdmin: !!reply.isAdmin,
          userName: reply.userName,
          message: reply.message,
          createdAt: reply.createdAt,
        }))),
      ].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    : [];

  const orders: OrderData[] = ordersData?.data?.orders || [];
  const ordersTotal = ordersData?.data?.total || 0;
  const orderTotalPages = Math.ceil(ordersTotal / 20);

  const deliveries: DeliveryData[] = deliveriesData?.data?.deliveries || [];
  const deliveriesTotal = deliveriesData?.data?.total || 0;
  const deliveryTotalPages = Math.ceil(deliveriesTotal / 20);

  const renderOrderMonitoring = () => (
    <div className="bg-white rounded-lg border p-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h3 className="text-base font-semibold text-gray-900">Order Manager - Order Monitoring</h3>
        <span className="text-xs text-gray-500">{ordersTotal} orders</span>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <select
          value={orderStatusFilter}
          onChange={(e) => {
            setOrderStatusFilter(e.target.value);
            setOrderPage(1);
          }}
          className="border rounded-lg px-3 py-2 text-xs bg-white"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="rejected">Rejected</option>
        </select>

        <select
          value={orderPaymentFilter}
          onChange={(e) => {
            setOrderPaymentFilter(e.target.value);
            setOrderPage(1);
          }}
          className="border rounded-lg px-3 py-2 text-xs bg-white"
        >
          <option value="">All Payments</option>
          <option value="pending">Pay Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {ordersLoading ? (
        <div className="text-sm text-gray-500 py-6 text-center">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="text-sm text-gray-500 py-6 text-center">No orders found.</div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">#</th>
                  <th className="text-left px-3 py-2 font-medium">Product</th>
                  <th className="text-left px-3 py-2 font-medium">Buyer</th>
                  <th className="text-left px-3 py-2 font-medium">Seller</th>
                  <th className="text-left px-3 py-2 font-medium">Qty</th>
                  <th className="text-left px-3 py-2 font-medium">Amount</th>
                  <th className="text-left px-3 py-2 font-medium">Status</th>
                  <th className="text-left px-3 py-2 font-medium">Payment</th>
                  <th className="text-left px-3 py-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium text-gray-800">#{o.id}</td>
                    <td className="px-3 py-2">{o.productName}</td>
                    <td className="px-3 py-2">
                      <div className="text-gray-800">{o.buyerName}</div>
                      <div className="text-gray-400 text-[11px]">{o.buyerEmail}</div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="text-gray-800">{o.sellerName}</div>
                      <div className="text-gray-400 text-[11px]">{o.sellerEmail}</div>
                    </td>
                    <td className="px-3 py-2">{o.quantity} kg</td>
                    <td className="px-3 py-2 font-medium">₹{(o.quantity * o.pricePerKg).toFixed(2)}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium capitalize ${orderStatusColors[o.status] || 'bg-gray-100'}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium capitalize ${paymentStatusColors[o.paymentStatus] || 'bg-gray-100'}`}>
                        {o.paymentStatus}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-[11px] text-gray-500">{new Date(o.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {orderTotalPages > 1 && (
            <div className="flex items-center justify-between px-3 py-2 border-t bg-gray-50">
              <button
                onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                disabled={orderPage === 1}
                className="px-3 py-1 border rounded text-xs disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-gray-600">Page {orderPage} of {orderTotalPages}</span>
              <button
                onClick={() => setOrderPage((p) => Math.min(orderTotalPages, p + 1))}
                disabled={orderPage === orderTotalPages}
                className="px-3 py-1 border rounded text-xs disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderDeliveryMonitoring = () => (
    <div className="bg-white rounded-lg border p-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h3 className="text-base font-semibold text-gray-900">Delivery Manager - Delivery Monitoring</h3>
        <span className="text-xs text-gray-500">{deliveriesTotal} deliveries</span>
      </div>

      <div className="mb-4">
        <select
          value={deliveryStatusFilter}
          onChange={(e) => {
            setDeliveryStatusFilter(e.target.value);
            setDeliveryPage(1);
          }}
          className="border rounded-lg px-3 py-2 text-xs bg-white"
        >
          <option value="">All Statuses</option>
          <option value="available">Available</option>
          <option value="accepted">Accepted</option>
          <option value="picked_up">Picked Up</option>
          <option value="in_transit">In Transit</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {deliveriesLoading ? (
        <div className="text-sm text-gray-500 py-6 text-center">Loading deliveries...</div>
      ) : deliveries.length === 0 ? (
        <div className="text-sm text-gray-500 py-6 text-center">No deliveries found.</div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">#</th>
                  <th className="text-left px-3 py-2 font-medium">Product</th>
                  <th className="text-left px-3 py-2 font-medium">Partner</th>
                  <th className="text-left px-3 py-2 font-medium">Pickup</th>
                  <th className="text-left px-3 py-2 font-medium">Dropoff</th>
                  <th className="text-left px-3 py-2 font-medium">Dist.</th>
                  <th className="text-left px-3 py-2 font-medium">Fee</th>
                  <th className="text-left px-3 py-2 font-medium">Status</th>
                  <th className="text-left px-3 py-2 font-medium">Delay</th>
                  <th className="text-left px-3 py-2 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {deliveries.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium">#{d.id}</td>
                    <td className="px-3 py-2">{d.productName}</td>
                    <td className="px-3 py-2">{d.partnerName}</td>
                    <td className="px-3 py-2 max-w-[180px] truncate" title={d.pickupAddress}>{d.pickupAddress || '-'}</td>
                    <td className="px-3 py-2 max-w-[180px] truncate" title={d.dropoffAddress}>{d.dropoffAddress || '-'}</td>
                    <td className="px-3 py-2">{d.distanceKm ? `${d.distanceKm} km` : '-'}</td>
                    <td className="px-3 py-2">₹{d.deliveryFee}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium capitalize ${deliveryStatusColors[d.status] || 'bg-gray-100'}`}>
                        {d.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      {d.delayMinutes > 30 ? (
                        <span className="text-red-600 font-medium">{d.delayMinutes}m</span>
                      ) : d.delayMinutes > 0 ? (
                        <span className="text-yellow-600">{d.delayMinutes}m</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-[11px] text-gray-500">{new Date(d.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {deliveryTotalPages > 1 && (
            <div className="flex items-center justify-between px-3 py-2 border-t bg-gray-50">
              <button
                onClick={() => setDeliveryPage((p) => Math.max(1, p - 1))}
                disabled={deliveryPage === 1}
                className="px-3 py-1 border rounded text-xs disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-gray-600">Page {deliveryPage} of {deliveryTotalPages}</span>
              <button
                onClick={() => setDeliveryPage((p) => Math.min(deliveryTotalPages, p + 1))}
                disabled={deliveryPage === deliveryTotalPages}
                className="px-3 py-1 border rounded text-xs disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🌾</span>
            <h1 className="text-2xl font-bold text-gray-900">Support Console</h1>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div ref={splitContainerRef} className="grid grid-cols-1 lg:flex lg:items-stretch gap-8 lg:h-[calc(100vh-132px)]">
          <div
            className="bg-white rounded-lg shadow p-6 lg:h-full flex flex-col min-h-0"
            style={isDesktop ? { width: `${leftPaneWidth}%` } : undefined}
          >
            <h2 className="text-lg font-bold text-gray-900 mb-4">Order and Delivery</h2>
            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={() => setManagerView('order')}
                className={`text-sm rounded px-3 py-2 border ${
                  managerView === 'order'
                    ? 'bg-green-100 border-green-300 text-green-900'
                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-100'
                }`}
              >
                Order
              </button>
              <button
                type="button"
                onClick={() => setManagerView('delivery')}
                className={`text-sm rounded px-3 py-2 border ${
                  managerView === 'delivery'
                    ? 'bg-green-100 border-green-300 text-green-900'
                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-100'
                }`}
              >
                Delivery
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              {managerView === 'order' ? renderOrderMonitoring() : renderDeliveryMonitoring()}
            </div>
          </div>

          <div
            className="hidden lg:flex items-center justify-center w-2 cursor-col-resize select-none"
            onMouseDown={startResize}
            title="Drag to resize panels"
          >
            <div className="h-full w-1 rounded bg-gray-300 hover:bg-green-500 transition-colors" />
          </div>

          <div
            className="lg:h-full min-h-0 pr-1 flex-1"
            style={isDesktop ? { width: `${100 - leftPaneWidth}%` } : undefined}
          >
            {selectedTicketId ? (
              <div ref={conversationSectionRef} className="bg-white rounded-lg shadow p-6 lg:h-full flex flex-col min-h-0">
                {ticketDetailLoading ? (
                  <div className="py-10 text-center text-gray-500">Loading ticket conversation...</div>
                ) : ticketDetailError || !ticketDetail?.data ? (
                  <div className="py-10 text-center">
                    <p className="text-red-600 mb-4">Unable to load ticket details.</p>
                    <button
                      type="button"
                      onClick={() => refetchTicketDetail()}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm"
                    >
                      Retry
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col min-h-0 h-full">
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div>
                        <button
                          type="button"
                          onClick={() => setSelectedTicketId(null)}
                          className="text-sm text-green-700 hover:text-green-800 mb-2"
                        >
                          Back to support tickets
                        </button>
                        <h2 className="text-2xl font-bold text-gray-900">{ticketDetail.data.subject}</h2>
                      </div>
                      <button
                        onClick={() => setSelectedTicketId(null)}
                        className="text-gray-500 hover:text-gray-700"
                      >
                        <X className="w-6 h-6" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg mb-4">
                      <div>
                        <p className="text-sm text-gray-600">User</p>
                        <p className="font-semibold text-gray-900">{ticketDetail.data.userName}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Email</p>
                        <p className="font-semibold text-gray-900 text-sm truncate">{ticketDetail.data.userEmail}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Status</p>
                        <div className="flex gap-2 mt-1">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(ticketDetail.data.status)}`}>
                            {ticketDetail.data.status}
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Priority</p>
                        <div className="flex gap-2 mt-1">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getPriorityColor(ticketDetail.data.priority)}`}>
                            {ticketDetail.data.priority}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <MessageSquare className="w-5 h-5" />
                        Conversation
                      </h3>
                      <div className="space-y-4 p-4 bg-white rounded-lg border">
                        {conversationThread.map((reply: any) => (
                          <div key={reply.id} className={`p-3 rounded-lg ${reply.isAdmin ? 'bg-green-100 ml-4' : 'bg-white border border-gray-200 mr-4'}`}>
                            <div className="flex items-center justify-between mb-2 gap-3">
                              <p className="font-semibold text-sm text-gray-900 break-words">
                                {reply.isAdmin ? 'Support - Admin reply' : 'You - You message'}
                              </p>
                              <p className="text-xs text-gray-500 whitespace-nowrap">{new Date(reply.createdAt).toLocaleString()}</p>
                            </div>
                            <p className="text-gray-700 text-sm whitespace-pre-wrap break-words">{reply.message}</p>
                          </div>
                        ))}
                      </div>

                      <div className="border-t pt-6 mt-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Send Reply</h3>
                        <div className="space-y-4">
                          <textarea
                            value={replyMessage}
                            onChange={(e) => setReplyMessage(e.target.value)}
                            placeholder="Type your response here..."
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none resize-none"
                            rows={4}
                          />

                          <div className="flex gap-4">
                            <div className="flex-1">
                              <label className="block text-sm font-medium text-gray-700 mb-2">Update Status (Optional)</label>
                              <select
                                value={newStatus}
                                onChange={(e) => setNewStatus(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                              >
                                <option value="">Keep Current Status</option>
                                <option value="open">Open</option>
                                <option value="in_progress">In Progress</option>
                                <option value="resolved">Resolved</option>
                                <option value="closed">Closed</option>
                              </select>
                            </div>
                          </div>

                          <button
                            onClick={handleReply}
                            disabled={!replyMessage.trim() || replyLoading}
                            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {replyLoading ? 'Sending...' : 'Send Reply'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-6 lg:h-full flex flex-col min-h-0">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Support Tickets</h2>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                  >
                    <option value="">All Statuses</option>
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div className="space-y-3 flex-1 min-h-0 overflow-y-auto">
                  {tickets.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No tickets found</p>
                  ) : (
                    tickets.map((ticket: any) => (
                      <button
                        key={ticket.id}
                        onClick={() => setSelectedTicketId(ticket.id)}
                        className="w-full p-4 text-left rounded-lg border-2 transition border-gray-200 bg-white hover:border-gray-300"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h3 className="font-semibold text-gray-900 text-sm truncate">{ticket.subject}</h3>
                          <span className={`px-2 py-1 rounded text-xs font-semibold whitespace-nowrap ${getStatusColor(ticket.status)}`}>
                            {ticket.status}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-2 line-clamp-2">{ticket.description}</p>
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>By: {ticket.userName}</span>
                          <span>{ticket.replyCount} replies</span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
