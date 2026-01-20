import api from '@/lib/api';

/**
 * Get all exam types
 * @returns {Promise<Array>} List of all exam types
 */
export const getAllExamTypes = async () => {
  const response = await api.get('/exam-types/list');
  return response.data;
};

/**
 * Create a new exam type
 * @param {Object} examTypeData - Exam type data {name, description, isActive}
 * @returns {Promise<Object>} Created exam type
 */
export const createExamType = async (examTypeData) => {
  const response = await api.post('/exam-types/create', examTypeData);
  return response.data;
};

/**
 * Update an existing exam type
 * @param {string} examTypeId - ID of the exam type to update
 * @param {Object} examTypeData - Updated exam type data
 * @returns {Promise<Object>} Updated exam type
 */
export const updateExamType = async (examTypeId, examTypeData) => {
  const response = await api.put(`/exam-types/update/${examTypeId}`, examTypeData);
  return response.data;
};

/**
 * Delete an exam type
 * @param {string} examTypeId - ID of the exam type to delete
 * @returns {Promise<Object>} Success message
 */
export const deleteExamType = async (examTypeId) => {
  const response = await api.delete(`/exam-types/delete/${examTypeId}`);
  return response.data;
};

export default {
  getAllExamTypes,
  createExamType,
  updateExamType,
  deleteExamType,
};
