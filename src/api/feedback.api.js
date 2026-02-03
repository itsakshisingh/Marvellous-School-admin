import api from '@/lib/api';

export const feedbackAPI = {
  // Submit feedback
  submitFeedback: async (feedbackData) => {
    try {
      console.log('Submitting feedback:', feedbackData);
      const response = await api.post('/feedback/submit', feedbackData);
      console.log('Feedback submitted successfully:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error submitting feedback:', error);
      const errorMessage = error.response?.data?.message || 'Failed to submit feedback';
      throw new Error(errorMessage);
    }
  },

  // Get all feedback (Admin only)
  listFeedback: async () => {
    try {
      console.log('Fetching feedback list...');
      const response = await api.get('/feedback/list');
      console.log('Feedback list response:', response.data);

      if (response.data.success) {
        return response.data.data || [];
      }
      return response.data || [];
    } catch (error) {
      console.error('Error fetching feedback list:', error);
      const errorMessage = error.response?.data?.message || 'Failed to fetch feedback';
      throw new Error(errorMessage);
    }
  },

  // Delete feedback (Admin only)
  deleteFeedback: async (feedbackId) => {
    try {
      const response = await api.delete(`/feedback/delete/${feedbackId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting feedback:', error);
      throw error;
    }
  }
};