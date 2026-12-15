import api from '@/lib/api';

const STORAGE_KEY = 'marvellous_announcements_db';

const getStoredAnnouncements = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
    return [];
  } catch (e) {
    return [];
  }
};

const saveStoredAnnouncements = (list) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    console.error('Failed to save to localStorage:', e);
  }
};

export const announcementAPI = {
  // Get all announcements
  getAllAnnouncements: async () => {
    try {
      const res = await api.get('/announcements');
      if (res.data?.success && Array.isArray(res.data.announcements)) {
        return res.data.announcements;
      }
    } catch (err) {
      console.warn('Backend /announcements unreachable, falling back to local:', err);
    }
    return getStoredAnnouncements();
  },

  // Create announcement
  createAnnouncement: async (data) => {
    try {
      const res = await api.post('/announcements', data);
      if (res.data?.success) return res.data;
    } catch (err) {
      // Fallback
    }

    const current = getStoredAnnouncements();
    const newAnn = {
      _id: 'ann_' + Date.now(),
      ...data,
      createdAt: new Date().toISOString(),
      createdBy: { name: 'Super Admin', role: 'super_admin' },
    };
    const updated = [newAnn, ...current];
    saveStoredAnnouncements(updated);
    return { success: true, announcement: newAnn };
  },

  // Update announcement
  updateAnnouncement: async (id, data) => {
    try {
      const res = await api.put(`/announcements/${id}`, data);
      if (res.data?.success) {
        const current = getStoredAnnouncements();
        const updated = current.map((a) => (a._id === id ? { ...a, ...data, updatedAt: new Date().toISOString() } : a));
        saveStoredAnnouncements(updated);
        return res.data;
      }
    } catch (err) {
      console.warn('Backend update failed, updating local storage:', err);
    }

    const current = getStoredAnnouncements();
    const updated = current.map((a) => (a._id === id ? { ...a, ...data, updatedAt: new Date().toISOString() } : a));
    saveStoredAnnouncements(updated);
    return { success: true };
  },

  // Delete announcement permanently
  deleteAnnouncement: async (id) => {
    try {
      const res = await api.delete(`/announcements/${id}`);
      if (res.data?.success) {
        const current = getStoredAnnouncements();
        const updated = current.filter((a) => a._id !== id);
        saveStoredAnnouncements(updated);
        return res.data;
      }
    } catch (err) {
      console.warn('Backend delete failed, updating local storage:', err);
    }

    const current = getStoredAnnouncements();
    const updated = current.filter((a) => a._id !== id);
    saveStoredAnnouncements(updated);
    return { success: true };
  },

  // Archive / Unarchive
  toggleArchive: async (id, shouldArchive = true) => {
    const newStatus = shouldArchive ? 'archived' : 'published';
    try {
      const res = await api.put(`/announcements/${id}`, { status: newStatus });
      if (res.data?.success) {
        const current = getStoredAnnouncements();
        const updated = current.map((a) => (a._id === id ? { ...a, status: newStatus } : a));
        saveStoredAnnouncements(updated);
        return res.data;
      }
    } catch (err) {
      console.warn('Backend toggleArchive failed, updating local storage:', err);
    }

    const current = getStoredAnnouncements();
    const updated = current.map((a) =>
      a._id === id ? { ...a, status: newStatus } : a
    );
    saveStoredAnnouncements(updated);
    return { success: true };
  },

  // Categories list
  getCategories: () => [
    'Academic',
    'PTM Schedule',
    'Examination',
    'Events',
    'Holidays',
    'General',
  ],

  // Audiences list
  getAudiences: () => [
    'Teachers',
    'Parents',
    'Students',
    'School Management',
    'Classes',
    'Sections',
  ],
};

export default announcementAPI;

