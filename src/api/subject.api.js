import api from '@/lib/api';

/**
 * Get all subjects (for super admin panel)
 * @returns {Promise<Array>} List of all subjects with category and subcategory populated
 */
export const getAllSubjects = async () => {
  const response = await api.get('/subjects/all');
  return response.data;
};

/**
 * Get subjects by category and subcategory
 * @param {string} categoryId - ID of the category
 * @param {string} subCategoryId - ID of the subcategory
 * @returns {Promise<Array>} List of subjects
 */
export const getSubjectsByCategoryAndSub = async (categoryId, subCategoryId) => {
  const response = await api.get(`/subjects/by-category-sub/${categoryId}/${subCategoryId}`);
  return response.data;
};

/**
 * Create a new subject
 * @param {Object} subjectData - Subject data {name, category, subCategory}
 * @returns {Promise<Object>} Created subject
 */
export const createSubject = async (subjectData) => {
  const response = await api.post('/subjects/create', subjectData);
  return response.data;
};

/**
 * Update an existing subject
 * @param {string} subjectId - ID of the subject to update
 * @param {Object} subjectData - Updated subject data
 * @returns {Promise<Object>} Updated subject
 */
export const updateSubject = async (subjectId, subjectData) => {
  const response = await api.put(`/subjects/update/${subjectId}`, subjectData);
  return response.data;
};

/**
 * Delete a subject
 * @param {string} subjectId - ID of the subject to delete
 * @returns {Promise<Object>} Success message
 */
export const deleteSubject = async (subjectId) => {
  const response = await api.delete(`/subjects/delete/${subjectId}`);
  return response.data;
};

export default {
  getAllSubjects,
  getSubjectsByCategoryAndSub,
  createSubject,
  updateSubject,
  deleteSubject,
};
