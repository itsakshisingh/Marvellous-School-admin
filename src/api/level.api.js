import api from '@/lib/api';

/**
 * Get all levels
 * @returns {Promise<Array>} List of all levels
 */
export const getAllLevels = async () => {
  const response = await api.get('/levels');
  return response.data;
};

/**
 * Get level by ID
 * @param {string} levelId - Level ID
 * @returns {Promise<Object>} Level details
 */
export const getLevelById = async (levelId) => {
  const response = await api.get(`/levels/${levelId}`);
  return response.data;
};

/**
 * Create a new level
 * @param {Object} levelData - Level data {name, description, isActive}
 * @returns {Promise<Object>} Created level
 */
export const createLevel = async (levelData) => {
  const response = await api.post('/levels', levelData);
  return response.data;
};

/**
 * Update an existing level
 * @param {string} levelId - Level ID
 * @param {Object} levelData - Updated level data
 * @returns {Promise<Object>} Updated level
 */
export const updateLevel = async (levelId, levelData) => {
  const response = await api.put(`/levels/${levelId}`, levelData);
  return response.data;
};

/**
 * Delete a level
 * @param {string} levelId - Level ID
 * @returns {Promise<Object>} Success message
 */
export const deleteLevel = async (levelId) => {
  const response = await api.delete(`/levels/${levelId}`);
  return response.data;
};

export default {
  getAllLevels,
  getLevelById,
  createLevel,
  updateLevel,
  deleteLevel,
};
