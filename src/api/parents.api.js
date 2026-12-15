import api from '@/lib/api';

export const parentsAPI = {
  // Get all parents (from users list filtered by role)
  listParents: async (params = {}) => {
    try {
      const response = await api.get('/users/list', { params });
      const data = response.data;
      if (Array.isArray(data)) {
        return data.filter(u => u.role === 'parent');
      }
      if (data && Array.isArray(data.users)) {
        return data.users;
      }
      return data || [];
    } catch (error) {
      console.error('Error fetching parents:', error);
      throw error;
    }
  },

  // Get parent details
  getParentDetails: async (parentId) => {
    try {
      const response = await api.get(`/users/details/${parentId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching parent details:', error);
      throw error;
    }
  },

  // Create parent (using user creation endpoint)
  createParent: async (parentData) => {
    try {
      const response = await api.post('/auth/register', {
        ...parentData,
        role: 'parent',
      });
      return response.data;
    } catch (error) {
      console.error('Error creating parent:', error);
      throw error;
    }
  },

  // Update parent
  updateParent: async (parentId, parentData) => {
    try {
      const response = await api.put(`/users/update/${parentId}`, parentData);
      return response.data;
    } catch (error) {
      console.error('Error updating parent:', error);
      throw error;
    }
  },

  // Delete parent
  deleteParent: async (parentId) => {
    try {
      const response = await api.delete(`/users/delete/${parentId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting parent:', error);
      throw error;
    }
  },

  // Link student to parent (backend API: POST /api/parents/link-student)
  linkStudent: async (parentId, studentId) => {
    try {
      const response = await api.post('/parents/link-student', {
        parentId,
        studentId,
      });
      return response.data;
    } catch (error) {
      console.error('Error linking student to parent:', error);
      throw error;
    }
  },

  // Get parent's children (backend API: GET /api/parents/children)
  getChildren: async () => {
    try {
      const response = await api.get('/parents/children');
      return response.data;
    } catch (error) {
      console.error('Error fetching parent children:', error);
      throw error;
    }
  },
};
