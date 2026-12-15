import { useState, useEffect, useMemo } from 'react';
import {
    Search,
    Edit2,
    Trash2,
    Eye,
    EyeOff,
    X,
    GraduationCap,
    UserCheck,
    UserX,
    Sparkles,
    ChevronLeft,
    ChevronRight,
    Download,
    MessageSquare,
    Shield,
    ShieldOff,
    CheckCircle2,
    AlertCircle,
    Plus,
    Users
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { employeesAPI } from '@/api/employees.api';
import { usersAPI } from '@/api/users.api';
import { hasPermission } from '@/config/permissions';
import { getPhotoUrl } from '@/lib/utils';
import './Teachers.css';

export default function Teachers() {
    const [teachers, setTeachers] = useState([]);
    const [filteredTeachers, setFilteredTeachers] = useState([]);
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
    const [passwordVisible, setPasswordVisible] = useState({});
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('view');
    const [selectedTeacher, setSelectedTeacher] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        firstName: '',
        lastName: '',
        username: '',
        email: '',
        phone: '',
        whatsappNumber: '',
        designation: '',
        gender: 'male',
        dob: '',
        fatherName: '',
        schoolName: '',
        className: '',
        address: '',
        billingAddress: '',
        password: '',
        isActive: true,
        photo: null
    });

    // Student counts & Link Students modal state
    const [studentCounts, setStudentCounts] = useState({});
    const [showLinkModal, setShowLinkModal] = useState(false);
    const [linkingTeacher, setLinkingTeacher] = useState(null);
    const [allStudentsList, setAllStudentsList] = useState([]);
    const [selectedStudentIds, setSelectedStudentIds] = useState([]);
    const [studentSearch, setStudentSearch] = useState('');
    const [linkingLoading, setLinkingLoading] = useState(false);
    const [savingStudentLinks, setSavingStudentLinks] = useState(false);

    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        inactive: 0,
        newThisMonth: 0,
    });

    const currentLoggedInRole = useMemo(() => {
        try {
            const uStr = localStorage.getItem('user');
            if (uStr) return (JSON.parse(uStr).role || '').toLowerCase();
        } catch (_) {}
        return '';
    }, []);

    const canEditUser = useMemo(() => hasPermission(currentLoggedInRole, 'EDIT_USER'), [currentLoggedInRole]);
    const canBlockUser = useMemo(() => hasPermission(currentLoggedInRole, 'BLOCK_USER'), [currentLoggedInRole]);
    const canDeleteUser = useMemo(() => hasPermission(currentLoggedInRole, 'DELETE_USER'), [currentLoggedInRole]);

    useEffect(() => {
        fetchTeachers();
    }, []);

    useEffect(() => {
        filterTeachers();
        calculateStats();
        setCurrentPage(1);
    }, [teachers, searchTerm, statusFilter]);

    const fetchTeachers = async () => {
        try {
            setLoading(true);
            const [teachersRes, studentsRes] = await Promise.all([
                employeesAPI.getAllEmployees(),
                usersAPI.getAllUsers({ role: 'student' }).catch(() => [])
            ]);
            // Filter only teachers
            const teachersList = Array.isArray(teachersRes) ? teachersRes.filter(user => user.role === 'teacher') : [];
            setTeachers(teachersList);
            setFilteredTeachers(teachersList);

            // Compute student counts per teacher
            const studentsArr = Array.isArray(studentsRes) ? studentsRes : (studentsRes?.users || []);
            const counts = {};
            for (const st of studentsArr) {
                const tId = st.createdBy?._id || st.createdBy;
                if (tId) {
                    counts[tId] = (counts[tId] || 0) + 1;
                }
            }
            setStudentCounts(counts);
        } catch (error) {
            console.error('Error fetching teachers:', error);
            setTeachers([]);
            setFilteredTeachers([]);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = () => {
        setSelectedTeacher(null);
        setFormData({
            name: '',
            firstName: '',
            lastName: '',
            username: '',
            email: '',
            phone: '',
            whatsappNumber: '',
            designation: '',
            gender: 'male',
            dob: '',
            fatherName: '',
            schoolName: '',
            className: '',
            address: '',
            billingAddress: '',
            password: '',
            isActive: true,
            photo: null
        });
        setModalMode('create');
        setShowModal(true);
    };

    const handleOpenLinkStudents = async (teacher) => {
        setLinkingTeacher(teacher);
        setStudentSearch('');
        setSelectedStudentIds([]);
        setShowLinkModal(true);
        setLinkingLoading(true);
        try {
            const res = await usersAPI.getTeacherStudents(teacher._id);
            setAllStudentsList(res?.students || []);
            setSelectedStudentIds(res?.linkedStudentIds || []);
        } catch (err) {
            showToast('Failed to load students list', 'error');
        } finally {
            setLinkingLoading(false);
        }
    };

    const handleSaveStudentLinks = async () => {
        if (!linkingTeacher) return;
        try {
            setSavingStudentLinks(true);
            await usersAPI.linkStudentsToTeacher(linkingTeacher._id, selectedStudentIds);
            showToast(`Linked ${selectedStudentIds.length} student(s) to ${linkingTeacher.name}`);
            setShowLinkModal(false);
            fetchTeachers();
        } catch (err) {
            showToast(err?.response?.data?.message || 'Failed to link students', 'error');
        } finally {
            setSavingStudentLinks(false);
        }
    };

    const calculateStats = () => {
        const total = teachers.length;
        const active = teachers.filter(t => t.isActive !== false).length;
        const inactive = teachers.filter(t => t.isActive === false).length;
        const newThisMonth = teachers.filter(t => {
            if (!t.createdAt) return false;
            const created = new Date(t.createdAt);
            const now = new Date();
            return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
        }).length;

        setStats({ total, active, inactive, newThisMonth });
    };

    const filterTeachers = () => {
        let filtered = [...teachers];

        if (statusFilter === 'active') {
            filtered = filtered.filter(teacher => teacher.isActive !== false);
        } else if (statusFilter === 'inactive') {
            filtered = filtered.filter(teacher => teacher.isActive === false);
        }

        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            filtered = filtered.filter(teacher =>
                teacher.name?.toLowerCase().includes(term) ||
                teacher.email?.toLowerCase().includes(term) ||
                teacher.phone?.includes(searchTerm)
            );
        }

        setFilteredTeachers(filtered);
    };

    const calculateProfileCompletion = (teacher) => {
        if (!teacher || typeof teacher !== 'object') return { percent: 0 };
        const checks = [
            teacher.name,
            teacher.email,
            teacher.phone,
            teacher.whatsappNumber,
            teacher.photo,
            teacher.designation,
            teacher.dob,
            teacher.billingAddress || teacher.address
        ];
        const completed = checks.filter((val) => val && String(val).trim().length > 0).length;
        return { percent: Math.round((completed / checks.length) * 100) };
    };

    const formatWhatsAppNumber = (whatsappNumber) => {
        if (!whatsappNumber) return '';
        let digits = String(whatsappNumber).replace(/\D/g, '');
        if (digits.length > 12) {
            digits = '91' + digits.slice(-10);
        } else if (digits.length === 10) {
            digits = '91' + digits;
        }
        return digits;
    };

    const handleToggleStatus = async (teacherId, currentStatus) => {
        const nextStatus = currentStatus === false;
        try {
            await usersAPI.updateUserStatus(teacherId, nextStatus);
            showToast(`Teacher ${nextStatus ? 'activated' : 'deactivated'} successfully`);
            fetchTeachers();
        } catch (error) {
            console.error('Error toggling teacher status:', error);
            showToast(error.response?.data?.message || 'Failed to update teacher status', 'error');
        }
    };

    const handleExportExcel = () => {
        if (filteredTeachers.length === 0) {
            showToast('No teachers to export', 'error');
            return;
        }
        const headers = ['Name', 'ID', 'Email', 'Phone', 'WhatsApp', 'Joined', 'Status'];
        const rows = filteredTeachers.map((t) => [
            t.name || '',
            t.code || (t._id ? String(t._id).slice(-6) : ''),
            t.email || '',
            t.phone || '',
            t.whatsappNumber || '',
            t.createdAt ? new Date(t.createdAt).toLocaleDateString() : '',
            t.isActive !== false ? 'Active' : 'Inactive'
        ]);
        const csvContent = [headers.join(','), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `teachers_export_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast(`Exported ${filteredTeachers.length} teachers`);
    };

    const totalPages = Math.ceil(filteredTeachers.length / pageSize) || 1;
    const paginatedTeachers = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredTeachers.slice(start, start + pageSize);
    }, [filteredTeachers, currentPage, pageSize]);

    const handleView = (teacher) => {
        setSelectedTeacher(teacher);
        setModalMode('view');
        setShowModal(true);
    };

    const handleEdit = (teacher) => {
        setSelectedTeacher(teacher);
        setFormData({
            name: teacher.name || '',
            firstName: teacher.firstName || '',
            lastName: teacher.lastName || '',
            username: teacher.username || '',
            email: teacher.email || '',
            phone: teacher.phone || '',
            whatsappNumber: teacher.whatsappNumber || '',
            designation: teacher.designation || '',
            gender: teacher.gender || 'male',
            dob: teacher.dob ? teacher.dob.split('T')[0] : '',
            fatherName: teacher.fatherName || '',
            schoolName: teacher.schoolName || '',
            className: teacher.className || '',
            address: teacher.address || '',
            billingAddress: teacher.billingAddress || '',
            isActive: teacher.isActive !== undefined ? teacher.isActive : true,
            photo: null
        });
        setModalMode('edit');
        setShowModal(true);
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('name', formData.name);
            if (formData.firstName) formDataToSend.append('firstName', formData.firstName);
            if (formData.lastName) formDataToSend.append('lastName', formData.lastName);
            formDataToSend.append('username', formData.username);
            formDataToSend.append('email', formData.email);
            formDataToSend.append('phone', formData.phone);
            if (formData.whatsappNumber) formDataToSend.append('whatsappNumber', formData.whatsappNumber);
            if (formData.designation) formDataToSend.append('designation', formData.designation);
            formDataToSend.append('gender', formData.gender);
            if (formData.dob) formDataToSend.append('dob', formData.dob);
            if (formData.fatherName) formDataToSend.append('fatherName', formData.fatherName);
            if (formData.schoolName) formDataToSend.append('schoolName', formData.schoolName);
            if (formData.className) formDataToSend.append('className', formData.className);
            if (formData.address) formDataToSend.append('address', formData.address);
            if (formData.billingAddress) formDataToSend.append('billingAddress', formData.billingAddress);
            formDataToSend.append('isActive', formData.isActive);
            if (formData.photo) formDataToSend.append('photo', formData.photo);

            if (modalMode === 'create') {
                formDataToSend.append('role', 'teacher');
                formDataToSend.append('password', formData.password);
                await usersAPI.createTeacher(formDataToSend);
                showToast('Teacher created successfully!');
            } else {
                await employeesAPI.updateTeacherProfile(selectedTeacher._id, formDataToSend);
                showToast('Teacher updated successfully!');
            }
            closeModal();
            fetchTeachers();
        } catch (error) {
            console.error('Error saving teacher:', error);
            showToast(error.response?.data?.message || `Failed to ${modalMode === 'create' ? 'create' : 'update'} teacher`, 'error');
        }
    };

    const handleDelete = async (teacherId) => {
        if (!window.confirm('Are you sure you want to delete this teacher?')) return;

        try {
            await employeesAPI.deleteEmployee(teacherId);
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
            firstName: '',
            lastName: '',
            username: '',
            email: '',
            phone: '',
            whatsappNumber: '',
            designation: '',
            gender: 'male',
            dob: '',
            fatherName: '',
            schoolName: '',
            className: '',
            address: '',
            billingAddress: '',
            isActive: true,
            photo: null
        });
    };

    return (
        <div className="teachers-container space-y-6">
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
                        All Teachers
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">
                            Teachers ({filteredTeachers.length})
                        </span>
                    </h1>
                    <p className="text-sm text-slate-500">
                        Manage teacher profiles, qualifications, and account status
                    </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    <Button
                        onClick={handleCreate}
                        className="bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-sm"
                    >
                        <Plus className="w-4 h-4 mr-1.5" /> Add Teacher
                    </Button>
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
            <div className="teacher-stats-grid">
                <div className="teacher-stat-card">
                    <div className="teacher-stat-info">
                        <div className="stat-label">Total Teachers</div>
                        <div className="stat-value">{stats.total}</div>
                    </div>
                    <div className="teacher-stat-icon bg-purple-50 text-purple-600">
                        <GraduationCap className="w-6 h-6" />
                    </div>
                </div>

                <div className="teacher-stat-card">
                    <div className="teacher-stat-info">
                        <div className="stat-label">Active Teachers</div>
                        <div className="stat-value text-emerald-600">{stats.active}</div>
                    </div>
                    <div className="teacher-stat-icon bg-emerald-50 text-emerald-600">
                        <UserCheck className="w-6 h-6" />
                    </div>
                </div>

                <div className="teacher-stat-card">
                    <div className="teacher-stat-info">
                        <div className="stat-label">Inactive Teachers</div>
                        <div className="stat-value text-rose-600">{stats.inactive}</div>
                    </div>
                    <div className="teacher-stat-icon bg-rose-50 text-rose-600">
                        <UserX className="w-6 h-6" />
                    </div>
                </div>

                <div className="teacher-stat-card">
                    <div className="teacher-stat-info">
                        <div className="stat-label">New This Month</div>
                        <div className="stat-value text-sky-600">{stats.newThisMonth}</div>
                    </div>
                    <div className="teacher-stat-icon bg-sky-50 text-sky-600">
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
                                    placeholder="Search teachers by name, email, or phone..."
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
                                <option value="active">Active Teachers Only</option>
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
                                <p className="text-xs text-slate-500 font-medium">Loading teacher records...</p>
                            </div>
                        </div>
                    ) : paginatedTeachers.length === 0 ? (
                        <div className="py-16 text-center text-slate-400 text-sm">
                            <GraduationCap className="w-8 h-8 mx-auto mb-2 opacity-40" />
                            No teacher accounts found matching your filter criteria.
                        </div>
                    ) : (
                        <>
                            <div className="table-container">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th style={{ width: '60px' }} className="text-center">Photo</th>
                                            <th style={{ minWidth: '160px' }}>Name</th>
                                            <th style={{ minWidth: '100px' }}>ID / Code</th>
                                            <th style={{ minWidth: '190px' }}>Email</th>
                                            <th style={{ minWidth: '130px' }}>Password</th>
                                            <th style={{ minWidth: '130px' }}>Phone</th>
                                            <th style={{ minWidth: '130px' }}>WhatsApp</th>
                                            <th style={{ minWidth: '110px' }}>Joined</th>
                                            <th style={{ minWidth: '110px' }} className="text-center">Students</th>
                                            <th style={{ minWidth: '120px' }}>Progress</th>
                                            <th style={{ minWidth: '100px' }} className="text-center">Status</th>
                                            <th style={{ minWidth: '160px', width: '160px' }} className="text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {paginatedTeachers.map((teacher) => {
                                            const initials = getInitials(teacher.name);
                                            const completion = calculateProfileCompletion(teacher);
                                            return (
                                                <tr
                                                    key={teacher._id}
                                                    style={{
                                                        backgroundColor: teacher.isActive === false ? '#fff5f5' : undefined,
                                                        borderLeft: teacher.isActive === false ? '3px solid #ef4444' : undefined
                                                    }}
                                                >
                                                    {/* Photo */}
                                                    <td>
                                                        <div
                                                            className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 text-white font-bold text-xs flex items-center justify-center overflow-hidden shrink-0 shadow-sm mx-auto"
                                                            title={teacher.name || 'Teacher'}
                                                        >
                                                            {teacher.photo ? (
                                                                <img
                                                                    src={getPhotoUrl(teacher.photo)}
                                                                    alt={teacher.name || 'Teacher'}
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
                                                            {teacher.name || 'Unknown Teacher'}
                                                        </div>
                                                    </td>

                                                    {/* ID / Code */}
                                                    <td>
                                                        <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 whitespace-nowrap">
                                                            {teacher.code || (teacher._id ? String(teacher._id).slice(-6) : 'N/A')}
                                                        </span>
                                                    </td>

                                                    {/* Email */}
                                                    <td>
                                                        <span
                                                            className="text-xs text-slate-700 font-mono truncate max-w-[190px] block"
                                                            title={teacher.email || 'N/A'}
                                                        >
                                                            {teacher.email || 'N/A'}
                                                        </span>
                                                    </td>

                                                    {/* Password */}
                                                    <td>
                                                        <div className="flex items-center gap-1.5 font-mono text-xs text-slate-700">
                                                            <span>
                                                                {passwordVisible[teacher._id]
                                                                    ? (teacher.rawPassword || 'N/A')
                                                                    : '••••••••'}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setPasswordVisible((prev) => ({
                                                                        ...prev,
                                                                        [teacher._id]: !prev[teacher._id]
                                                                    }))
                                                                }
                                                                className="text-slate-400 hover:text-slate-700"
                                                                title={passwordVisible[teacher._id] ? 'Hide Password' : 'Show Password'}
                                                            >
                                                                {passwordVisible[teacher._id] ? (
                                                                    <EyeOff className="w-3.5 h-3.5" />
                                                                ) : (
                                                                    <Eye className="w-3.5 h-3.5" />
                                                                )}
                                                            </button>
                                                        </div>
                                                    </td>

                                                    {/* Phone */}
                                                    <td>
                                                        <span
                                                            className="text-xs text-slate-700 font-mono truncate max-w-[130px] block"
                                                            title={teacher.phone || 'N/A'}
                                                        >
                                                            {teacher.phone || 'N/A'}
                                                        </span>
                                                    </td>

                                                    {/* WhatsApp */}
                                                    <td>
                                                        {teacher.whatsappNumber ? (
                                                            <a
                                                                href={`https://api.whatsapp.com/send?phone=${formatWhatsAppNumber(teacher.whatsappNumber)}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-1 text-xs text-emerald-600 font-semibold hover:underline whitespace-nowrap"
                                                                title={`Chat on WhatsApp: ${teacher.whatsappNumber}`}
                                                            >
                                                                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                                                                <span className="truncate max-w-[115px]">{teacher.whatsappNumber}</span>
                                                            </a>
                                                        ) : (
                                                            <span className="text-xs text-slate-400">Not set</span>
                                                        )}
                                                    </td>

                                                    {/* Joined */}
                                                    <td>
                                                        <span className="text-xs text-slate-600 whitespace-nowrap">
                                                            {teacher.createdAt ? new Date(teacher.createdAt).toLocaleDateString() : 'N/A'}
                                                        </span>
                                                    </td>

                                                    {/* Students Count */}
                                                    <td className="text-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenLinkStudents(teacher)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                                                            title="Click to view or link students"
                                                        >
                                                            <Users className="w-3 h-3" />
                                                            {studentCounts[teacher._id] || 0} Students
                                                        </button>
                                                    </td>

                                                    {/* Progress */}
                                                    <td>
                                                        <div className="teacher-progress-wrap" title={`${completion.percent}% completed`}>
                                                            <div className="teacher-progress-bar">
                                                                <div
                                                                    className="teacher-progress-fill"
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
                                                                teacher.isActive !== false
                                                                    ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                                                                    : 'bg-rose-100 text-rose-700 border-rose-200'
                                                            }`}
                                                            onClick={() => handleToggleStatus(teacher._id, teacher.isActive)}
                                                            title="Click to toggle status"
                                                        >
                                                            {teacher.isActive !== false ? (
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
                                                                onClick={() => handleOpenLinkStudents(teacher)}
                                                                title="Link Students"
                                                                className="action-btn text-blue-600 hover:bg-blue-50"
                                                            >
                                                                <Users className="w-4 h-4" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleView(teacher)}
                                                                title="View Details"
                                                                className="action-btn btn-view"
                                                            >
                                                                <Eye className="w-4 h-4" />
                                                            </button>

                                                            {canEditUser && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleEdit(teacher)}
                                                                    title="Edit Teacher"
                                                                    className="action-btn btn-edit"
                                                                >
                                                                    <Edit2 className="w-4 h-4" />
                                                                </button>
                                                            )}

                                                            {canBlockUser && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleToggleStatus(teacher._id, teacher.isActive)}
                                                                    title={teacher.isActive === false ? 'Unblock Teacher' : 'Block Teacher'}
                                                                    className="action-btn btn-block"
                                                                >
                                                                    {teacher.isActive === false ? (
                                                                        <ShieldOff className="w-4 h-4 text-rose-600" />
                                                                    ) : (
                                                                        <Shield className="w-4 h-4 text-slate-600" />
                                                                    )}
                                                                </button>
                                                            )}

                                                            {canDeleteUser && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDelete(teacher._id)}
                                                                    title="Delete Teacher"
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

                            {/* Pagination (Matching Users Page) */}
                            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                                <div className="flex items-center gap-3">
                                    <div>
                                        Showing{' '}
                                        <span className="font-semibold text-slate-800">
                                            {filteredTeachers.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
                                        </span>{' '}
                                        to{' '}
                                        <span className="font-semibold text-slate-800">
                                            {Math.min(currentPage * pageSize, filteredTeachers.length)}
                                        </span>{' '}
                                        of <span className="font-semibold text-slate-800">{filteredTeachers.length}</span> entries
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
                        </>
                    )}
                </CardContent>
            </Card>

            {/* View/Edit/Create Modal */}
            {showModal && (modalMode === 'create' || selectedTeacher) && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>
                                {modalMode === 'create'
                                    ? 'Add New Teacher'
                                    : modalMode === 'edit'
                                    ? 'Edit Teacher'
                                    : 'Teacher Details'}
                            </h2>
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
                                        <strong>Full Name:</strong>
                                        <span>{selectedTeacher.name}</span>
                                    </div>
                                    {selectedTeacher.firstName && (
                                        <div className="detail-row">
                                            <strong>First Name:</strong>
                                            <span>{selectedTeacher.firstName}</span>
                                        </div>
                                    )}
                                    {selectedTeacher.lastName && (
                                        <div className="detail-row">
                                            <strong>Last Name:</strong>
                                            <span>{selectedTeacher.lastName}</span>
                                        </div>
                                    )}
                                    <div className="detail-row">
                                        <strong>Username:</strong>
                                        <span>{selectedTeacher.username || 'N/A'}</span>
                                    </div>
                                    <div className="detail-row">
                                        <strong>Email:</strong>
                                        <span>{selectedTeacher.email}</span>
                                    </div>
                                    <div className="detail-row">
                                        <strong>Password:</strong>
                                        <span className="font-mono">{selectedTeacher.rawPassword || 'N/A'}</span>
                                    </div>
                                    <div className="detail-row">
                                        <strong>Phone:</strong>
                                        <span>{selectedTeacher.phone || 'N/A'}</span>
                                    </div>
                                    {selectedTeacher.whatsappNumber && (
                                        <div className="detail-row">
                                            <strong>WhatsApp:</strong>
                                            <span>{selectedTeacher.whatsappNumber}</span>
                                        </div>
                                    )}
                                    {selectedTeacher.designation && (
                                        <div className="detail-row">
                                            <strong>Designation:</strong>
                                            <span>{selectedTeacher.designation}</span>
                                        </div>
                                    )}
                                    <div className="detail-row">
                                        <strong>Gender:</strong>
                                        <span className="capitalize">{selectedTeacher.gender || 'N/A'}</span>
                                    </div>
                                    <div className="detail-row">
                                        <strong>Date of Birth:</strong>
                                        <span>{selectedTeacher.dob ? new Date(selectedTeacher.dob).toLocaleDateString() : 'N/A'}</span>
                                    </div>
                                    {selectedTeacher.fatherName && (
                                        <div className="detail-row">
                                            <strong>Father's Name:</strong>
                                            <span>{selectedTeacher.fatherName}</span>
                                        </div>
                                    )}
                                    {selectedTeacher.schoolName && (
                                        <div className="detail-row">
                                            <strong>School Name:</strong>
                                            <span>{selectedTeacher.schoolName}</span>
                                        </div>
                                    )}
                                    {selectedTeacher.className && (
                                        <div className="detail-row">
                                            <strong>Class Name:</strong>
                                            <span>{selectedTeacher.className}</span>
                                        </div>
                                    )}
                                    {selectedTeacher.address && (
                                        <div className="detail-row">
                                            <strong>Address:</strong>
                                            <span>{selectedTeacher.address}</span>
                                        </div>
                                    )}
                                    {selectedTeacher.billingAddress && (
                                        <div className="detail-row">
                                            <strong>Billing Address:</strong>
                                            <span>{selectedTeacher.billingAddress}</span>
                                        </div>
                                    )}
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
                                    {/* Profile Photo */}
                                    <div className="form-group">
                                        <label>Profile Photo</label>
                                        {selectedTeacher?.photo && (
                                            <div className="mb-2 text-center">
                                                <img
                                                    src={getPhotoUrl(selectedTeacher.photo)}
                                                    alt="Current photo"
                                                    className="w-20 h-20 rounded-full object-cover border-2 border-gray-200 mx-auto"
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
                                    </div>

                                    {/* Name Fields */}
                                    <div className="form-group">
                                        <label>Full Name *</label>
                                        <Input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            required
                                            placeholder="Enter full name"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="form-group">
                                            <label>First Name</label>
                                            <Input
                                                type="text"
                                                value={formData.firstName}
                                                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                                                placeholder="Enter first name"
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label>Last Name</label>
                                            <Input
                                                type="text"
                                                value={formData.lastName}
                                                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                                                placeholder="Enter last name"
                                            />
                                        </div>
                                    </div>

                                    {/* Username & Email */}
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

                                    {modalMode === 'create' && (
                                        <div className="form-group">
                                            <label>Password *</label>
                                            <Input
                                                type="password"
                                                value={formData.password}
                                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                                required
                                                minLength={6}
                                                placeholder="Enter password (min 6 characters)"
                                            />
                                        </div>
                                    )}

                                    {/* Contact Numbers */}
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="form-group">
                                            <label>Phone *</label>
                                            <Input
                                                type="tel"
                                                value={formData.phone}
                                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                required
                                                placeholder="Enter phone number"
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label>WhatsApp Number</label>
                                            <Input
                                                type="tel"
                                                value={formData.whatsappNumber}
                                                onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                                                placeholder="Enter WhatsApp number"
                                            />
                                        </div>
                                    </div>

                                    {/* Designation */}
                                    <div className="form-group">
                                        <label>Designation</label>
                                        <Input
                                            type="text"
                                            value={formData.designation}
                                            onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                                            placeholder="Enter designation (e.g., Senior Teacher)"
                                        />
                                    </div>

                                    {/* Gender & DOB */}
                                    <div className="grid grid-cols-2 gap-4">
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
                                            <label>Date of Birth</label>
                                            <Input
                                                type="date"
                                                value={formData.dob}
                                                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    {/* Father Name */}
                                    <div className="form-group">
                                        <label>Father's Name</label>
                                        <Input
                                            type="text"
                                            value={formData.fatherName}
                                            onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                                            placeholder="Enter father's name"
                                        />
                                    </div>

                                    {/* School & Class */}
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="form-group">
                                            <label>School Name</label>
                                            <Input
                                                type="text"
                                                value={formData.schoolName}
                                                onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                                                placeholder="Enter school name"
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label>Class Name</label>
                                            <Input
                                                type="text"
                                                value={formData.className}
                                                onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                                                placeholder="Enter class name"
                                            />
                                        </div>
                                    </div>

                                    {/* Addresses */}
                                    <div className="form-group">
                                        <label>Address</label>
                                        <Input
                                            type="text"
                                            value={formData.address}
                                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                            placeholder="Enter physical address"
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label>Billing Address</label>
                                        <Input
                                            type="text"
                                            value={formData.billingAddress}
                                            onChange={(e) => setFormData({ ...formData, billingAddress: e.target.value })}
                                            placeholder="Enter billing address"
                                        />
                                    </div>

                                    {/* Active Status */}
                                    <div className="form-group">
                                        <label className="flex items-center space-x-2">
                                            <input
                                                type="checkbox"
                                                checked={formData.isActive}
                                                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                            />
                                            <span>Active Status</span>
                                        </label>
                                    </div>

                                    <div className="modal-footer">
                                        <Button type="button" variant="outline" onClick={closeModal}>
                                            Cancel
                                        </Button>
                                        <Button type="submit" className="btn-primary">
                                            {modalMode === 'create' ? 'Create Teacher' : 'Update Teacher'}
                                        </Button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Link Students to Teacher Modal */}
            {showLinkModal && linkingTeacher && (
                <div className="modal-overlay" onClick={() => setShowLinkModal(false)}>
                    <div className="modal-content max-w-2xl flex flex-col max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header shrink-0">
                            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                                <Users className="w-5 h-5 text-blue-600" />
                                Link Students — {linkingTeacher.name} ({selectedStudentIds.length} selected)
                            </h2>
                            <button onClick={() => setShowLinkModal(false)} className="close-button">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-4 border-b border-slate-100 bg-slate-50">
                            <div className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <Input
                                    value={studentSearch}
                                    onChange={(e) => setStudentSearch(e.target.value)}
                                    placeholder="Search students by name, email, or phone..."
                                    className="pl-9 h-9 text-xs bg-white"
                                />
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-2">
                            {linkingLoading ? (
                                <div className="py-12 text-center text-sm text-slate-500">Loading students...</div>
                            ) : (
                                allStudentsList
                                    .filter((s) => !studentSearch || `${s.name} ${s.email} ${s.phone || ''}`.toLowerCase().includes(studentSearch.toLowerCase()))
                                    .map((st) => {
                                        const checked = selectedStudentIds.includes(st._id);
                                        return (
                                            <label
                                                key={st._id}
                                                className={`flex items-start justify-between gap-3 p-3 rounded-xl border cursor-pointer text-xs ${
                                                    checked ? 'bg-blue-50 border-blue-300' : 'bg-white border-slate-200 hover:bg-slate-50'
                                                }`}
                                            >
                                                <div className="flex items-start gap-2.5 min-w-0">
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() =>
                                                            setSelectedStudentIds((prev) =>
                                                                prev.includes(st._id) ? prev.filter((id) => id !== st._id) : [...prev, st._id]
                                                            )
                                                        }
                                                        className="mt-0.5 rounded text-blue-600"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-slate-900 truncate">{st.name}</p>
                                                        <p className="text-[11px] text-slate-500 truncate">
                                                            {st.email} {st.phone ? `• ${st.phone}` : ''}
                                                        </p>
                                                        {st.createdBy?.name && String(st.createdBy._id) !== String(linkingTeacher._id) && (
                                                            <p className="text-[10px] text-amber-600 mt-0.5">
                                                                Currently under: {st.createdBy.name}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex flex-wrap gap-1 shrink-0 justify-end">
                                                    {(st.classId?.name || st.className) && (
                                                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                                                            {st.classId?.name || st.className}
                                                        </span>
                                                    )}
                                                    {st.batchId?.name && (
                                                        <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 font-medium">
                                                            {st.batchId.name}
                                                        </span>
                                                    )}
                                                    {st.levelId?.name && (
                                                        <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-medium">
                                                            {st.levelId.name}
                                                        </span>
                                                    )}
                                                </div>
                                            </label>
                                        );
                                    })
                            )}
                            {!linkingLoading && allStudentsList.length === 0 && (
                                <p className="text-xs text-slate-400 text-center py-8">No students found</p>
                            )}
                        </div>

                        <div className="p-4 border-t border-slate-100 flex justify-end gap-2 bg-white shrink-0">
                            <Button variant="outline" size="sm" onClick={() => setShowLinkModal(false)}>Cancel</Button>
                            <Button size="sm" disabled={savingStudentLinks} onClick={handleSaveStudentLinks} className="bg-blue-600 hover:bg-blue-700 text-white">
                                {savingStudentLinks ? 'Saving...' : 'Save Linked Students'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
