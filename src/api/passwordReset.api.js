import api from '@/lib/api';

// Reset password for single user
export const resetSinglePassword = async (userId, newPassword) => {
  const response = await api.put('/admin/reset-password', {
    userId,
    newPassword
  });
  return response.data;
};

// Reset password for multiple users
export const resetMultiplePasswords = async (userIds, newPassword) => {
  const response = await api.put('/admin/reset-password', {
    userIds,
    newPassword
  });
  return response.data;
};
