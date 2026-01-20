import api from '@/lib/api';

// Mock data for notifications since backend is UI-side handled
const mockNotifications = [
  {
    _id: '1',
    title: 'Welcome to Tabor Study',
    message: 'Thank you for joining our platform. Start exploring exams and improve your skills!',
    type: 'info',
    isRead: false,
    createdAt: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
  },
  {
    _id: '2',
    title: 'New Exam Available',
    message: 'A new mathematics exam has been added. Check it out now!',
    type: 'success',
    isRead: false,
    createdAt: new Date(Date.now() - 7200000).toISOString(), // 2 hours ago
  },
  {
    _id: '3',
    title: 'System Maintenance',
    message: 'Scheduled maintenance will occur tonight from 2 AM to 4 AM.',
    type: 'warning',
    isRead: true,
    createdAt: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
  },
];

// Local storage key for notifications
const STORAGE_KEY = 'tabor_notifications';

// Helper to get notifications from localStorage
const getStoredNotifications = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [...mockNotifications];
  } catch (error) {
    return [...mockNotifications];
  }
};

// Helper to save notifications to localStorage
const saveNotifications = (notifications) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
  } catch (error) {
    console.error('Error saving notifications:', error);
  }
};

export const notificationsAPI = {
  // Get all notifications (UI-side handled with localStorage)
  getAllNotifications: async () => {
    try {
      // Backend doesn't provide actual data, handle on UI side
      const notifications = getStoredNotifications();
      return Array.isArray(notifications) ? notifications : [];
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return [];
    }
  },

  // Mark notification as read
  markAsRead: async (notificationId) => {
    try {
      // Update in localStorage
      const notifications = getStoredNotifications();
      const updated = notifications.map(n => 
        n._id === notificationId ? { ...n, isRead: true } : n
      );
      saveNotifications(updated);
      
      // Call backend endpoint (returns message only)
      await api.put('/notifications/read');
      return { success: true };
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  },

  // Delete notification (UI-side only)
  deleteNotification: async (notificationId) => {
    try {
      const notifications = getStoredNotifications();
      const filtered = notifications.filter(n => n._id !== notificationId);
      saveNotifications(filtered);
      return { success: true };
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  },

  // Create notification (UI-side only)
  createNotification: async (notificationData) => {
    try {
      const notifications = getStoredNotifications();
      const newNotification = {
        _id: Date.now().toString(),
        ...notificationData,
        isRead: false,
        createdAt: new Date().toISOString(),
      };
      notifications.unshift(newNotification);
      saveNotifications(notifications);
      return { success: true, data: newNotification };
    } catch (error) {
      console.error('Error creating notification:', error);
      throw error;
    }
  },
};

