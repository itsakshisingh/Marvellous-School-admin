import api from '@/lib/api';

/**
 * Get all classes
 * @returns {Promise<Array>} List of all classes
 */
export const getAllClasses = async () => {
  const response = await api.get('/classes');
  return response.data;
};

/**
 * Get class by ID
 * @param {string} classId - Class ID
 * @returns {Promise<Object>} Class details
 */
export const getClassById = async (classId) => {
  const response = await api.get(`/classes/${classId}`);
  return response.data;
};

/**
 * Create a new class
 * @param {Object} classData - Class data {name, description, isActive}
 * @returns {Promise<Object>} Created class
 */
export const createClass = async (classData) => {
  const response = await api.post('/classes', classData);
  return response.data;
};

/**
 * Update an existing class
 * @param {string} classId - Class ID
 * @param {Object} classData - Updated class data
 * @returns {Promise<Object>} Updated class
 */
export const updateClass = async (classId, classData) => {
  const response = await api.put(`/classes/${classId}`, classData);
  return response.data;
};

/**
 * Delete a class
 * @param {string} classId - Class ID
 * @returns {Promise<Object>} Success message
 */
export const deleteClass = async (classId) => {
  const response = await api.delete(`/classes/${classId}`);
  return response.data;
};

export default {
  getAllClasses,
  getClassById,
  createClass,
  updateClass,
  deleteClass,
};
