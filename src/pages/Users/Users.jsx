import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit2, Trash2, Eye, X, UserCheck, UserX, Shield, ShieldOff, Upload } from 'lucide-react';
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
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    countryCode: '+91', // Default India
    whatsappNumber: '',
    whatsappCountryCode: '+91',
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

  // Helper function to format WhatsApp number correctly
  const formatWhatsAppNumber = (whatsappNumber) => {
    if (!whatsappNumber) return null;
    
    // Remove all non-digit characters
    let digits = whatsappNumber.replace(/\D/g, '');
    
    // If number has more than 12 digits, extract last 10 digits and add country code
    if (digits.length > 12) {
      const phoneNumber = digits.slice(-10);
      digits = '91' + phoneNumber;
    }
    // If number starts with country code (91) and is exactly 12 digits, it's correct
    else if (digits.startsWith('91') && digits.length === 12) {
      digits = digits;
    }
    // If number is 10 digits (without country code), add 91
    else if (digits.length === 10) {
      digits = '91' + digits;
    }
    // If number starts with 91 but less than 12 digits, it's incomplete
    else if (digits.startsWith('91') && digits.length < 12) {
      return null;
    }
    
    return digits;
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

  const handleToggleBlock = async (userId, currentStatus) => {
    // isActive: true = unblocked, isActive: false = blocked
    const isBlocked = !currentStatus;
    const action = isBlocked ? 'unblock' : 'block';
    const message = isBlocked
      ? 'Are you sure you want to unblock this user? They will be able to access the system again.'
      : 'Are you sure you want to block this user? They will not be able to login.';

    if (!window.confirm(message)) return;

    try {
      await usersAPI.toggleBlockUser(userId, !currentStatus);
      fetchUsers(); // Refresh list
    } catch (error) {
      console.error('Error toggling user block status:', error);
      alert('Failed to ' + action + ' user');
    }
  };

  const handleAddUser = () => {
    setModalMode('create');
    setSelectedUser(null);
    setFormData({ name: '', email: '', phone: '', countryCode: '+91', password: '', role: 'student', photo: null });
    setShowModal(true);
  };

  const handleEditUser = (user) => {
    setModalMode('edit');
    setSelectedUser(user);
    
    // Extract country code from phone if it exists
    let phoneNumber = user.phone || '';
    let countryCode = '+91';
    
    if (phoneNumber.startsWith('+')) {
      // Extract country code (assuming format like +91XXXXXXXXXX)
      const match = phoneNumber.match(/^(\+\d{1,4})/);
      if (match) {
        countryCode = match[1];
        phoneNumber = phoneNumber.substring(countryCode.length);
      }
    }
    
    // Extract country code from whatsapp if it exists
    let whatsappNum = user.whatsappNumber || '';
    let whatsappCode = '+91';
    
    if (whatsappNum.startsWith('+')) {
      const match = whatsappNum.match(/^(\+\d{1,4})/);
      if (match) {
        whatsappCode = match[1];
        whatsappNum = whatsappNum.substring(whatsappCode.length);
      }
    }
    
    setFormData({
      name: user.name || '',
      email: user.email || '',
      phone: phoneNumber,
      countryCode: countryCode,
      whatsappNumber: whatsappNum,
      whatsappCountryCode: whatsappCode,
      password: '',
      role: user.role || 'student',
      photo: null,
    });
    setShowModal(true);
  };

  const handleViewUser = async (userId) => {
    try {
      const userData = await usersAPI.getUserDetails(userId);
      console.log('User Details Data:', userData); // Debug log
      console.log('Raw Password:', userData?.rawPassword); // Check rawPassword specifically

      // Handle if data is nested under a 'data' or 'user' property
      const user = userData?.data || userData?.user || userData;
      console.log('Processed User:', user);

      setModalMode('view');
      setSelectedUser(user);
      setShowModal(true);
    } catch (error) {
      console.error('Error fetching user details:', error);
      alert('Failed to fetch user details');
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();

    try {
      // Combine country code with phone number
      const fullPhone = formData.phone ? `${formData.countryCode}${formData.phone}` : '';
      const fullWhatsapp = formData.whatsappNumber ? `${formData.whatsappCountryCode}${formData.whatsappNumber}` : '';
      
      const dataToSubmit = { 
        ...formData, 
        phone: fullPhone,
        whatsappNumber: fullWhatsapp || undefined
      };
      delete dataToSubmit.countryCode; // Remove countryCode as it's now part of phone
      delete dataToSubmit.whatsappCountryCode; // Remove whatsappCountryCode as it's now part of whatsappNumber
      
      if (modalMode === 'create') {
        // Determine which create endpoint to use based on role
        if (dataToSubmit.role === 'admin' || dataToSubmit.role === 'super_admin') {
          await usersAPI.createAdmin(dataToSubmit);
        } else if (dataToSubmit.role === 'teacher') {
          await usersAPI.createTeacher(dataToSubmit);
        } else {
          await usersAPI.createStudent(dataToSubmit);
        }
        alert('User created successfully!');
      } else if (modalMode === 'edit') {
        // If photo is being updated, send as FormData
        if (dataToSubmit.photo) {
          const formDataToSend = new FormData();
          formDataToSend.append('name', dataToSubmit.name);
          formDataToSend.append('email', dataToSubmit.email);
          formDataToSend.append('phone', dataToSubmit.phone);
          if (fullWhatsapp) {
            formDataToSend.append('whatsappNumber', fullWhatsapp);
          }
          formDataToSend.append('role', dataToSubmit.role);
          if (dataToSubmit.password) {
            formDataToSend.append('password', dataToSubmit.password);
          }
          formDataToSend.append('photo', dataToSubmit.photo);
          await usersAPI.updateUser(selectedUser._id, formDataToSend);
        } else {
          // Send as JSON if no photo
          delete dataToSubmit.photo; // Remove null photo field
          if (!dataToSubmit.password) {
            delete dataToSubmit.password; // Remove empty password
          }
          await usersAPI.updateUser(selectedUser._id, dataToSubmit);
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

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    const fileInput = e.target.querySelector('input[type="file"]');
    const file = fileInput?.files[0];

    if (!file) {
      alert('Please select an Excel file');
      return;
    }

    // Validate file type
    const validTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    if (!validTypes.includes(file.type)) {
      alert('Please upload a valid Excel file (.xlsx or .xls)');
      return;
    }

    try {
      // API already creates FormData internally, just pass the file
      const response = await usersAPI.bulkImportStudents(file);

      // Show detailed success message
      const successMsg = `✅ Bulk Import Completed!\n\n` +
        `✓ Successfully imported: ${response.successCount || 0} students\n` +
        (response.failCount > 0 ? `✗ Failed: ${response.failCount}\n` : '') +
        `\nTotal processed: ${(response.successCount || 0) + (response.failCount || 0)}`;

      alert(successMsg);
      setShowBulkUpload(false);
      fetchUsers(); // Refresh list
    } catch (error) {
      console.error('Error uploading file:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Unknown error occurred';
      alert('❌ Failed to upload file:\n\n' + errorMsg);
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
        <div className="flex gap-2">
          <Button className="btn-primary" onClick={handleAddUser}>
            <Plus className="w-4 h-4" />
            Add New User
          </Button>
          <Button className="btn-secondary" onClick={() => setShowBulkUpload(true)}>
            <Upload className="w-4 h-4" />
            Bulk Import
          </Button>
        </div>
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
                    <th>Phone</th>
                    <th>WhatsApp</th>
                    <th>Password</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => user ? (
                    <tr
                      key={user._id || Math.random()}
                      style={{
                        backgroundColor: user.isActive === false ? '#fef2f2' : 'transparent',
                        borderLeft: user.isActive === false ? '4px solid #ef4444' : 'none'
                      }}
                    >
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
                        </div>
                      </td>
                      <td>
                        <div className="text-gray-700 text-sm">{user.phone || 'N/A'}</div>
                      </td>
                      <td>
                        {user.whatsappNumber ? (
                          <a 
                            href={`https://api.whatsapp.com/send?phone=${formatWhatsAppNumber(user.whatsappNumber)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ 
                              color: '#25D366', 
                              fontWeight: '600',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              textDecoration: 'none',
                              cursor: 'pointer',
                              transition: 'opacity 0.2s',
                              fontSize: '0.875rem'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.7'}
                            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                            title={`Chat on WhatsApp: ${user.whatsappNumber}`}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                            </svg>
                            {user.whatsappNumber}
                          </a>
                        ) : (
                          <span className="text-sm text-gray-400">Not set</span>
                        )}
                      </td>
                      <td>
                        <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                          {user.rawPassword || 'N/A'}
                        </span>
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
                            onClick={() => handleToggleBlock(user._id, user.isActive)}
                            title={user.isActive === false ? 'Unblock User' : 'Block User'}
                            style={{
                              backgroundColor: user.isActive === false ? '#fee2e2' : 'transparent',
                              borderColor: user.isActive === false ? '#ef4444' : 'transparent',
                            }}
                          >
                            {user.isActive === false ? (
                              <ShieldOff className="w-4 h-4 text-red-600" />
                            ) : (
                              <Shield className="w-4 h-4 text-gray-500" />
                            )}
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
                    <span className="detail-label">Username:</span>
                    <span className="detail-value">{selectedUser?.username || 'N/A'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Email:</span>
                    <span className="detail-value">{selectedUser?.email || 'N/A'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Phone:</span>
                    <span className="detail-value">{selectedUser?.phone || 'N/A'}</span>
                  </div>
                  {selectedUser?.whatsappNumber && (
                    <div className="detail-item">
                      <span className="detail-label">WhatsApp:</span>
                      <a 
                        href={`https://api.whatsapp.com/send?phone=${formatWhatsAppNumber(selectedUser.whatsappNumber)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ 
                          color: '#25D366', 
                          fontWeight: '600',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          textDecoration: 'none',
                          cursor: 'pointer',
                          transition: 'opacity 0.2s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.opacity = '0.7'}
                        onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                        title={`Chat on WhatsApp: ${selectedUser.whatsappNumber}`}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                        </svg>
                        {selectedUser.whatsappNumber}
                      </a>
                    </div>
                  )}
                  <div className="detail-item">
                    <span className="detail-label">Password:</span>
                    <span className="detail-value font-mono bg-gray-100 px-2 py-1 rounded">
                      {selectedUser?.rawPassword || 'Not Available'}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Gender:</span>
                    <span className="detail-value capitalize">{selectedUser?.gender || 'N/A'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Date of Birth:</span>
                    <span className="detail-value">
                      {selectedUser?.dob ? new Date(selectedUser.dob).toLocaleDateString() : 'N/A'}
                    </span>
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

                  {/* Student-specific fields */}
                  {selectedUser?.role === 'student' && (
                    <>
                      {selectedUser?.className && (
                        <div className="detail-item">
                          <span className="detail-label">Class:</span>
                          <span className="detail-value">{selectedUser.className}</span>
                        </div>
                      )}
                      {selectedUser?.schoolName && (
                        <div className="detail-item">
                          <span className="detail-label">School:</span>
                          <span className="detail-value">{selectedUser.schoolName}</span>
                        </div>
                      )}
                      {selectedUser?.fatherName && (
                        <div className="detail-item">
                          <span className="detail-label">Father's Name:</span>
                          <span className="detail-value">{selectedUser.fatherName}</span>
                        </div>
                      )}
                      {selectedUser?.billingAddress && (
                        <div className="detail-item">
                          <span className="detail-label">Billing Address:</span>
                          <span className="detail-value">{selectedUser.billingAddress}</span>
                        </div>
                      )}
                      {selectedUser?.competitionLevel && (
                        <div className="detail-item">
                          <span className="detail-label">Competition Level:</span>
                          <span className="detail-value">{selectedUser.competitionLevel}</span>
                        </div>
                      )}
                      {selectedUser?.chooseLevel && (
                        <div className="detail-item">
                          <span className="detail-label">Choose Level:</span>
                          <span className="detail-value">{selectedUser.chooseLevel}</span>
                        </div>
                      )}
                      {selectedUser?.chooseTerm && (
                        <div className="detail-item">
                          <span className="detail-label">Choose Term:</span>
                          <span className="detail-value">{selectedUser.chooseTerm}</span>
                        </div>
                      )}
                    </>
                  )}

                  <div className="detail-item">
                    <span className="detail-label">Created:</span>
                    <span className="detail-value">
                      {selectedUser?.createdAt ? new Date(selectedUser.createdAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                  {selectedUser?.updatedAt && (
                    <div className="detail-item">
                      <span className="detail-label">Last Updated:</span>
                      <span className="detail-value">
                        {new Date(selectedUser.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  )}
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
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <select
                        name="countryCode"
                        value={formData.countryCode}
                        onChange={handleInputChange}
                        style={{
                          width: '110px',
                          padding: '8px 12px',
                          border: '1px solid #d1d5db',
                          borderRadius: '6px',
                          fontSize: '14px',
                          backgroundColor: 'white',
                          cursor: 'pointer',
                          outline: 'none',
                        }}
                      >
                        <option value="+91">IN +91</option>
                        <option value="+1">US +1</option>
                        <option value="+44">GB +44</option>
                        <option value="+61">AU +61</option>
                        <option value="+81">JP +81</option>
                        <option value="+86">CN +86</option>
                        <option value="+33">FR +33</option>
                        <option value="+49">DE +49</option>
                        <option value="+7">RU +7</option>
                        <option value="+55">BR +55</option>
                        <option value="+27">ZA +27</option>
                        <option value="+971">AE +971</option>
                        <option value="+65">SG +65</option>
                        <option value="+60">MY +60</option>
                        <option value="+92">PK +92</option>
                        <option value="+880">BD +880</option>
                        <option value="+94">LK +94</option>
                        <option value="+977">NP +977</option>
                      </select>
                      <Input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="Enter phone number"
                        style={{ flex: 1 }}
                      />
                    </div>
                    <p className="mt-1 text-sm text-gray-500">Select country code and enter phone number</p>
                  </div>

                  {/* WhatsApp Number Field */}
                  <div className="form-group">
                    <label className="form-label">WhatsApp Number (Optional)</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <select
                        name="whatsappCountryCode"
                        value={formData.whatsappCountryCode || '+91'}
                        onChange={handleInputChange}
                        style={{
                          width: '120px',
                          padding: '8px 12px',
                          border: '1px solid #e5e7eb',
                          borderRadius: '6px',
                          fontSize: '14px',
                          backgroundColor: 'white',
                          cursor: 'pointer',
                          outline: 'none',
                        }}
                      >
                        <option value="+91">IN +91</option>
                        <option value="+1">US +1</option>
                        <option value="+44">GB +44</option>
                        <option value="+61">AU +61</option>
                        <option value="+971">AE +971</option>
                        <option value="+65">SG +65</option>
                        <option value="+60">MY +60</option>
                        <option value="+92">PK +92</option>
                        <option value="+880">BD +880</option>
                        <option value="+94">LK +94</option>
                        <option value="+977">NP +977</option>
                      </select>
                      <Input
                        type="tel"
                        name="whatsappNumber"
                        value={formData.whatsappNumber || ''}
                        onChange={handleInputChange}
                        placeholder="Enter WhatsApp number"
                        style={{ flex: 1 }}
                      />
                    </div>
                    <p className="mt-1 text-sm text-gray-500">Leave blank if same as phone number</p>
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

      {/* Bulk Upload Modal */}
      {showBulkUpload && (
        <div className="modal-overlay" onClick={() => setShowBulkUpload(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Bulk Import Students</h2>
              <button onClick={() => setShowBulkUpload(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleBulkUpload}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Upload Excel File (.xlsx)</label>
                  <Input
                    type="file"
                    name="file"
                    accept=".xlsx,.xls"
                    required
                  />
                  <p className="mt-2 text-sm text-gray-600">
                    Upload an Excel file with student information. The file should contain columns for name, email, phone, and password.
                  </p>
                </div>
              </div>
              <div className="modal-footer">
                <Button type="button" variant="outline" onClick={() => setShowBulkUpload(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="btn-primary">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload File
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
