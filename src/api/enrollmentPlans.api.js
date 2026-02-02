import api from '@/lib/api';

/**
 * Enrollment Plans API
 * Manages enrollment/subscription plans for students
 */

/**
 * Get all enrollment plans
 */
export const getAllEnrollmentPlans = async () => {
    try {
        const response = await api.get('/enrollment-plans');
        return response.data;
    } catch (error) {
        console.error('Error fetching enrollment plans:', error);
        throw error;
    }
};

/**
 * Get single enrollment plan by ID
 */
export const getEnrollmentPlanById = async (id) => {
    try {
        const response = await api.get(`/enrollment-plans/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching enrollment plan:', error);
        throw error;
    }
};

/**
 * Create new enrollment plan
 */
export const createEnrollmentPlan = async (planData) => {
    try {
        const response = await api.post('/enrollment-plans', planData);
        return response.data;
    } catch (error) {
        console.error('Error creating enrollment plan:', error);
        throw error;
    }
};

/**
 * Update enrollment plan
 */
export const updateEnrollmentPlan = async (id, planData) => {
    try {
        const response = await api.put(`/enrollment-plans/${id}`, planData);
        return response.data;
    } catch (error) {
        console.error('Error updating enrollment plan:', error);
        throw error;
    }
};

/**
 * Delete enrollment plan
 */
export const deleteEnrollmentPlan = async (id) => {
    try {
        const response = await api.delete(`/enrollment-plans/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error deleting enrollment plan:', error);
        throw error;
    }
};

export default {
    getAllEnrollmentPlans,
    getEnrollmentPlanById,
    createEnrollmentPlan,
    updateEnrollmentPlan,
    deleteEnrollmentPlan,
};
