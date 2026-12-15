import api from '@/lib/api';

export const preferencesAPI = {
  // Get all students with their preferences (Admin view)
  getAllStudentPreferences: async () => {
    try {
      const response = await api.get('/users/list');
      return response.data;
    } catch (error) {
      console.error('Error fetching student preferences:', error);
      throw error;
    }
  },

  // Get specific student details with preferences
  getStudentDetails: async (studentId) => {
    try {
      const response = await api.get(`/users/details/${studentId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching student details:', error);
      throw error;
    }
  },

  // Update student preferences (Admin can update for any student)
  updateStudentPreferences: async (studentId, data) => {
    try {
      const response = await api.put(`/users/update/${studentId}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating student preferences:', error);
      throw error;
    }
  },

  // Student selects categories
  selectCategories: async (categoryIds) => {
    try {
      const response = await api.post('/students/select-categories', { 
        categories: categoryIds 
      });
      return response.data;
    } catch (error) {
      console.error('Error selecting categories:', error);
      throw error;
    }
  },

  // Student selects sub-categories
  selectSubCategories: async (subCategoryIds) => {
    try {
      const response = await api.post('/students/select-subcategories', { 
        subCategories: subCategoryIds 
      });
      return response.data;
    } catch (error) {
      console.error('Error selecting sub-categories:', error);
      throw error;
    }
  },

  // Student selects subjects
  selectSubjects: async (subjectIds) => {
    try {
      const response = await api.post('/students/select-subjects', { 
        subjects: subjectIds 
      });
      return response.data;
    } catch (error) {
      console.error('Error selecting subjects:', error);
      throw error;
    }
  },

  // Search users/students
  searchStudents: async (query) => {
    try {
      const response = await api.get(`/users/search?q=${query}`);
      return response.data;
    } catch (error) {
      console.error('Error searching students:', error);
      throw error;
    }
  },

  // Get all categories
  getAllCategories: async () => {
    try {
      const response = await api.get('/categories/list');
      return response.data;
    } catch (error) {
      console.error('Error fetching categories:', error);
      throw error;
    }
  },

  // Get all sub-categories
  getAllSubCategories: async () => {
    try {
      const response = await api.get('/sub-categories/list');
      return response.data;
    } catch (error) {
      console.error('Error fetching sub-categories:', error);
      throw error;
    }
  },

  // Get all subjects
  getAllSubjects: async () => {
    try {
      const response = await api.get('/subjects/all');
      return response.data;
    } catch (error) {
      console.error('Error fetching subjects:', error);
      throw error;
    }
  },

  // Get exam attempts by student
  getStudentExamAttempts: async (studentId) => {
    try {
      const response = await api.get(`/exam/by-student/${studentId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching student exam attempts:', error);
      throw error;
    }
  },

  // Get all exam attempts (Admin view)
  getAllExamAttempts: async () => {
    try {
      const response = await api.get('/exam/history');
      return response.data;
    } catch (error) {
      console.error('Error fetching exam attempts:', error);
      throw error;
    }
  },

  // Get results with ranking
  getAllResults: async () => {
    try {
      const response = await api.get('/results/all');
      return response.data;
    } catch (error) {
      console.error('Error fetching results:', error);
      throw error;
    }
  },

  // Get leaderboard for specific exam
  getExamLeaderboard: async (examId) => {
    try {
      const response = await api.get(`/results/leaderboard/${examId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      throw error;
    }
  },
};
