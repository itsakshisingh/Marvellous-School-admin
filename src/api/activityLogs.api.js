import api from '@/lib/api';

export const activityLogsAPI = {
  // Get all activity logs with filters & pagination
  getActivityLogs: async (params = {}) => {
    try {
      const response = await api.get('/admin/activity-logs', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching activity logs:', error);
      throw error;
    }
  },

  // Purge old activity logs (Super Admin)
  clearActivityLogs: async (olderThanDays = 30) => {
    try {
      const response = await api.delete('/admin/activity-logs/clear', {
        data: { olderThanDays }
      });
      return response.data;
    } catch (error) {
      console.error('Error purging activity logs:', error);
      throw error;
    }
  }
};

export default activityLogsAPI;

