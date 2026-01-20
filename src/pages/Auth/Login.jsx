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
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await authAPI.login(formData);
      
      console.log('Login response:', data); // Debug log
      
      // Backend returns accessToken and refreshToken
      // Need to decode token to get user info or call profile API
      if (!data || (!data.token && !data.accessToken)) {
        setError('Invalid response from server. Please try again.');
        return;
      }
      
      // Store token (handle both formats)
      const token = data.token || data.accessToken;
      localStorage.setItem('token', token);
      
      // If user object exists, store it
      if (data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
        
        // Check role
        const userRole = data.user?.role;
        if (userRole === 'super_admin' || userRole === 'admin') {
          navigate('/admin/dashboard');
        } else {
          setError('Access denied. Only admins can access this portal.');
        }
      } else {
        // If no user object, just navigate to dashboard
        // (role check will be done on protected routes)
        navigate('/admin/dashboard');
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
            <CardTitle className="auth-title">Super Admin Login</CardTitle>
            <p className="auth-subtitle">Welcome back! Please login to your account.</p>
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
                  'Login to Dashboard'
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
