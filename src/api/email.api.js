import api from '@/lib/api';

export const emailAPI = {
  // 1. Dashboard Stats
  getDashboardStats: async () => {
    try {
      const res = await api.get('/email/dashboard');
      return res.data;
    } catch (err) {
      console.error('getDashboardStats error:', err);
      return {
        stats: { totalSent: 0, delivered: 0, failed: 0, scheduled: 0, deliveryRate: 100, templatesCount: 0 },
        categoryStats: [],
        recentActivity: [],
      };
    }
  },

  // 2. Configuration & Account Settings
  getConfig: async () => {
    try {
      const res = await api.get('/email/config');
      return res.data.config;
    } catch (err) {
      console.error('getConfig error:', err);
      return null;
    }
  },

  saveConfig: async (configData) => {
    const res = await api.post('/email/config', configData);
    return res.data;
  },

  testConnection: async (testData) => {
    const res = await api.post('/email/test-connection', testData);
    return res.data;
  },

  testApiConnection: async (apiData) => {
    const res = await api.post('/email/test-api', apiData);
    return res.data;
  },

  // 3. Templates
  getTemplates: async (params = {}) => {
    try {
      const res = await api.get('/email/templates', { params });
      return res.data.templates || [];
    } catch (err) {
      console.error('getTemplates error:', err);
      return [];
    }
  },

  createTemplate: async (data) => {
    const res = await api.post('/email/templates', data);
    return res.data;
  },

  updateTemplate: async (id, data) => {
    const res = await api.put(`/email/templates/${id}`, data);
    return res.data;
  },

  deleteTemplate: async (id) => {
    const res = await api.delete(`/email/templates/${id}`);
    return res.data;
  },

  // 4. Send Email & Message History
  sendEmail: async (payload) => {
    const isFormData = payload instanceof FormData;
    const res = await api.post('/email/send', payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
    });
    return res.data;
  },

  getHistory: async (params = {}) => {
    try {
      const res = await api.get('/email/history', { params });
      return res.data;
    } catch (err) {
      console.error('getHistory error:', err);
      return { logs: [], total: 0, totalPages: 1 };
    }
  },

  resendEmail: async (id) => {
    const res = await api.post(`/email/resend/${id}`);
    return res.data;
  },

  updateScheduledEmail: async (id, data) => {
    const res = await api.put(`/email/history/${id}`, data);
    return res.data;
  },

  deleteEmailLog: async (id) => {
    const res = await api.delete(`/email/history/${id}`);
    return res.data;
  },

  // 5. Delivery Reports
  getDeliveryReports: async (params = {}) => {
    try {
      const res = await api.get('/email/reports', { params });
      return res.data;
    } catch (err) {
      console.error('getDeliveryReports error:', err);
      return { reports: [], total: 0, totalPages: 1 };
    }
  },
};

