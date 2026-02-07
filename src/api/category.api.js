import api from '@/lib/api';

/**
 * Get all categories
 * @returns {Promise<Array>} List of all categories
 */
export const getAllCategories = async () => {
  const response = await api.get('/categories/list');
  return response.data;
};

/**
 * Create a new category
 * @param {FormData|Object} categoryData - Category data {name, description, minAge, maxAge, allowedClasses, isActive, image}
 * @returns {Promise<Object>} Created category
 */
export const createCategory = async (categoryData) => {
  const isFormData = categoryData instanceof FormData;
  const response = await api.post('/categories/create', categoryData, {
    headers: isFormData ? {
      'Content-Type': 'multipart/form-data',
    } : {
      'Content-Type': 'application/json',
    },
  });
  return response.data;
};

/**
 * Update an existing category
 * @param {string} categoryId - ID of the category to update
 * @param {FormData|Object} categoryData - Updated category data
 * @returns {Promise<Object>} Updated category
 */
export const updateCategory = async (categoryId, categoryData) => {
  const isFormData = categoryData instanceof FormData;
  const response = await api.put(`/categories/update/${categoryId}`, categoryData, {
    headers: isFormData ? {
      'Content-Type': 'multipart/form-data',
    } : {
      'Content-Type': 'application/json',
    },
  });
  return response.data;
};

/**
 * Delete a category
 * @param {string} categoryId - ID of the category to delete
 * @returns {Promise<Object>} Success message
 */
export const deleteCategory = async (categoryId) => {
  const response = await api.delete(`/categories/delete/${categoryId}`);
  return response.data;
};

/**
 * Get allowed categories for a student based on age and class
 * @returns {Promise<Array>} List of allowed categories for the current student
 */
export const getAllowedCategoriesForStudent = async () => {
  const response = await api.get('/categories/allowed-for-student');
  return response.data;
};

/**
 * Get category by ID
 * @param {string} categoryId - ID of the category
 * @returns {Promise<Object>} Category details
 */
export const getCategoryById = async (categoryId) => {
  const response = await api.get(`/categories/${categoryId}`);
  return response.data;
};

/**
 * Search categories by name
 * @param {string} query - Search query
 * @returns {Promise<Array>} Filtered list of categories
 */
export const searchCategories = async (query) => {
  const categories = await getAllCategories();
  return categories.filter(cat => 
    cat.name.toLowerCase().includes(query.toLowerCase()) ||
    cat.description?.toLowerCase().includes(query.toLowerCase())
  );
};

export default {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getAllowedCategoriesForStudent,
  getCategoryById,
  searchCategories,
};
