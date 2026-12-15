import api from '@/lib/api';

export const learningResourcesAPI = {
  // 1. Get All Resources with filters
  getAll: async (params = {}) => {
    try {
      const res = await api.get('/learning-resources/all', { params });
      return res.data;
    } catch (err) {
      console.error('learningResourcesAPI.getAll error:', err);
      return { success: false, data: [], pagination: { total: 0 } };
    }
  },

  // 2. Get Stats (KPI cards)
  getStats: async () => {
    try {
      const res = await api.get('/learning-resources/stats');
      return res.data?.data || {
        total: 0,
        published: 0,
        totalDownloads: 0,
        totalViews: 0,
        filesAndLinks: 0,
        studyVideos: 0,
      };
    } catch (err) {
      console.error('learningResourcesAPI.getStats error:', err);
      return {
        total: 0,
        published: 0,
        totalDownloads: 0,
        totalViews: 0,
        filesAndLinks: 0,
        studyVideos: 0,
      };
    }
  },

  // 2B. Get Single Resource by ID (increments viewCount on backend)
  getById: async (id) => {
    const res = await api.get(`/learning-resources/${id}`);
    return res.data;
  },

  // 3. Create Resource (Supports both multipart file or link payload)
  create: async (formData) => {
    const isFormData = formData instanceof FormData;
    const res = await api.post('/learning-resources', formData, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
    });
    return res.data;
  },

  // 4. Update Resource (Supports both multipart file or JSON payload)
  update: async (id, data) => {
    const isFormData = data instanceof FormData;
    const res = await api.put(`/learning-resources/${id}`, data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
    });
    return res.data;
  },

  // 5. Delete Resource
  delete: async (id) => {
    const res = await api.delete(`/learning-resources/${id}`);
    return res.data;
  },

  // 6. Download Resource File (Direct authenticated blob download)
  download: async (id, fallbackFileName = 'download') => {
    try {
      const response = await api.get(`/learning-resources/${id}/download`, {
        responseType: 'blob',
      });
      // Extract file name from header if available
      let filename = fallbackFileName;
      const disposition = response.headers['content-disposition'];
      if (disposition && disposition.indexOf('filename=') !== -1) {
        const matches = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(disposition);
        if (matches != null && matches[1]) {
          filename = matches[1].replace(/['"]/g, '');
        }
      }
      const blob = new Blob([response.data], { type: response.headers['content-type'] });
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Download failed:', err);
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const errJson = JSON.parse(text);
          alert(errJson.message || 'Download failed: Resource file not found or not permitted');
          return;
        } catch (_) {}
      }
      alert(err.response?.data?.message || err.message || 'Download failed');
    }
  },
};

