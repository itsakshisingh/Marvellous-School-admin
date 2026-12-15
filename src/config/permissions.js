// Role-Based Access Control (RBAC) Permission Configuration

/**
 * Permission definitions based on backend API role restrictions
 * Each permission maps to roles that are allowed to perform that action
 */
export const PERMISSIONS = {
    // ============ User Management ============
    VIEW_USERS: ['super_admin', 'admin', 'teacher'],
    CREATE_USER: ['super_admin', 'admin'],
    CREATE_ADMIN: ['super_admin'], // Only super admin can create admin users
    CREATE_TEACHER: ['super_admin', 'admin'],
    EDIT_USER: ['super_admin', 'admin'],
    BLOCK_USER: ['super_admin', 'admin'],
    DELETE_USER: ['super_admin', 'admin', 'teacher'],
    CHANGE_ROLE: ['super_admin'], // Only super admin can change user roles
    RESET_PASSWORD: ['super_admin', 'admin'],
    VIEW_EDIT_REQUESTS: ['super_admin'], // Profile edit requests
    APPROVE_EDIT_REQUESTS: ['super_admin', 'admin'],
    MANAGE_ROLES_PERMISSIONS: ['super_admin'], // Only Super Admin can manage roles & permissions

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
    VIEW_EXAMS: ['super_admin', 'admin', 'teacher'],
    CREATE_EXAMS: ['super_admin', 'admin', 'teacher'],
    EDIT_EXAMS: ['super_admin', 'admin', 'teacher'],
    DELETE_EXAMS: ['super_admin', 'admin', 'teacher'],
    MANAGE_EXAMS: ['super_admin', 'admin', 'teacher'],
    SCHEDULE_EXAMS: ['super_admin', 'admin', 'teacher'],
    PUBLISH_EXAMS: ['super_admin', 'admin'],
    UNPUBLISH_EXAMS: ['super_admin', 'admin'],
    VIEW_EXAM_ATTEMPTS: ['super_admin', 'admin'],
    VIEW_EXAM_LEVELS: ['super_admin', 'admin', 'teacher'],
    LIVE_MONITORING: ['super_admin', 'admin'],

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
    VIEW_INVOICES_PURCHASES: ['super_admin', 'admin'],
    VIEW_REPORTS: ['super_admin', 'admin'],

    // ============ Communication ============
    MANAGE_ANNOUNCEMENTS: ['super_admin', 'admin', 'teacher'],
    MANAGE_MESSAGES: ['super_admin', 'admin'],
    MANAGE_EMAIL: ['super_admin', 'admin'],
    MANAGE_SMS: ['super_admin', 'admin'],
    MANAGE_WHATSAPP: ['super_admin', 'admin'],
    MANAGE_FEEDBACK: ['super_admin', 'admin'],
    MANAGE_NOTIFICATIONS: ['super_admin', 'admin'],
    MANAGE_QUERIES: ['super_admin', 'admin'],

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

    // ============ Learning Resources ============
    MANAGE_LEARNING_RESOURCES: ['super_admin', 'admin', 'teacher'],
};

/**
 * Check if a user role has a specific permission
 * @param {string} userRole - The role of the user (super_admin, admin, teacher, etc.)
 * @param {string} permission - The permission to check (e.g., 'CREATE_ADMIN')
 * @returns {boolean} - True if user has permission, false otherwise
 */
export const hasPermission = (userRole, permission) => {
    if (!userRole || !permission) return false;
    if (userRole === 'super_admin') return true; // Super Admin always has full access

    // Strict check for Super Admin exclusive features
    if (permission === 'MANAGE_ROLES_PERMISSIONS') {
        return userRole === 'super_admin';
    }

    // Check dynamic permission overrides stored in localStorage (synced with database)
    try {
        const cachedDynamic = localStorage.getItem('rolePermissionsData');
        if (cachedDynamic) {
            const dynamicPerms = JSON.parse(cachedDynamic);
            const roleDoc = Array.isArray(dynamicPerms) ? dynamicPerms.find(d => d.role === userRole) : null;
            if (roleDoc?.permissions) {
                const p = roleDoc.permissions;
                // Communication mappings
                if (permission === 'MANAGE_ANNOUNCEMENTS') return p.communication?.manageAnnouncements !== false;
                if (permission === 'MANAGE_NOTIFICATIONS') return p.communication?.manageNotifications !== false;
                if (permission === 'MANAGE_MESSAGES') return p.communication?.manageMessages !== false;
                if (permission === 'MANAGE_EMAIL') return p.communication?.manageEmail !== false;
                if (permission === 'MANAGE_SMS') return p.communication?.manageSMS !== false;
                if (permission === 'MANAGE_WHATSAPP') return p.communication?.manageWhatsApp !== false;
                if (permission === 'MANAGE_FEEDBACK') return p.communication?.manageFeedback !== false;
                if (permission === 'MANAGE_QUERIES') return p.communication?.manageQueries !== false;

                // User Management mappings
                if (permission === 'VIEW_USERS') return p.userManagement?.viewUsers !== false;
                if (permission === 'CREATE_USER' || permission === 'CREATE_TEACHER') return p.userManagement?.createUsers !== false;
                if (permission === 'EDIT_USER') return p.userManagement?.editUsers !== false;
                if (permission === 'BLOCK_USER') return p.userManagement?.blockUsers !== false;
                if (permission === 'DELETE_USER') return p.userManagement?.deleteUsers !== false;
                if (permission === 'CHANGE_ROLE') return p.userManagement?.manageRoles !== false;
                if (permission === 'RESET_PASSWORD') return p.userManagement?.resetPasswords !== false;
                if (permission === 'VIEW_EDIT_REQUESTS' || permission === 'APPROVE_EDIT_REQUESTS') return p.userManagement?.approveEditRequests !== false;

                // Exam Management mappings (8 Toggles)
                if (permission === 'VIEW_EXAMS') return p.examManagement?.viewExams !== false;
                if (permission === 'CREATE_EXAMS' || permission === 'EDIT_EXAMS' || permission === 'SCHEDULE_EXAMS') return p.examManagement?.createExams !== false;
                if (permission === 'PUBLISH_EXAMS' || permission === 'UNPUBLISH_EXAMS') return p.examManagement?.publishExams !== false;
                if (permission === 'DELETE_EXAMS') return p.examManagement?.deleteExams !== false;
                if (permission === 'MANAGE_EXAMS') return p.examManagement?.viewExams !== false || p.examManagement?.createExams !== false;
                if (permission === 'MANAGE_QUESTIONS' || permission === 'BULK_UPLOAD_QUESTIONS' || permission === 'APPROVE_QUESTIONS') return p.examManagement?.manageQuestions !== false;
                if (permission === 'MANAGE_CATEGORIES' || permission === 'MANAGE_SUBCATEGORIES' || permission === 'MANAGE_SUBJECTS') return p.examManagement?.manageCategories !== false;
                if (permission === 'VIEW_EXAM_LEVELS') return p.examManagement?.manageLevels !== false;
                if (permission === 'LIVE_MONITORING' || permission === 'VIEW_PROCTOR') return p.examManagement?.liveMonitoring !== false;
                if (permission === 'VIEW_EXAM_ATTEMPTS') return p.examManagement?.viewExams !== false;

                // Results mappings (5 Toggles)
                if (permission === 'VIEW_RESULTS') return p.resultsAndEvaluation?.viewResults !== false;
                if (permission === 'EVALUATE_RESULTS') return p.resultsAndEvaluation?.evaluateCopies !== false;
                if (permission === 'PUBLISH_RESULTS') return p.resultsAndEvaluation?.publishResults !== false;
                if (permission === 'VIEW_ANSWER_KEYS') return p.resultsAndEvaluation?.viewAnswerKeys !== false;
                if (permission === 'MANAGE_CERTIFICATES') return p.resultsAndEvaluation?.generateCertificates !== false;

                // Financial mappings (5 Toggles)
                if (permission === 'VIEW_WALLET') return p.financeAndReports?.viewWallet !== false;
                if (permission === 'CREDIT_WALLET') return p.financeAndReports?.creditDebitWallet !== false;
                if (permission === 'VIEW_INVOICES_PURCHASES') return p.financeAndReports?.viewInvoicesPurchases !== false;
                if (permission === 'VIEW_ANALYTICS' || permission === 'VIEW_REPORTS') return p.financeAndReports?.viewAnalyticsReports !== false;
                if (permission === 'MANAGE_ENROLLMENT_PLANS') return p.financeAndReports?.manageEnrollmentPlans !== false;
            }
        }
    } catch (e) {
        console.error('Error checking dynamic permissions:', e);
    }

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
    if (hasPermission(userRole, 'VIEW_EXAMS')) {
        routes.push('/admin/exams');
    }
    if (hasPermission(userRole, 'VIEW_EXAM_LEVELS')) {
        routes.push('/admin/exam-levels');
    }
    if (hasPermission(userRole, 'VIEW_EXAM_ATTEMPTS')) {
        routes.push('/admin/exam-attempts');
    }
    if (hasPermission(userRole, 'VIEW_INVOICES_PURCHASES')) {
        routes.push('/admin/exam-purchases');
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
    if (hasPermission(userRole, 'MANAGE_ANNOUNCEMENTS')) {
        routes.push('/admin/announcements');
    }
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
    if (hasPermission(userRole, 'VIEW_ANALYTICS') || hasPermission(userRole, 'VIEW_REPORTS')) {
        routes.push('/admin/analytics', '/admin/reports', '/admin/activity-logs');
    }
    if (hasPermission(userRole, 'MANAGE_ROLES_PERMISSIONS')) {
        routes.push('/admin/roles-permissions');
    }
    if (hasPermission(userRole, 'VIEW_BOOKMARKS')) {
        routes.push('/admin/bookmarks');
    }
    if (hasPermission(userRole, 'VIEW_PROCTOR') || hasPermission(userRole, 'LIVE_MONITORING')) {
        routes.push('/admin/proctor', '/admin/live-monitoring');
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
