import api from '@/lib/api';

export const messagesAPI = {
  // Get all messages (Admin only)
  getAllMessages: async () => {
    try {
      console.log('Admin fetching all messages...');
      const response = await api.get('/messages');
      if (response.data.success) {
        return response.data.data || [];
      }
      return response.data.data || response.data || [];
    } catch (error) {
      console.error('Error fetching all messages:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch all messages');
    }
  },

  // Get inbox messages for the current user
  getInbox: async () => {
    try {
      console.log('Fetching inbox messages...');
      const response = await api.get('/messages/inbox');
      return response.data || [];
    } catch (error) {
      console.error('Error fetching inbox messages:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch messages');
    }
  },

  // Get sent messages for the current user
  getSentMessages: async () => {
    try {
      console.log('Fetching sent messages...');
      const response = await api.get('/messages/sent');
      return response.data || [];
    } catch (error) {
      console.error('Error fetching sent messages:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch sent messages');
    }
  },

  // Get scheduled messages
  getScheduledMessages: async () => {
    try {
      const response = await api.get('/messages/scheduled');
      return response.data || [];
    } catch (error) {
      console.error('Error fetching scheduled messages:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch scheduled messages');
    }
  },

  // Get draft messages
  getDraftMessages: async () => {
    try {
      const response = await api.get('/messages/drafts');
      return response.data || [];
    } catch (error) {
      console.error('Error fetching draft messages:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch draft messages');
    }
  },

  // Get archived messages
  getArchivedMessages: async () => {
    try {
      const response = await api.get('/messages/archived');
      return response.data || [];
    } catch (error) {
      console.error('Error fetching archived messages:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch archived messages');
    }
  },

  // Get specific message details
  getMessageDetails: async (messageId) => {
    try {
      const response = await api.get(`/messages/${messageId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching message details:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch message details');
    }
  },

  // Get full conversation thread for a message
  getThread: async (id) => {
    try {
      const response = await api.get(`/messages/thread/${id}`);
      return response.data?.thread || [];
    } catch (error) {
      console.warn('Error fetching thread from backend:', error);
      return [];
    }
  },

  // Send new message
  sendMessage: async (messageData) => {
    try {
      const response = await api.post('/messages/send', {
        receiver: messageData.receiver || null,
        recipientType: messageData.recipientType || 'all',
        subject: messageData.subject,
        message: messageData.message,
        deliveryType: messageData.deliveryType || 'instant',
        scheduledAt: messageData.scheduledAt || null,
        attachments: messageData.attachments || [],
        channels: messageData.channels || ['in_app'],
        status: messageData.status || 'sent',
      });
      return response.data;
    } catch (error) {
      console.error('Error sending message:', error);
      throw new Error(error.response?.data?.message || 'Failed to send message');
    }
  },

  // Save / Update Draft
  saveDraft: async (draftData) => {
    try {
      const response = await api.post('/messages/draft', {
        id: draftData.id || draftData._id,
        receiver: draftData.receiver || null,
        recipientType: draftData.recipientType || 'all',
        subject: draftData.subject || 'Untitled Draft',
        message: draftData.message || '',
        deliveryType: draftData.deliveryType || 'instant',
        scheduledAt: draftData.scheduledAt || null,
        attachments: draftData.attachments || [],
        channels: draftData.channels || ['in_app'],
      });
      return response.data;
    } catch (error) {
      console.error('Error saving draft:', error);
      throw new Error(error.response?.data?.message || 'Failed to save draft');
    }
  },

  // Update existing message (e.g. reschedule or edit)
  updateMessage: async (id, messageData) => {
    try {
      const response = await api.put(`/messages/${id}`, messageData);
      return response.data;
    } catch (error) {
      console.error('Error updating message:', error);
      throw new Error(error.response?.data?.message || 'Failed to update message');
    }
  },

  // Archive / Unarchive message
  archiveMessage: async (id) => {
    try {
      const response = await api.put(`/messages/${id}/archive`);
      return response.data;
    } catch (error) {
      console.error('Error archiving message:', error);
      throw new Error(error.response?.data?.message || 'Failed to archive message');
    }
  },

  // Delete message
  deleteMessage: async (id) => {
    try {
      const response = await api.delete(`/messages/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting message:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete message');
    }
  },

  // Send Email to Single User
  sendEmail: async (emailData) => {
    try {
      const response = await api.post('/messages/send-email', {
        receiverId: emailData.receiverId,
        subject: emailData.subject,
        message: emailData.message
      });
      return response.data;
    } catch (error) {
      console.error('Error sending email:', error);
      throw new Error(error.response?.data?.message || 'Failed to send email');
    }
  },

  // Send Bulk Email to All Users
  sendBulkEmail: async (emailData) => {
    try {
      const response = await api.post('/messages/send-bulk-email', {
        subject: emailData.subject,
        message: emailData.message,
        recipients: emailData.recipients || []
      });
      return response.data;
    } catch (error) {
      console.error('Error sending bulk email:', error);
      throw new Error(error.response?.data?.message || 'Failed to send bulk email');
    }
  },

  // Get all users for recipient selection
  getUsers: async () => {
    try {
      const response = await api.get('/users/list');
      if (response.data.users) {
        return response.data.users;
      } else if (Array.isArray(response.data)) {
        return response.data;
      } else if (response.data.data && Array.isArray(response.data.data)) {
        return response.data.data;
      }
      return [];
    } catch (error) {
      try {
        const response2 = await api.get('/admin/users');
        if (response2.data.users) {
          return response2.data.users;
        } else if (Array.isArray(response2.data)) {
          return response2.data;
        } else if (response2.data.data && Array.isArray(response2.data.data)) {
          return response2.data.data;
        }
        return [];
      } catch (error2) {
        return [];
      }
    }
  }
};

export default messagesAPI;
