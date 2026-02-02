import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BookMarked, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { authAPI } from '@/api/auth.api';
import './Login.css';

export default function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedRole, setSelectedRole] = useState('super_admin'); // Role selector for UI display
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await authAPI.login(formData);

      console.log('Login response:', data); // Debug log

      // Check if we have valid response data
      if (data && (data.token || data.accessToken) && data.user) {
        // Store token (handle both formats)
        const token = data.token || data.accessToken;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(data.user)); // Store user object

        // Store user information and role for role-based access control
        const userRole = data.user.role;

        // Store role separately for quick access
        localStorage.setItem('userRole', userRole);

        // Role-based redirection
        if (userRole === 'super_admin' || userRole === 'admin') {
          // Both super_admin and admin can access admin panel
          console.log(`${userRole} logged in successfully`);
          navigate('/admin/dashboard');
        } else if (userRole === 'teacher') {
          // Teachers can also access admin panel (based on backend permissions)
          console.log('Teacher logged in successfully');
          navigate('/admin/dashboard');
        } else if (userRole === 'student') {
          // Student portal not yet implemented
          setError('Student portal is not available in this interface. Please use the mobile app.');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          localStorage.removeItem('userRole');
        } else if (userRole === 'parent') {
          // Parent portal not yet implemented
          setError('Parent portal is not available yet. Please contact support.');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          localStorage.removeItem('userRole');
        } else {
          // Unknown role
          setError('Invalid user role. Please contact administrator.');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          localStorage.removeItem('userRole');
        }
      } else {
        setError('Invalid response from server. Please try again.');
      }
    } catch (err) {
      console.error('Login error:', err); // Debug log
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <div className="auth-container">
      <div className="auth-background">
        <div className="auth-gradient"></div>
      </div>

      <div className="auth-content">
        <Card className="auth-card">
          <CardHeader className="auth-header">
            <div className="auth-logo">
              <div className="logo-icon-large">
                <BookMarked className="w-8 h-8" />
              </div>
              <h1 className="auth-brand">Tabor Study</h1>
            </div>

            {/* Role Selection Tabs */}
            <div className="role-tabs" style={{
              display: 'flex',
              gap: '8px',
              marginBottom: '16px',
              padding: '4px',
              backgroundColor: '#f3f4f6',
              borderRadius: '8px'
            }}>
              <button
                type="button"
                onClick={() => setSelectedRole('super_admin')}
                style={{
                  flex: 1,
                  padding: '10px 20px',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                  backgroundColor: selectedRole === 'super_admin' ? '#9333ea' : 'transparent',
                  color: selectedRole === 'super_admin' ? '#ffffff' : '#6b7280',
                }}
              >
                Super Admin
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('admin')}
                style={{
                  flex: 1,
                  padding: '10px 20px',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                  backgroundColor: selectedRole === 'admin' ? '#9333ea' : 'transparent',
                  color: selectedRole === 'admin' ? '#ffffff' : '#6b7280',
                }}
              >
                Admin
              </button>
            </div>

            <CardTitle className="auth-title">
              {selectedRole === 'super_admin' ? 'Super Admin Login' : 'Admin Login'}
            </CardTitle>
            <p className="auth-subtitle">
              {selectedRole === 'super_admin'
                ? 'Full access - manage admins, users, and all system features.'
                : 'Manage exams, students, and content. Limited system settings.'}
            </p>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="auth-form">
              {error && (
                <div className="error-message">
                  {error}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <Input
                  type="email"
                  name="email"
                  placeholder="Enter your email address"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <div className="input-wrapper">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="pr-12"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="password-toggle"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="form-options">
                <label className="checkbox-label">
                  <input type="checkbox" className="checkbox" />
                  <span>Remember me</span>
                </label>
                <Link to="/forgot-password" className="link">
                  Forgot Password?
                </Link>
              </div>

              <Button
                type="submit"
                className="btn-submit"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    Logging in...
                  </span>
                ) : (
                  `Login as ${selectedRole === 'super_admin' ? 'Super Admin' : 'Admin'}`
                )}
              </Button>

              <div className="auth-footer">
                <span>Don't have an account?</span>{' '}
                <Link to="/signup" className="link-primary">
                  Create Account
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="auth-info">
          <p className="text-sm text-gray-600">
            © 2026 Tabor Study. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
