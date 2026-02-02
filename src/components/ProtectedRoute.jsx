import { Navigate } from 'react-router-dom';
import { hasPermission, canAccessRoute } from '@/config/permissions';

/**
 * ProtectedRoute - Guards routes based on authentication and permissions
 * @param {ReactNode} children - Child components to render if authorized
 * @param {string} requiredPermission - Optional specific permission required
 * @param {string} routePath - Optional route path to check access
 */
export default function ProtectedRoute({ children, requiredPermission, routePath }) {
  // Check if user is authenticated
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');

  if (!token || !userStr) {
    // Not authenticated - redirect to login
    return <Navigate to="/login" replace />;
  }

  try {
    const user = JSON.parse(userStr);
    const userRole = user.role;

    // Check if user has a valid role for admin panel
    if (!userRole || !['super_admin', 'admin', 'teacher'].includes(userRole)) {
      // Invalid role for admin panel
      console.warn('Unauthorized role attempting to access admin panel:', userRole);
      return <Navigate to="/login" replace />;
    }

    // If specific permission is required, check it
    if (requiredPermission && !hasPermission(userRole, requiredPermission)) {
      console.warn(`User ${userRole} lacks permission: ${requiredPermission}`);
      // Redirect to dashboard if user lacks permission
      return <Navigate to="/admin/dashboard" replace />;
    }

    // If specific route path is provided, check if user can access it
    if (routePath && !canAccessRoute(userRole, routePath)) {
      console.warn(`User ${userRole} cannot access route: ${routePath}`);
      return <Navigate to="/admin/dashboard" replace />;
    }

    // User is authenticated and authorized
    return children;

  } catch (error) {
    // Error parsing user data - clear storage and redirect
    console.error('Error parsing user data:', error);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
    return <Navigate to="/login" replace />;
  }
}
