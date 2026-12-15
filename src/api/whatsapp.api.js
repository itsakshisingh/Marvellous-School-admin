import api from '@/lib/api';

export const whatsappAPI = {
  // 1. Dashboard Stats
  getDashboardStats: async () => {
    try {
      const res = await api.get('/whatsapp/dashboard');
      return res.data;
    } catch (err) {
      console.error('getWhatsAppDashboardStats error:', err);
      return {
        stats: { totalSent: 0, delivered: 0, read: 0, failed: 0, scheduled: 0, deliveryRate: 100, readRate: 0, templatesCount: 0 },
        roleStats: [],
        recentActivity: [],
      };
    }
  },

  // 2. Settings & API Configuration (Super Admin Only)
  getConfig: async () => {
    try {
      const res = await api.get('/whatsapp/config');
      return res.data.config;
    } catch (err) {
      console.error('getWhatsAppConfig error:', err);
      return null;
    }
  },

  saveConfig: async (configData) => {
    const res = await api.post('/whatsapp/config', configData);
    return res.data;
  },

  testConnection: async (testData) => {
    const res = await api.post('/whatsapp/test-connection', testData);
    return res.data;
  },

  getWallet: async () => {
    try {
      const res = await api.get('/whatsapp/wallet');
      return res.data;
    } catch (err) {
      return { success: false, configured: false, wallet: null };
    }
  },

  // 3. Templates Management
  getTemplates: async (params = {}) => {
    try {
      const res = await api.get('/whatsapp/templates', { params });
      return res.data.templates || [];
    } catch (err) {
      console.error('getWhatsAppTemplates error:', err);
      return [];
    }
  },

  syncTemplates: async () => {
    const res = await api.post('/whatsapp/templates/sync');
    return res.data;
  },

  createTemplate: async (data) => {
    const res = await api.post('/whatsapp/templates', data);
    return res.data;
  },

  updateTemplate: async (id, data) => {
    const res = await api.put(`/whatsapp/templates/${id}`, data);
    return res.data;
  },

  deleteTemplate: async (id) => {
    const res = await api.delete(`/whatsapp/templates/${id}`);
    return res.data;
  },

  // 4. Send Message & History
  sendWhatsAppMessage: async (payload) => {
    const res = await api.post('/whatsapp/send', payload);
    return res.data;
  },

  getHistory: async (params = {}) => {
    try {
      const res = await api.get('/whatsapp/history', { params });
      return res.data;
    } catch (err) {
      console.error('getWhatsAppHistory error:', err);
      return { total: 0, page: 1, totalPages: 1, logs: [] };
    }
  },

  resendMessage: async (id) => {
    const res = await api.post(`/whatsapp/resend/${id}`);
    return res.data;
  },

  deleteLog: async (id) => {
    const res = await api.delete(`/whatsapp/history/${id}`);
    return res.data;
  },
};

export default whatsappAPI;

