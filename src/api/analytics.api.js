import api from '@/lib/api';

export const analyticsAPI = {
  // Get student dashboard analytics
  getStudentDashboard: async () => {
    try {
      const response = await api.get('/analytics/student-dashboard');
      return response.data;
    } catch (error) {
      console.error('Error fetching student dashboard:', error);
      throw error;
    }
  },

  // Get admin analytics
  getAdminAnalytics: async () => {
    try {
      const response = await api.get('/analytics/admin');
      return response.data;
    } catch (error) {
      console.error('Error fetching admin analytics:', error);
      throw error;
    }
  },

  // Get exam analytics
  getExamAnalytics: async (examId) => {
    try {
      const response = await api.get(`/analytics/exam/${examId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching exam analytics:', error);
      throw error;
    }
  },
};
