// Role-Based Access Control (RBAC) Permission Configuration

/**
 * Permission definitions based on backend API role restrictions
 * Each permission maps to roles that are allowed to perform that action
 */
export const PERMISSIONS = {
    // ============ User Management ============
    VIEW_USERS: ['super_admin', 'admin', 'teacher'],
    CREATE_ADMIN: ['super_admin'], // Only super admin can create admin users
    CREATE_TEACHER: ['super_admin', 'admin'],
    DELETE_USER: ['super_admin', 'admin', 'teacher'],
    CHANGE_ROLE: ['super_admin'], // Only super admin can change user roles
    VIEW_EDIT_REQUESTS: ['super_admin'], // Profile edit requests

    // ============ Parents & Students ============
    VIEW_PARENTS: ['super_admin', 'admin'],
    MANAGE_PARENTS: ['super_admin', 'admin'],
    VIEW_STUDENTS: ['super_admin', 'admin'],
    MANAGE_STUDENTS: ['super_admin', 'admin'],
    VIEW_STUDENT_PREFERENCES: ['super_admin', 'admin'],

    // ============ Content Management ============
    MANAGE_CATEGORIES: ['super_admin', 'admin', 'teacher'],
    MANAGE_SUBCATEGORIES: ['super_admin', 'admin', 'teacher'],
    MANAGE_SUBJECTS: ['super_admin', 'admin', 'teacher'],
    MANAGE_QUESTIONS: ['super_admin', 'admin', 'teacher'],
    BULK_UPLOAD_QUESTIONS: ['super_admin', 'admin', 'teacher'],
    APPROVE_QUESTIONS: ['super_admin', 'admin'],

    // ============ Exam Management ============
    MANAGE_EXAMS: ['super_admin', 'admin', 'teacher'],
    SCHEDULE_EXAMS: ['super_admin', 'admin', 'teacher'],
    PUBLISH_EXAMS: ['super_admin', 'admin'],
    UNPUBLISH_EXAMS: ['super_admin', 'admin'],
    VIEW_EXAM_ATTEMPTS: ['super_admin', 'admin'],
    VIEW_EXAM_LEVELS: ['super_admin', 'admin', 'teacher'],

    // ============ Results & Rewards ============
    VIEW_RESULTS: ['super_admin', 'admin'],
    EVALUATE_RESULTS: ['super_admin', 'admin'],
    PUBLISH_RESULTS: ['super_admin', 'admin'],
    VIEW_ANSWER_KEYS: ['super_admin', 'admin', 'teacher'],
    CONFIGURE_REWARDS: ['super_admin', 'admin', 'teacher'],
    ANNOUNCE_WINNERS: ['super_admin'], // Only super admin can announce winners

    // ============ Wallet Management ============
    VIEW_WALLET: ['super_admin', 'admin'],
    CREDIT_WALLET: ['super_admin', 'admin'],
    APPROVE_WITHDRAWALS: ['super_admin', 'admin'],

    // ============ Communication ============
    MANAGE_MESSAGES: ['super_admin', 'admin'],
    MANAGE_FEEDBACK: ['super_admin', 'admin'],
    MANAGE_NOTIFICATIONS: ['super_admin', 'admin'],

    // ============ Analytics & Settings ============
    VIEW_ANALYTICS: ['super_admin', 'admin'],
    VIEW_DASHBOARD: ['super_admin', 'admin', 'teacher'],
    MANAGE_SETTINGS: ['super_admin'],
    VIEW_BOOKMARKS: ['super_admin', 'admin'],
    VIEW_PROCTOR: ['super_admin', 'admin'],
    CALCULATOR_SETTINGS: ['super_admin', 'admin'],

    // ============ Enrollment Plans ============
    MANAGE_ENROLLMENT_PLANS: ['super_admin', 'admin'],

    // ============ Certificates ============
    MANAGE_CERTIFICATES: ['super_admin', 'admin'],
};

/**
 * Check if a user role has a specific permission
 * @param {string} userRole - The role of the user (super_admin, admin, teacher, etc.)
 * @param {string} permission - The permission to check (e.g., 'CREATE_ADMIN')
 * @returns {boolean} - True if user has permission, false otherwise
 */
export const hasPermission = (userRole, permission) => {
    if (!userRole || !permission) return false;
    return PERMISSIONS[permission]?.includes(userRole) || false;
};

/**
 * Get allowed routes for a specific role
 * Returns array of route paths that user can access
 */
export const getAllowedRoutes = (userRole) => {
    const routes = [];

    // Dashboard - all authenticated admin roles can access
    if (hasPermission(userRole, 'VIEW_DASHBOARD')) {
        routes.push('/admin/dashboard');
    }

    // User Management
    if (hasPermission(userRole, 'VIEW_USERS')) {
        routes.push('/admin/users');
    }
    if (hasPermission(userRole, 'VIEW_PARENTS')) {
        routes.push('/admin/parents');
    }
    if (hasPermission(userRole, 'VIEW_STUDENTS')) {
        routes.push('/admin/students');
    }
    if (hasPermission(userRole, 'VIEW_STUDENT_PREFERENCES')) {
        routes.push('/admin/student-preferences');
    }
    if (hasPermission(userRole, 'VIEW_EDIT_REQUESTS')) {
        routes.push('/admin/edit-requests');
    }

    // Content Management
    if (hasPermission(userRole, 'MANAGE_CATEGORIES')) {
        routes.push('/admin/categories');
    }
    if (hasPermission(userRole, 'MANAGE_SUBCATEGORIES')) {
        routes.push('/admin/subcategories');
    }
    if (hasPermission(userRole, 'MANAGE_SUBJECTS')) {
        routes.push('/admin/subjects');
    }
    if (hasPermission(userRole, 'MANAGE_QUESTIONS')) {
        routes.push('/admin/questions');
    }

    // Exam Management
    if (hasPermission(userRole, 'MANAGE_EXAMS')) {
        routes.push('/admin/exams', '/admin/exam-levels');
    }
    if (hasPermission(userRole, 'VIEW_EXAM_ATTEMPTS')) {
        routes.push('/admin/exam-attempts', '/admin/exam-purchases');
    }
    if (hasPermission(userRole, 'VIEW_ANSWER_KEYS')) {
        routes.push('/admin/answer-keys');
    }

    // Results & Rewards
    if (hasPermission(userRole, 'VIEW_RESULTS')) {
        routes.push('/admin/results');
    }
    if (hasPermission(userRole, 'CONFIGURE_REWARDS')) {
        routes.push('/admin/rewards');
    }

    // Wallet
    if (hasPermission(userRole, 'VIEW_WALLET')) {
        routes.push('/admin/wallet');
    }
    if (hasPermission(userRole, 'CREDIT_WALLET')) {
        routes.push('/admin/wallet-credit');
    }

    // Communication
    if (hasPermission(userRole, 'MANAGE_MESSAGES')) {
        routes.push('/admin/messages');
    }
    if (hasPermission(userRole, 'MANAGE_FEEDBACK')) {
        routes.push('/admin/feedback');
    }
    if (hasPermission(userRole, 'MANAGE_NOTIFICATIONS')) {
        routes.push('/admin/notifications');
    }

    // Analytics & Settings
    if (hasPermission(userRole, 'VIEW_ANALYTICS')) {
        routes.push('/admin/analytics');
    }
    if (hasPermission(userRole, 'VIEW_BOOKMARKS')) {
        routes.push('/admin/bookmarks');
    }
    if (hasPermission(userRole, 'VIEW_PROCTOR')) {
        routes.push('/admin/proctor');
    }
    if (hasPermission(userRole, 'CALCULATOR_SETTINGS')) {
        routes.push('/admin/calculator-settings');
    }
    if (hasPermission(userRole, 'MANAGE_SETTINGS')) {
        routes.push('/admin/settings');
    }

    // Enrollment Plans
    if (hasPermission(userRole, 'MANAGE_ENROLLMENT_PLANS')) {
        routes.push('/admin/enrollment-plans');
    }

    // Certificates
    if (hasPermission(userRole, 'MANAGE_CERTIFICATES')) {
        routes.push('/admin/certificates');
    }

    return routes;
};

/**
 * Check if user can access a specific route
 * @param {string} userRole - User's role
 * @param {string} path - Route path to check
 * @returns {boolean} - True if user can access the route
 */
export const canAccessRoute = (userRole, path) => {
    const allowedRoutes = getAllowedRoutes(userRole);
    return allowedRoutes.includes(path);
};

export default {
    PERMISSIONS,
    hasPermission,
    getAllowedRoutes,
    canAccessRoute,
};
