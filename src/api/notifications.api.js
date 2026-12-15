import api from '@/lib/api';

export const notificationsAPI = {
  // Get all notifications (admin/super_admin only)
  getAllNotifications: async (params = {}) => {
    try {
      console.log('Fetching all notifications from backend with params:', params);
      const response = await api.get('/notification', { params });
      console.log('All notifications API response:', response.data);

      if (response.data.success) {
        return response.data;
      }

      console.warn('All notifications API returned unsuccessful response:', response.data);
      return { success: false, notifications: [], total: 0 };
    } catch (error) {
      console.error('Error fetching all notifications:', error);
      return { success: false, notifications: [], total: 0 };
    }
  },

  // Get my notifications (student/parent only)
  getMyNotifications: async (params = {}) => {
    try {
      console.log('Fetching my notifications from backend with params:', params);
      const response = await api.get('/notification/my', { params });
      console.log('My notifications API response:', response.data);

      if (response.data.success) {
        return response.data;
      }

      console.warn('My notifications API returned unsuccessful response:', response.data);
      return { success: false, notifications: [], total: 0 };
    } catch (error) {
      console.error('Error fetching my notifications:', error);
      return { success: false, notifications: [], total: 0 };
    }
  },

  // Get received notifications (using message system)
  getReceivedNotifications: async () => {
    try {
      console.log('Fetching received notifications from backend...');
      const response = await api.get('/notification');
      console.log('Received notifications API response:', response.data);

      if (response.data.success) {
        return response.data.notifications || response.data.data || [];
      }

      console.warn('Received notifications API returned unsuccessful response:', response.data);
      return [];
    } catch (error) {
      console.error('Error fetching received notifications:', error);
      return [];
    }
  },

  // Mark notification as read
  markAsRead: async (notificationId) => {
    try {
      console.log('Marking notification as read:', notificationId);
      const response = await api.put(`/notification/${notificationId}/read`);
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

  // Mark notification as unread
  markAsUnread: async (notificationId) => {
    try {
      console.log('Marking notification as unread:', notificationId);
      const response = await api.put(`/notification/${notificationId}/unread`);
      console.log('Mark as unread response:', response.data);

      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to mark notification as unread');
      }

      return response.data;
    } catch (error) {
      console.error('Error marking notification as unread:', error);
      throw new Error(error.response?.data?.message || 'Failed to mark notification as unread');
    }
  },

  // Delete message notification (for message system)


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

      const requestedCategory = notificationData.category || 'exam';

      // Prepare audience payload properly preserving multi-selected roles
      let audiencePayload;
      if (Array.isArray(notificationData.audienceType)) {
        audiencePayload = notificationData.audienceType.length === 1
          ? notificationData.audienceType[0]
          : notificationData.audienceType;
      } else {
        audiencePayload = notificationData.audienceType || 'all';
      }

      // Prepare notification payload based on audience type & delivery
      let payload = {
        audienceType: audiencePayload,
        category: requestedCategory,
        title: notificationData.title,
        message: notificationData.message,
        deliveryType: notificationData.deliveryType || 'instant',
        scheduledAt: notificationData.scheduledAt ? new Date(notificationData.scheduledAt).toISOString() : null,
        metadata: {
          ...(notificationData.metadata || {}),
          clientCategory: requestedCategory,
          deliveryType: notificationData.deliveryType || 'instant',
          scheduledAt: notificationData.scheduledAt || null,
          channels: notificationData.channels || ['app', 'web'],
          targetStatus: notificationData.targetStatus || 'all',
          selectedUsers: notificationData.selectedUsers || [],
          audienceTypes: Array.isArray(notificationData.audienceType)
            ? notificationData.audienceType
            : [notificationData.audienceType || 'all']
        }
      };

      // Add specific targeting fields based on audience type
      const isIndividual = notificationData.audienceType === 'individual' ||
        (Array.isArray(notificationData.audienceType) && notificationData.audienceType.includes('individual'));

      if (isIndividual) {
        if (notificationData.individualType === 'parent' && notificationData.parent) {
          payload.parent = notificationData.parent;
        } else if (notificationData.individualType === 'student' && notificationData.student) {
          payload.student = notificationData.student;
        } else if (notificationData.individualType === 'teacher' && notificationData.teacher) {
          payload.teacher = notificationData.teacher;
        } else if (notificationData.individualType === 'school_management' && notificationData.schoolManagement) {
          payload.schoolManagement = notificationData.schoolManagement;
        }
      } else if (notificationData.audienceType === 'class' && notificationData.className) {
        payload.className = notificationData.className;
      }

      const response = await api.post('/notification', payload);
      console.log('Create notification response:', response.data);

      if (!response.data.success && !response.data.notification) {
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
        { value: 'teacher', label: 'All Teachers', description: 'Send to all teachers (Staff meetings, exam duty)' },
        { value: 'school_management', label: 'All School Management', description: 'Send to school management and administration' },
        { value: 'class', label: 'Specific Class', description: 'Send to specific class (Class-specific announcements)' },
        { value: 'individual', label: 'Individual Person', description: 'Send to specific parent, student, teacher, or management' }
      ];
    } catch (error) {
      console.error('Error getting audience types:', error);
      return [];
    }
  },

  // Get notification categories (updated to client's exact required categories)
  getNotificationCategories: async () => {
    try {
      return [
        { value: 'exam', label: 'Exam', description: 'Exam schedules, admit cards, hall tickets' },
        { value: 'fee', label: 'Fee', description: 'Fee reminders, payment dues, invoices' },
        { value: 'admission', label: 'Admission', description: 'Admission updates, onboarding alerts' },
        { value: 'event', label: 'Event', description: 'School events, celebrations, holidays' },
        { value: 'reminder', label: 'Reminder', description: 'General reminders, submission deadlines' },
        { value: 'result', label: 'Result', description: 'Exam results, report cards, scores' }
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

