import api from '@/lib/api';

/**
 * Exams API
 */

/**
 * Get all exams
 */
export const getAllExams = async () => {
    try {
        const response = await api.get('/exams');
        return response.data;
    } catch (error) {
        console.error('Error fetching exams:', error);
        throw error;
    }
};

/**
 * Get exam attempts by exam ID
 */
export const getExamAttemptsByExam = async (examId) => {
    try {
        const response = await api.get(`/exam-attempts/exam/${examId}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching exam attempts:', error);
        throw error;
    }
};

export default {
    getAllExams,
    getExamAttemptsByExam,
};
