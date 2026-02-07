import api from '@/lib/api';

/**
 * Get all questions
 * @returns {Promise<Array>} List of all questions
 */
export const getAllQuestions = async () => {
  const response = await api.get('/questions/list');
  return response.data;
};

/**
 * Get question details by ID
 * @param {string} questionId - ID of the question
 * @returns {Promise<Object>} Question details
 */
export const getQuestionDetails = async (questionId) => {
  const response = await api.get(`/questions/details/${questionId}`);
  return response.data;
};

/**
 * Filter questions by category, subcategory, subject, or status
 * @param {Object} filters - Filter object {category, subCategory, subject, status}
 * @returns {Promise<Array>} Filtered questions
 */
export const filterQuestions = async (filters) => {
  const params = new URLSearchParams();
  if (filters.category) params.append('category', filters.category);
  if (filters.subCategory) params.append('subCategory', filters.subCategory);
  if (filters.subject) params.append('subject', filters.subject);
  if (filters.status) params.append('status', filters.status);
  
  const response = await api.get(`/questions/filter?${params.toString()}`);
  return response.data;
};

/**
 * Create a new question (manual or with file upload)
 * @param {FormData} questionData - Question data as FormData (supports file upload)
 * @returns {Promise<Object>} Created question(s)
 */
export const createQuestion = async (questionData) => {
  const response = await api.post('/questions/create', questionData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

/**
 * Bulk upload questions via Excel/CSV file
 * @param {FormData} formData - FormData containing the file and metadata
 * @returns {Promise<Object>} Upload result with count
 */
export const bulkUploadQuestions = async (formData) => {
  const response = await api.post('/questions/bulk-upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

/**
 * Update an existing question
 * @param {string} questionId - ID of the question to update
 * @param {FormData|Object} questionData - Updated question data
 * @returns {Promise<Object>} Updated question
 */
export const updateQuestion = async (questionId, questionData) => {
  const isFormData = questionData instanceof FormData;
  const response = await api.put(`/questions/update/${questionId}`, questionData, {
    headers: isFormData ? {
      'Content-Type': 'multipart/form-data',
    } : {
      'Content-Type': 'application/json',
    },
  });
  return response.data;
};

/**
 * Delete a question
 * @param {string} questionId - ID of the question to delete
 * @returns {Promise<Object>} Success message
 */
export const deleteQuestion = async (questionId) => {
  const response = await api.delete(`/questions/delete/${questionId}`);
  return response.data;
};

/**
 * Approve a question (Admin/Super Admin only)
 * @param {string} questionId - ID of the question to approve
 * @returns {Promise<Object>} Updated question
 */
export const approveQuestion = async (questionId) => {
  const response = await api.put(`/questions/approve/${questionId}`);
  return response.data;
};

/**
 * Reject a question (Admin/Super Admin only)
 * @param {string} questionId - ID of the question to reject
 * @returns {Promise<Object>} Updated question
 */
export const rejectQuestion = async (questionId) => {
  const response = await api.put(`/questions/reject/${questionId}`);
  return response.data;
};

/**
 * Get questions created by the logged-in teacher
 * @returns {Promise<Array>} List of teacher's questions
 */
export const getQuestionsByTeacher = async () => {
  const response = await api.get('/questions/by-teacher');
  return response.data;
};

/**
 * Get question statistics (total, approved, pending)
 * @returns {Promise<Object>} Statistics object
 */
export const getQuestionStats = async () => {
  const response = await api.get('/questions/stats');
  return response.data;
};

/**
 * Get questions for student based on their allowed categories and subjects
 * @returns {Promise<Array>} List of questions for student
 */
export const getQuestionsForStudent = async () => {
  const response = await api.get('/questions/for-student');
  return response.data;
};

export default {
  getAllQuestions,
  getQuestionDetails,
  filterQuestions,
  createQuestion,
  bulkUploadQuestions,
  updateQuestion,
  deleteQuestion,
  approveQuestion,
  rejectQuestion,
  getQuestionsByTeacher,
  getQuestionStats,
  getQuestionsForStudent,
};
