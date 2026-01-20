import api from '@/lib/api';

export const proctorAPI = {
  // Get live exam sessions
  getLiveSessions: async () => {
    try {
      const response = await api.get('/proctor/live-sessions');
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
};
