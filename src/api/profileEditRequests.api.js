import api from '@/lib/api';

/**
 * Get all pending profile edit requests
 * @returns {Promise<Array>} List of pending profile edit requests
 */
export const getPendingProfileEditRequests = async () => {
  const response = await api.get('/admin/profile-edit-requests');
  return response.data;
};

/**
 * Get all profile edit requests (pending, approved, rejected)
 * @param {string} status - Filter by status (optional)
 * @returns {Promise<Array>} List of profile edit requests
 */
export const getAllProfileEditRequests = async (status = null) => {
  const response = await api.get('/admin/profile-edit-requests');
  return response.data;
};

/**
 * Approve a profile edit request
 * @param {string} requestId - The ID of the request to approve
 * @param {number} durationInHours - Duration in hours for edit window (default: 48)
 * @returns {Promise<Object>} Success message
 */
export const approveProfileEditRequest = async (requestId, durationInHours = 48) => {
  const response = await api.put(`/admin/profile-edit-requests/${requestId}/approve`, {
    durationInHours
  });
  return response.data;
};

/**
 * Reject a profile edit request
 * @param {string} requestId - The ID of the request to reject
 * @param {string} reason - Reason for rejection (optional)
 * @returns {Promise<Object>} Success message
 */
export const rejectProfileEditRequest = async (requestId, reason = '') => {
  const response = await api.put(`/admin/profile-edit-requests/${requestId}/reject`, { reason });
  return response.data;
};

/**
 * Get details of a specific profile edit request
 * @param {string} requestId - The ID of the request
 * @returns {Promise<Object>} Request details
 */
export const getProfileEditRequestDetails = async (requestId) => {
  const response = await api.get(`/api/users/profile-edit-requests/${requestId}`);
  return response.data;
};

/**
 * Get profile edit request statistics
 * @returns {Promise<Object>} Statistics about profile edit requests
 */
export const getProfileEditRequestStats = async () => {
  const response = await api.get('/api/users/profile-edit-requests/stats');
  return response.data;
};

/**
 * Search profile edit requests by student name or email
 * @param {string} query - Search query
 * @returns {Promise<Array>} Filtered list of requests
 */
export const searchProfileEditRequests = async (query) => {
  const response = await api.get('/api/users/profile-edit-requests/search', {
    params: { q: query }
  });
  return response.data;
};

export default {
  getPendingProfileEditRequests,
  getAllProfileEditRequests,
  approveProfileEditRequest,
  rejectProfileEditRequest,
  getProfileEditRequestDetails,
  getProfileEditRequestStats,
  searchProfileEditRequests,
};
