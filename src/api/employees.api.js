import axios from 'axios';

const API_URL = import.meta.env.VITE_API_BASE_URL || 'https://marvellousbackend.blueheavenspa.com/api';

// Get auth token from localStorage
const getAuthToken = () => {
    return localStorage.getItem('employeeToken') || localStorage.getItem('token');
};

// Create axios instance with default config
const axiosInstance = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add token to requests
axiosInstance.interceptors.request.use((config) => {
    const token = getAuthToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const employeesAPI = {
    // Get all employees (teachers)
    getAllEmployees: async (params = {}) => {
        const response = await axiosInstance.get('/users/list', { params });
        return response.data;
    },

    // Get employee by ID
    getEmployeeById: async (id) => {
        const response = await axiosInstance.get(`/users/details/${id}`);
        return response.data;
    },

    // Create new employee
    createEmployee: async (employeeData) => {
        const response = await axiosInstance.post('/users/create-teacher', employeeData);
        return response.data;
    },

    // Update employee
    updateEmployee: async (id, employeeData) => {
        const response = await axiosInstance.put(`/users/update/${id}`, employeeData);
        return response.data;
    },

    // Update teacher profile (dedicated endpoint with all fields)
    updateTeacherProfile: async (id, teacherData) => {
        const response = await axiosInstance.put(`/users/update-teacher/${id}`, teacherData);
        return response.data;
    },

    // Delete employee
    deleteEmployee: async (id) => {
        const response = await axiosInstance.delete(`/users/delete/${id}`);
        return response.data;
    },

    // Update employee password
    updateEmployeePassword: async (id, passwordData) => {
        const response = await axiosInstance.put(`/users/change-password/${id}`, passwordData);
        return response.data;
    },

    // Get employee profile (own profile)
    getEmployeeProfile: async () => {
        const response = await axiosInstance.get('/users/profile');
        return response.data;
    },

    // Get all roles (not available in this system)
    getAllRoles: async () => {
        // Return empty array as this system doesn't have roles
        return { data: [] };
    },
};
