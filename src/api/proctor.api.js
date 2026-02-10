import api from '@/lib/api';

export const proctorAPI = {
  // Get live exam sessions
  getLiveSessions: async () => {
    try {
      const response = await api.get('/proctor/active');
      return response.data;
    } catch (error) {
      console.error('Error fetching live sessions:', error);
      throw error;
    }
  },

  // Get proctor events for exam
  getProctorEvents: async (examId) => {
    try {
      const response = await api.get(`/proctor/events/${examId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching proctor events:', error);
      throw error;
    }
  },

  // Get student proctor log
  getStudentLog: async (studentId, examId) => {
    try {
      const response = await api.get(`/proctor/student/${studentId}/exam/${examId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching student log:', error);
      throw error;
    }
  },

  // Flag suspicious activity
  flagActivity: async (activityData) => {
    try {
      const response = await api.post('/proctor/flag', activityData);
      return response.data;
    } catch (error) {
      console.error('Error flagging activity:', error);
      throw error;
    }
  },

  // Get all active students (live sessions)
  getActiveStudents: async () => {
    try {
      // Debug: Check if token exists
      const token = localStorage.getItem('token');
      if (!token) {
        console.error('❌ No auth token found in localStorage');
        throw new Error('Authentication required. Please login again.');
      }

      console.log('🔑 Making request with token:', token.substring(0, 20) + '...');
      const response = await api.get('/proctor/active');
      console.log('✅ Active students response:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching active students:', error);
      if (error.response?.status === 403 || error.response?.status === 401) {
        console.error('🚫 Access Denied - Token may be invalid or user lacks permissions');
        console.error('Response:', error.response?.data);
      }
      throw error;
    }
  },

  // Get Agora token for admin (viewer mode)
  getAdminToken: async (channelName) => {
    try {
      // Debug: Check if token exists
      const token = localStorage.getItem('token');
      if (!token) {
        console.error('❌ No auth token found in localStorage');
        throw new Error('Authentication required. Please login again.');
      }

      console.log('🔑 Requesting Agora token for channel:', channelName);
      const response = await api.post('/proctor/admin-token', { channelName });
      console.log('✅ Agora token received');
      return response.data;
    } catch (error) {
      console.error('❌ Error getting admin token:', error);
      if (error.response?.status === 403 || error.response?.status === 401) {
        console.error('🚫 Access Denied - Token may be invalid or user lacks permissions');
        console.error('Response:', error.response?.data);
      }
      throw error;
    }
  },
};
