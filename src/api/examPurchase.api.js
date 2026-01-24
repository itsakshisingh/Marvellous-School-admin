import api from '@/lib/api';

export const examPurchaseAPI = {
  // Get all exam purchases (Admin only)
  getAllPurchases: async () => {
    try {
      console.log('Fetching all exam purchases...');
      const response = await api.get('/exam-purchase/admin/all');
      console.log('Exam purchases response:', response.data);
      
      // Handle different response formats
      if (response.data && response.data.success) {
        return response.data.transactions || response.data.data || response.data.purchases || [];
      }
      return response.data || [];
    } catch (error) {
      console.error('Error fetching exam purchases:', error);
      if (error.response?.status === 404) {
        console.log('Exam purchase endpoint not found - returning empty array');
        return [];
      }
      throw new Error(error.response?.data?.message || 'Failed to fetch exam purchases');
    }
  },

  // Get purchases by student ID  
  getPurchasesByStudent: async (studentId) => {
    try {
      console.log('Fetching purchases for student:', studentId);
      const response = await api.get(`/exam-purchase/student/${studentId}`);
      console.log('Student purchases response:', response.data);
      return response.data || [];
    } catch (error) {
      console.error('Error fetching student purchases:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch student purchases');
    }
  },

  // Get purchase statistics
  getPurchaseStats: async () => {
    try {
      console.log('Fetching purchase statistics...');
      const response = await api.get('/exam-purchase/admin/stats');
      console.log('Purchase stats response:', response.data);
      return response.data || {};
    } catch (error) {
      console.error('Error fetching purchase stats:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch purchase statistics');
    }
  }
};