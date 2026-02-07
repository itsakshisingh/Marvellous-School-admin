import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit2, Trash2, Eye, X, UserCheck, UserX } from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { usersAPI } from '@/api/users.api';
import { getPhotoUrl } from '@/lib/utils';
import './Users.css';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'student',
    photo: null,
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, searchTerm, filter]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await usersAPI.listUsers();
      setUsers(data || []);
      setFilteredUsers(data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
      setFilteredUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = [...users];

    // Apply role filter
    if (filter !== 'all') {
      filtered = filtered.filter(user => user.role === filter);
    }

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(user =>
        user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.phone?.includes(searchTerm)
      );
    }

    setFilteredUsers(filtered);
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;

    try {
      await usersAPI.deleteUser(userId);
      fetchUsers(); // Refresh list
    } catch (error) {
      console.error('Error deleting user:', error);
      alert('Failed to delete user');
    }
  };

  const handleToggleStatus = async (userId, currentStatus) => {
    try {
      await usersAPI.updateUserStatus(userId, !currentStatus);
      fetchUsers(); // Refresh list
    } catch (error) {
      console.error('Error updating user status:', error);
      alert('Failed to update user status');
    }
  };

  const handleAddUser = () => {
    setModalMode('create');
    setSelectedUser(null);
    setFormData({ name: '', email: '', phone: '', password: '', role: 'student', photo: null });
    setShowModal(true);
  };

  const handleEditUser = (user) => {
    setModalMode('edit');
    setSelectedUser(user);
    setFormData({
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      password: '',
      role: user.role || 'student',
      photo: null,
    });
    setShowModal(true);
  };

  const handleViewUser = async (userId) => {
    try {
      const userData = await usersAPI.getUserDetails(userId);
      setModalMode('view');
      setSelectedUser(userData);
      setShowModal(true);
    } catch (error) {
      console.error('Error fetching user details:', error);
      alert('Failed to fetch user details');
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();

    try {
      if (modalMode === 'create') {
        // Determine which create endpoint to use based on role
        if (formData.role === 'admin' || formData.role === 'super_admin') {
          await usersAPI.createAdmin(formData);
        } else if (formData.role === 'teacher') {
          await usersAPI.createTeacher(formData);
        } else {
          await usersAPI.createStudent(formData);
        }
        alert('User created successfully!');
      } else if (modalMode === 'edit') {
        // If photo is being updated, send as FormData
        if (formData.photo) {
          const formDataToSend = new FormData();
          formDataToSend.append('name', formData.name);
          formDataToSend.append('email', formData.email);
          formDataToSend.append('phone', formData.phone);
          formDataToSend.append('role', formData.role);
          if (formData.password) {
            formDataToSend.append('password', formData.password);
          }
          formDataToSend.append('photo', formData.photo);
          await usersAPI.updateUser(selectedUser._id, formDataToSend);
        } else {
          // Send as JSON if no photo
          const dataToSend = { ...formData };
          delete dataToSend.photo; // Remove null photo field
          if (!dataToSend.password) {
            delete dataToSend.password; // Remove empty password
          }
          await usersAPI.updateUser(selectedUser._id, dataToSend);
        }
        alert('User updated successfully!');
      }

      setShowModal(false);
      fetchUsers();
    } catch (error) {
      console.error('Error saving user:', error);
      alert('Failed to save user: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      setFormData(prev => ({ ...prev, [name]: files[0] }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const getRoleBadgeColor = (role) => {
    const colors = {
      super_admin: 'bg-purple-100 text-purple-700',
      admin: 'bg-blue-100 text-blue-700',
      teacher: 'bg-green-100 text-green-700',
      student: 'bg-yellow-100 text-yellow-700',
      parent: 'bg-pink-100 text-pink-700',
    };
    return colors[role] || 'bg-gray-100 text-gray-700';
  };

  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'U';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length === 0) return 'U';
    return parts.map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <div className="users-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-description">Manage all users in the system</p>
        </div>
        <Button className="btn-primary" onClick={handleAddUser}>
          <Plus className="w-4 h-4" />
          Add New User
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-4 sm:flex-row">
            <div className="search-box">
              <Search className="search-icon" />
              <Input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>
            <div className="filter-buttons">
              <Button
                variant={filter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('all')}
              >
                All
              </Button>
              <Button
                variant={filter === 'admin' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('admin')}
              >
                Admins
              </Button>
              <Button
                variant={filter === 'teacher' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('teacher')}
              >
                Teachers
              </Button>
              <Button
                variant={filter === 'student' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('student')}
              >
                Students
              </Button>
              <Button
                variant={filter === 'parent' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('parent')}
              >
                Parents
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-4 border-b-2 border-purple-600 rounded-full animate-spin"></div>
                <p className="text-gray-600">Loading users...</p>
              </div>
            </div>
          ) : !Array.isArray(filteredUsers) || filteredUsers.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-gray-500">No users found</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Contact</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => user ? (
                    <tr key={user._id || Math.random()}>
                      <td>
                        <div className="user-info">
                          <div className="user-avatar" style={{ position: 'relative', overflow: 'hidden' }}>
                            {user.photo ? (
                              <img
                                src={getPhotoUrl(user.photo)}
                                alt={user.name || 'User'}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                  position: 'absolute',
                                  top: 0,
                                  left: 0
                                }}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            ) : (
                              getInitials(user.name)
                            )}
                          </div>
                          <div>
                            <div className="user-name">{user.name || 'Unknown'}</div>
                            <div className="user-meta">ID: {user._id?.slice(-6) || 'N/A'}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="user-contact">
                          <div>{user.email || 'N/A'}</div>
                          <div className="text-gray-500 text-sm">{user.phone || 'N/A'}</div>
                        </div>
                      </td>
                      <td>
                        <Badge className={getRoleBadgeColor(user.role)}>
                          {user.role?.replace('_', ' ').toUpperCase() || 'N/A'}
                        </Badge>
                      </td>
                      <td>
                        <Badge
                          className={user.isActive ? 'text-green-700 bg-green-100' : 'text-red-700 bg-red-100'}
                          onClick={() => handleToggleStatus(user._id, user.isActive)}
                          style={{ cursor: 'pointer' }}
                        >
                          {user.isActive ? (
                            <>
                              <UserCheck className="w-3 h-3 mr-1" />
                              Active
                            </>
                          ) : (
                            <>
                              <UserX className="w-3 h-3 mr-1" />
                              Inactive
                            </>
                          )}
                        </Badge>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewUser(user._id)}
                            title="View Details"
                          >
                            <Eye className="w-4 h-4 text-blue-500" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditUser(user)}
                            title="Edit User"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteUser(user._id)}
                            title="Delete User"
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ) : null)}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* User Modal (Create/Edit/View) */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {modalMode === 'create' && 'Add New User'}
                {modalMode === 'edit' && 'Edit User'}
                {modalMode === 'view' && 'User Details'}
              </h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalMode === 'view' ? (
              <div className="modal-body">
                {/* User Photo */}
                {selectedUser?.photo && (
                  <div className="form-group mb-4 text-center">
                    <img
                      src={getPhotoUrl(selectedUser.photo)}
                      alt={selectedUser.name}
                      className="w-32 h-32 rounded-full object-cover mx-auto border-4 border-purple-200"
                      onError={(e) => e.target.style.display = 'none'}
                    />
                  </div>
                )}
                <div className="view-user-details">
                  <div className="detail-item">
                    <span className="detail-label">Name:</span>
                    <span className="detail-value">{selectedUser?.name || 'N/A'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Email:</span>
                    <span className="detail-value">{selectedUser?.email || 'N/A'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Phone:</span>
                    <span className="detail-value">{selectedUser?.phone || 'N/A'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Role:</span>
                    <Badge className={getRoleBadgeColor(selectedUser?.role)}>
                      {selectedUser?.role?.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Status:</span>
                    <Badge className={selectedUser?.isActive ? 'text-green-700 bg-green-100' : 'text-red-700 bg-red-100'}>
                      {selectedUser?.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Created:</span>
                    <span className="detail-value">
                      {selectedUser?.createdAt ? new Date(selectedUser.createdAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <Input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter full name"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <Input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Enter email address"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <Input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="Enter phone number"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Password {modalMode === 'create' ? '*' : '(Optional - leave blank to keep current)'}
                    </label>
                    <Input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder={modalMode === 'create' ? "Enter password" : "Leave blank to keep current password"}
                      required={modalMode === 'create'}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Role *</label>
                    <select
                      name="role"
                      value={formData.role}
                      onChange={handleInputChange}
                      className="form-select"
                      required
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="parent">Parent</option>
                      <option value="admin">Admin</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Profile Photo</label>
                    <Input
                      type="file"
                      name="photo"
                      onChange={handleInputChange}
                      accept="image/*"
                    />
                    <p className="mt-1 text-sm text-gray-500">Upload profile photo (optional)</p>
                  </div>
                </div>

                <div className="modal-footer">
                  <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="btn-primary">
                    {modalMode === 'create' ? 'Create User' : 'Update User'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
