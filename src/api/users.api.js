import api from '@/lib/api';

// Users API calls
export const usersAPI = {
  // Get all users list
  listUsers: async (params = {}) => {
    try {
      const response = await api.get('/users/list', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  },

  // Get all users (alias for listUsers)
  getAllUsers: async (params = {}) => {
    try {
      const response = await api.get('/users/list', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  },

  // Get user details by ID
  getUserDetails: async (userId) => {
    try {
      const response = await api.get(`/users/details/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching user details:', error);
      throw error;
    }
  },

  // Create new admin
  createAdmin: async (userData) => {
    try {
      const isFormData = userData instanceof FormData;
      const response = await api.post('/users/create-admin', userData, {
        headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
      });
      return response.data;
    } catch (error) {
      console.error('Error creating admin:', error);
      throw error;
    }
  },

  // Create new teacher
  createTeacher: async (userData) => {
    try {
      const isFormData = userData instanceof FormData;
      const response = await api.post('/users/create-teacher', userData, {
        headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
      });
      return response.data;
    } catch (error) {
      console.error('Error creating teacher:', error);
      throw error;
    }
  },

  // Create new student (using auth/student-register endpoint with FormData)
  createStudent: async (userData) => {
    try {
      let formData;
      if (userData instanceof FormData) {
        formData = userData;
      } else {
        formData = new FormData();
        Object.keys(userData).forEach(key => {
          const value = userData[key];
          if (value !== null && value !== undefined && value !== '') {
            formData.append(key, value);
          }
        });
      }

      const response = await api.post('/auth/student-register', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error creating student:', error);
      throw error;
    }
  },

  // Update user
  updateUser: async (userId, userData) => {
    try {
      const isFormData = userData instanceof FormData;
      const response = await api.put(`/users/update/${userId}`, userData, {
        headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
      });
      return response.data;
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  },

  // Update user status (active/inactive)
  updateUserStatus: async (userId, status) => {
    try {
      const response = await api.put(`/users/status/${userId}`, { isActive: status });
      return response.data;
    } catch (error) {
      console.error('Error updating user status:', error);
      throw error;
    }
  },

  // Delete user
  deleteUser: async (userId) => {
    try {
      const response = await api.delete(`/users/delete/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    }
  },

  // Toggle block/unblock user
  toggleBlockUser: async (userId, status) => {
    try {
      const response = await api.put(`/admin/toggle-block/${userId}`, { status });
      return response.data;
    } catch (error) {
      console.error('Error toggling user block status:', error);
      throw error;
    }
  },

  // Bulk import students from Excel file
  bulkImportStudents: async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await api.post('/users/bulk-import-students', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error bulk importing students:', error);
      throw error;
    }
  },

  // Change user role
  changeUserRole: async (userId, newRole) => {
    try {
      const response = await api.put(`/users/change-role/${userId}`, { role: newRole });
      return response.data;
    } catch (error) {
      console.error('Error changing user role:', error);
      throw error;
    }
  },

  // Search users
  searchUsers: async (query) => {
    try {
      const response = await api.get('/users/search', { params: { q: query } });
      return response.data;
    } catch (error) {
      console.error('Error searching users:', error);
      throw error;
    }
  },

  // Update my profile
  updateMyProfile: async (formData) => {
    try {
      const response = await api.put('/users/profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  },

  // Reset user data in bulk or single (mock test, exams, messages, purchases, notifications)
  resetUserData: async (userIds) => {
    try {
      const response = await api.post('/admin/reset-user-data', { userIds });
      return response.data;
    } catch (error) {
      console.error('Error resetting user data:', error);
      throw error;
    }
  },
  // Get all students & linked students for a teacher
  getTeacherStudents: async (teacherId) => {
    const response = await api.get(`/users/teacher/${teacherId}/students`);
    return response.data;
  },

  // Link students to a teacher
  linkStudentsToTeacher: async (teacherId, studentIds) => {
    const response = await api.post(`/users/teacher/${teacherId}/link-students`, { studentIds });
    return response.data;
  },
};

export default usersAPI;

// Export individual functions for convenience
export const getAllUsers = usersAPI.getAllUsers;
export const listUsers = usersAPI.listUsers;
export const getUserDetails = usersAPI.getUserDetails;
export const createAdmin = usersAPI.createAdmin;
export const createTeacher = usersAPI.createTeacher;
export const createStudent = usersAPI.createStudent;
export const updateUser = usersAPI.updateUser;
export const updateUserStatus = usersAPI.updateUserStatus;
export const deleteUser = usersAPI.deleteUser;
export const toggleBlockUser = usersAPI.toggleBlockUser;
export const bulkImportStudents = usersAPI.bulkImportStudents;
export const changeUserRole = usersAPI.changeUserRole;
export const searchUsers = usersAPI.searchUsers;
export const updateMyProfile = usersAPI.updateMyProfile;
export const resetUserData = usersAPI.resetUserData;
