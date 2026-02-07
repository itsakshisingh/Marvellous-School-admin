import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Eye, X, GraduationCap } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { usersAPI } from '@/api/users.api';
import { getPhotoUrl } from '@/lib/utils';
import './Teachers.css';

export default function Teachers() {
    const [teachers, setTeachers] = useState([]);
    const [filteredTeachers, setFilteredTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('view');
    const [selectedTeacher, setSelectedTeacher] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        username: '',
        email: '',
        phone: '',
        password: '',
        dob: '',
        gender: 'male',
        photo: null,
    });

    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        newThisMonth: 0,
    });

    useEffect(() => {
        fetchTeachers();
    }, []);

    useEffect(() => {
        filterTeachers();
        calculateStats();
    }, [teachers, searchTerm]);

    const fetchTeachers = async () => {
        try {
            setLoading(true);
            const data = await usersAPI.listUsers();
            const teachersList = data?.filter(user => user.role === 'teacher') || [];
            setTeachers(teachersList);
            setFilteredTeachers(teachersList);
        } catch (error) {
            console.error('Error fetching teachers:', error);
            setTeachers([]);
            setFilteredTeachers([]);
        } finally {
            setLoading(false);
        }
    };

    const calculateStats = () => {
        const total = teachers.length;
        const active = teachers.filter(t => t.isActive !== false).length;
        const newThisMonth = teachers.filter(t => {
            if (!t.createdAt) return false;
            const created = new Date(t.createdAt);
            const now = new Date();
            return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
        }).length;

        setStats({ total, active, newThisMonth });
    };

    const filterTeachers = () => {
        let filtered = [...teachers];

        if (searchTerm) {
            filtered = filtered.filter(teacher =>
                teacher.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                teacher.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                teacher.phone?.includes(searchTerm)
            );
        }

        setFilteredTeachers(filtered);
    };

    const handleView = (teacher) => {
        setSelectedTeacher(teacher);
        setModalMode('view');
        setShowModal(true);
    };

    const handleEdit = (teacher) => {
        setSelectedTeacher(teacher);
        setFormData({
            name: teacher.name || '',
            username: teacher.username || '',
            email: teacher.email || '',
            phone: teacher.phone || '',
            password: '',
            dob: teacher.dob || '',
            gender: teacher.gender || 'male',
            photo: null,
        });
        setModalMode('edit');
        setShowModal(true);
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();

        try {
            // Always send as FormData for consistency with backend API
            const formDataToSend = new FormData();
            
            // Append all required fields
            formDataToSend.append('name', formData.name);
            formDataToSend.append('username', formData.username);
            formDataToSend.append('email', formData.email);
            
            // Append optional fields only if they have values
            if (formData.phone && formData.phone.trim() !== '') {
                formDataToSend.append('phone', formData.phone);
            }
            if (formData.password && formData.password.trim() !== '') {
                formDataToSend.append('password', formData.password);
            }
            if (formData.dob && formData.dob.trim() !== '') {
                formDataToSend.append('dob', formData.dob);
            }
            if (formData.gender && formData.gender.trim() !== '') {
                formDataToSend.append('gender', formData.gender);
            }
            
            // Append photo if new one is selected
            if (formData.photo) {
                formDataToSend.append('photo', formData.photo);
            }

            await usersAPI.updateUser(selectedTeacher._id, formDataToSend);
            alert('Teacher updated successfully!');
            closeModal();
            fetchTeachers();
        } catch (error) {
            console.error('Error updating teacher:', error);
            alert('Failed to update teacher');
        }
    };

    const handleDelete = async (teacherId) => {
        if (!window.confirm('Are you sure you want to delete this teacher?')) return;

        try {
            await usersAPI.deleteUser(teacherId);
            alert('Teacher deleted successfully!');
            fetchTeachers();
        } catch (error) {
            console.error('Error deleting teacher:', error);
            alert('Failed to delete teacher');
        }
    };

    const getInitials = (name) => {
        if (!name) return 'T';
        const parts = name.split(' ');
        if (parts.length === 1) return name[0].toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    const closeModal = () => {
        setShowModal(false);
        setSelectedTeacher(null);
        setFormData({
            name: '',
            username: '',
            email: '',
            phone: '',
            password: '',
            dob: '',
            gender: 'male',
            photo: null,
        });
    };

    return (
        <div className="teachers-container">
            {/* Header */}
            <div className="teachers-header">
                <div>
                    <h1 className="page-title">Teachers Management</h1>
                    <p className="page-subtitle">Manage teacher profiles and information</p>
                </div>
            </div>

            {/* Statistics Cards */}
            <div className="stats-grid">
                <Card>
                    <CardContent className="stat-card">
                        <div className="stat-icon bg-blue-100 text-blue-600">
                            <GraduationCap className="w-6 h-6" />
                        </div>
                        <div className="stat-content">
                            <p className="stat-label">Total Teachers</p>
                            <p className="stat-value">{stats.total}</p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="stat-card">
                        <div className="stat-icon bg-green-100 text-green-600">
                            <GraduationCap className="w-6 h-6" />
                        </div>
                        <div className="stat-content">
                            <p className="stat-label">Active Teachers</p>
                            <p className="stat-value">{stats.active}</p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="stat-card">
                        <div className="stat-icon bg-purple-100 text-purple-600">
                            <Plus className="w-6 h-6" />
                        </div>
                        <div className="stat-content">
                            <p className="stat-label">New This Month</p>
                            <p className="stat-value">{stats.newThisMonth}</p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Teachers Table Card */}
            <Card>
                <CardHeader>
                    <div className="card-header-content">
                        <h2 className="card-title">Teachers List</h2>
                        <div className="header-actions">
                            <div className="search-box">
                                <Search className="search-icon" />
                                <Input
                                    placeholder="Search teachers..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="search-input"
                                />
                            </div>
                        </div>
                    </div>
                </CardHeader>

                <CardContent>
                    {loading ? (
                        <div className="loading-state">Loading teachers...</div>
                    ) : filteredTeachers.length === 0 ? (
                        <div className="empty-state">
                            <GraduationCap className="empty-icon" />
                            <p>No teachers found</p>
                        </div>
                    ) : (
                        <div className="table-container">
                            <table className="teachers-table">
                                <thead>
                                    <tr>
                                        <th>Teacher</th>
                                        <th>Email</th>
                                        <th>Phone</th>
                                        <th>Status</th>
                                        <th>Joined</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredTeachers.map((teacher) => (
                                        <tr key={teacher._id}>
                                            <td>
                                                <div className="user-info">
                                                    <div className="user-avatar">
                                                        {teacher.photo ? (
                                                            <img
                                                                src={getPhotoUrl(teacher.photo)}
                                                                alt={teacher.name}
                                                                onError={(e) => {
                                                                    e.target.style.display = 'none';
                                                                    e.target.nextSibling.style.display = 'flex';
                                                                }}
                                                            />
                                                        ) : null}
                                                        <div className="avatar-fallback" style={{ display: teacher.photo ? 'none' : 'flex' }}>
                                                            {getInitials(teacher.name)}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div className="user-name">{teacher.name || 'Unknown'}</div>
                                                        <div className="user-meta">ID: {teacher._id?.slice(-6) || 'N/A'}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>{teacher.email}</td>
                                            <td>{teacher.phone || 'N/A'}</td>
                                            <td>
                                                <Badge className={teacher.isActive !== false ? 'badge-success' : 'badge-danger'}>
                                                    {teacher.isActive !== false ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </td>
                                            <td>{teacher.createdAt ? new Date(teacher.createdAt).toLocaleDateString() : 'N/A'}</td>
                                            <td>
                                                <div className="action-buttons">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleView(teacher)}
                                                        title="View Details"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleEdit(teacher)}
                                                        title="Edit"
                                                        className="text-blue-600 hover:text-blue-700"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDelete(teacher._id)}
                                                        className="text-red-600 hover:text-red-700"
                                                        title="Delete"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* View/Edit Modal */}
            {showModal && selectedTeacher && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{modalMode === 'edit' ? 'Edit Teacher' : 'Teacher Details'}</h2>
                            <button onClick={closeModal} className="close-button">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="modal-body">
                            {modalMode === 'view' ? (
                                <div className="detail-section">
                                    {/* Teacher Photo */}
                                    {selectedTeacher?.photo && (
                                        <div className="mb-4 text-center">
                                            <img
                                                src={getPhotoUrl(selectedTeacher.photo)}
                                                alt={selectedTeacher.name}
                                                className="w-32 h-32 rounded-full object-cover mx-auto border-4 border-blue-200"
                                                onError={(e) => e.target.style.display = 'none'}
                                            />
                                        </div>
                                    )}
                                    <div className="detail-row">
                                        <strong>Name:</strong>
                                        <span>{selectedTeacher.name}</span>
                                    </div>
                                    <div className="detail-row">
                                        <strong>Username:</strong>
                                        <span>{selectedTeacher.username || 'N/A'}</span>
                                    </div>
                                    <div className="detail-row">
                                        <strong>Email:</strong>
                                        <span>{selectedTeacher.email}</span>
                                    </div>
                                    <div className="detail-row">
                                        <strong>Phone:</strong>
                                        <span>{selectedTeacher.phone || 'N/A'}</span>
                                    </div>
                                    <div className="detail-row">
                                        <strong>Date of Birth:</strong>
                                        <span>{selectedTeacher.dob || 'N/A'}</span>
                                    </div>
                                    <div className="detail-row">
                                        <strong>Gender:</strong>
                                        <span className="capitalize">{selectedTeacher.gender || 'N/A'}</span>
                                    </div>
                                    <div className="detail-row">
                                        <strong>Status:</strong>
                                        <Badge className={selectedTeacher.isActive !== false ? 'badge-success' : 'badge-danger'}>
                                            {selectedTeacher.isActive !== false ? 'Active' : 'Inactive'}
                                        </Badge>
                                    </div>
                                    <div className="detail-row">
                                        <strong>Joined:</strong>
                                        <span>{selectedTeacher.createdAt ? new Date(selectedTeacher.createdAt).toLocaleDateString() : 'N/A'}</span>
                                    </div>
                                </div>
                            ) : (
                                <form onSubmit={handleFormSubmit} className="edit-form">
                                    <div className="form-group">
                                        <label>Name *</label>
                                        <Input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            required
                                            placeholder="Enter teacher name"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Username *</label>
                                        <Input
                                            type="text"
                                            value={formData.username}
                                            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                            required
                                            placeholder="Enter username"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Email *</label>
                                        <Input
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            required
                                            placeholder="Enter email address"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Phone</label>
                                        <Input
                                            type="tel"
                                            value={formData.phone}
                                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                            placeholder="Enter phone number"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Password (Leave blank to keep current)</label>
                                        <Input
                                            type="password"
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            placeholder="Enter new password"
                                            minLength={8}
                                        />
                                        <p className="mt-1 text-sm text-gray-500">Minimum 8 characters (if changing)</p>
                                    </div>
                                    <div className="form-group">
                                        <label>Date of Birth</label>
                                        <Input
                                            type="date"
                                            value={formData.dob}
                                            onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Gender</label>
                                        <select
                                            value={formData.gender}
                                            onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="male">Male</option>
                                            <option value="female">Female</option>
                                            <option value="other">Other</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label>Profile Photo</label>
                                        {selectedTeacher?.photo && (
                                            <div className="mb-2">
                                                <img
                                                    src={getPhotoUrl(selectedTeacher.photo)}
                                                    alt="Current photo"
                                                    className="w-20 h-20 rounded-full object-cover border-2 border-gray-200"
                                                    onError={(e) => e.target.style.display = 'none'}
                                                />
                                                <p className="mt-1 text-xs text-gray-500">Current photo</p>
                                            </div>
                                        )}
                                        <Input
                                            type="file"
                                            onChange={(e) => setFormData({ ...formData, photo: e.target.files[0] })}
                                            accept="image/*"
                                        />
                                        <p className="mt-1 text-sm text-gray-500">Upload new photo to replace current one (optional)</p>
                                    </div>
                                    <div className="modal-footer">
                                        <Button type="button" variant="outline" onClick={closeModal}>
                                            Cancel
                                        </Button>
                                        <Button type="submit" className="btn-primary">
                                            Update Teacher
                                        </Button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
