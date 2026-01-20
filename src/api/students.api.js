import api from '@/lib/api';

export const studentsAPI = {
  // Select categories for student
  selectCategories: async (categoryIds) => {
    try {
      const response = await api.post('/students/select-categories', { categories: categoryIds });
      return response.data;
    } catch (error) {
      console.error('Error selecting categories:', error);
      throw error;
    }
  },

  // Select sub-categories for student
  selectSubCategories: async (subCategoryIds) => {
    try {
      const response = await api.post('/students/select-subcategories', { subCategories: subCategoryIds });
      return response.data;
    } catch (error) {
      console.error('Error selecting sub-categories:', error);
      throw error;
    }
  },

  // Select subjects for student
  selectSubjects: async (subjectIds) => {
    try {
      const response = await api.post('/students/select-subjects', { subjects: subjectIds });
      return response.data;
    } catch (error) {
      console.error('Error selecting subjects:', error);
      throw error;
    }
  },

  // Get student preferences
  getPreferences: async (studentId) => {
    try {
      const response = await api.get(`/students/preferences/${studentId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching student preferences:', error);
      throw error;
    }
  },
};
