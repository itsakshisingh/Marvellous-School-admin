import api from '@/lib/api';

/**
 * Upload answer key for an exam
 * @param {FormData} formData - Form data with file and exam details
 * @returns {Promise<Object>} Upload result
 */
export const uploadAnswerKey = async (formData) => {
  const response = await api.post('/answer-keys/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  return response.data;
};

/**
 * Upload answer key with JSON data
 * @param {Object} answerData - Answer key data
 * @returns {Promise<Object>} Upload result
 */
export const uploadAnswerKeyJSON = async (answerData) => {
  const response = await api.post('/answer-keys/upload', answerData);
  return response.data;
};

/**
 * Get answer key for a specific exam
 * @param {string} examId - Exam ID
 * @returns {Promise<Object>} Answer key data
 */
export const getAnswerKey = async (examId) => {
  const response = await api.get(`/answer-keys/${examId}`);
  return response.data;
};

/**
 * Get all answer keys for admin
 * @returns {Promise<Array>} List of answer keys
 */
export const getAllAnswerKeys = async () => {
  const response = await api.get('/answer-keys/all');
  return response.data;
};

/**
 * Delete answer key for specific exam
 * @param {string} examId - Exam ID
 * @returns {Promise<Object>} Delete result
 */
export const deleteAnswerKey = async (examId) => {
  const response = await api.delete(`/answer-keys/${examId}`);
  return response.data;
};

export default {
  uploadAnswerKey,
  uploadAnswerKeyJSON,
  getAnswerKey,
  getAllAnswerKeys,
  deleteAnswerKey,
};