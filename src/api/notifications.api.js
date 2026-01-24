import api from '@/lib/api';

export const notificationsAPI = {
  // Get all notifications (admin/super_admin only)
  getAllNotifications: async () => {
    try {
      console.log('Fetching all notifications from backend...');
      const response = await api.get('/notification');
      console.log('All notifications API response:', response.data);
      
      if (response.data.success) {
        return response.data.notifications || [];
      }
      
      console.warn('All notifications API returned unsuccessful response:', response.data);
      return [];
    } catch (error) {
      console.error('Error fetching all notifications:', error);
      return [];
    }
  },

  // Get my notifications (student/parent only)
  getMyNotifications: async () => {
    try {
      console.log('Fetching my notifications from backend...');
      const response = await api.get('/api/notification/my');
      console.log('My notifications API response:', response.data);
      
      if (response.data.success) {
        return response.data.notifications || [];
      }
      
      console.warn('My notifications API returned unsuccessful response:', response.data);
      return [];
    } catch (error) {
      console.error('Error fetching my notifications:', error);
      return [];
    }
  },

  // Get received notifications (using message system)
  getReceivedNotifications: async () => {
    try {
      console.log('Fetching received notifications from backend...');
      const response = await api.get('/api/notifications');
      console.log('Received notifications API response:', response.data);
      
      if (response.data.success) {
        return response.data.data || response.data.notifications || [];
      }
      
      console.warn('Received notifications API returned unsuccessful response:', response.data);
      return [];
    } catch (error) {
      console.error('Error fetching received notifications:', error);
      return [];
    }
  },

  // Mark message notification as read (for message system)
  markAsRead: async (notificationId) => {
    try {
      console.log('Marking notification as read:', notificationId);
      const response = await api.put(`/api/notification/${notificationId}/read`);
      console.log('Mark as read response:', response.data);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to mark notification as read');
      }
      
      return response.data;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw new Error(error.response?.data?.message || 'Failed to mark notification as read');
    }
  },

  // Delete message notification (for message system)
  deleteNotification: async (notificationId) => {
    try {
      console.log('Deleting notification:', notificationId);
      const response = await api.delete(`/notification/${notificationId}`);
      console.log('Delete notification response:', response.data);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to delete notification');
      }
      
      return response.data;
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete notification');
    }
  },

  // Delete structured notification (admin/teacher created)
  deleteStructuredNotification: async (notificationId) => {
    try {
      console.log('Deleting structured notification:', notificationId);
      const response = await api.delete(`/notification/${notificationId}`);
      console.log('Delete structured notification response:', response.data);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to delete notification');
      }
      
      return response.data;
    } catch (error) {
      console.error('Error deleting structured notification:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete notification');
    }
  },

  // Create structured notification (admin, super_admin, teacher only)
  createNotification: async (notificationData) => {
    try {
      console.log('Creating notification:', notificationData);
      
      // Prepare notification payload based on audience type
      let payload = {
        audienceType: notificationData.audienceType || 'all',
        category: notificationData.category,
        title: notificationData.title,
        message: notificationData.message,
        metadata: notificationData.metadata
      };

      // Add specific targeting fields based on audience type
      if (notificationData.audienceType === 'individual') {
        if (notificationData.individualType === 'parent' && notificationData.parent) {
          payload.parent = notificationData.parent;
        } else if (notificationData.individualType === 'student' && notificationData.student) {
          payload.student = notificationData.student;
        }
      } else if (notificationData.audienceType === 'class' && notificationData.className) {
        payload.className = notificationData.className;
      }

      const response = await api.post('/notification', payload);
      console.log('Create notification response:', response.data);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to create notification');
      }
      
      return response.data;
    } catch (error) {
      console.error('Error creating notification:', error);
      throw new Error(error.response?.data?.message || 'Failed to create notification');
    }
  },

  // Create message notification (simple message system)
  createMessageNotification: async (notificationData) => {
    try {
      console.log('Creating message notification:', notificationData);
      const response = await api.post('/notifications', {
        subject: notificationData.title,
        message: notificationData.message,
        targetUsers: notificationData.targetUsers,
        receiver: notificationData.targetUsers === 'specific' ? notificationData.receiver : undefined
      });
      console.log('Create message notification response:', response.data);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to create notification');
      }
      
      return response.data;
    } catch (error) {
      console.error('Error creating message notification:', error);
      throw new Error(error.response?.data?.message || 'Failed to create notification');
    }
  },

  // Get created notifications for management (admin/teacher)
  getCreatedNotifications: async () => {
    try {
      console.log('Fetching my created notifications...');
      // This would need to be implemented in backend to filter by createdBy
      const response = await api.get('/notification');
      console.log('Created notifications response:', response.data);
      
      if (response.data.success) {
        return response.data.notifications || [];
      }
      
      console.warn('Created notifications API returned unsuccessful response:', response.data);
      return [];
    } catch (error) {
      console.error('Error fetching created notifications:', error);
      return [];
    }
  },

  // Update structured notification (sender only)
  updateNotification: async (notificationId, notificationData) => {
    try {
      console.log('Updating notification:', notificationId, notificationData);
      const response = await api.put(`/notification/${notificationId}`, {
        audienceType: notificationData.audienceType,
        parent: notificationData.parent,
        student: notificationData.student,
        className: notificationData.className,
        category: notificationData.category,
        title: notificationData.title,
        message: notificationData.message,
        metadata: notificationData.metadata
      });
      console.log('Update notification response:', response.data);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to update notification');
      }
      
      return response.data;
    } catch (error) {
      console.error('Error updating notification:', error);
      throw new Error(error.response?.data?.message || 'Failed to update notification');
    }
  },

  // Bulk delete notifications by subject and message
  bulkDeleteNotifications: async (subject, message) => {
    try {
      console.log('Bulk deleting notifications:', { subject, message });
      const response = await api.delete('/notification/bulk-delete', {
        data: { subject, message }
      });
      console.log('Bulk delete response:', response.data);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to delete notifications');
      }
      
      return response.data;
    } catch (error) {
      console.error('Error bulk deleting notifications:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete notifications');
    }
  },

  // Get audience types for notification targeting (updated to match backend examples)
  getAudienceTypes: async () => {
    try {
      return [
        { value: 'all', label: 'All Users', description: 'Send to everyone (School holidays, general announcements)' },
        { value: 'parent', label: 'All Parents', description: 'Send to all parents (PTM schedules, fee reminders)' },
        { value: 'student', label: 'All Students', description: 'Send to all students (Exam reminders, events)' },
        { value: 'class', label: 'Specific Class', description: 'Send to specific class (Class-specific announcements)' },
        { value: 'individual', label: 'Individual Person', description: 'Send to specific parent or student' }
      ];
    } catch (error) {
      console.error('Error getting audience types:', error);
      return [];
    }
  },

  // Get notification categories
  getNotificationCategories: async () => {
    try {
      return [
        { value: 'attendance', label: 'Attendance', description: 'Attendance related notifications' },
        { value: 'academic', label: 'Academic', description: 'Academic performance notifications' },
        { value: 'behavior', label: 'Behavior', description: 'Student behavior notifications' },
        { value: 'events', label: 'Events', description: 'School events and activities' },
        { value: 'health', label: 'Health', description: 'Health related notifications' },
        { value: 'achievement', label: 'Achievement', description: 'Student achievements and awards' }
      ];
    } catch (error) {
      console.error('Error getting notification categories:', error);
      return [];
    }
  },

  // Test webhook notification (admin only)
  testWebhookNotification: async () => {
    try {
      console.log('Sending test webhook notification...');
      const response = await api.post('/notification/test-webhook');
      console.log('Test webhook response:', response.data);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to send test notification');
      }
      
      return response.data;
    } catch (error) {
      console.error('Error sending test webhook:', error);
      throw new Error(error.response?.data?.message || 'Failed to send test notification');
    }
  }
};

export default notificationsAPI;

