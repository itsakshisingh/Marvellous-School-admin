import api from '@/lib/api';

/**
 * Get all batches
 * @returns {Promise<Array>} List of all batches
 */
export const getAllBatches = async () => {
  const response = await api.get('/batches');
  return response.data;
};

/**
 * Get batch by ID
 * @param {string} batchId - Batch ID
 * @returns {Promise<Object>} Batch details
 */
export const getBatchById = async (batchId) => {
  const response = await api.get(`/batches/${batchId}`);
  return response.data;
};

/**
 * Create a new batch
 * @param {Object} batchData - Batch data {name, startDate, endDate, isActive}
 * @returns {Promise<Object>} Created batch
 */
export const createBatch = async (batchData) => {
  const response = await api.post('/batches', batchData);
  return response.data;
};

/**
 * Update an existing batch
 * @param {string} batchId - Batch ID
 * @param {Object} batchData - Updated batch data
 * @returns {Promise<Object>} Updated batch
 */
export const updateBatch = async (batchId, batchData) => {
  const response = await api.put(`/batches/${batchId}`, batchData);
  return response.data;
};

/**
 * Delete a batch
 * @param {string} batchId - Batch ID
 * @returns {Promise<Object>} Success message
 */
export const deleteBatch = async (batchId) => {
  const response = await api.delete(`/batches/${batchId}`);
  return response.data;
};

export default {
  getAllBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch,
};
