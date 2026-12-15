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

  // Get all students
  getAllStudents: async (params = {}) => {
    try {
      console.log('🔍 [Students API] Fetching students from /users/list...');
      const response = await api.get('/users/list', { params });
      console.log('✅ [Students API] Response:', response.data);
      console.log('📊 [Students API] Data type:', Array.isArray(response.data) ? 'Array' : 'Object');

      // Handle different response formats
      let users = [];
      if (Array.isArray(response.data)) {
        users = response.data;
      } else if (response.data.users && Array.isArray(response.data.users)) {
        users = response.data.users;
      } else if (response.data.data && Array.isArray(response.data.data)) {
        users = response.data.data;
      } else {
        console.error('❌ Unexpected response format:', response.data);
        return [];
      }

      console.log('👥 [Students API] Total users fetched:', users.length);

      // Filter for students only (case-insensitive)
      const students = users.filter(user => user.role?.toLowerCase() === 'student');
      console.log('🎓 [Students API] Filtered students:', students.length);

      return students;
    } catch (error) {
      console.error('❌ [Students API] Error:', error.message);
      console.error('📡 Response:', error.response?.data);
      throw error;
    }
  },

  // Get student's exam attempts
  getStudentExamAttempts: async (userId) => {
    try {
      const response = await api.get(`/exam-attempts/by-student/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching student exam attempts:', error);
      throw error;
    }
  },

  // Reset student exam
  resetStudentExam: async (userId, examId) => {
    try {
      console.log('Reset API called with:', { userId, examId });
      const response = await api.post('/admin/reset-student-exam', { userId, examId });
      console.log('Reset API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error resetting student exam:', error);
      console.error('Error response:', error.response?.data);
      throw error;
    }
  },
};
