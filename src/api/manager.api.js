import api from '@/lib/api';

/**
 * Register a new manager (admin user)
 * @param {Object} managerData - Manager registration data
 * @param {string} managerData.name - Full name
 * @param {string} managerData.email - Email address
 * @param {string} managerData.password - Password
 * @param {string} managerData.phone - Phone number
 * @param {string} managerData.dob - Date of birth (YYYY-MM-DD)
 * @returns {Promise<Object>} Created manager data
 */
export const registerManager = async (managerData) => {
    const response = await api.post('/auth/register-manager', managerData);
    return response.data;
};

/**
 * Get all managers (users with role='admin')
 * @returns {Promise<Array>} List of managers
 */
export const getAllManagers = async () => {
    const response = await api.get('/users/list');
    console.log('📊 All users from API:', response.data);

    // Filter for admin/manager roles
    const managers = response.data?.filter(user => {
        console.log(`User: ${user.name}, Role: ${user.role}`);
        return user.role === 'manager';
    }) || [];

    console.log('✅ Filtered managers:', managers);
    return managers;
};

/**
 * Update manager information
 * @param {string} id - Manager ID
 * @param {Object} data - Updated manager data
 * @returns {Promise<Object>} Updated manager
 */
export const updateManager = async (id, data) => {
    const response = await api.put(`/auth/manager/${id}`, data);
    return response.data;
};

/**
 * Delete a manager
 * @param {string} id - Manager ID
 * @returns {Promise<Object>} Deletion confirmation
 */
export const deleteManager = async (id) => {
    const response = await api.delete(`/auth/manager/${id}`);
    return response.data;
};

/**
 * Get all teachers under a specific manager
 * @param {string} managerId - Manager ID
 * @returns {Promise<Array>} List of teachers
 */
export const getManagerTeachers = async (managerId) => {
    const response = await api.get(`/admin/managers/${managerId}/teachers`);
    // Response structure: { manager, teacherCount, teachers }
    return response.data?.teachers || [];
};

export const managerAPI = {
    registerManager,
    getAllManagers,
    updateManager,
    deleteManager,
    getManagerTeachers,
};

export default managerAPI;
