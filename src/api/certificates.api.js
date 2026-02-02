import api from '@/lib/api';

/**
 * Certificates API
 * Generate certificates for students
 */

/**
 * Generate a certificate
 * @param {FormData} formData - Form data containing certificate details
 * @returns {Promise} Certificate generation response
 */
export const generateCertificate = async (formData) => {
    try {
        console.log('🎓 [Certificates API] Generating certificate...');
        const response = await api.post('/certificates/generate', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        console.log('✅ [Certificates API] Certificate generated:', response.data);
        return response.data;
    } catch (error) {
        console.error('❌ [Certificates API] Error:', error.message);
        console.error('Response:', error.response?.data);
        throw error;
    }
};

/**
 * Get all certificates
 */
export const getAllCertificates = async () => {
    try {
        const response = await api.get('/certificates');
        return response.data;
    } catch (error) {
        console.error('Error fetching certificates:', error);
        throw error;
    }
};

/**
 * Get certificate by ID
 */
export const getCertificateById = async (id) => {
    try {
        const response = await api.get(`/certificates/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching certificate:', error);
        throw error;
    }
};

export default {
    generateCertificate,
    getAllCertificates,
    getCertificateById,
};
