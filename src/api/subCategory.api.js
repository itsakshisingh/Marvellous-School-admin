import api from '@/lib/api';

/**
 * Get all subcategories
 * @returns {Promise<Array>} List of all active subcategories
 */
export const getAllSubCategories = async () => {
  const response = await api.get('/sub-categories/');
  return response.data;
};

/**
 * Get subcategories by category ID
 * @param {string} categoryId - ID of the parent category
 * @returns {Promise<Array>} List of subcategories under the specified category
 */
export const getSubCategoriesByCategory = async (categoryId) => {
  const response = await api.get(`/sub-categories/by-category/${categoryId}`);
  return response.data;
};

/**
 * Create a new subcategory
 * @param {Object} subCategoryData - Subcategory data {category, name, type, startAge, endAge, batchValue}
 * @returns {Promise<Object>} Created subcategory
 */
export const createSubCategory = async (subCategoryData) => {
  const response = await api.post('/sub-categories/create', subCategoryData);
  return response.data;
};

/**
 * Update an existing subcategory
 * @param {string} subCategoryId - ID of the subcategory to update
 * @param {Object} subCategoryData - Updated subcategory data
 * @returns {Promise<Object>} Updated subcategory
 */
export const updateSubCategory = async (subCategoryId, subCategoryData) => {
  const response = await api.put(`/sub-categories/update/${subCategoryId}`, subCategoryData);
  return response.data;
};

/**
 * Delete a subcategory
 * @param {string} subCategoryId - ID of the subcategory to delete
 * @returns {Promise<Object>} Success message
 */
export const deleteSubCategory = async (subCategoryId) => {
  const response = await api.delete(`/sub-categories/delete/${subCategoryId}`);
  return response.data;
};

/**
 * Search subcategories by name
 * @param {string} query - Search query
 * @returns {Promise<Array>} Filtered list of subcategories
 */
export const searchSubCategories = async (query) => {
  const subCategories = await getAllSubCategories();
  return subCategories.filter(sub => 
    sub.name.toLowerCase().includes(query.toLowerCase())
  );
};

export default {
  getAllSubCategories,
  getSubCategoriesByCategory,
  createSubCategory,
  updateSubCategory,
  deleteSubCategory,
  searchSubCategories,
};
