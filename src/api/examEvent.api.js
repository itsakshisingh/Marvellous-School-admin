import api from '@/lib/api';

export const examEventAPI = {
  // Create new exam event
  createEvent: async (eventData) => {
    const response = await api.post('/exam-events/create', eventData);
    return response.data;
  },

  // Get all exam events
  getAllEvents: async () => {
    const response = await api.get('/exam-events/list');
    return response.data;
  },

  // Get event details
  getEventDetails: async (eventId) => {
    const response = await api.get(`/exam-events/details/${eventId}`);
    return response.data;
  },

  // Activate event
  activateEvent: async (eventId) => {
    const response = await api.put(`/exam-events/activate/${eventId}`);
    return response.data;
  },
};

export default examEventAPI;
