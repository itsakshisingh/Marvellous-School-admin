import api from '@/lib/api';

export const messagesAPI = {
  // Get all messages (Admin only)
  getAllMessages: async () => {
    try {
      console.log('Admin fetching all messages...');
      const response = await api.get('/messages');
      console.log('All messages response:', response.data);
      
      if (response.data.success) {
        return response.data.data || []; // Changed from messages to data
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
      console.log('Inbox messages response:', response.data);
      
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
      console.log('Sent messages response:', response.data);
      console.log('Number of sent messages:', response.data?.length || 0);
      
      return response.data || [];
    } catch (error) {
      console.error('Error fetching sent messages:', error);
      console.error('Error details:', error.response?.data);
      throw new Error(error.response?.data?.message || 'Failed to fetch sent messages');
    }
  },

  // Get specific message details
  getMessageDetails: async (messageId) => {
    try {
      console.log('Fetching message details:', messageId);
      const response = await api.get(`/messages/${messageId}`);
      console.log('Message details response:', response.data);
      
      return response.data;
    } catch (error) {
      console.error('Error fetching message details:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch message details');
    }
  },

  // Send new message
  sendMessage: async (messageData) => {
    try {
      console.log('Sending message:', messageData);
      const response = await api.post('/messages/send', {
        receiver: messageData.receiver,
        subject: messageData.subject,
        message: messageData.message
      });
      console.log('Send message response:', response.data);
      
      return response.data;
    } catch (error) {
      console.error('Error sending message:', error);
      throw new Error(error.response?.data?.message || 'Failed to send message');
    }
  },

  // Send Email to Single User
  sendEmail: async (emailData) => {
    try {
      console.log('Sending email:', emailData);
      const response = await api.post('/messages/send-email', {
        receiverId: emailData.receiverId,
        subject: emailData.subject,
        message: emailData.message
      });
      console.log('Send email response:', response.data);
      
      return response.data;
    } catch (error) {
      console.error('Error sending email:', error);
      throw new Error(error.response?.data?.message || 'Failed to send email');
    }
  },

  // Send Bulk Email to All Users
  sendBulkEmail: async (emailData) => {
    try {
      console.log('Sending bulk email:', emailData);
      const response = await api.post('/messages/send-bulk-email', {
        subject: emailData.subject,
        message: emailData.message,
        recipients: emailData.recipients || [] // If empty, sends to all active users
      });
      console.log('Send bulk email response:', response.data);
      
      return response.data;
    } catch (error) {
      console.error('Error sending bulk email:', error);
      throw new Error(error.response?.data?.message || 'Failed to send bulk email');
    }
  },

  // Get all users for recipient selection
  getUsers: async () => {
    try {
      console.log('Fetching users for recipient selection...');
      const response = await api.get('/users/list'); // Using correct user list endpoint
      console.log('Users response:', response.data);
      
      // Handle different response formats
      if (response.data.users) {
        return response.data.users;
      } else if (Array.isArray(response.data)) {
        return response.data;
      } else if (response.data.data && Array.isArray(response.data.data)) {
        return response.data.data;
      }
      
      return [];
    } catch (error) {
      console.error('Error fetching users:', error);
      // Try alternative endpoints if the first one fails
      try {
        console.log('Trying alternative endpoint /admin/users...');
        const response2 = await api.get('/admin/users');
        console.log('Alternative users response:', response2.data);
        
        if (response2.data.users) {
          return response2.data.users;
        } else if (Array.isArray(response2.data)) {
          return response2.data;
        } else if (response2.data.data && Array.isArray(response2.data.data)) {
          return response2.data.data;
        }
        
        return [];
      } catch (error2) {
        console.error('Error with alternative users endpoint:', error2);
        return [];
      }
    }
  }
};

export default messagesAPI;