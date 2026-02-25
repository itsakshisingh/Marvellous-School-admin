import { useState, useEffect } from 'react';
import { Plus, Search, Eye, X, UserCog, Edit, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { managerAPI } from '@/api/manager.api';
import { getPhotoUrl } from '@/lib/utils';
import './Managers.css';

export default function Managers() {
    const [managers, setManagers] = useState([]);
    const [filteredManagers, setFilteredManagers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedManager, setSelectedManager] = useState(null);
    const [managerTeachers, setManagerTeachers] = useState([]);
    const [loadingTeachers, setLoadingTeachers] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        phone: '',
        countryCode: '+91',
        dob: '',
        photo: null,
    });

    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        newThisMonth: 0,
    });

    useEffect(() => {
        fetchManagers();
    }, []);

    useEffect(() => {
        filterManagers();
        calculateStats();
    }, [managers, searchTerm]);

    const fetchManagers = async () => {
        try {
            setLoading(true);
            const data = await managerAPI.getAllManagers();
            setManagers(data || []);
            setFilteredManagers(data || []);
        } catch (error) {
            console.error('Error fetching managers:', error);
            setManagers([]);
            setFilteredManagers([]);
        } finally {
            setLoading(false);
        }
    };

    const calculateStats = () => {
        const total = managers.length;
        const active = managers.filter(m => m.isActive !== false).length;
        const newThisMonth = managers.filter(m => {
            if (!m.createdAt) return false;
            const created = new Date(m.createdAt);
            const now = new Date();
            return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
        }).length;

        setStats({ total, active, newThisMonth });
    };

    const filterManagers = () => {
        let filtered = [...managers];

        if (searchTerm) {
            filtered = filtered.filter(manager =>
                manager.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                manager.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                manager.phone?.includes(searchTerm)
            );
        }

        setFilteredManagers(filtered);
    };

    const handleAddManager = () => {
        setModalMode('create');
        setSelectedManager(null);
        setFormData({
            name: '',
            email: '',
            password: '',
            phone: '',
            countryCode: '+91',
            dob: '',
            photo: null,
        });
        setShowModal(true);
    };

    const handleViewManager = async (manager) => {
        console.log('👁️ Eye button clicked! Manager:', manager);
        setModalMode('view');
        setSelectedManager(manager);

        // Open modal immediately (don't wait for API)
        console.log('Setting showModal to true');
        setShowModal(true);

        // Fetch teachers for this manager in background
        setLoadingTeachers(true);
        setManagerTeachers([]);
        try {
            const teachers = await managerAPI.getManagerTeachers(manager._id);
            console.log('Teachers fetched:', teachers);
            setManagerTeachers(teachers || []);
        } catch (error) {
            console.error('Error fetching manager teachers:', error);
            setManagerTeachers([]);
        } finally {
            setLoadingTeachers(false);
        }
    };

    const handleEditManager = (manager) => {
        setModalMode('edit');
        setSelectedManager(manager);
        
        // Extract country code from phone if it exists
        let phoneNumber = manager.phone || '';
        let countryCode = '+91';
        
        if (phoneNumber.startsWith('+')) {
            const match = phoneNumber.match(/^(\+\d{1,4})/);
            if (match) {
                countryCode = match[1];
                phoneNumber = phoneNumber.substring(countryCode.length);
            }
        }
        
        setFormData({
            name: manager.name || '',
            email: manager.email || '',
            password: '', // Don't populate password for edit
            phone: phoneNumber,
            countryCode: countryCode,
            dob: manager.dob ? manager.dob.split('T')[0] : '', // Format date for input
            photo: null,
        });
        setShowModal(true);
    };

    const handleDeleteManager = async (managerId, managerName) => {
        if (!window.confirm(`Are you sure you want to delete manager "${managerName}"?`)) return;

        try {
            await managerAPI.deleteManager(managerId);
            alert('Manager deleted successfully!');
            fetchManagers();
        } catch (error) {
            console.error('Error deleting manager:', error);
            const errorMsg = error.response?.data?.message || 'Failed to delete manager.';
            alert(errorMsg);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            // Combine country code with phone number
            const fullPhone = formData.countryCode + formData.phone;
            
            if (modalMode === 'create') {
                // Validate required fields
                const requiredFields = ['name', 'email', 'password', 'phone', 'dob'];
                const missingFields = requiredFields.filter(field => !formData[field] || formData[field].trim() === '');

                if (missingFields.length > 0) {
                    alert(`Please fill in all required fields: ${missingFields.join(', ')}`);
                    return;
                }

                await managerAPI.registerManager({
                    ...formData,
                    phone: fullPhone
                });
                alert('Manager registered successfully!');
            } else if (modalMode === 'edit') {
                // Validate required fields for edit (password is optional)
                const requiredFields = ['name', 'email', 'phone'];
                const missingFields = requiredFields.filter(field => !formData[field] || formData[field].trim() === '');

                if (missingFields.length > 0) {
                    alert(`Please fill in all required fields: ${missingFields.join(', ')}`);
                    return;
                }

                // If photo is being updated, send as FormData
                if (formData.photo) {
                    const formDataToSend = new FormData();
                    formDataToSend.append('name', formData.name);
                    formDataToSend.append('email', formData.email);
                    formDataToSend.append('phone', fullPhone);
                    if (formData.password) {
                        formDataToSend.append('password', formData.password);
                    }
                    if (formData.dob) {
                        formDataToSend.append('dob', formData.dob);
                    }
                    formDataToSend.append('photo', formData.photo);
                    await managerAPI.updateManager(selectedManager._id, formDataToSend);
                } else {
                    // Send as JSON if no photo
                    const updateData = {
                        name: formData.name,
                        email: formData.email,
                        phone: fullPhone,
                    };
                    if (formData.password) {
                        updateData.password = formData.password;
                    }
                    if (formData.dob) {
                        updateData.dob = formData.dob;
                    }
                    await managerAPI.updateManager(selectedManager._id, updateData);
                }
                alert('Manager updated successfully!');
            }

            setShowModal(false);
            fetchManagers();
        } catch (error) {
            console.error('Error saving manager:', error);
            const errorMsg = error.response?.data?.message || 'Failed to save manager. Please check all fields.';
            alert(errorMsg);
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

    const getInitials = (name) => {
        if (!name || typeof name !== 'string') return 'M';
        const parts = name.trim().split(' ').filter(Boolean);
        if (parts.length === 0) return 'M';
        return parts.map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    if (loading) {
        return (
            <div className="managers-page">
                <div className="flex items-center justify-center h-64">
                    <div className="text-lg text-gray-500">Loading managers...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="managers-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Managers Management</h1>
                    <p className="page-description">Manage admin/manager user accounts</p>
                </div>
                <Button onClick={handleAddManager} className="btn-primary">
                    <Plus className="w-4 h-4" />
                    Add Manager
                </Button>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card purple">
                    <div className="stat-label">Total Managers</div>
                    <div className="stat-value">{stats.total}</div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-label">Active Managers</div>
                    <div className="stat-value">{stats.active}</div>
                </div>
                <div className="stat-card green">
                    <div className="stat-label">New This Month</div>
                    <div className="stat-value">{stats.newThisMonth}</div>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <div className="filters-section">
                        <div className="search-box">
                            <Search className="w-4 h-4 search-icon" />
                            <Input
                                type="text"
                                placeholder="Search managers by name, email, or phone..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="table-container">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Manager</th>
                                    <th>Phone</th>
                                    <th>Date of Birth</th>
                                    <th>Joined</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredManagers.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="py-8 text-center text-gray-500">
                                            No managers found
                                        </td>
                                    </tr>
                                ) : (
                                    filteredManagers.map((manager) => (
                                        <tr key={manager._id}>
                                            <td>
                                                <div className="manager-info">
                                                    <div className="manager-avatar" style={{ position: 'relative', overflow: 'hidden' }}>
                                                        {manager.photo ? (
                                                            <img
                                                                src={getPhotoUrl(manager.photo)}
                                                                alt={manager.name}
                                                                style={{
                                                                    width: '100%',
                                                                    height: '100%',
                                                                    objectFit: 'cover',
                                                                    position: 'absolute',
                                                                    top: 0,
                                                                    left: 0,
                                                                    borderRadius: '50%'
                                                                }}
                                                                onError={(e) => {
                                                                    e.target.style.display = 'none';
                                                                }}
                                                            />
                                                        ) : (
                                                            getInitials(manager.name)
                                                        )}
                                                    </div>
                                                    <div className="manager-details">
                                                        <span className="manager-name">{manager.name}</span>
                                                        <span className="manager-email">{manager.email}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>{manager.phone || 'N/A'}</td>
                                            <td>{formatDate(manager.dob)}</td>
                                            <td>{formatDate(manager.createdAt)}</td>
                                            <td>
                                                <Badge className={manager.isActive !== false ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}>
                                                    {manager.isActive !== false ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <div className="action-buttons">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleViewManager(manager)}
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleEditManager(manager)}
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDeleteManager(manager._id, manager.name)}
                                                        className="text-red-600 hover:text-red-700"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>

            {/* Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">
                                {modalMode === 'create' && 'Add New Manager'}
                                {modalMode === 'edit' && 'Edit Manager'}
                                {modalMode === 'view' && 'Manager Details'}
                            </h2>
                            <Button variant="ghost" size="sm" onClick={() => setShowModal(false)}>
                                <X className="w-4 h-4" />
                            </Button>
                        </div>

                        {modalMode === 'view' ? (
                            <div className="modal-body">
                                {/* Manager Photo */}
                                {selectedManager?.photo && (
                                    <div className="form-group mb-4 text-center">
                                        <img
                                            src={getPhotoUrl(selectedManager.photo)}
                                            alt={selectedManager.name}
                                            className="w-32 h-32 rounded-full object-cover mx-auto border-4 border-blue-200"
                                            onError={(e) => e.target.style.display = 'none'}
                                        />
                                    </div>
                                )}
                                <div className="form-group">
                                    <label>Name</label>
                                    <p className="font-medium">{selectedManager?.name}</p>
                                </div>
                                <div className="form-group">
                                    <label>Email</label>
                                    <p className="font-medium">{selectedManager?.email}</p>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Phone</label>
                                        <p className="font-medium">{selectedManager?.phone || 'N/A'}</p>
                                    </div>
                                    <div className="form-group">
                                        <label>Date of Birth</label>
                                        <p className="font-medium">{formatDate(selectedManager?.dob)}</p>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Role</label>
                                    <p className="font-medium capitalize">{selectedManager?.role || 'admin'}</p>
                                </div>
                                <div className="form-group">
                                    <label>Joined Date</label>
                                    <p className="font-medium">{formatDate(selectedManager?.createdAt)}</p>
                                </div>

                                {/* Teachers Section */}
                                <div className="form-group mt-4">
                                    <label className="flex items-center gap-2">
                                        <UserCog className="w-4 h-4" />
                                        Teachers Managed ({loadingTeachers ? '...' : managerTeachers.length})
                                    </label>
                                    {loadingTeachers ? (
                                        <div className="py-4 text-center text-gray-500">Loading teachers...</div>
                                    ) : managerTeachers.length === 0 ? (
                                        <div className="py-4 text-center text-gray-500">No teachers assigned</div>
                                    ) : (
                                        <div className="mt-2 space-y-2">
                                            {managerTeachers.map((teacher) => (
                                                <div key={teacher._id} className="p-3 border rounded bg-gray-50">
                                                    <div className="flex items-center gap-3">
                                                        <div className="manager-avatar" style={{ width: '40px', height: '40px', fontSize: '14px' }}>
                                                            {getInitials(teacher.name)}
                                                        </div>
                                                        <div className="flex-1">
                                                            <div className="font-medium">{teacher.name}</div>
                                                            <div className="text-xs text-gray-500">{teacher.email}</div>
                                                            {teacher.phone && (
                                                                <div className="text-xs text-gray-500">📞 {teacher.phone}</div>
                                                            )}
                                                        </div>
                                                        <Badge className="bg-blue-100 text-blue-700">Teacher</Badge>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body">
                                    <div className="form-group">
                                        <label>Full Name *</label>
                                        <Input
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            required
                                            placeholder="Enter manager full name"
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label>Email *</label>
                                        <Input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            required
                                            placeholder="manager@example.com"
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label>
                                            Password {modalMode === 'create' ? '*' : '(Optional - leave blank to keep current)'}
                                        </label>
                                        <Input
                                            type="password"
                                            name="password"
                                            value={formData.password}
                                            onChange={handleInputChange}
                                            required={modalMode === 'create'}
                                            placeholder={modalMode === 'create' ? "Strong password (min 8 characters)" : "Leave blank to keep current password"}
                                            minLength={8}
                                        />
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label>Phone *</label>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <select
                                                    name="countryCode"
                                                    value={formData.countryCode}
                                                    onChange={handleInputChange}
                                                    style={{
                                                        width: '100px',
                                                        padding: '8px',
                                                        border: '1px solid #e5e7eb',
                                                        borderRadius: '6px',
                                                        fontSize: '14px'
                                                    }}
                                                >
                                                    <option value="+91">🇮🇳 +91</option>
                                                    <option value="+1">🇺🇸 +1</option>
                                                    <option value="+44">🇬🇧 +44</option>
                                                    <option value="+61">🇦🇺 +61</option>
                                                    <option value="+971">🇦🇪 +971</option>
                                                    <option value="+65">🇸🇬 +65</option>
                                                    <option value="+60">🇲🇾 +60</option>
                                                    <option value="+92">🇵🇰 +92</option>
                                                    <option value="+880">🇧🇩 +880</option>
                                                    <option value="+94">🇱🇰 +94</option>
                                                    <option value="+977">🇳🇵 +977</option>
                                                </select>
                                                <Input
                                                    name="phone"
                                                    value={formData.phone}
                                                    onChange={handleInputChange}
                                                    required
                                                    placeholder="9876543210"
                                                    pattern="[0-9]{10}"
                                                    title="Please enter a valid 10-digit phone number"
                                                    style={{ flex: 1 }}
                                                />
                                            </div>
                                        </div>
                                        <div className="form-group">
                                            <label>
                                                Date of Birth {modalMode === 'create' ? '*' : ''}
                                            </label>
                                            <Input
                                                type="date"
                                                name="dob"
                                                value={formData.dob}
                                                onChange={handleInputChange}
                                                required={modalMode === 'create'}
                                            />
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label>Profile Photo</label>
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
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setShowModal(false)}
                                    >
                                        Cancel
                                    </Button>
                                    <Button type="submit" className="btn-primary">
                                        {modalMode === 'create' ? 'Create Manager' : 'Update Manager'}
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
