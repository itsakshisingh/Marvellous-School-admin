import { useState, useEffect, useMemo } from 'react';
import {
    Plus,
    Search,
    Eye,
    EyeOff,
    X,
    UserCog,
    UserCheck,
    UserX,
    Sparkles,
    Edit2,
    Trash2,
    ChevronLeft,
    ChevronRight,
    Download,
    Shield,
    ShieldOff,
    CheckCircle2,
    AlertCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { managerAPI } from '@/api/manager.api';
import { usersAPI } from '@/api/users.api';
import { hasPermission } from '@/config/permissions';
import { getPhotoUrl, parsePhoneAndCountryCode } from '@/lib/utils';
import './Managers.css';

export default function Managers() {
    const [managers, setManagers] = useState([]);
    const [filteredManagers, setFilteredManagers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'active', 'inactive'

    // Toast notification state
    const [toast, setToast] = useState(null);
    const showToast = (message, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => {
            setToast((prev) => (prev?.message === message ? null : prev));
        }, 3800);
    };
    
    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedManager, setSelectedManager] = useState(null);
    const [managerTeachers, setManagerTeachers] = useState([]);
    const [loadingTeachers, setLoadingTeachers] = useState(false);
    const [passwordVisible, setPasswordVisible] = useState({});
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        phone: '',
        countryCode: '+91',
        dob: '',
        photo: null,
    });

    const currentLoggedInRole = useMemo(() => {
        try {
            const uStr = localStorage.getItem('user');
            if (uStr) return (JSON.parse(uStr).role || '').toLowerCase();
        } catch (_) {}
        return '';
    }, []);

    const canCreateUser = useMemo(() => hasPermission(currentLoggedInRole, 'CREATE_USER'), [currentLoggedInRole]);
    const canEditUser = useMemo(() => hasPermission(currentLoggedInRole, 'EDIT_USER'), [currentLoggedInRole]);
    const canBlockUser = useMemo(() => hasPermission(currentLoggedInRole, 'BLOCK_USER'), [currentLoggedInRole]);
    const canDeleteUser = useMemo(() => hasPermission(currentLoggedInRole, 'DELETE_USER'), [currentLoggedInRole]);

    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        inactive: 0,
        newThisMonth: 0,
    });

    useEffect(() => {
        fetchManagers();
    }, []);

    useEffect(() => {
        filterManagers();
        calculateStats();
        setCurrentPage(1);
    }, [managers, searchTerm, statusFilter]);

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
        const inactive = managers.filter(m => m.isActive === false).length;
        const newThisMonth = managers.filter(m => {
            if (!m.createdAt) return false;
            const created = new Date(m.createdAt);
            const now = new Date();
            return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
        }).length;

        setStats({ total, active, inactive, newThisMonth });
    };

    const filterManagers = () => {
        let filtered = [...managers];

        if (statusFilter === 'active') {
            filtered = filtered.filter(manager => manager.isActive !== false);
        } else if (statusFilter === 'inactive') {
            filtered = filtered.filter(manager => manager.isActive === false);
        }

        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            filtered = filtered.filter(manager =>
                manager.name?.toLowerCase().includes(term) ||
                manager.email?.toLowerCase().includes(term) ||
                manager.phone?.includes(searchTerm)
            );
        }

        setFilteredManagers(filtered);
    };

    const calculateProfileCompletion = (manager) => {
        if (!manager || typeof manager !== 'object') return { percent: 0 };
        const checks = [manager.name, manager.email, manager.phone, manager.dob, manager.photo];
        const completed = checks.filter((val) => val && String(val).trim().length > 0).length;
        return { percent: Math.round((completed / checks.length) * 100) };
    };

    const handleToggleStatus = async (managerId, currentStatus) => {
        const nextStatus = currentStatus === false;
        try {
            await usersAPI.updateUserStatus(managerId, nextStatus);
            showToast(`Manager ${nextStatus ? 'activated' : 'deactivated'} successfully`);
            fetchManagers();
        } catch (error) {
            console.error('Error toggling manager status:', error);
            showToast(error.response?.data?.message || 'Failed to update manager status', 'error');
        }
    };

    const handleExportExcel = () => {
        if (filteredManagers.length === 0) {
            showToast('No managers to export', 'error');
            return;
        }
        const headers = ['Name', 'ID', 'Email', 'Phone', 'Date of Birth', 'Joined', 'Status'];
        const rows = filteredManagers.map((m) => [
            m.name || '',
            m._id ? String(m._id).slice(-6) : '',
            m.email || '',
            m.phone || '',
            m.dob ? formatDate(m.dob) : '',
            m.createdAt ? formatDate(m.createdAt) : '',
            m.isActive !== false ? 'Active' : 'Inactive'
        ]);
        const csvContent = [headers.join(','), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `managers_export_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast(`Exported ${filteredManagers.length} managers`);
    };

    const totalPages = Math.ceil(filteredManagers.length / pageSize) || 1;
    const paginatedManagers = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredManagers.slice(start, start + pageSize);
    }, [filteredManagers, currentPage, pageSize]);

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
        
        // Extract country code safely without swallowing digits
        const { countryCode, phoneNumber } = parsePhoneAndCountryCode(manager.phone);
        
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
        } else if (name === 'phone') {
            const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
            setFormData(prev => ({ ...prev, [name]: digitsOnly }));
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

    return (
        <div className="managers-page space-y-6">
            {/* Toast Notification */}
            {toast && (
                <div
                    className={`fixed top-5 right-5 z-[100] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${
                        toast.type === 'error'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                >
                    {toast.type === 'error' ? (
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    <span>{toast.message}</span>
                </div>
            )}

            {/* Page Title & Action Bar (Matching Users Page) */}
            <div className="page-header flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
                        All Managers
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">
                            Managers ({filteredManagers.length})
                        </span>
                    </h1>
                    <p className="text-sm text-slate-500">
                        Manage administrator and manager user accounts
                    </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    {canCreateUser && (
                        <Button
                            onClick={handleAddManager}
                            className="bg-purple-600 hover:bg-purple-700 text-white font-medium"
                        >
                            <Plus className="w-4 h-4 mr-1.5" />
                            Add New Manager
                        </Button>
                    )}
                    <Button
                        variant="outline"
                        onClick={handleExportExcel}
                        className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 font-semibold"
                    >
                        <Download className="w-4 h-4 mr-1.5 text-emerald-600" /> Export Excel
                    </Button>
                </div>
            </div>

            {/* Dashboard Cards (Matching Users Page) */}
            <div className="manager-stats-grid">
                <div className="manager-stat-card">
                    <div className="manager-stat-info">
                        <div className="stat-label">Total Managers</div>
                        <div className="stat-value">{stats.total}</div>
                    </div>
                    <div className="manager-stat-icon bg-purple-50 text-purple-600">
                        <UserCog className="w-6 h-6" />
                    </div>
                </div>

                <div className="manager-stat-card">
                    <div className="manager-stat-info">
                        <div className="stat-label">Active Managers</div>
                        <div className="stat-value text-emerald-600">{stats.active}</div>
                    </div>
                    <div className="manager-stat-icon bg-emerald-50 text-emerald-600">
                        <UserCheck className="w-6 h-6" />
                    </div>
                </div>

                <div className="manager-stat-card">
                    <div className="manager-stat-info">
                        <div className="stat-label">Inactive Managers</div>
                        <div className="stat-value text-rose-600">{stats.inactive}</div>
                    </div>
                    <div className="manager-stat-icon bg-rose-50 text-rose-600">
                        <UserX className="w-6 h-6" />
                    </div>
                </div>

                <div className="manager-stat-card">
                    <div className="manager-stat-info">
                        <div className="stat-label">New This Month</div>
                        <div className="stat-value text-sky-600">{stats.newThisMonth}</div>
                    </div>
                    <div className="manager-stat-icon bg-sky-50 text-sky-600">
                        <Sparkles className="w-6 h-6" />
                    </div>
                </div>
            </div>

            {/* Search, Filters & Table Card (Matching Users Page) */}
            <Card>
                <CardHeader className="p-4 border-b border-slate-100">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-center gap-3 flex-1 flex-wrap sm:flex-nowrap">
                            <div className="relative flex-1 min-w-[240px] max-w-md">
                                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
                                <Input
                                    type="text"
                                    placeholder="Search managers by name, email, or phone..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-9 pr-8 h-10 w-full text-sm bg-white border border-slate-200 rounded-lg shadow-sm"
                                />
                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchTerm('')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>

                            <select
                                className="h-10 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-sm shrink-0 cursor-pointer"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="all">All Statuses (Active & Inactive)</option>
                                <option value="active">Active Managers Only</option>
                                <option value="inactive">Inactive / Blocked Only</option>
                            </select>

                            {(searchTerm || statusFilter !== 'all') && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        setSearchTerm('');
                                        setStatusFilter('all');
                                    }}
                                    className="h-10 px-3 text-xs text-slate-500 hover:text-slate-700 shrink-0"
                                >
                                    Reset
                                </Button>
                            )}
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex items-center justify-center py-16">
                            <div className="text-center">
                                <div className="w-10 h-10 mx-auto mb-3 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                                <p className="text-xs text-slate-500 font-medium">Loading manager records...</p>
                            </div>
                        </div>
                    ) : paginatedManagers.length === 0 ? (
                        <div className="py-16 text-center text-slate-400 text-sm">
                            <UserCog className="w-8 h-8 mx-auto mb-2 opacity-40" />
                            No manager accounts found matching your filter criteria.
                        </div>
                    ) : (
                        <div className="table-container">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th style={{ width: '60px' }} className="text-center">Photo</th>
                                        <th style={{ minWidth: '160px' }}>Name</th>
                                        <th style={{ minWidth: '100px' }}>ID / Code</th>
                                        <th style={{ minWidth: '190px' }}>Email</th>
                                        <th style={{ minWidth: '130px' }}>Phone</th>
                                        <th style={{ minWidth: '130px' }}>Password</th>
                                        <th style={{ minWidth: '115px' }}>Date of Birth</th>
                                        <th style={{ minWidth: '115px' }}>Joined</th>
                                        <th style={{ minWidth: '120px' }}>Progress</th>
                                        <th style={{ minWidth: '100px' }} className="text-center">Status</th>
                                        <th style={{ minWidth: '160px', width: '160px' }} className="text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedManagers.map((manager) => {
                                        const initials = getInitials(manager.name);
                                        const completion = calculateProfileCompletion(manager);
                                        return (
                                            <tr
                                                key={manager._id}
                                                style={{
                                                    backgroundColor: manager.isActive === false ? '#fff5f5' : undefined,
                                                    borderLeft: manager.isActive === false ? '3px solid #ef4444' : undefined
                                                }}
                                            >
                                                {/* Photo */}
                                                <td>
                                                    <div
                                                        className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 text-white font-bold text-xs flex items-center justify-center overflow-hidden shrink-0 shadow-sm mx-auto"
                                                        title={manager.name || 'Manager'}
                                                    >
                                                        {manager.photo ? (
                                                            <img
                                                                src={getPhotoUrl(manager.photo)}
                                                                alt={manager.name || 'Manager'}
                                                                className="w-full h-full object-cover"
                                                                onError={(e) => { e.target.style.display = 'none'; }}
                                                            />
                                                        ) : (
                                                            initials
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Name */}
                                                <td>
                                                    <div className="font-semibold text-slate-900 text-sm whitespace-nowrap">
                                                        {manager.name || 'Unnamed Manager'}
                                                    </div>
                                                </td>

                                                {/* ID / Code */}
                                                <td>
                                                    <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 whitespace-nowrap">
                                                        {manager.code || (manager._id ? String(manager._id).slice(-6) : 'N/A')}
                                                    </span>
                                                </td>

                                                {/* Email */}
                                                <td>
                                                    <span
                                                        className="text-xs text-slate-700 font-mono truncate max-w-[190px] block"
                                                        title={manager.email || 'N/A'}
                                                    >
                                                        {manager.email || 'N/A'}
                                                    </span>
                                                </td>

                                                {/* Phone */}
                                                <td>
                                                    <span
                                                        className="text-xs text-slate-700 font-mono truncate max-w-[130px] block"
                                                        title={manager.phone || 'N/A'}
                                                    >
                                                        {manager.phone || 'N/A'}
                                                    </span>
                                                </td>

                                                {/* Password */}
                                                <td>
                                                    <div className="flex items-center gap-1.5 font-mono text-xs text-slate-700">
                                                        <span>
                                                            {passwordVisible[manager._id]
                                                                ? (manager.rawPassword || 'N/A')
                                                                : '••••••••'}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setPasswordVisible((prev) => ({
                                                                    ...prev,
                                                                    [manager._id]: !prev[manager._id]
                                                                }))
                                                            }
                                                            className="text-slate-400 hover:text-slate-700"
                                                            title={passwordVisible[manager._id] ? 'Hide Password' : 'Show Password'}
                                                        >
                                                            {passwordVisible[manager._id] ? (
                                                                <EyeOff className="w-3.5 h-3.5" />
                                                            ) : (
                                                                <Eye className="w-3.5 h-3.5" />
                                                            )}
                                                        </button>
                                                    </div>
                                                </td>

                                                {/* Date of Birth */}
                                                <td>
                                                    <span className="text-xs text-slate-600 whitespace-nowrap">
                                                        {formatDate(manager.dob)}
                                                    </span>
                                                </td>

                                                {/* Joined */}
                                                <td>
                                                    <span className="text-xs text-slate-600 whitespace-nowrap">
                                                        {formatDate(manager.createdAt)}
                                                    </span>
                                                </td>

                                                {/* Progress */}
                                                <td>
                                                    <div className="manager-progress-wrap" title={`${completion.percent}% completed`}>
                                                        <div className="manager-progress-bar">
                                                            <div
                                                                className="manager-progress-fill"
                                                                style={{
                                                                    width: `${completion.percent}%`,
                                                                    backgroundColor:
                                                                        completion.percent >= 90
                                                                            ? '#10b981'
                                                                            : completion.percent >= 60
                                                                            ? '#3b82f6'
                                                                            : '#f59e0b'
                                                                }}
                                                            />
                                                        </div>
                                                        <span className="text-[11px] font-bold text-slate-700 whitespace-nowrap">
                                                            {completion.percent}%
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* Status */}
                                                <td className="text-center">
                                                    <Badge
                                                        className={`cursor-pointer text-[11px] font-semibold whitespace-nowrap ${
                                                            manager.isActive !== false
                                                                ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                                                                : 'bg-rose-100 text-rose-700 border-rose-200'
                                                        }`}
                                                        onClick={() => handleToggleStatus(manager._id, manager.isActive)}
                                                        title="Click to toggle status"
                                                    >
                                                        {manager.isActive !== false ? (
                                                            <span className="flex items-center gap-1">
                                                                <UserCheck className="w-3 h-3" /> Active
                                                            </span>
                                                        ) : (
                                                            <span className="flex items-center gap-1">
                                                                <UserX className="w-3 h-3" /> Inactive
                                                            </span>
                                                        )}
                                                    </Badge>
                                                </td>

                                                {/* Actions */}
                                                <td className="text-right whitespace-nowrap">
                                                    <div className="action-buttons">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleViewManager(manager)}
                                                            title="View Details"
                                                            className="action-btn btn-view"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </button>

                                                        {canEditUser && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleEditManager(manager)}
                                                                title="Edit Manager"
                                                                className="action-btn btn-edit"
                                                            >
                                                                <Edit2 className="w-4 h-4" />
                                                            </button>
                                                        )}

                                                        {canBlockUser && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleToggleStatus(manager._id, manager.isActive)}
                                                                title={manager.isActive === false ? 'Unblock Manager' : 'Block Manager'}
                                                                className="action-btn btn-block"
                                                            >
                                                                {manager.isActive === false ? (
                                                                    <ShieldOff className="w-4 h-4 text-rose-600" />
                                                                ) : (
                                                                    <Shield className="w-4 h-4 text-slate-600" />
                                                                )}
                                                            </button>
                                                        )}

                                                        {canDeleteUser && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteManager(manager._id, manager.name)}
                                                                title="Delete Manager"
                                                                className="action-btn btn-delete"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Pagination (Matching Users Page) */}
                    <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                        <div className="flex items-center gap-3">
                            <div>
                                Showing{' '}
                                <span className="font-semibold text-slate-800">
                                    {filteredManagers.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
                                </span>{' '}
                                to{' '}
                                <span className="font-semibold text-slate-800">
                                    {Math.min(currentPage * pageSize, filteredManagers.length)}
                                </span>{' '}
                                of <span className="font-semibold text-slate-800">{filteredManagers.length}</span> entries
                            </div>
                            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
                                <span>Show:</span>
                                <select
                                    value={pageSize}
                                    onChange={(e) => {
                                        setPageSize(Number(e.target.value));
                                        setCurrentPage(1);
                                    }}
                                    className="h-7 px-2 border border-slate-200 rounded text-xs bg-white text-slate-700 font-medium cursor-pointer focus:outline-none focus:ring-1 focus:ring-purple-500"
                                >
                                    <option value={10}>10</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                </select>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                disabled={currentPage <= 1}
                                className="h-8 text-xs font-semibold"
                            >
                                <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Previous
                            </Button>
                            <span className="px-2 font-medium">
                                Page {currentPage} of {totalPages}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                disabled={currentPage >= totalPages}
                                className="h-8 text-xs font-semibold"
                            >
                                Next <ChevronRight className="w-3.5 h-3.5 ml-1" />
                            </Button>
                        </div>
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
                                                    <option value="+91">+91 (IN)</option>
                                                    <option value="+1">+1 (US)</option>
                                                    <option value="+44">+44 (UK)</option>
                                                    <option value="+61">+61 (AU)</option>
                                                    <option value="+971">+971 (AE)</option>
                                                    <option value="+65">+65 (SG)</option>
                                                    <option value="+60">+60 (MY)</option>
                                                    <option value="+92">+92 (PK)</option>
                                                    <option value="+880">+880 (BD)</option>
                                                    <option value="+94">+94 (LK)</option>
                                                    <option value="+977">+977 (NP)</option>
                                                </select>
                                                <Input
                                                    type="tel"
                                                    name="phone"
                                                    value={formData.phone}
                                                    onChange={handleInputChange}
                                                    required
                                                    maxLength={10}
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
