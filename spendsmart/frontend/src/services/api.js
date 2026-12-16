import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('spendsmart_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('spendsmart_refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh/`, {
            refresh: refreshToken,
          });
          const newAccess = res.data.access;
          localStorage.setItem('spendsmart_access_token', newAccess);
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
          return api(originalRequest);
        } catch (refreshErr) {
          localStorage.removeItem('spendsmart_access_token');
          localStorage.removeItem('spendsmart_refresh_token');
          localStorage.removeItem('spendsmart_user');
          window.dispatchEvent(new Event('auth-logout'));
        }
      }
    }
    return Promise.reject(error);
  }
);

// API methods
export const authService = {
  login: async (credentials) => {
    const res = await api.post('/auth/login/', credentials);
    if (res.data.tokens) {
      localStorage.setItem('spendsmart_access_token', res.data.tokens.access);
      localStorage.setItem('spendsmart_refresh_token', res.data.tokens.refresh);
      localStorage.setItem('spendsmart_user', JSON.stringify(res.data.user));
    }
    return res.data;
  },
  register: async (userData) => {
    const res = await api.post('/auth/register/', userData);
    if (res.data.tokens) {
      localStorage.setItem('spendsmart_access_token', res.data.tokens.access);
      localStorage.setItem('spendsmart_refresh_token', res.data.tokens.refresh);
      localStorage.setItem('spendsmart_user', JSON.stringify(res.data.user));
    }
    return res.data;
  },
  logout: () => {
    localStorage.removeItem('spendsmart_access_token');
    localStorage.removeItem('spendsmart_refresh_token');
    localStorage.removeItem('spendsmart_user');
    window.dispatchEvent(new Event('auth-logout'));
  },
  getProfile: async () => {
    const res = await api.get('/auth/me/');
    return res.data;
  },
  updateProfile: async (data) => {
    const res = await api.put('/auth/profile/', data);
    if (res.data.user) {
      localStorage.setItem('spendsmart_user', JSON.stringify(res.data.user));
    }
    return res.data;
  },
};

export const dashboardService = {
  getSummary: async () => {
    const res = await api.get('/dashboard/summary/');
    return res.data;
  },
};

export const transactionService = {
  getCategories: async () => {
    const res = await api.get('/transactions/categories/');
    return res.data;
  },
  getTransactions: async (params = {}) => {
    const res = await api.get('/transactions/', { params });
    return res.data;
  },
  createTransaction: async (data) => {
    const res = await api.post('/transactions/', data);
    return res.data;
  },
  updateTransaction: async (id, data) => {
    const res = await api.put(`/transactions/${id}/`, data);
    return res.data;
  },
  deleteTransaction: async (id) => {
    const res = await api.delete(`/transactions/${id}/`);
    return res.data;
  },
};

export const budgetService = {
  getBudgets: async (month) => {
    const res = await api.get('/budgets/', { params: { month } });
    return res.data;
  },
  setBudget: async (data) => {
    const res = await api.post('/budgets/', data);
    return res.data;
  },
  updateBudget: async (id, data) => {
    const res = await api.put(`/budgets/${id}/`, data);
    return res.data;
  },
  deleteBudget: async (id) => {
    const res = await api.delete(`/budgets/${id}/`);
    return res.data;
  },
  getHistory: async () => {
    const res = await api.get('/budgets/history/');
    return res.data;
  },
};

export const analyticsService = {
  getAnalytics: async () => {
    const res = await api.get('/analytics/');
    return res.data;
  },
};

export const aiService = {
  askAssistant: async (message) => {
    const res = await api.post('/ai/chat/', { message });
    return res.data;
  },
  getHistory: async () => {
    const res = await api.get('/ai/history/');
    return res.data;
  },
};

export const mlService = {
  getPredictions: async () => {
    const res = await api.get('/ml/predict/');
    return res.data;
  },
};

export default api;
