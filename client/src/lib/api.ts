// ============================================================================
// AXIOS API CLIENT WITH AUTHENTICATION
// ============================================================================

import axios from 'axios';

// Create axios instance with default config
export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,  // CRITICAL: Send cookies with requests
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds
});

// Request interceptor
api.interceptors.request.use(
  (config: any) => {
    // You can add auth tokens here if needed
    return config;
  },
  (error: any) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response: any) => response,
  (error: any) => {
    if (error.response) {
      // Handle 401 Unauthorized — but skip redirect for auth check endpoints
      if (error.response.status === 401) {
        const url = error.config?.url || '';
        const isAuthCheck = url.includes('/auth/me') || url.includes('/auth/login') || url.includes('/auth/register');
        if (!isAuthCheck && !window.location.pathname.startsWith('/login')) {
          // Only redirect if not already on login page and not an auth-check call
          window.location.href = '/login';
        }
      }
      
      // Handle 403 Forbidden
      if (error.response.status === 403) {
        console.error('Access denied');
      }
      
      // Handle 500 Server Error
      if (error.response.status >= 500) {
        console.error('Server error:', error.response.data);
      }
    } else if (error.request) {
      // Network error
      console.error('Network error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

// ============================================================================
// CROPS API
// ============================================================================

export const cropsAPI = {
  // Get all crops for current farmer
  getAll: () => api.get('/farmer/crops'),
  
  // Get single crop
  getOne: (id: number) => api.get(`/farmer/crops/${id}`),
  
  // Create new crop
  create: (cropData: {
    cropName: string;
    variety?: string;
    areaPlanted: number;
    sowingDate: string;
    plantingDate: string;
    expectedHarvest?: string;
    status?: string;
  }) => api.post('/farmer/crops', cropData),
  
  // Update crop
  update: (id: number, cropData: Partial<{
    cropName: string;
    variety: string;
    areaPlanted: number;
    plantingDate: string;
    expectedHarvest: string;
    status: string;
  }>) => api.put(`/farmer/crops/${id}`, cropData),
  
  // Delete crop
  delete: (id: number) => api.delete(`/farmer/crops/${id}`),
};

// ============================================================================
// MARKET PRICES API
// ============================================================================

export const marketAPI = {
  // Get market prices
  getPrices: (params?: {
    lat?: number;
    lon?: number;
    limit?: number;
    category?: string;
  }) => api.get('/market/prices', { params }),
  
  // Get price history for charting
  getPriceChart: (productName: string, months: number = 6) => 
    api.get(`/market/price-chart/${productName}`, { params: { months } }),
  
  // Get price history
  getPriceHistory: (params?: {
    months?: number;
    lat?: number;
    lon?: number;
  }) => api.get('/market/price-history', { params }),
};

// ============================================================================
// MARKETPLACE + FARMER LISTINGS API
// ============================================================================

export const marketplaceAPI = {
  // Farmer-side listings - Use existing app.py routes
  getFarmerListings: () => api.get('/farmer/listings'),
  createFarmerListing: (payload: any) => api.post('/farmer/listings', payload),
  updateFarmerListing: (id: number, payload: any) => api.patch(`/farmer/listings/${id}`, payload),
  deleteFarmerListing: (id: number) => api.delete(`/farmer/listings/${id}`),

  // Mandi price guardrail lookup
  getMandiPrice: (productName: string, state?: string) => api.get('/market/mandi-price', { params: { productName, state } }),

  // Public marketplace listings (for distributors and consumers)
  getMarketplaceProducts: (params?: {
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    location?: string;
    search?: string;
  }) => api.get('/marketplace/products', { params }),

  // Orders / purchase requests (distributors/consumers buying from farmers)
  createMarketplaceOrder: (payload: { listingId: number; quantity: number; message?: string }) =>
    api.post('/marketplace/orders', payload),
  getMyMarketplaceOrders: () => api.get('/marketplace/orders'),
  
  // Farmer order management
  getFarmerOrders: () => api.get('/farmer/orders'),
  acceptFarmerOrder: (orderId: number) => api.post(`/farmer/orders/${orderId}/accept`),
  rejectFarmerOrder: (orderId: number) => api.post(`/farmer/orders/${orderId}/reject`),
};

// ============================================================================
// WEATHER API
// ============================================================================

export const weatherAPI = {
  // Get current weather
  getCurrent: (lat?: number, lon?: number) => 
    api.get('/weather/current', { params: { lat, lon } }),
  
  // Get 7-day forecast with alerts
  getForecast: (lat?: number, lon?: number) => 
    api.get('/weather/forecast', { params: { lat, lon } }),
};

// ============================================================================
// AI INSIGHTS API
// ============================================================================

export const aiAPI = {
  // Get comprehensive AI insights
  getInsights: (data?: {
    cropData?: any;
    marketData?: any;
    weatherData?: any;
  }) => api.get('/ai/farm-insights', { params: data || {} }),
  
  // Get crop recommendations
  getCropRecommendations: (lat?: number, lon?: number) => 
    api.get('/ai/crop-recommendations', { params: { lat, lon } }),
  
  // Alias for getRecommendations (to match component usage)
  getRecommendations: () => api.get('/ai/recommendations'),
  
  // Get price forecasts
  getPriceForecasts: () => api.get('/ai/price-forecast'),
  
  // Get market analysis
  getMarketAnalysis: () => api.get('/market/prices'),
  
  // AI Chat
  chat: (messages: Array<{ role: string; content: string }>) =>
    api.post('/ai/chat', { messages }),
  
  // Crop analysis
  analyzeCrop: (description: string, imageUrl?: string) =>
    api.post('/ai/analyze-crop', { description, imageUrl }),
  
  // Distributor-specific AI endpoints
  getDistributorRecommendations: () => api.get('/ai/distributor/recommendations'),
  getDistributorInsights: () => api.get('/ai/distributor/insights'),
};

// ============================================================================
// CHATBOT API
// ============================================================================

export const chatbotAPI = {
  // Send message to chatbot
  sendMessage: (message: string) => 
    api.post('/chatbot/message', { message }),
  
  // Get chat suggestions
  getSuggestions: () => api.get('/chatbot/suggestions'),
};

// ============================================================================
// SUPPORT TICKETS API (User facing)
// ============================================================================

export const supportAPI = {
  // List all tickets for the current user
  listTickets: (params?: { page?: number; status?: string; perPage?: number }) =>
    api.get('/support/tickets', {
      params: {
        page: params?.page ?? 1,
        per_page: params?.perPage ?? 10,
        ...(params?.status ? { status: params.status } : {}),
      },
    }),

  // Create a new support ticket
  createTicket: (payload: {
    subject: string;
    description: string;
    category?: string;
    priority?: string;
  }) => api.post('/support/tickets', payload),

  // Get details for a specific ticket (including replies)
  getTicket: (ticketId: number) => api.get(`/support/tickets/${ticketId}`),

  // Add a reply to an existing ticket
  replyToTicket: (ticketId: number, message: string) =>
    api.post(`/support/tickets/${ticketId}/reply`, { message }),

  // Close a support ticket
  closeTicket: (ticketId: number) => api.post(`/support/tickets/${ticketId}/close`, {}),

  // Get available categories, priorities, and statuses
  getMetadata: () => api.get('/support/categories'),

  // Get support ticket statistics for current user
  getStats: () => api.get('/support/stats'),
};

// ============================================================================
// ADMIN SUPPORT TICKETS API (Host view)
// ============================================================================

export const supportAdminAPI = {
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

  // Update ticket status without replying
  updateStatus: (ticketId: number, status: string) =>
    api.put(`/admin/tickets/${ticketId}/status`, { status }),
};

// ============================================================================
// USER PROFILE API
// ============================================================================

export const profileAPI = {
  // Get user profile
  getProfile: () => api.get('/user/profile'),
  
  // Update profile
  updateProfile: (data: {
    name?: string;
    phone?: string;
    location?: string;
    farmSize?: string;
    farmType?: string;
    [key: string]: any;
  }) => api.put('/user/profile', data),
  
  // Get preferences
  getPreferences: () => api.get('/user/preferences'),
  
  // Update preferences
  updatePreferences: (preferences: {
    language?: string;
    notifications?: {
      email?: boolean;
      sms?: boolean;
      push?: boolean;
    };
    units?: string;
    currency?: string;
  }) => api.put('/user/preferences', preferences),

  // Update password
  updatePassword: (currentPassword: string, newPassword: string) =>
    api.post('/user/password', { currentPassword, newPassword }),
};

export const tnGisAPI = {
  getAdminDropdown: () => api.get('/tn/admin-dropdown'),
};

// ============================================================================
// FARMER STATS API
// ============================================================================

export const statsAPI = {
  // Get farmer stats
  getFarmerStats: () => api.get('/farmer/stats'),
  
  // Update farmer stats
  updateFarmerStats: (data: {
    expectedYield?: number;
    totalRevenue?: number;
    soilMoisture?: number;
    notes?: string;
  }) => api.put('/farmer/stats', data),
  
  // Get tasks
  getTasks: (params?: { limit?: number }) => api.get('/farmer/tasks', { params }),
  
  // Create task
  createTask: (task: {
    task: string;
    date: string;
    status?: string;
  }) => api.post('/farmer/tasks', task),
  
  // Update task
  updateTask: (id: number, data: { status?: string; task?: string; date?: string }) => 
    api.patch(`/farmer/tasks/${id}`, data),
};

// ============================================================================
// ERROR HANDLING HELPER
// ============================================================================

export const handleAPIError = (error: any) => {
  if (error.response) {
    // Server responded with error status
    const message = error.response.data?.message || 'An error occurred';
    return {
      message,
      status: error.response.status,
      data: error.response.data,
    };
  } else if (error.request) {
    // Request made but no response
    return {
      message: 'No response from server. Please check your connection.',
      status: 0,
      data: null,
    };
  } else {
    // Error in request setup
    return {
      message: error.message || 'An unexpected error occurred',
      status: 0,
      data: null,
    };
  }
};

export default api;
