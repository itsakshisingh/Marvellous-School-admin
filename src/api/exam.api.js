import api from '@/lib/api';

/**
 * Get all exams
 * @returns {Promise<Array>} List of all exams
 */
export const getAllExams = async () => {
  const response = await api.get('/exams/list');
  return response.data;
};

/**
 * Create a new exam
 * @param {Object} examData - Exam data
 * @returns {Promise<Object>} Created exam
 */
export const createExam = async (examData) => {
  const response = await api.post('/exams/create', examData);
  return response.data;
};

/**
 * Update an existing exam
 * @param {string} examId - ID of the exam to update
 * @param {Object} examData - Updated exam data
 * @returns {Promise<Object>} Updated exam
 */
export const updateExam = async (examId, examData) => {
  const response = await api.put(`/exams/update/${examId}`, examData);
  return response.data;
};

/**
 * Delete an exam
 * @param {string} examId - ID of the exam to delete
 * @returns {Promise<Object>} Success message
 */
export const deleteExam = async (examId) => {
  const response = await api.delete(`/exams/delete/${examId}`);
  return response.data;
};

/**
 * Get exam details by ID
 * @param {string} examId - ID of the exam
 * @returns {Promise<Object>} Exam details
 */
export const getExamDetails = async (examId) => {
  const response = await api.get(`/exams/details/${examId}`);
  return response.data;
};

/**
 * Schedule an exam
 * @param {string} examId - ID of the exam
 * @param {Object} scheduleData - Schedule data {startTime}
 * @returns {Promise<Object>} Updated exam
 */
export const scheduleExam = async (examId, scheduleData) => {
  const response = await api.put(`/exams/schedule/${examId}`, scheduleData);
  return response.data;
};

/**
 * Publish an exam
 * @param {string} examId - ID of the exam
 * @returns {Promise<Object>} Published exam
 */
export const publishExam = async (examId) => {
  const response = await api.put(`/exams/publish/${examId}`);
  return response.data;
};

/**
 * Unpublish an exam
 * @param {string} examId - ID of the exam
 * @returns {Promise<Object>} Unpublished exam
 */
export const unpublishExam = async (examId) => {
  const response = await api.put(`/exams/unpublish/${examId}`);
  return response.data;
};

/**
 * Get upcoming exams
 * @returns {Promise<Array>} List of upcoming exams
 */
export const getUpcomingExams = async () => {
  const response = await api.get('/exams/upcoming');
  return response.data;
};

/**
 * Get past exams
 * @returns {Promise<Array>} List of past exams
 */
export const getPastExams = async () => {
  const response = await api.get('/exams/past');
  return response.data;
};

/**
 * Assign questions to exam (for non-level exams)
 * @param {string} examId - ID of the exam
 * @param {Array} questionIds - Array of question IDs
 * @returns {Promise<Object>} Updated exam
 */
export const assignQuestionsToExam = async (examId, questionIds) => {
  const response = await api.post(`/exams/assign-questions/${examId}`, {
    questions: questionIds,
  });
  return response.data;
};

/**
 * Get exam statistics
 * @returns {Promise<Object>} Exam statistics
 */
export const getExamStats = async () => {
  const response = await api.get('/exams/stats');
  return response.data;
};

export default {
  getAllExams,
  createExam,
  updateExam,
  deleteExam,
  getExamDetails,
  scheduleExam,
  publishExam,
  unpublishExam,
  getUpcomingExams,
  getPastExams,
  assignQuestionsToExam,
  getExamStats,
};
