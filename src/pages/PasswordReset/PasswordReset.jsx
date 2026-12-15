import { useState, useEffect } from 'react';
import { Search, Lock, Users, CheckCircle, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import * as usersAPI from '@/api/users.api';
import * as passwordResetAPI from '@/api/passwordReset.api';
import './PasswordReset.css';

export default function PasswordReset() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    let filtered = [...users];

    if (searchTerm) {
      filtered = filtered.filter(user =>
        user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (roleFilter !== 'all') {
      filtered = filtered.filter(user => user.role === roleFilter);
    }

    setFilteredUsers(filtered);
  }, [users, searchTerm, roleFilter]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await usersAPI.getAllUsers();
      setUsers(data || []);
      setFilteredUsers(data || []);
    } catch (error) {
      console.error('Failed to fetch users:', error);
      alert('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleUserSelect = (userId) => {
    setSelectedUsers(prev => {
      if (prev.includes(userId)) {
        return prev.filter(id => id !== userId);
      } else {
        return [...prev, userId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === filteredUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(filteredUsers.map(user => user._id));
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword) {
      alert('Please enter a new password');
      return;
    }

    if (newPassword !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }

    if (selectedUsers.length === 0) {
      alert('Please select at least one user');
      return;
    }

    const confirmMsg = selectedUsers.length === 1
      ? 'Are you sure you want to reset password for this user?'
      : `Are you sure you want to reset password for ${selectedUsers.length} users?`;

    if (!confirm(confirmMsg)) {
      return;
    }

    try {
      setResetting(true);

      if (selectedUsers.length === 1) {
        await passwordResetAPI.resetSinglePassword(selectedUsers[0], newPassword);
      } else {
        await passwordResetAPI.resetMultiplePasswords(selectedUsers, newPassword);
      }

      alert(`Password reset successful for ${selectedUsers.length} user(s)`);
      setNewPassword('');
      setConfirmPassword('');
      setSelectedUsers([]);
    } catch (error) {
      console.error('Failed to reset password:', error);
      alert(error.response?.data?.message || 'Failed to reset password');
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="password-reset-page">
        <div className="loading-state">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="password-reset-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Password Reset</h1>
          <p className="page-description">Reset passwords for single or multiple users</p>
        </div>
        {selectedUsers.length > 0 && (
          <div className="selected-count">
            {selectedUsers.length} user(s) selected
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users size={20} />
              Select Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Search */}
            <div className="relative mb-4">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
              />
            </div>

            {/* Role Filter */}
            <div className="filter-buttons">
              <button
                className={`filter-btn ${roleFilter === 'all' ? 'active' : ''}`}
                onClick={() => setRoleFilter('all')}
              >
                All
              </button>
              <button
                className={`filter-btn ${roleFilter === 'student' ? 'active' : ''}`}
                onClick={() => setRoleFilter('student')}
              >
                Students
              </button>
              <button
                className={`filter-btn ${roleFilter === 'teacher' ? 'active' : ''}`}
                onClick={() => setRoleFilter('teacher')}
              >
                Teachers
              </button>
              <button
                className={`filter-btn ${roleFilter === 'manager' ? 'active' : ''}`}
                onClick={() => setRoleFilter('manager')}
              >
                Managers
              </button>
            </div>

            {/* Select All */}
            <div className="mb-4">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSelectAll}
                className="w-full"
              >
                {selectedUsers.length === filteredUsers.length ? 'Deselect All' : 'Select All'}
              </Button>
            </div>

            {/* User List */}
            <div className="user-list">
              {filteredUsers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No users found
                </div>
              ) : (
                filteredUsers.map(user => (
                  <div
                    key={user._id}
                    className={`user-item ${selectedUsers.includes(user._id) ? 'selected' : ''}`}
                    onClick={() => handleUserSelect(user._id)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(user._id)}
                      onChange={() => handleUserSelect(user._id)}
                      className="user-checkbox"
                    />
                    <div className="user-avatar">
                      {user.name?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="user-info">
                      <div className="user-name">{user.name || 'Unknown'}</div>
                      <div className="user-email">{user.email || 'No email'}</div>
                    </div>
                    <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                      {user.role || 'N/A'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Password Reset Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock size={20} />
              Set New Password
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Selected Users Info */}
              {selectedUsers.length > 0 && (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start gap-2">
                    <AlertCircle size={18} className="text-blue-600 mt-0.5" />
                    <div className="text-sm text-blue-800">
                      <p className="font-medium mb-1">
                        {selectedUsers.length} user(s) selected
                      </p>
                      <p>
                        The new password will be set for all selected users.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* New Password */}
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="form-input"
                  disabled={selectedUsers.length === 0}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Minimum 6 characters
                </p>
              </div>

              {/* Confirm Password */}
              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="form-input"
                  disabled={selectedUsers.length === 0}
                />
                {confirmPassword && newPassword !== confirmPassword && (
                  <p className="text-xs text-red-500 mt-1">
                    Passwords do not match
                  </p>
                )}
                {confirmPassword && newPassword === confirmPassword && (
                  <p className="text-xs text-green-500 mt-1 flex items-center gap-1">
                    <CheckCircle size={12} />
                    Passwords match
                  </p>
                )}
              </div>

              {/* Reset Button */}
              <Button
                onClick={handleResetPassword}
                disabled={
                  selectedUsers.length === 0 ||
                  !newPassword ||
                  !confirmPassword ||
                  newPassword !== confirmPassword ||
                  resetting
                }
                className="w-full"
              >
                {resetting ? 'Resetting...' : `Reset Password for ${selectedUsers.length} User(s)`}
              </Button>

              {/* Warning */}
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertCircle size={18} className="text-yellow-600 mt-0.5" />
                  <div className="text-sm text-yellow-800">
                    <p className="font-medium mb-1">Warning</p>
                    <p>
                      This action will immediately change the password for selected users. 
                      They will need to use the new password to log in.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
