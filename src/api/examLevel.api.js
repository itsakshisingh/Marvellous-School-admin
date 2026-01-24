import api from '@/lib/api';

/**
 * Get all levels for a specific exam
 * @param {string} examId - ID of the exam
 * @returns {Promise<Array>} List of levels for the exam
 */
export const getLevelsByExam = async (examId) => {
  const response = await api.get(`/exam-levels/exam/${examId}`);
  return response.data;
};

/**
 * Create a new exam level
 * @param {Object} levelData - {exam, name, order, passPercentage}
 * @returns {Promise<Object>} Created level
 */
export const createLevel = async (levelData) => {
  const response = await api.post('/exam-levels/create', levelData);
  return response.data;
};

/**
 * Update an existing exam level
 * @param {string} levelId - ID of the level to update
 * @param {Object} levelData - Updated level data
 * @returns {Promise<Object>} Updated level
 */
export const updateLevel = async (levelId, levelData) => {
  const response = await api.put(`/exam-levels/update/${levelId}`, levelData);
  return response.data;
};

/**
 * Delete an exam level
 * @param {string} levelId - ID of the level to delete
 * @returns {Promise<Object>} Success message
 */
export const deleteLevel = async (levelId) => {
  const response = await api.delete(`/exam-levels/delete/${levelId}`);
  return response.data;
};

/**
 * Assign questions to a level
 * @param {Object} data - {levelId, questions: [questionIds]}
 * @returns {Promise<Object>} Updated level
 */
export const assignQuestions = async (data) => {
  const response = await api.post('/exam-levels/assign-questions', data);
  return response.data;
};

/**
 * Filter questions for assignment (by category, subCategory, subject)
 * @param {Object} filters - {category?, subCategory?, subject?}
 * @returns {Promise<Array>} Filtered questions
 */
export const filterQuestionsForLevel = async (filters = {}) => {
  // Clean empty filters
  const cleanFilters = {};
  if (filters.category) cleanFilters.category = filters.category;
  if (filters.subCategory) cleanFilters.subCategory = filters.subCategory;
  if (filters.subject) cleanFilters.subject = filters.subject;

  console.log('Fetching questions with filters:', cleanFilters);

  const response = await api.get('/exam-levels/questions/filter', {
    params: cleanFilters
  });
  
  console.log('Questions received:', response.data.length);
  return response.data;
};

/**
 * Get all questions from main questions endpoint
 * @param {Object} filters - {category?, subCategory?, subject?}
 * @returns {Promise<Array>} Filtered questions
 */
export const getQuestionsForAssignment = async (filters = {}) => {
  const cleanFilters = {};
  if (filters.category) cleanFilters.category = filters.category;
  if (filters.subCategory) cleanFilters.subCategory = filters.subCategory;
  if (filters.subject) cleanFilters.subject = filters.subject;

  const response = await api.get('/questions/filter', {
    params: cleanFilters
  });
  
  return response.data;
};
