import api from '@/lib/api';

export const institutionAPI = {
  getDashboard: async () => {
    const res = await api.get('/institutions/dashboard');
    return res.data;
  },

  getAll: async (params = {}) => {
    const res = await api.get('/institutions', { params });
    return res.data;
  },

  getById: async (id) => {
    const res = await api.get(`/institutions/${id}`);
    return res.data;
  },

  checkUsername: async (username) => {
    const res = await api.get('/institutions/check-username', { params: { username } });
    return res.data;
  },

  getProfileCompletion: async () => {
    const res = await api.get('/institutions/profile-completion');
    return res.data;
  },

  create: async (data) => {
    const isFormData = data instanceof FormData;
    const res = await api.post('/institutions', data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {}
    });
    return res.data;
  },

  update: async (id, data) => {
    const isFormData = data instanceof FormData;
    const res = await api.put(`/institutions/${id}`, data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {}
    });
    return res.data;
  },

  toggleBlock: async (id) => {
    const res = await api.patch(`/institutions/${id}/block`);
    return res.data;
  },

  delete: async (id) => {
    const res = await api.delete(`/institutions/${id}`);
    return res.data;
  },

  resetData: async (institutionIds) => {
    const res = await api.post('/institutions/reset-data', { institutionIds });
    return res.data;
  },

  exportAll: async () => {
    const res = await api.get('/institutions/export');
    return res.data;
  },

  getAvailableStaff: async () => {
    const res = await api.get('/institutions/available-staff');
    return res.data;
  },

  linkStaff: async (id, data) => {
    const res = await api.post(`/institutions/${id}/link-staff`, data);
    return res.data;
  },

  getHierarchy: async (id) => {
    const res = await api.get(`/institutions/${id}/hierarchy`);
    return res.data;
  }
};

