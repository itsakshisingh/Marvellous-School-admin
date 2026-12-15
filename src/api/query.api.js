import api from '@/lib/api';

export const queryAPI = {
  // Get all queries assigned to me (Admin / Teacher)
  getAdminQueries: async () => {
    try {
      const response = await api.get('/queries');
      return response.data;
    } catch (error) {
      console.error('Error fetching admin queries:', error);
      return { success: false, data: [] };
    }
  },

  // Get student's own queries
  getStudentQueries: async () => {
    try {
      const response = await api.get('/queries/my');
      return response.data;
    } catch (error) {
      console.error('Error fetching student queries:', error);
      return { success: false, data: [] };
    }
  },

  // Reply to a query (Admin/Teacher)
  replyToQuery: async (queryId, message) => {
    const response = await api.post(`/queries/${queryId}/reply`, { message });
    return response.data;
  },

  // Mark as read
  markAsRead: async (queryId) => {
    const response = await api.patch(`/queries/${queryId}/read`);
    return response.data;
  },

  // Delete query
  deleteQuery: async (queryId) => {
    const response = await api.delete(`/queries/${queryId}`);
    return response.data;
  }
};

export default queryAPI;

