import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ children }) {
  // Authentication temporarily disabled - direct access allowed
  // Uncomment below code to re-enable authentication
  
  /*
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // Check if user is authenticated and has admin role
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Check if user is admin or super_admin
  if (user.role !== 'super_admin' && user.role !== 'admin') {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return <Navigate to="/login" replace />;
  }
  */

  return children;
}
