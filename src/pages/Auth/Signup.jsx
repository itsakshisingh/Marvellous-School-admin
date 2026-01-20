import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BookMarked, Mail, Lock, User, Eye, EyeOff, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { authAPI } from '@/api/auth.api';
import './Login.css';

export default function Signup() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const data = await authAPI.register({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        role: 'super_admin', // Super admin registration
      });

      console.log('Signup response:', data); // Debug log
      
      // Backend returns message on success, need to login after signup
      if (data && data.message) {
        // Registration successful, redirect to login
        setError('Registration successful! Please login with your credentials.');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } else if (data && (data.token || data.accessToken)) {
        // If backend returns token, store it
        const token = data.token || data.accessToken;
        localStorage.setItem('token', token);
        
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
        }
        
        navigate('/admin/dashboard');
      } else {
        setError('Invalid response from server. Please try again.');
      }
    } catch (err) {
      console.error('Signup error:', err); // Debug log
      const errorMessage = err.message || 'Registration failed. Please try again.';
      setError(errorMessage);
      
      // If it's a duplicate email error, suggest login
      if (errorMessage.includes('already registered')) {
        setError(errorMessage + ' Click here to login.');
      }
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
            <CardTitle className="auth-title">Create Admin Account</CardTitle>
            <p className="auth-subtitle">Fill in the details to create your super admin account.</p>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="auth-form">
              {error && (
                <div className="error-message">
                  {error}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Full Name</label>
                <Input
                  type="text"
                  name="name"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  autoComplete="name"
                />
              </div>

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
                <label className="form-label">Phone Number</label>
                <Input
                  type="tel"
                  name="phone"
                  placeholder="Enter your phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  autoComplete="tel"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <div className="input-wrapper">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Create a strong password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="pr-12"
                    autoComplete="new-password"
                    minLength={6}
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

              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <div className="input-wrapper">
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    placeholder="Re-enter your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    className="pr-12"
                    autoComplete="new-password"
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="password-toggle"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="checkbox-label">
                  <input type="checkbox" className="checkbox" required />
                  <span className="text-sm text-gray-600">
                    I agree to the <Link to="/terms" className="link">Terms & Conditions</Link>
                  </span>
                </label>
              </div>

              <Button
                type="submit"
                className="btn-submit"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 rounded-full border-white/30 border-t-white animate-spin"></div>
                    Creating Account...
                  </span>
                ) : (
                  'Create Super Admin Account'
                )}
              </Button>

              <div className="auth-footer">
                <span>Already have an account?</span>{' '}
                <Link to="/login" className="link-primary">
                  Login Here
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
