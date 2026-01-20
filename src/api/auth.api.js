import api from '@/lib/api';

// Helper function to extract error message from response
const extractErrorMessage = (error) => {
  // If error has a message property, use it
  if (error.message) {
    // Check if it's an HTML error response
    if (error.message.includes('<!DOCTYPE html>')) {
      // Try to extract the actual error from HTML
      const match = error.message.match(/MongoServerError: (.+?)<br>/);
      if (match) {
        const mongoError = match[1];
        // Check for duplicate key error
        if (mongoError.includes('E11000 duplicate key')) {
          if (mongoError.includes('email')) {
            return 'This email is already registered. Please use a different email or login.';
          }
          if (mongoError.includes('phone')) {
            return 'This phone number is already registered. Please use a different phone number.';
          }
          return 'This record already exists. Please use different details.';
        }
        return mongoError;
      }
      return 'Server error occurred. Please try again later.';
    }
    return error.message;
  }
  return 'An unexpected error occurred. Please try again.';
};

// Authentication API calls
export const authAPI = {
  // Super Admin Registration
  registerSuperAdmin: async (userData) => {
    try {
      const response = await api.post('/auth/register-super-admin', userData);
      return response.data;
    } catch (error) {
      const message = extractErrorMessage(error.response?.data || error);
      throw new Error(message);
    }
  },

  // Login
  login: async (credentials) => {
    try {
      const response = await api.post('/auth/login', credentials);
      // Store token and user info in localStorage
      if (response.data.accessToken) {
        localStorage.setItem('token', response.data.accessToken);
      }
      if (response.data.user) {
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      return response.data;
    } catch (error) {
      const message = extractErrorMessage(error.response?.data || error);
      throw new Error(message);
    }
  },

  // Register/Signup
  register: async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      return response.data;
    } catch (error) {
      const message = extractErrorMessage(error.response?.data || error);
      throw new Error(message);
    }
  },

  // Verify OTP
  verifyOTP: async (otpData) => {
    try {
      const response = await api.post('/auth/verify-otp', otpData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Resend OTP
  resendOTP: async (email) => {
    try {
      const response = await api.post('/auth/resend-otp', { email });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Forgot Password
  forgotPassword: async (email) => {
    try {
      const response = await api.post('/auth/forgot-password', { email });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Reset Password
  resetPassword: async (resetData) => {
    try {
      const response = await api.post('/auth/reset-password', resetData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get Current User Profile
  getProfile: async () => {
    try {
      const response = await api.get('/auth/profile');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Update Profile
  updateProfile: async (profileData) => {
    try {
      const response = await api.put('/auth/profile', profileData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Change Password
  changePassword: async (passwordData) => {
    try {
      const response = await api.post('/auth/change-password', passwordData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Logout
  logout: async () => {
    try {
      const response = await api.post('/auth/logout');
      // Clear local storage
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      return response.data;
    } catch (error) {
      // Even if API fails, clear local storage
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      throw error.response?.data || error;
    }
  },
};

export default authAPI;
