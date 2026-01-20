import api from '@/lib/api';

export const bookmarksAPI = {
  // Get all bookmarks
  getBookmarks: async () => {
    try {
      const response = await api.get('/bookmarks');
      return response.data;
    } catch (error) {
      console.error('Error fetching bookmarks:', error);
      throw error;
    }
  },

  // Add bookmark
  addBookmark: async (examId) => {
    try {
      const response = await api.post('/bookmarks/add', { examId });
      return response.data;
    } catch (error) {
      console.error('Error adding bookmark:', error);
      throw error;
    }
  },

  // Remove bookmark
  removeBookmark: async (bookmarkId) => {
    try {
      const response = await api.delete(`/bookmarks/${bookmarkId}`);
      return response.data;
    } catch (error) {
      console.error('Error removing bookmark:', error);
      throw error;
    }
  },
};
