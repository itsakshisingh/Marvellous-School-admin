import api from '@/lib/api';

/**
 * Get all question papers
 * @returns {Promise<Array>} List of all question papers
 */
export const getAllQuestionPapers = async () => {
  const response = await api.get('/question-papers/list');
  return response.data;
};

/**
 * Get question paper details by ID
 * @param {string} paperId - ID of the question paper
 * @returns {Promise<Object>} Question paper details with questions populated
 */
export const getQuestionPaperDetails = async (paperId) => {
  const response = await api.get(`/question-papers/details/${paperId}`);
  return response.data;
};

/**
 * Create a new question paper
 * @param {Object} paperData - Paper data {name, description, difficulty, category, subCategory}
 * @returns {Promise<Object>} Created question paper
 */
export const createQuestionPaper = async (paperData) => {
  const response = await api.post('/question-papers/create', paperData);
  return response.data;
};

/**
 * Update an existing question paper
 * @param {string} paperId - ID of the question paper to update
 * @param {Object} paperData - Updated paper data
 * @returns {Promise<Object>} Updated question paper
 */
export const updateQuestionPaper = async (paperId, paperData) => {
  const response = await api.put(`/question-papers/update/${paperId}`, paperData);
  return response.data;
};

/**
 * Delete a question paper
 * @param {string} paperId - ID of the question paper to delete
 * @returns {Promise<Object>} Success message
 */
export const deleteQuestionPaper = async (paperId) => {
  const response = await api.delete(`/question-papers/delete/${paperId}`);
  return response.data;
};

/**
 * Assign questions to a question paper
 * @param {string} paperId - ID of the question paper
 * @param {Array<string>} questionIds - Array of question IDs to assign
 * @returns {Promise<Object>} Updated question paper
 */
export const assignQuestionsToP = async (paperId, questionIds) => {
  const response = await api.post('/question-papers/assign-questions', {
    paperId,
    questions: questionIds,
  });
  return response.data;
};

export default {
  getAllQuestionPapers,
  getQuestionPaperDetails,
  createQuestionPaper,
  updateQuestionPaper,
  deleteQuestionPaper,
  assignQuestionsToP,
};
