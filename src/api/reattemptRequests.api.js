import api from '@/lib/api';

// Get all reattempt requests
export const getAllReattemptRequests = async () => {
  const response = await api.get('/admin/reattempt-requests');
  return response.data;
};

// Approve or reject a reattempt request
export const approveRejectRequest = async (requestId, status) => {
  const response = await api.put('/admin/reattempt-requests/approve-reject', {
    requestId,
    status
  });
  return response.data;
};
