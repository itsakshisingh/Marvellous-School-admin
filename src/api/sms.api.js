import api from '@/lib/api';

export const smsAPI = {
  // 1. Dashboard Stats
  getDashboardStats: async () => {
    try {
      const res = await api.get('/sms/dashboard');
      return res.data;
    } catch (err) {
      console.error('getSmsDashboardStats error:', err);
      return {
        stats: { totalSent: 0, delivered: 0, failed: 0, scheduled: 0, deliveryRate: 100, templatesCount: 0 },
        categoryStats: [],
        recentActivity: [],
      };
    }
  },

  // 2. Settings & Gateway Config (Super Admin Only)
  getConfig: async () => {
    try {
      const res = await api.get('/sms/config');
      return res.data.config;
    } catch (err) {
      console.error('getSmsConfig error:', err);
      return null;
    }
  },

  saveConfig: async (configData) => {
    const res = await api.post('/sms/config', configData);
    return res.data;
  },

  testConnection: async (testData) => {
    const res = await api.post('/sms/test-connection', testData);
    return res.data;
  },

  // 3. Templates
  getTemplates: async (params = {}) => {
    try {
      const res = await api.get('/sms/templates', { params });
      return res.data.templates || [];
    } catch (err) {
      console.error('getSmsTemplates error:', err);
      return [];
    }
  },

  createTemplate: async (data) => {
    const res = await api.post('/sms/templates', data);
    return res.data;
  },

  updateTemplate: async (id, data) => {
    const res = await api.put(`/sms/templates/${id}`, data);
    return res.data;
  },

  deleteTemplate: async (id) => {
    const res = await api.delete(`/sms/templates/${id}`);
    return res.data;
  },

  // 4. Send SMS & History
  sendSMS: async (payload) => {
    const res = await api.post('/sms/send', payload);
    return res.data;
  },

  getHistory: async (params = {}) => {
    try {
      const res = await api.get('/sms/history', { params });
      return res.data;
    } catch (err) {
      console.error('getSmsHistory error:', err);
      return { logs: [], total: 0, totalPages: 1 };
    }
  },

  updateScheduledSMS: async (id, data) => {
    const res = await api.put(`/sms/history/${id}`, data);
    return res.data;
  },

  resendSMS: async (id) => {
    const res = await api.post(`/sms/resend/${id}`);
    return res.data;
  },

  deleteSmsLog: async (id) => {
    const res = await api.delete(`/sms/history/${id}`);
    return res.data;
  },

  // 5. Delivery Reports & Contacts
  getDeliveryReports: async (params = {}) => {
    try {
      const res = await api.get('/sms/reports', { params });
      return res.data;
    } catch (err) {
      console.error('getSmsDeliveryReports error:', err);
      return { reports: [], total: 0, totalPages: 1 };
    }
  },

  getContacts: async (params = {}) => {
    try {
      const res = await api.get('/sms/contacts', { params });
      return res.data.contacts || [];
    } catch (err) {
      console.error('getSmsContacts error:', err);
      return [];
    }
  },

  // 6. Balance & Live DLR
  checkBalance: async () => {
    const res = await api.get('/sms/balance');
    return res.data;
  },

  checkDlr: async (logId) => {
    const res = await api.get(`/sms/dlr/${logId}`);
    return res.data;
  },
};

