import api from '@/lib/api';

/**
 * Wallet API
 * Manage wallet operations including credit transfers
 */

/**
 * Credit amount to a student's wallet
 * @param {string} userId - Student's user ID
 * @param {number} amount - Amount to credit
 * @param {string} reason - Reason for the credit
 */
export const creditWallet = async (userId, amount, reason) => {
    try {
        const response = await api.post('/wallet/credit', {
            userId,
            amount,
            reason,
        });
        return response.data;
    } catch (error) {
        console.error('Error crediting wallet:', error);
        throw error;
    }
};

/**
 * Get all students (users with role 'student')
 */
export const getAllStudents = async () => {
    try {
        console.log('🔍 [Wallet API] Fetching students...');
        const response = await api.get('/users/list');
        console.log('✅ [Wallet API] Response:', response.data);

        // Handle different response formats
        let users = [];
        if (Array.isArray(response.data)) {
            users = response.data;
        } else if (response.data.users) {
            users = response.data.users;
        } else if (response.data.data) {
            users = response.data.data;
        }

        // Filter for students only (case-insensitive)
        const students = users.filter(user => user.role?.toLowerCase() === 'student');
        console.log('🎓 [Wallet API] Found', students.length, 'students');
        return students;
    } catch (error) {
        console.error('❌ [Wallet API] Error:', error.message);
        console.error('Response:', error.response?.data);
        throw error;
    }
};

/**
 * Get wallet transactions for a user
 */
export const getWalletTransactions = async (userId) => {
    try {
        const response = await api.get(`/wallet/transactions/${userId}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching wallet transactions:', error);
        throw error;
    }
};

/**
 * Get wallet balance for a user
 */
export const getWalletBalance = async (userId) => {
    try {
        const response = await api.get(`/wallet/balance/${userId}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching wallet balance:', error);
        throw error;
    }
};

/**
 * Get all wallets (admin only)
 * Returns all users with their wallet balances
 */
export const getAllWallets = async () => {
    try {
        console.log('🔍 [Wallet API] Fetching all wallets...');
        const response = await api.get('/wallet/admin/all-wallets');
        console.log('✅ [Wallet API] All wallets response:', response.data);
        return response.data;
    } catch (error) {
        console.error('❌ [Wallet API] Error fetching all wallets:', error.message);
        console.error('Response:', error.response?.data);
        throw error;
    }
};

export default {
    creditWallet,
    getAllStudents,
    getWalletTransactions,
    getWalletBalance,
    getAllWallets,
};
