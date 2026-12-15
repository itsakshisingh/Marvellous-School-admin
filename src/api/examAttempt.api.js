import api from '@/lib/api';

/**
 * Get all exam attempts (for admin/teacher)
 * @returns {Promise<Array>} List of all attempts
 */
export const getAllAttempts = async () => {
  const response = await api.get('/exam-attempts/all');
  return response.data;
};

/**
 * Get all exam attempts by exam ID (for admin/teacher)
 * @param {string} examId - Exam ID
 * @returns {Promise<Array>} List of attempts
 */
export const getAttemptsByExam = async (examId) => {
  const response = await api.get(`/exam-attempts/by-exam/${examId}`);
  return response.data;
};

/**
 * Get all exam attempts by student ID (for admin)
 * @param {string} studentId - Student ID
 * @returns {Promise<Array>} List of attempts
 */
export const getAttemptsByStudent = async (studentId) => {
  const response = await api.get(`/exam-attempts/by-student/${studentId}`);
  return response.data;
};

/**
 * Get child's exam attempts (for parent)
 * @param {string} childId - Child ID
 * @returns {Promise<Array>} List of attempts
 */
export const getChildAttempts = async (childId) => {
  const response = await api.get(`/exam-attempts/child/${childId}`);
  return response.data;
};

/**
 * Get exam history for current student
 * @returns {Promise<Array>} List of attempts
 */
export const getExamHistory = async () => {
  const response = await api.get('/exam-attempts/history');
  return response.data;
};

/**
 * Get exam status for current student
 * @param {string} examId - Exam ID
 * @returns {Promise<Object>} Attempt details
 */
export const getExamStatus = async (examId) => {
  const response = await api.get(`/exam-attempts/status/${examId}`);
  return response.data;
};

/**
 * Delete an exam attempt (for admin/teacher)
 * @param {string} attemptId - Attempt ID
 * @returns {Promise<Object>} Delete confirmation
 */
export const deleteAttempt = async (attemptId) => {
  const response = await api.delete(`/exam-attempts/${attemptId}`);
  return response.data;
};

/**
 * Start exam (for student)
 * @param {string} examId - Exam ID
 * @returns {Promise<Object>} Attempt details
 */
export const startExam = async (examId) => {
  const response = await api.post(`/exam-attempts/start/${examId}`);
  return response.data;
};

/**
 * Submit exam (for student)
 * @param {string} examId - Exam ID
 * @returns {Promise<Object>} Success message
 */
export const submitExam = async (examId) => {
  const response = await api.post(`/exam-attempts/submit/${examId}`);
  return response.data;
};

/**
 * Save answer (for student)
 * @param {Object} answerData - Answer data
 * @returns {Promise<Object>} Success message
 */
export const saveAnswer = async (answerData) => {
  const response = await api.post('/exam-attempts/save-answer', answerData);
  return response.data;
};

/**
 * Re-attempt exam (for mock tests only)
 * @param {string} examId - Exam ID
 * @returns {Promise<Object>} Success message
 */
export const reAttemptExam = async (examId) => {
  const response = await api.post('/exam-attempts/re-attempt', { examId });
  return response.data;
};

/**
 * Get exam questions (for student)
 * @param {string} examId - Exam ID
 * @returns {Promise<Object>} Exam questions
 */
export const getExamQuestions = async (examId) => {
  const response = await api.get(`/exam-attempts/questions/${examId}`);
  return response.data;
};

export default {
  getAllAttempts,
  getAttemptsByExam,
  getAttemptsByStudent,
  getChildAttempts,
  getExamHistory,
  getExamStatus,
  startExam,
  submitExam,
  saveAnswer,
  reAttemptExam,
  getExamQuestions,
  getAllAttempts,
};
