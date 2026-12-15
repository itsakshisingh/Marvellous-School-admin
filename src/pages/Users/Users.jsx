import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  X,
  UserCheck,
  UserX,
  Shield,
  ShieldOff,
  Upload,
  Download,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Users as UsersIcon,
  UserPlus,
  CheckSquare,
  Square,
  ChevronLeft,
  ChevronRight,
  UserCog,
  MessageSquare,
  Mail,
  Phone,
  MapPin,
  Copy,
  Check,
  FileCheck
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { usersAPI } from '@/api/users.api';
import { parentsAPI } from '@/api/parents.api';
import { hasPermission } from '@/config/permissions';
import { getPhotoUrl, parsePhoneAndCountryCode } from '@/lib/utils';
import { countryCodes } from '@/lib/countryCodes';
import RichTextEditor from '@/components/RichTextEditor/RichTextEditor';
import './Users.css';

export default function Users() {
  const location = useLocation();
  const navigate = useNavigate();

  // Determine initial role filter from location.search
  const getInitialRoleFilter = () => {
    try {
      const p = new URLSearchParams(window.location.search);
      return p.get('role') || 'all';
    } catch (_) {
      return 'all';
    }
  };

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState(getInitialRoleFilter); // 'all', 'admin', 'teacher', 'student', 'parent', 'manager'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'active', 'inactive'
  const [serverPagination, setServerPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [serverStats, setServerStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    admins: 0,
    parents: 0,
    students: 0,
    teachers: 0,
    managers: 0
  });

  // Calculate role counts from server stats
  const roleCounts = useMemo(() => ({
    all: serverStats.total || 0,
    admin: serverStats.admins || 0,
    teacher: serverStats.teachers || 0,
    student: serverStats.students || 0,
    parent: serverStats.parents || 0,
    manager: serverStats.managers || 0
  }), [serverStats]);

  // Multi-select state
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  // Custom Toast & Confirm Dialog State (replaces native browser alert/confirm)
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3800);
  };

  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    variant: 'danger',
    onConfirm: null
  });
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Modals state
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
  const [selectedUser, setSelectedUser] = useState(null);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [bulkUploadRole, setBulkUploadRole] = useState('student'); // 'student', 'teacher', 'parent', 'admin', 'super_admin', 'manager'
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkImportProgress, setBulkImportProgress] = useState(0);
  const [viewShowPassword, setViewShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  const handleCopyText = (text, fieldName) => {
    if (!text || text === 'N/A') return;
    navigator.clipboard?.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // New Modals per Client Spec
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetTargetUsers, setResetTargetUsers] = useState([]);
  const [resetting, setResetting] = useState(false);

  const [showProfileCompletionModal, setShowProfileCompletionModal] = useState(false);
  const [completionFilter, setCompletionFilter] = useState('all'); // 'all' | 'incomplete' | 'complete'
  const [completionSearch, setCompletionSearch] = useState('');
  const [completionUsers, setCompletionUsers] = useState([]);
  const [loadingCompletion, setLoadingCompletion] = useState(false);

  const handleOpenProfileCompletion = async () => {
    setCompletionFilter('all');
    setCompletionSearch('');
    setShowProfileCompletionModal(true);
    try {
      setLoadingCompletion(true);
      const data = await usersAPI.listUsers({ role: filter, status: statusFilter });
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.users)
        ? data.users
        : Array.isArray(data?.data)
        ? data.data
        : users;
      setCompletionUsers(list.filter((u) => u && typeof u === 'object'));
    } catch (_) {
      setCompletionUsers(users);
    } finally {
      setLoadingCompletion(false);
    }
  };

  const [showUpdateParentModal, setShowUpdateParentModal] = useState(false);
  const [updateParentStudent, setUpdateParentStudent] = useState(null);
  const [isParentAccountAvailable, setIsParentAccountAvailable] = useState('yes'); // 'yes' or 'no'
  const [parentSearchTerm, setParentSearchTerm] = useState('');
  const [selectedParent, setSelectedParent] = useState(null);
  const [parentFormData, setParentFormData] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
    whatsappNumber: '',
    role: 'parent',
    addedBy: ''
  });
  const [savingParent, setSavingParent] = useState(false);

  // Password visibility map (userId -> boolean)
  const [passwordVisible, setPasswordVisible] = useState({});
  const [showFormPassword, setShowFormPassword] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Add/Edit Form State
  const [formData, setFormData] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    name: '',
    username: '',
    email: '',
    phone: '',
    countryCode: '+91',
    whatsappNumber: '',
    whatsappCountryCode: '+91',
    password: '',
    role: 'student',
    photo: null,
    address: '',
    district: '',
    pincode: '',
    state: '',
    country: 'India'
  });

  // Read URL search params (e.g. ?role=admin from Sidebar)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const r = params.get('role');
    setFilter(r || 'all');
    setCurrentPage(1);
  }, [location.search]);

  // Current logged in user name & role
  const currentAdminName = useMemo(() => {
    try {
      const uStr = localStorage.getItem('user');
      if (uStr) {
        const u = JSON.parse(uStr);
        return u.name || u.username || 'Super Admin';
      }
    } catch (_) {}
    return 'Super Admin';
  }, []);

  const currentLoggedInRole = useMemo(() => {
    try {
      const uStr = localStorage.getItem('user');
      if (uStr) {
        const u = JSON.parse(uStr);
        return (u.role || '').toLowerCase();
      }
    } catch (_) {}
    return '';
  }, []);

  const canCreateUser = useMemo(() => hasPermission(currentLoggedInRole, 'CREATE_USER'), [currentLoggedInRole]);
  const canEditUser = useMemo(() => hasPermission(currentLoggedInRole, 'EDIT_USER'), [currentLoggedInRole]);
  const canBlockUser = useMemo(() => hasPermission(currentLoggedInRole, 'BLOCK_USER'), [currentLoggedInRole]);
  const canDeleteUser = useMemo(() => hasPermission(currentLoggedInRole, 'DELETE_USER'), [currentLoggedInRole]);
  const canResetPassword = useMemo(() => hasPermission(currentLoggedInRole, 'RESET_PASSWORD'), [currentLoggedInRole]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, searchTerm ? 300 : 0);
    return () => clearTimeout(timer);
  }, [currentPage, pageSize, filter, statusFilter, searchTerm]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await usersAPI.listUsers({
        page: currentPage,
        limit: pageSize,
        role: filter,
        status: statusFilter,
        search: searchTerm.trim(),
        paginate: 'true'
      });
      let list = [];
      if (Array.isArray(data)) {
        list = data;
        setServerPagination({
          total: list.length,
          page: currentPage,
          limit: pageSize,
          totalPages: Math.ceil(list.length / pageSize) || 1
        });
      } else if (data) {
        list = Array.isArray(data.users) ? data.users : Array.isArray(data.data) ? data.data : [];
        if (data.pagination) {
          setServerPagination(data.pagination);
        }
        if (data.stats) {
          setServerStats(data.stats);
        }
      }
      setUsers(list.filter((u) => u && typeof u === 'object'));
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  // Helper: Live Initials Generator per client spec (e.g. Abhiraj Ravi Sharma -> ARS)
  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'U';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'U';
    return parts.map((n) => (n && n[0] ? n[0].toUpperCase() : '')).join('') || 'U';
  };

  // Helper: Password Strength Evaluation
  const getPasswordStrength = (pass) => {
    if (!pass) return { label: '', color: '', badge: '' };
    if (pass.length < 6) return { label: 'Weak', color: '#ef4444', badge: 'bg-rose-100 text-rose-700 border-rose-200' };
    const hasNum = /\d/.test(pass);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(pass);
    if (pass.length >= 8 && (hasNum || hasSpecial)) {
      return { label: 'Strong', color: '#10b981', badge: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
    }
    return { label: 'Average', color: '#f59e0b', badge: 'bg-amber-100 text-amber-700 border-amber-200' };
  };

  // Helper: Profile Completion Calculation
  const calculateProfileCompletion = (user) => {
    if (!user || typeof user !== 'object') return { percent: 0, missingFields: [] };
    const checks = [
      { key: 'name', label: 'Full Name' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'whatsappNumber', label: 'WhatsApp' },
      { key: 'photo', label: 'Photo' },
      { key: 'role', label: 'Role' },
      { key: 'billingAddress', label: 'Address' },
      { key: 'district', label: 'District/City' },
      { key: 'pincode', label: 'Pincode' },
      { key: 'state', label: 'State' },
    ];
    let completed = 0;
    const missing = [];
    checks.forEach((c) => {
      const val = user[c.key] || (c.key === 'billingAddress' ? (user.address || user.billingAddress) : null);
      if (val && String(val).trim().length > 0) {
        completed++;
      } else {
        missing.push(c.label);
      }
    });
    const percent = Math.round((completed / checks.length) * 100);
    const color = percent >= 90 ? 'bg-emerald-500' : percent >= 60 ? 'bg-blue-500' : 'bg-amber-500';
    return { percent, missingFields: missing, color };
  };

  // Helper: Format WhatsApp Number
  const formatWhatsAppNumber = (whatsappNumber) => {
    if (!whatsappNumber) return '';
    let digits = String(whatsappNumber).replace(/\D/g, '');
    if (digits.length > 12) {
      digits = '91' + digits.slice(-10);
    } else if (digits.startsWith('91') && digits.length === 12) {
      digits = digits;
    } else if (digits.length === 10) {
      digits = '91' + digits;
    }
    return digits;
  };

  // Server-side paginated users & KPI counts
  const filteredUsers = users;
  const totalUsersCount = serverPagination.total ?? users.length;
  const totalPages = serverPagination.totalPages || Math.ceil(totalUsersCount / pageSize) || 1;
  const paginatedUsers = users;

  // KPI Counts from server stats
  const stats = useMemo(() => {
    const activeRolesCount = [
      serverStats.admins,
      serverStats.teachers,
      serverStats.students,
      serverStats.parents,
      serverStats.managers
    ].filter((c) => c > 0).length;
    return {
      total: serverStats.total || totalUsersCount,
      active: serverStats.active || 0,
      inactive: serverStats.inactive || 0,
      roles: activeRolesCount
    };
  }, [serverStats, totalUsersCount]);

  // Multi-select handlers
  const handleSelectAll = () => {
    if (selectedUserIds.length === paginatedUsers.length && paginatedUsers.length > 0) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(paginatedUsers.map((u) => String(u._id)));
    }
  };

  const handleToggleSelectUser = (userId) => {
    const idStr = String(userId);
    setSelectedUserIds((prev) =>
      prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]
    );
  };

  // Toggle password visibility
  const togglePasswordVisibility = (userId) => {
    const idStr = String(userId);
    setPasswordVisible((prev) => ({ ...prev, [idStr]: !prev[idStr] }));
  };

  // Delete User (Custom Confirm Modal)
  const handleDeleteUser = (userId) => {
    setConfirmDialog({
      open: true,
      title: 'Delete User',
      message: 'Are you sure you want to permanently delete this user? This action cannot be undone.',
      confirmText: 'Delete User',
      variant: 'danger',
      onConfirm: async () => {
        try {
          const res = await usersAPI.deleteUser(userId);
          showToast(res?.data?.message || res?.message || 'User deleted successfully', 'success');
          fetchUsers();
        } catch (error) {
          console.error('Error deleting user:', error);
          showToast(error.response?.data?.message || error.message || 'Failed to delete user', 'error');
        }
      }
    });
  };

  // Multi-Check Bulk Delete Users (Custom Confirm Modal)
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const handleBulkDelete = () => {
    if (selectedUserIds.length === 0) return;
    setConfirmDialog({
      open: true,
      title: 'Delete Selected Users',
      message: `Are you sure you want to permanently delete ${selectedUserIds.length} selected user(s)? This action cannot be undone.`,
      confirmText: `Delete ${selectedUserIds.length} User(s)`,
      variant: 'danger',
      onConfirm: async () => {
        try {
          setBulkDeleting(true);
          const results = await Promise.allSettled(
            selectedUserIds.map((id) => usersAPI.deleteUser(id))
          );
          const successCount = results.filter((r) => r.status === 'fulfilled').length;
          const failCount = results.length - successCount;
          showToast(
            failCount > 0
              ? `Deleted ${successCount} user(s). Failed to delete ${failCount} user(s).`
              : `Successfully deleted ${successCount} selected user(s).`,
            failCount > 0 ? 'warning' : 'success'
          );
          setSelectedUserIds([]);
          fetchUsers();
        } catch (error) {
          console.error('Error in bulk delete:', error);
          showToast('Failed to delete selected users', 'error');
        } finally {
          setBulkDeleting(false);
        }
      }
    });
  };

  // Toggle Active/Inactive Status
  const handleToggleStatus = async (userId, currentStatus) => {
    try {
      await usersAPI.updateUserStatus(userId, !currentStatus);
      showToast(`User marked as ${!currentStatus ? 'Active' : 'Inactive'}.`, 'success');
      fetchUsers();
    } catch (error) {
      console.error('Error updating status:', error);
      showToast('Failed to update user status', 'error');
    }
  };

  // Toggle Block/Unblock (Custom Confirm Modal)
  const handleToggleBlock = (userId, currentStatus) => {
    const isBlocked = !currentStatus;
    const action = isBlocked ? 'unblock' : 'block';
    setConfirmDialog({
      open: true,
      title: isBlocked ? 'Unblock User Account' : 'Block User Account',
      message: isBlocked
        ? 'Are you sure you want to unblock this user? They will be able to log in again.'
        : 'Are you sure you want to block this user? They will not be able to log in.',
      confirmText: isBlocked ? 'Yes, Unblock' : 'Yes, Block User',
      variant: isBlocked ? 'success' : 'warning',
      onConfirm: async () => {
        try {
          await usersAPI.toggleBlockUser(userId, !currentStatus);
          showToast(`User ${isBlocked ? 'unblocked' : 'blocked'} successfully.`, 'success');
          fetchUsers();
        } catch (error) {
          console.error('Error toggling block status:', error);
          showToast('Failed to ' + action + ' user', 'error');
        }
      }
    });
  };

  // Reset Data Modal handler (Client Spec)
  const handleOpenResetModal = (user = null) => {
    if (user) {
      setResetTargetUsers([user]);
    } else if (selectedUserIds.length > 0) {
      const targets = users.filter((u) => u && selectedUserIds.includes(String(u._id)));
      setResetTargetUsers(targets);
    } else {
      showToast('Please select at least one user using the checkboxes to reset their account data.', 'warning');
      return;
    }
    setShowResetModal(true);
  };

  const handleConfirmReset = async () => {
    if (resetTargetUsers.length === 0) return;
    try {
      setResetting(true);
      const userIds = resetTargetUsers.map((u) => u._id);
      const res = await usersAPI.resetUserData(userIds);
      showToast(res.message || 'Account data reset successfully! User account is now fresh.', 'success');
      setShowResetModal(false);
      setSelectedUserIds([]);
      fetchUsers();
    } catch (err) {
      console.error('Error resetting user data:', err);
      showToast('Failed to reset account data: ' + (err.response?.data?.message || err.message), 'error');
    } finally {
      setResetting(false);
    }
  };

  // Excel / CSV Export (Client Spec)
  const handleExportExcel = () => {
    const listToExport = selectedUserIds.length > 0
      ? users.filter((u) => u && selectedUserIds.includes(String(u._id)))
      : filteredUsers;

    if (listToExport.length === 0) {
      showToast('No user records available to export.', 'warning');
      return;
    }

    const headers = [
      'Name',
      'Username',
      'Roll No / ID',
      'Email',
      'Phone',
      'WhatsApp',
      'Password',
      'Role',
      'Status',
      'Address',
      'City / District',
      'Pincode',
      'State',
      'Country',
      'Added By',
      'Profile Completion'
    ];

    const escapeCsv = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
    const stripHtml = (html) =>
      String(html || '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const rows = listToExport.map((u) => [
      escapeCsv(u.name),
      escapeCsv(u.username),
      escapeCsv(u.studentId || u.rollNumber || (u._id ? String(u._id).slice(-6) : '')),
      escapeCsv(u.email),
      escapeCsv(u.phone),
      escapeCsv(u.whatsappNumber),
      escapeCsv(u.rawPassword),
      escapeCsv(String(u.role || '').toUpperCase()),
      escapeCsv(u.isActive !== false ? 'Active' : 'Inactive'),
      escapeCsv(stripHtml(u.address)),
      escapeCsv(u.district || u.city),
      escapeCsv(u.pincode),
      escapeCsv(u.state),
      escapeCsv(u.country),
      escapeCsv(u.createdBy?.name || u.addedBy || 'Self Registered'),
      escapeCsv(`${calculateProfileCompletion(u).percent}%`)
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Users_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setSelectedUserIds([]);
  };

  // Update Parent Flow (Client Spec)
  const handleOpenUpdateParent = (student) => {
    setUpdateParentStudent(student);
    setIsParentAccountAvailable('yes');
    setParentSearchTerm('');
    setSelectedParent(null);
    setParentFormData({
      name: '',
      username: '',
      email: '',
      phone: '',
      whatsappNumber: '',
      role: 'parent',
      addedBy: currentAdminName
    });
    setShowUpdateParentModal(true);
  };

  // Filter existing parents for parent search
  const parentSearchResults = useMemo(() => {
    if (!parentSearchTerm.trim()) return [];
    const term = parentSearchTerm.toLowerCase();
    return users.filter(
      (u) =>
        u &&
        (u.role === 'parent' || u.role === 'admin') &&
        ((u.name && String(u.name).toLowerCase().includes(term)) ||
          (u.email && String(u.email).toLowerCase().includes(term)) ||
          (u.phone && String(u.phone).includes(term)))
    );
  }, [users, parentSearchTerm]);

  const handleSelectParentResult = (parent) => {
    setSelectedParent(parent);
    setParentFormData({
      name: parent.name || '',
      username: parent.username || (parent.name ? String(parent.name).toLowerCase().replace(/\s+/g, '') : ''),
      email: parent.email || '',
      phone: parent.phone || '',
      whatsappNumber: parent.whatsappNumber || '',
      role: 'parent',
      addedBy: parent.createdBy?.name || parent.addedBy || currentAdminName
    });
  };

  const handleSaveParentFlow = async (e) => {
    e.preventDefault();
    if (!updateParentStudent) return;
    try {
      setSavingParent(true);
      if (isParentAccountAvailable === 'yes') {
        if (!selectedParent?._id) {
          showToast('Please search and select a parent from the results list.', 'warning');
          return;
        }
        await parentsAPI.linkStudent(selectedParent._id, updateParentStudent._id);
        showToast(`Parent "${selectedParent.name}" linked to student "${updateParentStudent.name}" successfully!`, 'success');
      } else {
        const newParentData = {
          ...parentFormData,
          addedBy: currentAdminName
        };
        const created = await parentsAPI.createParent(newParentData);
        const parentId = created.user?._id || created._id;
        if (parentId) {
          await parentsAPI.linkStudent(parentId, updateParentStudent._id);
        }
        showToast(`New parent created and linked to student "${updateParentStudent.name}" successfully!`, 'success');
      }
      setShowUpdateParentModal(false);
      fetchUsers();
    } catch (err) {
      console.error('Error saving parent flow:', err);
      showToast('Failed: ' + (err.response?.data?.message || err.message), 'error');
    } finally {
      setSavingParent(false);
    }
  };

  // Live Inline Duplicate Check (Username, Email, Phone)
  const fieldDuplicates = useMemo(() => {
    const currentId = modalMode === 'edit' ? String(selectedUser?._id || selectedUser?.id || '') : '';
    const uname = String(formData.username || '').trim().toLowerCase();
    const mail = String(formData.email || '').trim().toLowerCase();
    const phoneDigits = String(formData.phone || '').replace(/\D/g, '');
    const fullPhone = phoneDigits ? `${formData.countryCode}${phoneDigits}` : '';

    let usernameExists = false;
    let emailExists = false;
    let phoneExists = false;

    users.forEach((u) => {
      if (!u || typeof u !== 'object') return;
      if (currentId && String(u._id || u.id) === currentId) return;
      if (uname && String(u.username || '').trim().toLowerCase() === uname) {
        usernameExists = true;
      }
      if (mail && String(u.email || '').trim().toLowerCase() === mail) {
        emailExists = true;
      }
      if (phoneDigits.length >= 8) {
        const uDigits = String(u.phone || '').replace(/\D/g, '');
        if (
          uDigits === phoneDigits ||
          String(u.phone || '') === fullPhone ||
          (uDigits.length >= 10 && phoneDigits.length >= 10 && uDigits.slice(-10) === phoneDigits.slice(-10))
        ) {
          phoneExists = true;
        }
      }
    });

    return { usernameExists, emailExists, phoneExists };
  }, [users, formData.username, formData.email, formData.phone, formData.countryCode, modalMode, selectedUser]);

  // Add / Edit Form Modal Handlers
  const handleAddUser = () => {
    setModalMode('create');
    setSelectedUser(null);
    setShowFormPassword(false);
    setFormData({
      firstName: '',
      middleName: '',
      lastName: '',
      name: '',
      username: '',
      email: '',
      phone: '',
      countryCode: '+91',
      whatsappNumber: '',
      whatsappCountryCode: '+91',
      password: '',
      role: filter && filter !== 'all' ? filter : 'student',
      photo: null,
      address: '',
      district: '',
      pincode: '',
      state: '',
      country: 'India'
    });
    setShowModal(true);
  };

  const handleEditUser = (user) => {
    setModalMode('edit');
    setSelectedUser(user);
    setShowFormPassword(false);

    const { countryCode, phoneNumber } = parsePhoneAndCountryCode(user.phone);
    const { countryCode: whatsappCode, phoneNumber: whatsappNum } = parsePhoneAndCountryCode(user.whatsappNumber);

    const nameParts = String(user.name || '').trim().split(/\s+/);
    const firstName = nameParts[0] || '';
    const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
    const middleName = nameParts.length > 2 ? nameParts.slice(1, -1).join(' ') : '';

    setFormData({
      firstName,
      middleName,
      lastName,
      name: user.name || '',
      username: user.username || '',
      email: user.email || '',
      phone: phoneNumber,
      countryCode,
      whatsappNumber: whatsappNum,
      whatsappCountryCode: whatsappCode,
      password: '',
      role: user.role || 'student',
      photo: null,
      address: user.billingAddress || user.address || '',
      district: user.district || user.city || '',
      pincode: user.pincode || '',
      state: user.state || '',
      country: user.country || 'India'
    });
    setShowModal(true);
  };

  const handleViewUser = async (userId) => {
    try {
      const userData = await usersAPI.getUserDetails(userId);
      const user = userData?.data || userData?.user || userData;
      setModalMode('view');
      setSelectedUser(user);
      setShowModal(true);
    } catch (error) {
      console.error('Error fetching user details:', error);
      showToast('Failed to fetch user details', 'error');
    }
  };

  // Form input changes & live initials update
  const handleInputChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      setFormData((prev) => ({ ...prev, [name]: files[0] }));
    } else if (name === 'phone' || name === 'whatsappNumber') {
      let digits = value.replace(/\D/g, '');
      if (digits.length === 12 && digits.startsWith('91')) {
        digits = digits.slice(2);
      }
      digits = digits.slice(0, 10);
      setFormData((prev) => ({ ...prev, [name]: digits }));
    } else {
      setFormData((prev) => {
        const next = { ...prev, [name]: value };
        if (name === 'firstName' || name === 'middleName' || name === 'lastName') {
          const combined = [
            name === 'firstName' ? value : prev.firstName,
            name === 'middleName' ? value : prev.middleName,
            name === 'lastName' ? value : prev.lastName
          ]
            .filter(Boolean)
            .join(' ');
          next.name = combined;
        }
        return next;
      });
    }
  };

  // Form Submission
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    console.log('[Users] Form submit initiated. Mode:', modalMode, 'Selected User:', selectedUser);
    try {
      const cleanPhoneDigits = formData.phone ? String(formData.phone).replace(/\D/g, '') : '';
      if (cleanPhoneDigits && (cleanPhoneDigits.length < 8 || cleanPhoneDigits.length > 15)) {
        showToast('Please enter a valid phone number (between 8 and 15 digits).', 'warning');
        return;
      }

      const fullPhone = formData.phone ? `${formData.countryCode}${formData.phone}` : '';
      const fullWhatsapp = formData.whatsappNumber ? `${formData.whatsappCountryCode}${formData.whatsappNumber}` : '';

      const dataToSubmit = {
        ...formData,
        phone: fullPhone,
        whatsappNumber: fullWhatsapp || undefined,
        addedBy: currentAdminName
      };

      const hasPhotoFile = dataToSubmit.photo instanceof File;
      const buildFormData = (obj) => {
        const fd = new FormData();
        Object.keys(obj).forEach((key) => {
          if (obj[key] !== null && obj[key] !== undefined && obj[key] !== '') {
            fd.append(key, obj[key]);
          }
        });
        return fd;
      };

      console.log('[Users] Form data to submit (raw):', dataToSubmit);
      console.log('[Users] hasPhotoFile:', hasPhotoFile);

      if (modalMode === 'create') {
        const payload = hasPhotoFile ? buildFormData(dataToSubmit) : dataToSubmit;
        console.log('[Users] Creating user with payload:', payload);
        let res;
        if (dataToSubmit.role === 'admin' || dataToSubmit.role === 'super_admin') {
          res = await usersAPI.createAdmin(payload);
        } else if (dataToSubmit.role === 'teacher') {
          res = await usersAPI.createTeacher(payload);
        } else {
          res = await usersAPI.createStudent(payload);
        }
        console.log('[Users] Create User Response:', res);
        showToast('User created successfully!', 'success');
      } else if (modalMode === 'edit') {
        const targetUserId = selectedUser?._id || selectedUser?.id;
        console.log('[Users] Updating User ID:', targetUserId);
        if (!targetUserId) {
          throw new Error('User ID not found for updating');
        }

        let res;
        if (hasPhotoFile) {
          const fd = buildFormData(dataToSubmit);
          if (!dataToSubmit.password) fd.delete('password');
          console.log('[Users] Calling updateUser (FormData) for ID:', targetUserId);
          res = await usersAPI.updateUser(targetUserId, fd);
        } else {
          const updatePayload = { ...dataToSubmit };
          delete updatePayload.photo;
          if (!updatePayload.password) delete updatePayload.password;
          console.log('[Users] Calling updateUser (JSON) with payload:', updatePayload);
          res = await usersAPI.updateUser(targetUserId, updatePayload);
        }
        console.log('[Users] Update User Response:', res);
        showToast('User updated successfully!', 'success');
      }

      setShowModal(false);
      fetchUsers();
    } catch (error) {
      console.error('[Users] Error saving user:', error);
      console.error('[Users] Error response payload:', error.response?.data);
      const errMsg = error.response?.data?.message || error.message || 'Failed to save user';
      if (errMsg.toLowerCase().includes('already exist') || errMsg.toLowerCase().includes('duplicate')) {
        showToast(`Duplicate User Error: Email (${formData.email}) or Phone (${formData.countryCode}${formData.phone}) already exists.`, 'error');
      } else {
        showToast('Failed to save user: ' + errMsg, 'error');
      }
    }
  };

  // Download Role-Specific Sample Template for Bulk Import
  const handleDownloadSampleTemplate = (targetRole = bulkUploadRole) => {
    let headers = [];
    let sampleRows = [];
    let fileName = '';

    if (targetRole === 'student') {
      fileName = 'Bulk_Import_Students_Template.csv';
      headers = [
        'Name',
        'Email',
        'Phone',
        'Password',
        'Role',
        'Class',
        'Gender',
        'School',
        'FatherName',
        'RollNo'
      ];
      sampleRows = [
        ['Aarav Sharma', 'aarav.sharma@example.com', '9812345678', 'Pass@123', 'student', '10th', 'male', 'Delhi Public School', 'Rajesh Sharma', '1001'],
        ['Diya Patel', 'diya.patel@example.com', '9876543210', 'Pass@456', 'student', '12th', 'female', 'St Xavier High School', 'Mukesh Patel', '1002']
      ];
    } else if (targetRole === 'teacher') {
      fileName = 'Bulk_Import_Teachers_Template.csv';
      headers = [
        'Name',
        'Email',
        'Phone',
        'Password',
        'Role',
        'Gender',
        'School',
        'Subject',
        'Qualification',
        'ExperienceYears'
      ];
      sampleRows = [
        ['Prof. Sunil Verma', 'sunil.verma@example.com', '9988776655', 'Teacher@123', 'teacher', 'male', 'City Convent School', 'Mathematics', 'M.Sc, B.Ed', '8'],
        ['Dr. Meenakshi Rao', 'meenakshi.rao@example.com', '9877665544', 'Teacher@456', 'teacher', 'female', 'City Convent School', 'Physics', 'Ph.D, M.Sc', '12']
      ];
    } else if (targetRole === 'parent') {
      fileName = 'Bulk_Import_Parents_Template.csv';
      headers = [
        'Name',
        'Email',
        'Phone',
        'Password',
        'Role',
        'Gender',
        'Occupation',
        'StudentEmail',
        'Address'
      ];
      sampleRows = [
        ['Rajesh Sharma', 'rajesh.parent@example.com', '9811223344', 'Parent@123', 'parent', 'male', 'Businessman', 'aarav.sharma@example.com', 'Sector 14, Gurgaon'],
        ['Mukesh Patel', 'mukesh.parent@example.com', '9822334455', 'Parent@456', 'parent', 'male', 'Engineer', 'diya.patel@example.com', 'Navrangpura, Ahmedabad']
      ];
    } else if (targetRole === 'super_admin') {
      fileName = 'Bulk_Import_SuperAdmins_Template.csv';
      headers = [
        'Name',
        'Email',
        'Phone',
        'Password',
        'Role',
        'Department',
        'Designation'
      ];
      sampleRows = [
        ['Rajesh Verma', 'rajesh.super@example.com', '9899005566', 'Super@123', 'super_admin', 'Executive Board', 'Super Administrator']
      ];
    } else if (targetRole === 'admin') {
      fileName = 'Bulk_Import_Admins_Template.csv';
      headers = [
        'Name',
        'Email',
        'Phone',
        'Password',
        'Role',
        'Department',
        'Designation'
      ];
      sampleRows = [
        ['Amit Deshmukh', 'amit.admin@example.com', '9899001122', 'Admin@123', 'admin', 'Examination Cell', 'Assistant Controller'],
        ['Pooja Kapoor', 'pooja.admin@example.com', '9899003344', 'Admin@456', 'admin', 'Academic Admissions', 'Admin Officer']
      ];
    } else if (targetRole === 'manager') {
      fileName = 'Bulk_Import_Managers_Template.csv';
      headers = [
        'Name',
        'Email',
        'Phone',
        'Password',
        'Role',
        'Branch',
        'Designation'
      ];
      sampleRows = [
        ['Vikram Malhotra', 'vikram.mgr@example.com', '9877001122', 'Manager@123', 'manager', 'Main Campus', 'Operations Manager'],
        ['Sneha Reddy', 'sneha.mgr@example.com', '9877003344', 'Manager@456', 'manager', 'North Wing', 'Branch Manager']
      ];
    } else {
      // General All Roles format
      fileName = 'Bulk_Import_Users_Template.csv';
      headers = [
        'Name',
        'Email',
        'Phone',
        'Password',
        'Role',
        'Class',
        'Gender',
        'School',
        'FatherName'
      ];
      sampleRows = [
        ['Aarav Sharma', 'aarav.sample@example.com', '9812345678', 'Pass@123', 'student', '10th', 'male', 'Delhi Public School', 'Rajesh Sharma'],
        ['Prof. Sunil Verma', 'sunil.sample@example.com', '9988776655', 'Teacher@123', 'teacher', '', 'male', 'City Convent School', '']
      ];
    }

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...sampleRows.map((r) => r.map((c) => `"${c}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setSelectedUserIds([]);
  };

  // Bulk Upload with Progress Bar
  const handleBulkUpload = async (e) => {
    e.preventDefault();
    const fileInput = e.target.querySelector('input[type="file"]');
    const file = fileInput?.files[0];
    if (!file) {
      showToast('Please select an Excel or CSV file', 'warning');
      return;
    }
    let progressTimer;
    try {
      setBulkImporting(true);
      setBulkImportProgress(15);
      progressTimer = setInterval(() => {
        setBulkImportProgress((prev) => (prev < 88 ? prev + 12 : prev));
      }, 250);

      const response = await usersAPI.bulkImportStudents(file);
      clearInterval(progressTimer);
      setBulkImportProgress(100);

      setTimeout(() => {
        showToast(`Bulk Import Completed! Imported ${response.successCount || 0} ${bulkUploadRole === 'all' ? 'user(s)' : bulkUploadRole + '(s)'}`, 'success');
        setShowBulkUpload(false);
        setBulkImporting(false);
        setBulkImportProgress(0);
        fetchUsers();
      }, 300);
    } catch (error) {
      if (progressTimer) clearInterval(progressTimer);
      setBulkImporting(false);
      setBulkImportProgress(0);
      console.error('Error uploading file:', error);
      showToast('Failed to upload file: ' + (error.response?.data?.message || error.message), 'error');
    }
  };

  const getRoleBadgeColor = (role) => {
    const r = String(role || '').toLowerCase();
    const colors = {
      super_admin: 'bg-purple-100 text-purple-700 border border-purple-200',
      admin: 'bg-blue-100 text-blue-700 border border-blue-200',
      teacher: 'bg-green-100 text-green-700 border border-green-200',
      student: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
      parent: 'bg-pink-100 text-pink-700 border border-pink-200',
      manager: 'bg-indigo-100 text-indigo-700 border border-indigo-200'
    };
    return colors[r] || 'bg-gray-100 text-gray-700 border border-gray-200';
  };

  return (
    <div className="users-page space-y-6">
      {/* Page Title & Action Bar */}
      <div className="page-header flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            {filter === 'admin' ? 'All Admins' : 'User Management'}
            {filter === 'admin' && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">
                Admins ({filteredUsers.length})
              </span>
            )}
          </h1>
          <p className="text-sm text-slate-500">
            {filter === 'admin'
              ? 'Control administrator accounts, super-admin privileges, and administrative roles'
              : 'Control users, roles, parent linkages, and account data'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {canCreateUser && (
            <>
              <Button className="bg-purple-600 hover:bg-purple-700 text-white font-medium" onClick={handleAddUser}>
                <Plus className="w-4 h-4 mr-1.5" />
                {filter === 'admin'
                  ? 'Add New Admin'
                  : filter === 'teacher'
                  ? 'Add New Teacher'
                  : filter === 'student'
                  ? 'Add New Student'
                  : filter === 'parent'
                  ? 'Add New Parent'
                  : filter === 'manager'
                  ? 'Add New Manager'
                  : 'Add New User'}
              </Button>

              {/* Bulk Import Button: Hidden on Admins (as admins should only be created individually for security), and role-contextual on others */}
              {filter !== 'admin' && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setBulkUploadRole(
                      ['student', 'teacher', 'parent', 'manager'].includes(filter)
                        ? filter
                        : 'student'
                    );
                    setShowBulkUpload(true);
                  }}
                  className="border-slate-300"
                >
                  <Upload className="w-4 h-4 mr-1.5" />
                  {filter === 'student'
                    ? 'Bulk Import Students'
                    : filter === 'teacher'
                    ? 'Bulk Import Teachers'
                    : filter === 'parent'
                    ? 'Bulk Import Parents'
                    : filter === 'manager'
                    ? 'Bulk Import Managers'
                    : 'Bulk Import'}
                </Button>
              )}
            </>
          )}
          {/* Reset Button (Client spec: place after Users Bulk upload button) */}
          <Button
            variant="outline"
            onClick={() => handleOpenResetModal()}
            className="border-rose-300 text-rose-700 hover:bg-rose-50 font-semibold"
            title="Reset mock test, exams, messages, purchases to make account fresh"
          >
            <RotateCcw className="w-4 h-4 mr-1.5 text-rose-600" /> Reset Data
          </Button>
          {/* Check Profile Completion Button (Client spec) */}
          <Button
            variant="outline"
            onClick={handleOpenProfileCompletion}
            className="border-indigo-300 text-indigo-700 hover:bg-indigo-50 font-semibold"
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5 text-indigo-600" /> Profile Completion
          </Button>
          {/* Export Button (Client spec) */}
          <Button
            variant="outline"
            onClick={handleExportExcel}
            className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 font-semibold"
          >
            <Download className="w-4 h-4 mr-1.5 text-emerald-600" /> Export Excel
          </Button>
          {/* Roles & Permissions Button (Commented out for now)
          {currentLoggedInRole === 'super_admin' && (
            <Button
              variant="outline"
              onClick={() => navigate('/admin/roles-permissions')}
              className="border-purple-300 text-purple-700 hover:bg-purple-50 font-semibold"
            >
              <Shield className="w-4 h-4 mr-1.5 text-purple-600" /> Roles & Permissions
            </Button>
          )}
          */}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          1. DASHBOARD CARDS (Total Users, Active, Inactive, User Roles)
         ───────────────────────────────────────────────────────────── */}
      <div className="user-stats-grid">
        <div className="user-stat-card">
          <div className="user-stat-info">
            <div className="stat-label">{filter === 'admin' ? 'Total Admins' : 'Total Users'}</div>
            <div className="stat-value">{filter === 'admin' ? roleCounts.admin : stats.total}</div>
          </div>
          <div className="user-stat-icon bg-purple-50 text-purple-600">
            <UsersIcon className="w-6 h-6" />
          </div>
        </div>

        <div className="user-stat-card">
          <div className="user-stat-info">
            <div className="stat-label">{filter === 'admin' ? 'Active Admins' : 'Total Active Users'}</div>
            <div className="stat-value text-emerald-600">
              {filter === 'admin'
                ? users.filter((u) => u.role === 'admin' && u.isActive !== false).length
                : stats.active}
            </div>
          </div>
          <div className="user-stat-icon bg-emerald-50 text-emerald-600">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="user-stat-card">
          <div className="user-stat-info">
            <div className="stat-label">{filter === 'admin' ? 'Inactive Admins' : 'Total Inactive Users'}</div>
            <div className="stat-value text-rose-600">
              {filter === 'admin'
                ? users.filter((u) => u.role === 'admin' && u.isActive === false).length
                : stats.inactive}
            </div>
          </div>
          <div className="user-stat-icon bg-rose-50 text-rose-600">
            <UserX className="w-6 h-6" />
          </div>
        </div>

        <div className="user-stat-card">
          <div className="user-stat-info">
            <div className="stat-label">{filter === 'admin' ? 'Administrative Access' : 'Total Users Roles'}</div>
            <div className="stat-value text-sky-600">
              {filter === 'admin' ? 'Full Access' : `${stats.roles} Roles`}
            </div>
          </div>
          <div className="user-stat-icon bg-sky-50 text-sky-600">
            <UserCog className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. SEARCH, FILTERS & ACTION BAR
         ───────────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="p-4 border-b border-slate-100">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Search Bar + Roles Filter Dropdown + Active/Inactive Dropdown (Client Spec) */}
            <div className="flex items-center gap-3 flex-1 flex-wrap sm:flex-nowrap">
              <div className="relative flex-1 min-w-[240px] max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
                <Input
                  placeholder={filter === 'admin' ? 'Search admin by name, email, phone...' : 'Search by name, email, phone, roll no...'}
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-9 h-10 text-sm bg-white border border-slate-200 rounded-lg shadow-sm"
                />
              </div>

              {/* Roles Filter Dropdown before All Statuses (Client Doc Line 1182) */}
              {filter !== 'admin' && (
                <select
                  className="h-10 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-sm shrink-0"
                  value={filter}
                  onChange={(e) => {
                    const roleKey = e.target.value;
                    setFilter(roleKey);
                    setCurrentPage(1);
                    if (roleKey === 'admin') navigate('/admin/users?role=admin');
                    else if (roleKey === 'all') navigate('/admin/users');
                    else if (roleKey === 'parent') navigate('/admin/parents');
                    else if (roleKey === 'student') navigate('/admin/students');
                    else if (roleKey === 'teacher') navigate('/admin/teachers');
                    else if (roleKey === 'manager') navigate('/admin/managers');
                  }}
                >
                  <option value="all">All Roles ({roleCounts.all})</option>
                  <option value="admin">All Admins ({roleCounts.admin})</option>
                  <option value="teacher">All Teachers ({roleCounts.teacher})</option>
                  <option value="student">All Students ({roleCounts.student})</option>
                  <option value="parent">All Parents ({roleCounts.parent})</option>
                  <option value="manager">All Managers ({roleCounts.manager})</option>
                </select>
              )}

              {/* Dropdown to choose Active / Inactive Users after Roles Filter (Client Spec) */}
              <select
                className="h-10 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-sm shrink-0"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="all">All Statuses (Active & Inactive)</option>
                <option value="active">Active Users Only</option>
                <option value="inactive">Inactive / Blocked Only</option>
              </select>
            </div>
          </div>

          {/* Selected Bulk Actions Banner */}
          {selectedUserIds.length > 0 && (
            <div className="mt-3 p-2.5 bg-purple-50 border border-purple-200 rounded-lg flex items-center justify-between text-xs text-purple-900">
              <span className="font-semibold">
                ✓ {selectedUserIds.length} user(s) selected
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleOpenResetModal()}
                  className="h-7 text-xs bg-white text-rose-700 border-rose-300 hover:bg-rose-50"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1" /> Reset Selected
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleExportExcel}
                  className="h-7 text-xs bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                >
                  <Download className="w-3.5 h-3.5 mr-1" /> Export Selected
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleBulkDelete}
                  disabled={bulkDeleting}
                  className="h-7 text-xs bg-white text-rose-700 border-rose-300 hover:bg-rose-50"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1" /> {bulkDeleting ? 'Deleting...' : 'Delete Selected'}
                </Button>
                <button
                  type="button"
                  onClick={() => setSelectedUserIds([])}
                  className="text-xs text-purple-700 hover:underline ml-2"
                >
                  Deselect All
                </button>
              </div>
            </div>
          )}
        </CardHeader>

        {/* ─────────────────────────────────────────────────────────────
            3. TABLE (Photo, Name, ID, Email, Phone, WhatsApp, Password, Role, Added By, Progress, Status, Actions)
           ───────────────────────────────────────────────────────────── */}
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <div className="w-10 h-10 mx-auto mb-3 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs text-slate-500 font-medium">Loading user records...</p>
              </div>
            </div>
          ) : paginatedUsers.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-sm">
              <UsersIcon className="w-8 h-8 mx-auto mb-2 opacity-40" />
              {filter === 'admin'
                ? 'No administrator accounts found. Click "+ Add New User" above to create an Admin account.'
                : 'No user accounts found matching your filter criteria.'}
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: '44px' }} className="text-center">
                      <button
                        type="button"
                        onClick={handleSelectAll}
                        className="text-slate-500 hover:text-slate-800"
                        title="Select All on this page"
                      >
                        {selectedUserIds.length === paginatedUsers.length && paginatedUsers.length > 0 ? (
                          <CheckSquare className="w-4 h-4 text-purple-600" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </th>
                    <th style={{ width: '64px' }} className="text-center">Photo</th>
                    <th style={{ minWidth: '150px' }}>Name</th>
                    <th style={{ minWidth: '120px' }}>ID / Code / Roll No.</th>
                    <th style={{ minWidth: '190px' }}>Email</th>
                    <th style={{ minWidth: '140px' }}>Phone</th>
                    <th style={{ minWidth: '140px' }}>WhatsApp</th>
                    <th style={{ minWidth: '120px' }}>Password</th>
                    <th style={{ minWidth: '100px' }} className="text-center">Role</th>
                    <th style={{ minWidth: '130px' }}>Added By</th>
                    <th style={{ minWidth: '130px' }}>Progress</th>
                    <th style={{ minWidth: '110px' }} className="text-center">Status</th>
                    <th style={{ minWidth: '220px', width: '220px' }} className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedUsers.map((user) => {
                    if (!user) return null;
                    const initials = getInitials(user.name);
                    const completion = calculateProfileCompletion(user);
                    const isSelected = selectedUserIds.includes(String(user._id));
                    const isPwdVisible = !!passwordVisible[String(user._id)];

                    return (
                      <tr
                        key={String(user._id || Math.random())}
                        className={isSelected ? 'bg-purple-50/40' : ''}
                        style={{
                          backgroundColor: user.isActive === false ? '#fff5f5' : undefined,
                          borderLeft: user.isActive === false ? '3px solid #ef4444' : undefined
                        }}
                      >
                        {/* Checkbox */}
                        <td className="text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectUser(user._id)}
                            className="rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                          />
                        </td>

                        {/* Photo (Avatar with Initials label, e.g. ARS) */}
                        <td>
                          <div
                            className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 text-white font-bold text-xs flex items-center justify-center overflow-hidden shrink-0 shadow-sm"
                            title={`Initials: ${initials}`}
                          >
                            {user.photo ? (
                              <img
                                src={getPhotoUrl(user.photo)}
                                alt={user.name || 'User'}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            ) : (
                              initials
                            )}
                          </div>
                        </td>

                        {/* Name */}
                        <td>
                          <div className="font-semibold text-slate-900 text-sm whitespace-nowrap">
                            {user.name || 'Unknown'}
                          </div>
                        </td>

                        {/* ID / Code / Roll No. */}
                        <td>
                          <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 whitespace-nowrap">
                            {user.studentId || user.rollNumber || user.code || (user._id ? String(user._id).slice(-6) : 'N/A')}
                          </span>
                        </td>

                        {/* Email */}
                        <td>
                          <span className="text-xs text-slate-700 font-mono whitespace-nowrap" title={user.email}>
                            {user.email || 'N/A'}
                          </span>
                        </td>

                        {/* Phone */}
                        <td>
                          <span className="text-xs text-slate-700 whitespace-nowrap">
                            {user.phone || 'N/A'}
                          </span>
                        </td>

                        {/* WhatsApp */}
                        <td>
                          {user.whatsappNumber ? (
                            <a
                              href={`https://api.whatsapp.com/send?phone=${formatWhatsAppNumber(user.whatsappNumber)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-emerald-600 font-semibold hover:underline whitespace-nowrap"
                              title={`Chat: ${user.whatsappNumber}`}
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              {user.whatsappNumber}
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">Not set</span>
                          )}
                        </td>

                        {/* Password with Eye Toggle */}
                        <td>
                          <div className="flex items-center gap-1 font-mono text-xs bg-slate-50 px-2 py-0.5 rounded border border-slate-200 max-w-[120px]">
                            <span className="truncate">
                              {isPwdVisible ? user.rawPassword || '••••••••' : '••••••••'}
                            </span>
                            <button
                              type="button"
                              onClick={() => togglePasswordVisibility(user._id)}
                              className="text-slate-400 hover:text-slate-700 ml-auto shrink-0"
                              title={isPwdVisible ? 'Hide Password' : 'Show Password'}
                            >
                              {isPwdVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            </button>
                          </div>
                        </td>

                        {/* Role */}
                        <td>
                          <Badge className={`${getRoleBadgeColor(user.role)} text-[11px] font-semibold whitespace-nowrap`}>
                            {String(user.role || 'STUDENT').replace('_', ' ').toUpperCase()}
                          </Badge>
                        </td>

                        {/* Added By */}
                        <td>
                          <span className="text-xs text-slate-600 font-medium whitespace-nowrap">
                            {user.createdBy?.name || user.addedBy || 'Self Registered'}
                          </span>
                        </td>

                        {/* Progress Bar (Profile completion %) */}
                        <td>
                          <div className="user-progress-wrap" title={`${completion.percent}% completed`}>
                            <div className="user-progress-bar">
                              <div
                                className="user-progress-fill"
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

                        {/* Status Badge */}
                        <td>
                          <Badge
                            className={`cursor-pointer text-[11px] font-semibold whitespace-nowrap ${
                              user.isActive !== false
                                ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                                : 'bg-rose-100 text-rose-700 border-rose-200'
                            }`}
                            onClick={() => handleToggleStatus(user._id, user.isActive)}
                            title="Click to toggle status"
                          >
                            {user.isActive !== false ? (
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

                        {/* Actions (5 Buttons: View, Edit, Update Parent, Block, Delete) */}
                        <td className="text-right whitespace-nowrap" style={{ minWidth: '220px', width: '220px' }}>
                          <div className="action-buttons justify-end flex-nowrap" style={{ flexWrap: 'nowrap' }}>
                            {/* 1. View */}
                            <button
                              onClick={() => handleViewUser(user._id)}
                              title="View Details"
                              className="action-btn btn-view"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* 2. Edit */}
                            {canEditUser && (
                              <button
                                onClick={() => handleEditUser(user)}
                                title="Edit User"
                                className="action-btn btn-edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}

                            {/* 3. Update Parent (Client Spec) */}
                            <button
                              onClick={() => handleOpenUpdateParent(user)}
                              title="Update Parent Details & Link"
                              className="action-btn btn-parent"
                            >
                              <UserPlus className="w-4 h-4" />
                            </button>

                            {/* 4. Block / Unblock */}
                            {canBlockUser && (
                              <button
                                onClick={() => handleToggleBlock(user._id, user.isActive)}
                                title={user.isActive === false ? 'Unblock User' : 'Block User'}
                                className="action-btn btn-block"
                              >
                                {user.isActive === false ? (
                                  <ShieldOff className="w-4 h-4 text-rose-600" />
                                ) : (
                                  <Shield className="w-4 h-4 text-slate-600" />
                                )}
                              </button>
                            )}

                            {/* 5. Delete */}
                            {canDeleteUser && (
                              <button
                                onClick={() => handleDeleteUser(user._id)}
                                title="Delete User"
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

          {/* Pagination (Server-Side: Previous / Next + Show Limit) */}
          <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-3">
              <div>
                Showing{' '}
                <span className="font-semibold text-slate-800">
                  {totalUsersCount === 0 ? 0 : (currentPage - 1) * pageSize + 1}
                </span>{' '}
                to{' '}
                <span className="font-semibold text-slate-800">
                  {Math.min(currentPage * pageSize, totalUsersCount)}
                </span>{' '}
                of <span className="font-semibold text-slate-800">{totalUsersCount}</span> entries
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
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={200}>200</option>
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

      {/* ─────────────────────────────────────────────────────────────
          MODAL: UPDATE PARENT FLOW (Client Spec)
         ───────────────────────────────────────────────────────────── */}
      {showUpdateParentModal && (
        <div className="modal-overlay" onClick={() => setShowUpdateParentModal(false)}>
          <div className="modal-content max-w-xl w-full flex flex-col max-h-[90vh] transition-all" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header shrink-0 pb-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
                  <UserPlus className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h2 className="modal-title font-bold text-slate-900 text-base leading-tight">
                    Parents Login Details
                  </h2>
                  <p className="text-[11px] text-slate-500">Link or create parent account for student portal access</p>
                </div>
              </div>
              <button onClick={() => setShowUpdateParentModal(false)} className="modal-close p-1 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSaveParentFlow} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="modal-body p-5 space-y-4 flex-1 min-h-0 overflow-y-auto">
                {/* Linked Student Banner */}
                <div className="p-3 bg-gradient-to-r from-emerald-50 via-teal-50 to-slate-50 rounded-xl border border-emerald-200/80 flex items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {getInitials(updateParentStudent?.name)}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800 block">Target Student</span>
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {updateParentStudent?.name}{' '}
                        <span className="font-normal text-slate-500 font-mono text-[11px]">({updateParentStudent?.email})</span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 shrink-0">
                    Active Student
                  </span>
                </div>

                {/* Question: Is Parent Account Available? */}
                <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/90 space-y-2">
                  <label className="text-xs font-bold text-slate-800 block">
                    Is a Parent Account Available? <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label
                      onClick={() => setIsParentAccountAvailable('yes')}
                      className={`p-2.5 rounded-lg border flex items-center gap-2.5 cursor-pointer transition-all ${
                        isParentAccountAvailable === 'yes'
                          ? 'bg-emerald-50 border-emerald-500 shadow-xs'
                          : 'bg-white border-slate-200 hover:bg-slate-100/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name="parentAvailable"
                        value="yes"
                        checked={isParentAccountAvailable === 'yes'}
                        onChange={() => setIsParentAccountAvailable('yes')}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">Yes</span>
                        <span className="text-[11px] text-slate-500 block">Link Existing Parent</span>
                      </div>
                    </label>

                    <label
                      onClick={() => {
                        setIsParentAccountAvailable('no');
                        setSelectedParent(null);
                      }}
                      className={`p-2.5 rounded-lg border flex items-center gap-2.5 cursor-pointer transition-all ${
                        isParentAccountAvailable === 'no'
                          ? 'bg-emerald-50 border-emerald-500 shadow-xs'
                          : 'bg-white border-slate-200 hover:bg-slate-100/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name="parentAvailable"
                        value="no"
                        checked={isParentAccountAvailable === 'no'}
                        onChange={() => {
                          setIsParentAccountAvailable('no');
                          setSelectedParent(null);
                        }}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">No</span>
                        <span className="text-[11px] text-slate-500 block">Register New Parent</span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* IF YES: Search bar for existing parent */}
                {isParentAccountAvailable === 'yes' && (
                  <div className="space-y-2.5 p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5 text-emerald-600" /> Search Existing Parent Account <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <Input
                        placeholder="Search by parent name, email or phone..."
                        value={parentSearchTerm}
                        onChange={(e) => setParentSearchTerm(e.target.value)}
                        className="pl-9 h-9 text-xs rounded-lg"
                      />
                    </div>

                    {/* Search Results list */}
                    {parentSearchTerm && (
                      <div className="border border-slate-200 rounded-lg max-h-44 overflow-y-auto divide-y divide-slate-100 bg-slate-50/50">
                        {parentSearchResults.length === 0 ? (
                          <div className="p-3 text-xs text-slate-400 text-center">
                            No parents found matching "{parentSearchTerm}". Choose "No" to create a new parent account.
                          </div>
                        ) : (
                          parentSearchResults.map((p) => (
                            <div
                              key={String(p._id)}
                              onClick={() => handleSelectParentResult(p)}
                              className={`p-2.5 flex items-center justify-between cursor-pointer hover:bg-emerald-50/80 transition-colors ${
                                selectedParent?._id === p._id ? 'bg-emerald-100/70 font-semibold' : ''
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                                  {getInitials(p.name)}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-slate-800 truncate">{p.name}</div>
                                  <div className="text-[11px] text-slate-500 font-mono truncate">{p.email} | {p.phone || 'No phone'}</div>
                                </div>
                              </div>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                                selectedParent?._id === p._id ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-800'
                              }`}>
                                {selectedParent?._id === p._id ? '✓ Selected' : 'Select'}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Form Fields: Filled from selection OR empty for registration */}
                {(isParentAccountAvailable === 'no' || selectedParent) && (
                  <div className="space-y-3.5 p-4 bg-slate-50/70 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                        <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                        {isParentAccountAvailable === 'no' ? 'New Parent Registration Details' : 'Selected Parent Account Details'}
                      </h3>
                      {selectedParent && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                          Linked Profile
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 mb-1 block">Parent Full Name <span className="text-rose-500">*</span></label>
                        <Input
                          value={parentFormData.name}
                          onChange={(e) => setParentFormData({ ...parentFormData, name: e.target.value })}
                          required
                          placeholder="e.g. Ramesh Sharma"
                          className="h-9 text-xs bg-white rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 mb-1 block">Parent Username <span className="text-rose-500">*</span></label>
                        <Input
                          value={parentFormData.username}
                          onChange={(e) => setParentFormData({ ...parentFormData, username: e.target.value })}
                          required
                          placeholder="e.g. ramesh_parent"
                          className="h-9 text-xs bg-white rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 mb-1 block">Parent Email <span className="text-rose-500">*</span></label>
                        <Input
                          type="email"
                          value={parentFormData.email}
                          onChange={(e) => setParentFormData({ ...parentFormData, email: e.target.value })}
                          required
                          placeholder="e.g. parent@example.com"
                          className="h-9 text-xs bg-white rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 mb-1 block">Phone Number <span className="text-rose-500">*</span></label>
                        <Input
                          value={parentFormData.phone}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                            setParentFormData({ ...parentFormData, phone: val });
                          }}
                          required
                          type="tel"
                          maxLength={10}
                          placeholder="e.g. 9812345678"
                          className="h-9 text-xs bg-white rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-bold text-slate-700">WhatsApp Number</label>
                          <label className="flex items-center gap-1.5 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={parentFormData.whatsappSameAsPhone || false}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setParentFormData((prev) => ({
                                  ...prev,
                                  whatsappSameAsPhone: checked,
                                  whatsappNumber: checked ? prev.phone : prev.whatsappNumber
                                }));
                              }}
                              className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                            />
                            <span className="text-[10px] font-semibold text-slate-500">Same as Phone</span>
                          </label>
                        </div>
                        <Input
                          value={parentFormData.whatsappSameAsPhone ? parentFormData.phone : parentFormData.whatsappNumber}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                            setParentFormData({ ...parentFormData, whatsappNumber: val });
                          }}
                          type="tel"
                          maxLength={10}
                          placeholder="e.g. 9812345678"
                          className={`h-9 text-xs rounded-lg ${parentFormData.whatsappSameAsPhone ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'bg-white'}`}
                          readOnly={parentFormData.whatsappSameAsPhone || false}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 mb-1 block">Assigned Role</label>
                        <Input value="PARENT" readOnly className="h-9 text-xs bg-slate-100 font-bold text-slate-600 cursor-not-allowed rounded-lg" />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 mb-1 block">Added By</label>
                        <Input
                          value={parentFormData.addedBy || currentAdminName}
                          readOnly
                          className="h-9 text-xs bg-slate-100 font-semibold text-slate-600 cursor-not-allowed rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Footer */}
              <div className="modal-footer p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0 rounded-b-lg">
                <Button type="button" variant="outline" onClick={() => setShowUpdateParentModal(false)} className="text-xs font-semibold">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={savingParent}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {savingParent
                    ? 'Saving...'
                    : isParentAccountAvailable === 'yes'
                    ? 'Link Parent & Finish'
                    : 'Create Parent & Link'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: PROFILE COMPLETION CHECK (Client Spec)
         ───────────────────────────────────────────────────────────── */}
      {showProfileCompletionModal && (
        <div className="modal-overlay" onClick={() => setShowProfileCompletionModal(false)}>
          <div className="modal-content max-w-4xl flex flex-col max-h-[88vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="modal-header shrink-0 bg-white border-b border-slate-100">
              <div>
                <h2 className="modal-title flex items-center gap-2 text-base font-bold text-slate-900">
                  <CheckCircle2 className="w-5 h-5 text-indigo-600" /> Profile Completion Audit
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Identify incomplete user profiles and jump directly to update missing details.
                </p>
              </div>
              <button onClick={() => setShowProfileCompletionModal(false)} className="modal-close">
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const sourceList = (completionUsers.length > 0 ? completionUsers : users).map((u) => ({
                user: u,
                comp: calculateProfileCompletion(u)
              }));
              const completeCount = sourceList.filter((item) => item.comp.percent === 100).length;
              const incompleteCount = sourceList.length - completeCount;

              const displayed = sourceList
                .filter(({ user, comp }) => {
                  if (completionFilter === 'complete' && comp.percent < 100) return false;
                  if (completionFilter === 'incomplete' && comp.percent === 100) return false;
                  if (completionSearch.trim()) {
                    const q = completionSearch.toLowerCase();
                    const nameMatch = String(user.name || '').toLowerCase().includes(q);
                    const emailMatch = String(user.email || '').toLowerCase().includes(q);
                    if (!nameMatch && !emailMatch) return false;
                  }
                  return true;
                })
                .sort((a, b) => a.comp.percent - b.comp.percent);

              return (
                <>
                  {/* Top Summary Pills + Filter Tabs + Mini Search */}
                  <div className="px-6 py-3.5 bg-slate-50/80 border-b border-slate-200/80 space-y-3 shrink-0">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white text-slate-700 border border-slate-200 shadow-2xs">
                          Total Audited: {sourceList.length}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" /> 100% Complete: {completeCount}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Incomplete: {incompleteCount}
                        </span>
                      </div>

                      {/* Quick Filter Tabs */}
                      <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white shadow-2xs">
                        {[
                          { key: 'all', label: 'All' },
                          { key: 'incomplete', label: 'Incomplete Only' },
                          { key: 'complete', label: 'Completed' }
                        ].map((tab) => (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => setCompletionFilter(tab.key)}
                            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                              completionFilter === tab.key
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Mini Search */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={completionSearch}
                        onChange={(e) => setCompletionSearch(e.target.value)}
                        placeholder="Search user by name or email..."
                        className="pl-8 h-9 text-xs bg-white border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Body: Clean Structured Rows */}
                  <div className="p-5 flex-1 overflow-y-auto space-y-2.5 bg-white">
                    {loadingCompletion ? (
                      <div className="py-12 text-center text-xs text-slate-500">
                        Loading profile completion report...
                      </div>
                    ) : displayed.length === 0 ? (
                      <div className="py-12 text-center text-xs text-slate-400">
                        No users match the selected completion filter.
                      </div>
                    ) : (
                      displayed.map(({ user: u, comp }) => {
                        const barColor =
                          comp.percent >= 90 ? '#10b981' : comp.percent >= 60 ? '#3b82f6' : '#f59e0b';
                        return (
                          <div
                            key={String(u._id || Math.random())}
                            className="p-3.5 rounded-xl border border-slate-200/90 hover:border-indigo-300 bg-white hover:bg-slate-50/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            {/* Left: Avatar + Name + Role */}
                            <div className="flex items-center gap-3 min-w-[200px]">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 text-white font-bold text-xs flex items-center justify-center overflow-hidden shrink-0">
                                {u.photo ? (
                                  <img
                                    src={getPhotoUrl(u.photo)}
                                    alt={u.name || 'User'}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      e.target.style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  getInitials(u.name)
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-xs text-slate-900 truncate max-w-[160px]">
                                    {u.name || 'Unknown'}
                                  </span>
                                  <Badge className={`${getRoleBadgeColor(u.role)} text-[10px] font-bold px-1.5 py-0 uppercase`}>
                                    {u.role || 'user'}
                                  </Badge>
                                </div>
                                <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                                  {u.email || 'No email'}
                                </div>
                              </div>
                            </div>

                            {/* Middle: Missing Fields as Rounded Chips */}
                            <div className="flex-1 flex flex-wrap items-center gap-1.5">
                              {comp.missingFields.length > 0 ? (
                                <>
                                  {comp.missingFields.slice(0, 4).map((field) => (
                                    <span
                                      key={field}
                                      className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200"
                                    >
                                      {field}
                                    </span>
                                  ))}
                                  {comp.missingFields.length > 4 && (
                                    <span
                                      className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200"
                                      title={comp.missingFields.slice(4).join(', ')}
                                    >
                                      +{comp.missingFields.length - 4} more
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3" /> Complete
                                </span>
                              )}
                            </div>

                            {/* Right: Progress Bar + Quick Fix Button */}
                            <div className="flex items-center gap-3 shrink-0">
                              <div className="w-24 text-right">
                                <div className="text-xs font-bold text-slate-800">{comp.percent}%</div>
                                <div className="user-progress-bar mt-1">
                                  <div
                                    className="user-progress-fill"
                                    style={{ width: `${comp.percent}%`, backgroundColor: barColor }}
                                  />
                                </div>
                              </div>
                              {canEditUser && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setShowProfileCompletionModal(false);
                                    handleEditUser(u);
                                  }}
                                  className="h-8 px-2.5 text-xs font-semibold border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                                  title="Edit & complete this profile"
                                >
                                  <Edit2 className="w-3.5 h-3.5 mr-1" /> Fix
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              );
            })()}

            <div className="modal-footer shrink-0 bg-slate-50 border-t border-slate-100">
              <Button onClick={() => setShowProfileCompletionModal(false)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
                Close Report
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: RESET ACCOUNT DATA (Client Spec)
         ───────────────────────────────────────────────────────────── */}
      {showResetModal && (
        <div className="modal-overlay" onClick={() => setShowResetModal(false)}>
          <div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header bg-rose-50 border-rose-100">
              <h2 className="modal-title flex items-center gap-2 text-base font-bold text-rose-800">
                <RotateCcw className="w-5 h-5 text-rose-600" /> Reset User Account Data
              </h2>
              <button onClick={() => setShowResetModal(false)} className="modal-close">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="modal-body space-y-3">
              <p className="text-xs text-slate-700 leading-relaxed">
                You are about to reset account data for <strong>{resetTargetUsers.length} user(s)</strong>:
              </p>
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded max-h-32 overflow-y-auto text-xs font-medium text-slate-800 space-y-1">
                {resetTargetUsers.map((u) => (
                  <div key={String(u?._id || Math.random())}>• {u?.name} ({u?.email || u?.role})</div>
                ))}
              </div>

              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-600" /> Client Reset Policy:
                </div>
                <div>
                  This action will permanently wipe all <strong>Mock test records, Main exam data, Announcements, Notifications, Messages, Purchases, and Invoice history</strong>.
                </div>
                <div className="font-semibold text-rose-900 mt-1">
                  The account will become completely fresh like a new account.
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <Button variant="outline" onClick={() => setShowResetModal(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleConfirmReset}
                disabled={resetting}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                {resetting ? 'Resetting Data...' : 'Confirm Reset (Make Fresh)'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: ADD NEW USER / EDIT USER / VIEW USER
         ───────────────────────────────────────────────────────────── */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div
            className="modal-content max-w-2xl w-full flex flex-col max-h-[90vh] transition-all"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header shrink-0">
              <h2 className="modal-title font-bold text-slate-900 flex items-center gap-2">
                {modalMode === 'create' && 'Add New User'}
                {modalMode === 'edit' && 'Edit User Details'}
                {modalMode === 'view' && (
                  <>
                    <Shield className="w-5 h-5 text-purple-600" />
                    <span>User Details Profile</span>
                  </>
                )}
              </h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalMode === 'view' ? (
              <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                {/* 1. Profile Hero Card with Photo Icon & View Candidate Photo Button */}
                <div className="bg-gradient-to-r from-purple-50 via-indigo-50/40 to-slate-50 p-5 border-b border-slate-100 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4 shrink-0">
                  <div className="flex items-center gap-4">
                    {/* Avatar with Photo Icon */}
                    <div className="relative shrink-0">
                      {selectedUser?.photo ? (
                        <img
                          src={getPhotoUrl(selectedUser.photo)}
                          alt={selectedUser.name || 'User'}
                          className="w-20 h-20 rounded-2xl object-cover border-2 border-white shadow-md ring-2 ring-purple-100"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white font-bold text-2xl flex items-center justify-center shadow-md ring-2 ring-purple-100">
                          {getInitials(selectedUser?.name)}
                        </div>
                      )}
                      <span
                        className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                          selectedUser?.isActive !== false ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        title={selectedUser?.isActive !== false ? 'Active Account' : 'Inactive Account'}
                      />
                    </div>

                    {/* Name, ID, Badges */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-xl font-bold text-slate-900 leading-tight">
                          {selectedUser?.name || 'Unnamed User'}
                        </h3>
                        <Badge className={`${getRoleBadgeColor(selectedUser?.role)} font-bold tracking-wide uppercase px-2.5 py-0.5 text-[11px]`}>
                          {String(selectedUser?.role || 'STUDENT').toUpperCase()}
                        </Badge>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                            selectedUser?.isActive !== false
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${selectedUser?.isActive !== false ? 'bg-emerald-600' : 'bg-rose-600'}`} />
                          {selectedUser?.isActive !== false ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-mono">
                        ID: {selectedUser?.studentId || selectedUser?.rollNumber || (selectedUser?._id ? String(selectedUser._id).slice(-8) : 'N/A')}
                      </p>

                      {/* Profile Completion Bar */}
                      <div className="pt-1">
                        {(() => {
                          const { percent } = calculateProfileCompletion(selectedUser || {});
                          const barBg = percent >= 90 ? '#10b981' : percent >= 60 ? '#3b82f6' : '#f59e0b';
                          return (
                            <div className="flex items-center gap-2 max-w-xs">
                              <div className="flex-1 bg-slate-200 rounded-full h-2 overflow-hidden shadow-inner">
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{
                                    width: `${Math.max(percent, 0)}%`,
                                    backgroundColor: barBg
                                  }}
                                />
                              </div>
                              <span className="text-[11px] font-bold text-slate-700 whitespace-nowrap">
                                {percent}% Profile Completed
                              </span>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* View Candidate Photo Button */}
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (selectedUser?.photo) {
                          window.open(getPhotoUrl(selectedUser.photo), '_blank');
                        } else {
                          showToast('No photo has been uploaded for this candidate yet.', 'warning');
                        }
                      }}
                      className="border-purple-300 text-purple-700 hover:bg-purple-50 font-semibold shadow-xs text-xs h-9"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1.5 text-purple-600" />
                      View Candidate Photo
                    </Button>
                  </div>
                </div>

                {/* 2. Structured Form Grid (2-3 placeholders per row) */}
                <div className="p-6 space-y-5 flex-1 min-h-0 overflow-y-auto">
                  {/* Row 1: Candidate Names (3 fields per row) */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <UsersIcon className="w-3.5 h-3.5 text-purple-600" /> Candidate Identity
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">First Name</span>
                        <span className="text-xs font-bold text-slate-800 block">
                          {selectedUser?.firstName || (selectedUser?.name ? selectedUser.name.split(' ')[0] : 'N/A')}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Middle Name</span>
                        <span className="text-xs font-bold text-slate-800 block">
                          {selectedUser?.middleName || '—'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Last Name</span>
                        <span className="text-xs font-bold text-slate-800 block">
                          {selectedUser?.lastName || (selectedUser?.name && selectedUser.name.split(' ').length > 1 ? selectedUser.name.split(' ').slice(1).join(' ') : '—')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Account Credentials & Role (3 fields per row) */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-indigo-600" /> Account & Credentials
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Username</span>
                        <span className="text-xs font-mono font-bold text-purple-700 block">
                          {selectedUser?.username || selectedUser?.email?.split('@')[0] || 'N/A'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-center justify-between">
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Password</span>
                          <span className="text-xs font-mono font-bold text-slate-800">
                            {viewShowPassword
                              ? selectedUser?.rawPassword || selectedUser?.password || '••••••••'
                              : '••••••••'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewShowPassword(!viewShowPassword)}
                            className="p-1 text-slate-400 hover:text-purple-600 hover:bg-white rounded"
                            title={viewShowPassword ? 'Hide Password' : 'Show Password'}
                          >
                            {viewShowPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          {selectedUser?.rawPassword && (
                            <button
                              type="button"
                              onClick={() => handleCopyText(selectedUser.rawPassword, 'password')}
                              className="p-1 text-slate-400 hover:text-purple-600 hover:bg-white rounded"
                              title="Copy Password"
                            >
                              {copiedField === 'password' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Role Level</span>
                        <span className="text-xs font-bold text-slate-800 block uppercase">
                          {String(selectedUser?.role || 'STUDENT')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Contact & Communication (3 fields per row) */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-emerald-600" /> Contact & Communication
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-start justify-between">
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Email Address</span>
                          <span className="text-xs font-medium text-slate-800 font-mono truncate block" title={selectedUser?.email}>
                            {selectedUser?.email || 'N/A'}
                          </span>
                        </div>
                        {selectedUser?.email && (
                          <button
                            type="button"
                            onClick={() => handleCopyText(selectedUser.email, 'email')}
                            className="p-1 text-slate-400 hover:text-purple-600 hover:bg-white rounded shrink-0 ml-1"
                            title="Copy Email"
                          >
                            {copiedField === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-start justify-between">
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Phone Number</span>
                          <span className="text-xs font-bold text-slate-800 font-mono block">
                            {selectedUser?.phone || 'N/A'}
                          </span>
                        </div>
                        {selectedUser?.phone && (
                          <button
                            type="button"
                            onClick={() => handleCopyText(selectedUser.phone, 'phone')}
                            className="p-1 text-slate-400 hover:text-purple-600 hover:bg-white rounded shrink-0 ml-1"
                            title="Copy Phone"
                          >
                            {copiedField === 'phone' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-start justify-between">
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">WhatsApp Number</span>
                          {selectedUser?.whatsappNumber && selectedUser.whatsappNumber !== 'N/A' ? (
                            <span className="text-xs font-bold text-emerald-700 font-mono flex items-center gap-1">
                              <MessageSquare className="w-3 h-3 text-emerald-600" />
                              {selectedUser.whatsappNumber}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400 italic">Not set</span>
                          )}
                        </div>
                        {selectedUser?.whatsappNumber && (
                          <button
                            type="button"
                            onClick={() => handleCopyText(selectedUser.whatsappNumber, 'wa')}
                            className="p-1 text-slate-400 hover:text-emerald-600 hover:bg-white rounded shrink-0 ml-1"
                            title="Copy WhatsApp"
                          >
                            {copiedField === 'wa' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Row 4: Identification & Audit (3 fields per row) */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <FileCheck className="w-3.5 h-3.5 text-sky-600" /> Identification & Audit
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Roll No / Code</span>
                        <span className="text-xs font-mono font-bold text-purple-700 block">
                          {selectedUser?.studentId || selectedUser?.rollNumber || (selectedUser?._id ? String(selectedUser._id).slice(-8) : 'N/A')}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Created / Added By</span>
                        <span className="text-xs font-semibold text-slate-800 block">
                          {selectedUser?.createdBy?.name || selectedUser?.addedBy || 'Self Registered'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Registration Date</span>
                        <span className="text-xs font-medium text-slate-800 block">
                          {selectedUser?.createdAt
                            ? new Date(selectedUser.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                            : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Row 5 & 6: Address & Dispatch Location (3 fields per row) */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-600" /> Address & Location
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Complete Street Address</span>
                        <span className="text-xs font-medium text-slate-800 block">
                          {selectedUser?.billingAddress || selectedUser?.address || 'No street address provided'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">District / City</span>
                        <span className="text-xs font-bold text-slate-800 block">
                          {selectedUser?.district || selectedUser?.city || 'N/A'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Pincode</span>
                        <span className="text-xs font-mono font-bold text-slate-800 block">
                          {selectedUser?.pincode || 'N/A'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">State</span>
                        <span className="text-xs font-bold text-slate-800 block">
                          {selectedUser?.state || 'N/A'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Country</span>
                        <span className="text-xs font-bold text-slate-800 block">
                          {selectedUser?.country || 'India'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Modal Footer Actions (Sticky Bottom) */}
                <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0 rounded-b-lg">
                  <div className="text-xs text-slate-500">
                    {selectedUser?.createdAt && (
                      <span>Joined {new Date(selectedUser.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setShowModal(false)}
                      className="text-xs font-semibold border-slate-300"
                    >
                      Close
                    </Button>
                    <Button
                      onClick={() => {
                        handleEditUser(selectedUser);
                      }}
                      className="text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit Details
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} autoComplete="off">
                <div className="modal-body space-y-4 max-h-[75vh] overflow-y-auto pr-1">
                  {/* Row 1: Role & Username */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1">
                        Select Role <span className="text-rose-500">*</span>
                      </label>
                      <select
                        name="role"
                        value={formData.role}
                        onChange={handleInputChange}
                        className="w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-semibold bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                        required
                      >
                        <option value="student">Student / Candidate</option>
                        <option value="parent">Parent / Guardian</option>
                        <option value="teacher">Teacher / Faculty</option>
                        <option value="admin">Administrator / Sub-Admin</option>
                        <option value="super_admin">Super Administrator</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1">
                        User Name <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        name="username"
                        value={formData.username}
                        onChange={handleInputChange}
                        placeholder="e.g. john_doe"
                        autoComplete="off"
                        readOnly={modalMode === 'create'}
                        onFocus={(e) => {
                          if (modalMode === 'create') e.currentTarget.removeAttribute('readonly');
                        }}
                        required
                        className={`h-9 text-xs rounded-lg ${fieldDuplicates.usernameExists ? 'border-rose-500 focus-visible:ring-rose-500' : ''}`}
                      />
                      {formData.username.trim() && (
                        fieldDuplicates.usernameExists ? (
                          <p className="text-[11px] text-rose-600 font-medium mt-1">
                            This username already exists, please choose another.
                          </p>
                        ) : (
                          <p className="text-[11px] text-emerald-600 font-medium mt-1">
                            ✓ This username is available.
                          </p>
                        )
                      )}
                    </div>
                  </div>

                  {/* Row 2: Name Fields (First, Middle, Last) */}
                  <div className="p-3 bg-purple-50/40 rounded-xl border border-purple-100 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                        <UserCog className="w-3.5 h-3.5 text-purple-600" />
                        Full Legal Name
                      </span>
                      {formData.name && (
                        <span className="text-[11px] font-bold text-purple-700 bg-purple-100/80 px-2 py-0.5 rounded-md">
                          Initials: {getInitials(formData.name)}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">First Name *</label>
                        <Input
                          name="firstName"
                          value={formData.firstName}
                          onChange={handleInputChange}
                          placeholder="First Name"
                          required
                          className="h-9 text-xs bg-white rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">Middle Name</label>
                        <Input
                          name="middleName"
                          value={formData.middleName}
                          onChange={handleInputChange}
                          placeholder="Middle Name"
                          className="h-9 text-xs bg-white rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">Last Name</label>
                        <Input
                          name="lastName"
                          value={formData.lastName}
                          onChange={handleInputChange}
                          placeholder="Last Name"
                          className="h-9 text-xs bg-white rounded-lg"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Email */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="e.g. user@example.com"
                      required
                      className={`h-9 text-xs rounded-lg ${fieldDuplicates.emailExists ? 'border-rose-500 focus-visible:ring-rose-500' : ''}`}
                    />
                    {fieldDuplicates.emailExists ? (
                      <p className="text-[11px] text-rose-600 font-medium mt-1">
                        This email already exists, please use another.
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-400 mt-1">
                        Primary email used for exam access, OTP verification, and score reports.
                      </p>
                    )}
                  </div>

                  {/* Row 4: Phone Number & WhatsApp Number side-by-side */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Phone Number */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1">
                        Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex items-center rounded-lg border border-slate-300 bg-white shadow-xs overflow-hidden focus-within:ring-2 focus-within:ring-purple-500 focus-within:border-purple-500 transition-all">
                        <select
                          name="countryCode"
                          value={formData.countryCode}
                          onChange={handleInputChange}
                          className="h-9 px-2 bg-slate-50 border-r border-slate-200 text-xs font-bold text-slate-700 outline-none cursor-pointer hover:bg-slate-100 flex-shrink-0"
                          style={{ width: '110px', minWidth: '110px' }}
                        >
                          {countryCodes.map((c) => (
                            <option key={`phone-${c.code}-${c.country}`} value={c.code}>
                              {c.flag} {c.code}
                            </option>
                          ))}
                        </select>
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          maxLength={15}
                          placeholder="Phone number"
                          className="h-9 flex-1 px-2.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
                          required
                        />
                      </div>
                      {fieldDuplicates.phoneExists && (
                        <p className="text-[11px] text-rose-600 font-medium mt-1">
                          This phone number already exists, please use another.
                        </p>
                      )}
                    </div>

                    {/* WhatsApp Number */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-slate-800">
                          WhatsApp Number <span className="text-slate-400 font-normal">(Optional)</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={formData.whatsappSameAsPhone || false}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setFormData((prev) => ({
                                ...prev,
                                whatsappSameAsPhone: checked,
                                whatsappNumber: checked ? prev.phone : prev.whatsappNumber,
                                whatsappCountryCode: checked ? prev.countryCode : prev.whatsappCountryCode
                              }));
                            }}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                          />
                          <span className="text-[10px] font-semibold text-slate-500">Same as Phone</span>
                        </label>
                      </div>
                      <div className={`flex items-center rounded-lg border border-slate-300 shadow-xs overflow-hidden transition-all ${formData.whatsappSameAsPhone ? 'bg-slate-100 opacity-70' : 'bg-white focus-within:ring-2 focus-within:ring-purple-500 focus-within:border-purple-500'}`}>
                        <select
                          name="whatsappCountryCode"
                          value={formData.whatsappSameAsPhone ? formData.countryCode : formData.whatsappCountryCode}
                          onChange={handleInputChange}
                          disabled={formData.whatsappSameAsPhone}
                          className="h-9 px-2 bg-slate-50 border-r border-slate-200 text-xs font-bold text-slate-700 outline-none cursor-pointer hover:bg-slate-100 flex-shrink-0 disabled:cursor-not-allowed"
                          style={{ width: '110px', minWidth: '110px' }}
                        >
                          {countryCodes.map((c) => (
                            <option key={`wa-${c.code}-${c.country}`} value={c.code}>
                              {c.flag} {c.code}
                            </option>
                          ))}
                        </select>
                        <input
                          type="tel"
                          name="whatsappNumber"
                          value={formData.whatsappSameAsPhone ? formData.phone : formData.whatsappNumber}
                          onChange={handleInputChange}
                          maxLength={15}
                          placeholder="WhatsApp number"
                          className="h-9 flex-1 px-2.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none bg-transparent disabled:cursor-not-allowed"
                          readOnly={formData.whatsappSameAsPhone || false}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 5: Password & Profile Photo side-by-side */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1 flex items-center justify-between">
                        <span>Password {modalMode === 'create' ? <span className="text-rose-500">*</span> : <span className="text-slate-400 font-normal text-[11px]">(Blank to keep)</span>}</span>
                        {formData.password && (
                          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${getPasswordStrength(formData.password).badge}`}>
                            {getPasswordStrength(formData.password).label}
                          </span>
                        )}
                      </label>
                      <div className="relative">
                        <Input
                          type={showFormPassword ? 'text' : 'password'}
                          name="password"
                          value={formData.password}
                          onChange={handleInputChange}
                          autoComplete="new-password"
                          readOnly={modalMode === 'create'}
                          onFocus={(e) => {
                            if (modalMode === 'create') e.currentTarget.removeAttribute('readonly');
                          }}
                          disabled={modalMode === 'edit' && !canResetPassword}
                          placeholder={
                            modalMode === 'create'
                              ? 'Enter password'
                              : !canResetPassword
                              ? '🔒 Password change restricted by Super Admin'
                              : 'Keep current password'
                          }
                          required={modalMode === 'create'}
                          className={`h-9 text-xs rounded-lg pr-9 ${modalMode === 'edit' && !canResetPassword ? 'bg-slate-100 text-slate-400 cursor-not-allowed border-dashed' : ''}`}
                        />
                        {!(modalMode === 'edit' && !canResetPassword) && (
                          <button
                            type="button"
                            onClick={() => setShowFormPassword((prev) => !prev)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            title={showFormPassword ? 'Hide password' : 'Show password'}
                          >
                            {showFormPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1">
                        Profile Photo <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      {((modalMode === 'edit' && selectedUser?.photo) || formData.photo) && (
                        <div className="mb-2 flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 border border-slate-200">
                          <img
                            src={formData.photo ? URL.createObjectURL(formData.photo) : getPhotoUrl(selectedUser.photo)}
                            alt="Profile preview"
                            className="w-10 h-10 rounded-full object-cover border border-purple-200 shrink-0 bg-white"
                            onError={(e) => {
                              e.currentTarget.parentElement.style.display = 'none';
                            }}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold text-slate-700 truncate">
                              {formData.photo ? formData.photo.name : 'Current Uploaded Photo'}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {formData.photo ? 'New photo selected' : 'Choose a file below to replace'}
                            </p>
                          </div>
                        </div>
                      )}
                      <Input
                        type="file"
                        name="photo"
                        onChange={handleInputChange}
                        accept="image/*"
                        className="h-9 text-xs rounded-lg cursor-pointer file:mr-2 file:py-0.5 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
                      />
                    </div>
                  </div>

                  {/* Row 6: Address Section */}
                  <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/90 space-y-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        Billing & Dispatch Address <span className="text-slate-400 font-normal text-[11px]">(For invoice & certificate slips)</span>
                      </label>
                      <RichTextEditor
                        value={formData.address || ''}
                        onChange={(html) => setFormData((prev) => ({ ...prev, address: html }))}
                        placeholder="House / Flat No., Street, Area, Landmark..."
                        minHeight="100px"
                      />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">City / District</label>
                        <Input
                          name="district"
                          value={formData.district}
                          onChange={handleInputChange}
                          placeholder="City"
                          className="h-8 text-xs bg-white rounded-md"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">Pincode</label>
                        <Input
                          name="pincode"
                          value={formData.pincode}
                          onChange={handleInputChange}
                          placeholder="Pincode"
                          className="h-8 text-xs bg-white rounded-md"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">State</label>
                        <Input
                          name="state"
                          value={formData.state}
                          onChange={handleInputChange}
                          placeholder="State"
                          className="h-8 text-xs bg-white rounded-md"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">Country</label>
                        <Input
                          name="country"
                          value={formData.country}
                          onChange={handleInputChange}
                          placeholder="Country"
                          className="h-8 text-xs bg-white rounded-md"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="modal-footer pt-3 border-t border-slate-100 flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white font-semibold">
                    {modalMode === 'create' ? 'Create User' : 'Update User'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: BULK IMPORT USERS BY ROLE
         ───────────────────────────────────────────────────────────── */}
      {showBulkUpload && (
        <div className="modal-overlay" onClick={() => setShowBulkUpload(false)}>
          <div className="modal-content max-w-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title font-bold text-slate-900">
                  Bulk Import Users
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select user role to download exact Excel template and import users
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setShowBulkUpload(false);
                    setFilter('all');
                    navigate('/admin/users');
                  }}
                  className="h-8 text-xs font-semibold border-purple-300 text-purple-700 hover:bg-purple-50"
                >
                  LIST
                </Button>
                <button onClick={() => setShowBulkUpload(false)} className="modal-close">×</button>
              </div>
            </div>
            <form onSubmit={handleBulkUpload}>
              <div className="modal-body space-y-4">
                {/* STEP 1: SELECT ROLE */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <label className="text-xs font-bold text-slate-800 block">
                    1. Select Role to Import:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { role: 'student', label: '🎓 Students' },
                      { role: 'teacher', label: '👨‍🏫 Teachers' },
                      { role: 'parent', label: '👨‍👩‍👧 Parents' },
                      { role: 'admin', label: '🛡️ Admins' },
                      { role: 'super_admin', label: '👑 Super Admin' },
                      { role: 'manager', label: '💼 Managers' },
                      { role: 'all', label: '👥 Multi-Role' }
                    ].map((item) => (
                      <button
                        key={item.role}
                        type="button"
                        onClick={() => setBulkUploadRole(item.role)}
                        className={`text-xs py-2 px-2.5 rounded-lg font-semibold border transition-all text-center ${
                          bulkUploadRole === item.role
                            ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* STEP 2: DOWNLOAD ROLE-SPECIFIC EXCEL TEMPLATE */}
                <div className="p-3.5 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-xl flex items-center justify-between gap-3 shadow-xs">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                      <span>📥</span> Download {bulkUploadRole.toUpperCase()} Excel Template
                    </p>
                    <p className="text-[11px] text-purple-700 mt-0.5">
                      Includes exact columns and demo records tailored for {bulkUploadRole} accounts.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleDownloadSampleTemplate(bulkUploadRole)}
                    className="border-purple-300 text-purple-900 bg-white hover:bg-purple-100 font-semibold shrink-0 text-xs shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5 text-purple-600" />
                    Download Template
                  </Button>
                </div>

                {/* STEP 3: UPLOAD COMPLETED FILE */}
                <div className="form-group mb-0">
                  <label className="form-label font-semibold text-xs text-slate-800 block mb-1">
                    2. Upload Completed Excel / CSV File (.xlsx, .xls, .csv)
                  </label>
                  <Input type="file" name="file" accept=".xlsx,.xls,.csv" required className="bg-slate-50 text-xs" />
                  <div className="mt-2 p-2.5 bg-slate-100/70 rounded-lg text-[11px] text-slate-600 space-y-1">
                    <p>
                      <strong className="text-slate-800">Selected Role Columns:</strong>{' '}
                      {bulkUploadRole === 'student' && 'Name, Email, Phone, Password, Class, Gender, School, FatherName, RollNo'}
                      {bulkUploadRole === 'teacher' && 'Name, Email, Phone, Password, Subject, Qualification, School, ExperienceYears'}
                      {bulkUploadRole === 'parent' && 'Name, Email, Phone, Password, StudentEmail, Occupation, Address'}
                      {bulkUploadRole === 'admin' && 'Name, Email, Phone, Password, Department, Designation'}
                      {bulkUploadRole === 'super_admin' && 'Name, Email, Phone, Password, Department, Designation'}
                      {bulkUploadRole === 'manager' && 'Name, Email, Phone, Password, Branch, Designation'}
                      {bulkUploadRole === 'all' && 'Name, Email, Phone, Password, Role (student/parent/teacher/admin), Class, School'}
                    </p>
                  </div>

                  {/* Import Progress Bar with % (Client Doc Line 1169) */}
                  {bulkImporting && (
                    <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-purple-900">
                        <span>Importing {bulkUploadRole.toUpperCase()} records...</span>
                        <span>{bulkImportProgress}%</span>
                      </div>
                      <div className="w-full h-2.5 bg-purple-200/70 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-purple-600 rounded-full transition-all duration-300"
                          style={{ width: `${bulkImportProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <Button type="button" variant="outline" disabled={bulkImporting} onClick={() => setShowBulkUpload(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={bulkImporting} className="bg-purple-600 hover:bg-purple-700 text-white font-semibold">
                  <Upload className="w-4 h-4 mr-1.5" /> {bulkImporting ? `Importing (${bulkImportProgress}%)...` : `Start Import (${bulkUploadRole.toUpperCase()})`}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          CUSTOM CONFIRMATION MODAL (Replaces ugly browser confirm)
         ───────────────────────────────────────────────────────────── */}
      {confirmDialog.open && (
        <div
          className="fixed inset-0 z-[9998] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !confirmLoading && setConfirmDialog((prev) => ({ ...prev, open: false }))}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    confirmDialog.variant === 'danger'
                      ? 'bg-rose-50 text-rose-600 border border-rose-100'
                      : confirmDialog.variant === 'success'
                      ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                      : 'bg-amber-50 text-amber-600 border border-amber-100'
                  }`}
                >
                  {confirmDialog.variant === 'danger' ? (
                    <Trash2 className="w-5 h-5" />
                  ) : confirmDialog.variant === 'success' ? (
                    <Shield className="w-5 h-5" />
                  ) : (
                    <ShieldOff className="w-5 h-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-bold text-slate-900">{confirmDialog.title}</h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{confirmDialog.message}</p>
                </div>
              </div>
            </div>
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={confirmLoading}
                onClick={() => setConfirmDialog((prev) => ({ ...prev, open: false }))}
                className="h-9 px-4 text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={confirmLoading}
                onClick={async () => {
                  if (!confirmDialog.onConfirm) return;
                  try {
                    setConfirmLoading(true);
                    await confirmDialog.onConfirm();
                  } finally {
                    setConfirmLoading(false);
                    setConfirmDialog((prev) => ({ ...prev, open: false }));
                  }
                }}
                className={`h-9 px-4 text-xs font-semibold text-white ${
                  confirmDialog.variant === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : confirmDialog.variant === 'success'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {confirmLoading ? 'Processing...' : confirmDialog.confirmText}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          CUSTOM TOAST NOTIFICATION (Replaces ugly browser alert)
         ───────────────────────────────────────────────────────────── */}
      {toast && (
        <div className="fixed top-5 right-5 z-[9999] max-w-sm w-full pointer-events-auto">
          <div
            className={`flex items-start gap-3 p-4 rounded-xl shadow-xl border backdrop-blur-sm ${
              toast.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : toast.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === 'error' ? (
                <AlertCircle className="w-5 h-5 text-rose-600" />
              ) : toast.type === 'warning' ? (
                <AlertCircle className="w-5 h-5 text-amber-600" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              )}
            </div>
            <p className="text-xs font-semibold flex-1 leading-relaxed">{toast.message}</p>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-slate-400 hover:text-slate-700 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
