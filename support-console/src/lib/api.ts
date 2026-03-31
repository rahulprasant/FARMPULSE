import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),

  logout: () => api.post('/auth/logout'),

  getCurrentUser: () => api.get('/auth/me'),
};

export const supportAPI = {
  // List all support tickets (admin only)
  listAllTickets: (params?: { page?: number; status?: string }) =>
    api.get('/admin/tickets', {
      params: {
        page: params?.page ?? 1,
        per_page: 25,
        ...(params?.status ? { status: params.status } : {}),
      },
    }),

  // Get full details for a specific ticket (admin only)
  getTicketDetail: (ticketId: number) => api.get(`/admin/tickets/${ticketId}`),

  // Reply to a ticket as admin and optionally update status
  replyToTicket: (ticketId: number, payload: { message: string; status?: string }) =>
    api.post(`/admin/tickets/${ticketId}/reply`, payload),

  // Update ticket status
  updateStatus: (ticketId: number, status: string) =>
    api.put(`/admin/tickets/${ticketId}/status`, { status }),

  // Support metadata (categories, statuses, manager contacts)
  getMetadata: () => api.get('/support/categories'),

  // Admin order monitoring data
  listOrders: (params?: { page?: number; status?: string; paymentStatus?: string }) =>
    api.get('/admin/orders', {
      params: {
        page: params?.page ?? 1,
        per_page: 20,
        ...(params?.status ? { status: params.status } : {}),
        ...(params?.paymentStatus ? { payment_status: params.paymentStatus } : {}),
      },
    }),

  // Admin delivery monitoring data
  listDeliveries: (params?: { page?: number; status?: string }) =>
    api.get('/admin/deliveries', {
      params: {
        page: params?.page ?? 1,
        per_page: 20,
        ...(params?.status ? { status: params.status } : {}),
      },
    }),
};
