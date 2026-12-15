import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Plus,
  Search,
  Download,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Eye,
  EyeOff,
  Edit2,
  Trash2,
  Shield,
  ShieldOff,
  X,
  ChevronLeft,
  ChevronRight,
  Globe,
  MapPin,
  Calendar,
  ExternalLink,
  Users,
  GraduationCap,
  UserCog,
  Link2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { institutionAPI } from '@/api/institution.api';
import { getPhotoUrl } from '@/lib/utils';
import { countryCodes } from '@/lib/countryCodes';
import RichTextEditor from '@/components/RichTextEditor/RichTextEditor';

export default function Institutions() {
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, rejected: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selection & Passwords
  const [selectedIds, setSelectedIds] = useState([]);
  const [passwordVisible, setPasswordVisible] = useState({});

  // Toast & Custom Confirm Modal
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

  // Modals
  const [showFormModal, setShowFormModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' | 'edit' | 'view'
  const [selectedInst, setSelectedInst] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState(null); // { available, message }

  // Profile Completion Audit Modal
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [completionList, setCompletionList] = useState([]);
  const [completionLoading, setCompletionLoading] = useState(false);
  const [completionFilter, setCompletionFilter] = useState('all');
  const [completionSearch, setCompletionSearch] = useState('');

  // Staff Linking Modal (Admins, Managers & Teachers)
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkingInst, setLinkingInst] = useState(null);
  const [availableStaff, setAvailableStaff] = useState({ admins: [], managers: [], teachers: [] });
  const [selectedAdminIds, setSelectedAdminIds] = useState([]);
  const [selectedManagerIds, setSelectedManagerIds] = useState([]);
  const [selectedTeacherIds, setSelectedTeacherIds] = useState([]);
  const [staffSearch, setStaffSearch] = useState('');
  const [linkingLoading, setLinkingLoading] = useState(false);
  const [savingLinks, setSavingLinks] = useState(false);

  // Institution Hierarchy Modal (Managers -> Teachers -> Students)
  const [showHierarchyModal, setShowHierarchyModal] = useState(false);
  const [hierarchyData, setHierarchyData] = useState(null);
  const [hierarchyLoading, setHierarchyLoading] = useState(false);
  const [expandedTeachers, setExpandedTeachers] = useState({});

  const initialForm = {
    role: 'admin',
    institutionName: '',
    institutionId: '',
    institutionNumber: '',
    institutionType: 'School',
    customInstitutionType: '',
    username: '',
    email: '',
    countryCode: '+91',
    phone: '',
    whatsappCountryCode: '+91',
    whatsappNumber: '',
    whatsappSameAsPhone: false,
    password: '',
    logo: null,
    address: '',
    district: '',
    pincode: '',
    state: '',
    country: 'India',
    websiteUrl: '',
    subscriptionPlan: 'Standard',
    subscriptionType: 'Validity',
    subscriptionStartDate: new Date().toISOString().slice(0, 10),
    subscriptionEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    status: 'Pending'
  };

  const [formData, setFormData] = useState(initialForm);

  // Fetch Dashboard Stats + Institutions
  const fetchDashboard = async () => {
    try {
      const res = await institutionAPI.getDashboard();
      if (res?.stats) setStats(res.stats);
    } catch (e) {
      console.warn('Dashboard fetch error:', e);
    }
  };

  const handleOpenLinkStaff = async (inst) => {
    setLinkingInst(inst);
    setStaffSearch('');
    setSelectedAdminIds((inst.admins || []).map((a) => a._id || a));
    setSelectedManagerIds((inst.managers || []).map((m) => m._id || m));
    setSelectedTeacherIds((inst.teachers || []).map((t) => t._id || t));
    setShowLinkModal(true);
    setLinkingLoading(true);
    try {
      const res = await institutionAPI.getAvailableStaff();
      setAvailableStaff({
        admins: res?.admins || [],
        managers: res?.managers || [],
        teachers: res?.teachers || [],
      });
    } catch (err) {
      showToast('Failed to load admins, managers and teachers', 'error');
    } finally {
      setLinkingLoading(false);
    }
  };

  const handleSaveLinks = async () => {
    if (!linkingInst) return;
    try {
      setSavingLinks(true);
      await institutionAPI.linkStaff(linkingInst._id, {
        adminIds: selectedAdminIds,
        managerIds: selectedManagerIds,
        teacherIds: selectedTeacherIds,
      });
      showToast('Admins, managers and teachers linked successfully');
      setShowLinkModal(false);
      fetchInstitutions();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to link staff', 'error');
    } finally {
      setSavingLinks(false);
    }
  };

  const handleOpenHierarchy = async (inst) => {
    setShowHierarchyModal(true);
    setHierarchyLoading(true);
    setHierarchyData(null);
    setExpandedTeachers({});
    try {
      const res = await institutionAPI.getHierarchy(inst._id);
      setHierarchyData(res);
      const initialExpanded = {};
      (res?.teachers || []).forEach((t, idx) => {
        if (idx === 0) initialExpanded[t._id] = true;
      });
      setExpandedTeachers(initialExpanded);
    } catch (err) {
      showToast('Failed to load institution hierarchy', 'error');
    } finally {
      setHierarchyLoading(false);
    }
  };

  const fetchInstitutions = async () => {
    try {
      setLoading(true);
      const res = await institutionAPI.getAll({
        page: currentPage,
        limit: pageSize,
        search: searchTerm.trim(),
        status: statusFilter
      });
      setInstitutions(res?.institutions || []);
      setPagination({
        total: res?.total || 0,
        page: res?.page || currentPage,
        limit: pageSize,
        totalPages: res?.totalPages || 1
      });
    } catch (err) {
      console.error('Error loading institutions:', err);
      showToast('Failed to load institutions', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInstitutions();
    }, searchTerm ? 300 : 0);
    return () => clearTimeout(timer);
  }, [currentPage, pageSize, statusFilter, searchTerm]);

  // Live Username Availability Check
  useEffect(() => {
    if (!showFormModal || modalMode === 'view') return;
    const uname = String(formData.username || '').trim().toLowerCase();
    if (!uname) {
      setUsernameStatus(null);
      return;
    }
    if (modalMode === 'edit' && selectedInst?.username?.toLowerCase() === uname) {
      setUsernameStatus({ available: true, message: 'Current username' });
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await institutionAPI.checkUsername(uname);
        setUsernameStatus({ available: res.available, message: res.message });
      } catch (_) {}
    }, 350);
    return () => clearTimeout(timer);
  }, [formData.username, showFormModal, modalMode, selectedInst]);

  // Password Strength Helper
  const getPasswordStrength = (pass) => {
    if (!pass) return { label: '', badge: '' };
    if (pass.length < 6) return { label: 'Weak', badge: 'bg-rose-100 text-rose-700 border-rose-200' };
    const hasNum = /\d/.test(pass);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(pass);
    const hasUpper = /[A-Z]/.test(pass);
    if (pass.length >= 8 && hasNum && (hasSpecial || hasUpper)) {
      return { label: 'Strong', badge: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
    }
    return { label: 'Average', badge: 'bg-amber-100 text-amber-700 border-amber-200' };
  };

  const getStatusBadge = (stat) => {
    const map = {
      Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
      Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
      Pending: 'bg-amber-50 text-amber-700 border-amber-200',
      Submitted: 'bg-sky-50 text-sky-700 border-sky-200',
      'Under Review': 'bg-purple-50 text-purple-700 border-purple-200'
    };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${map[stat] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
        {stat || 'Pending'}
      </span>
    );
  };

  // Handlers
  const handleOpenCreate = () => {
    setModalMode('create');
    setSelectedInst(null);
    setFormData(initialForm);
    setShowFormPassword(false);
    setUsernameStatus(null);
    setShowFormModal(true);
  };

  const handleOpenEdit = (inst) => {
    setModalMode('edit');
    setSelectedInst(inst);
    setShowFormPassword(false);
    setUsernameStatus(null);
    setFormData({
      role: inst.role || 'admin',
      institutionName: inst.institutionName || '',
      institutionId: inst.institutionId || '',
      institutionNumber: inst.institutionNumber || '',
      institutionType: inst.institutionType || 'School',
      customInstitutionType: inst.customInstitutionType || '',
      username: inst.username || '',
      email: inst.email || '',
      countryCode: inst.countryCode || '+91',
      phone: inst.phone || '',
      whatsappCountryCode: inst.whatsappCountryCode || '+91',
      whatsappNumber: inst.whatsappNumber || '',
      whatsappSameAsPhone: Boolean(inst.phone && inst.whatsappNumber === inst.phone),
      password: '',
      logo: null,
      address: inst.address || '',
      district: inst.district || '',
      pincode: inst.pincode || '',
      state: inst.state || '',
      country: inst.country || 'India',
      websiteUrl: inst.websiteUrl || '',
      subscriptionPlan: inst.subscriptionPlan || 'Standard',
      subscriptionType: inst.subscriptionType || 'Validity',
      subscriptionStartDate: inst.subscriptionStartDate ? String(inst.subscriptionStartDate).slice(0, 10) : '',
      subscriptionEndDate: inst.subscriptionEndDate ? String(inst.subscriptionEndDate).slice(0, 10) : '',
      status: inst.status || 'Pending'
    });
    setShowFormModal(true);
  };

  const handleOpenView = (inst) => {
    setModalMode('view');
    setSelectedInst(inst);
    setShowFormModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.institutionName.trim() || !formData.username.trim() || !formData.email.trim() || !formData.phone.trim()) {
      showToast('Institution Name, Username, Email, and Phone are required.', 'warning');
      return;
    }
    if (formData.phone.replace(/\D/g, '').length < 8) {
      showToast('Please enter a valid phone number.', 'warning');
      return;
    }
    if (usernameStatus && usernameStatus.available === false) {
      showToast('Please choose an available username.', 'warning');
      return;
    }

    try {
      setSaving(true);
      const fd = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        if (k === 'whatsappSameAsPhone') return;
        if (k === 'logo') {
          if (v instanceof File) fd.append('logo', v);
          return;
        }
        if (k === 'password' && modalMode === 'edit' && !v) return;
        if (v !== null && v !== undefined) {
          fd.append(k, v);
        }
      });

      if (formData.whatsappSameAsPhone) {
        fd.set('whatsappNumber', formData.phone);
        fd.set('whatsappCountryCode', formData.countryCode);
      }

      if (modalMode === 'create') {
        await institutionAPI.create(fd);
        showToast('Institution created successfully! Welcome email dispatched.', 'success');
      } else {
        await institutionAPI.update(selectedInst._id, fd);
        showToast('Institution updated successfully!', 'success');
      }
      setShowFormModal(false);
      fetchInstitutions();
      fetchDashboard();
    } catch (err) {
      showToast(err.response?.data?.message || err.message || 'Operation failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleBlock = (inst) => {
    const isCurrentlyInactive = inst.status === 'Inactive';
    setConfirmDialog({
      open: true,
      title: isCurrentlyInactive ? 'Activate Institution' : 'Block Institution',
      message: isCurrentlyInactive
        ? `Are you sure you want to activate "${inst.institutionName}"?`
        : `Are you sure you want to block "${inst.institutionName}"? Their portal access will be suspended.`,
      confirmText: isCurrentlyInactive ? 'Yes, Activate' : 'Yes, Block',
      variant: isCurrentlyInactive ? 'success' : 'warning',
      onConfirm: async () => {
        try {
          const res = await institutionAPI.toggleBlock(inst._id);
          showToast(res.message || 'Status updated successfully.', 'success');
          fetchInstitutions();
          fetchDashboard();
        } catch (err) {
          showToast(err.response?.data?.message || 'Failed to update status', 'error');
        }
      }
    });
  };

  const handleDelete = (inst) => {
    setConfirmDialog({
      open: true,
      title: 'Delete Institution',
      message: `Are you sure you want to delete "${inst.institutionName}"?`,
      confirmText: 'Delete Institution',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await institutionAPI.delete(inst._id);
          showToast('Institution deleted successfully.', 'success');
          fetchInstitutions();
          fetchDashboard();
        } catch (err) {
          showToast(err.response?.data?.message || 'Delete failed', 'error');
        }
      }
    });
  };

  const handleResetSelected = () => {
    if (selectedIds.length === 0) {
      showToast('Please select at least one institution using the checkboxes to reset subscriptions & invoices.', 'warning');
      return;
    }
    setConfirmDialog({
      open: true,
      title: 'Reset Institution Data',
      message: `Reset subscriptions and invoice records for ${selectedIds.length} selected institution(s)?`,
      confirmText: `Reset ${selectedIds.length} Institute(s)`,
      variant: 'danger',
      onConfirm: async () => {
        try {
          const res = await institutionAPI.resetData(selectedIds);
          showToast(res.message || 'Institution data reset successfully!', 'success');
          setSelectedIds([]);
          fetchInstitutions();
          fetchDashboard();
        } catch (err) {
          showToast(err.response?.data?.message || 'Reset failed', 'error');
        }
      }
    });
  };

  const handleExportExcel = async () => {
    try {
      const res = await institutionAPI.exportAll();
      const rowsData = res?.data || [];
      if (rowsData.length === 0) {
        showToast('No institution records available to export.', 'warning');
        return;
      }
      const headers = Object.keys(rowsData[0]);
      const escapeCsv = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
      const csvRows = rowsData.map((r) => headers.map((h) => escapeCsv(r[h])).join(','));
      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...csvRows].join('\n');
      const link = document.createElement('a');
      link.setAttribute('href', encodeURI(csvContent));
      link.setAttribute('download', `Institutions_Report_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setSelectedIds([]);
      showToast('Institutions exported to Excel/CSV!', 'success');
    } catch (err) {
      showToast('Export failed: ' + (err.response?.data?.message || err.message), 'error');
    }
  };

  const handleOpenCompletion = async () => {
    setCompletionFilter('all');
    setCompletionSearch('');
    setShowCompletionModal(true);
    try {
      setCompletionLoading(true);
      const res = await institutionAPI.getProfileCompletion();
      setCompletionList(res?.institutions || []);
    } catch (_) {
      setCompletionList([]);
    } finally {
      setCompletionLoading(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.length === institutions.length && institutions.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(institutions.map((i) => i._id));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6 p-1">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600">
              <Building2 className="w-5 h-5" />
            </div>
            Institution Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Onboard schools, academies, and coaching centres, manage subscriptions, and monitor profile completion.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={handleOpenCreate} className="bg-purple-600 hover:bg-purple-700 text-white font-semibold">
            <Plus className="w-4 h-4 mr-1.5" /> Add Institute
          </Button>
          <Button
            variant="outline"
            onClick={handleResetSelected}
            className="border-rose-300 text-rose-700 hover:bg-rose-50 font-semibold"
          >
            <RotateCcw className="w-4 h-4 mr-1.5" /> Reset Data
          </Button>
          <Button
            variant="outline"
            onClick={handleOpenCompletion}
            className="border-indigo-300 text-indigo-700 hover:bg-indigo-50 font-semibold"
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" /> Profile Completion
          </Button>
          <Button
            variant="outline"
            onClick={handleExportExcel}
            className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 font-semibold"
          >
            <Download className="w-4 h-4 mr-1.5" /> Export Excel
          </Button>
        </div>
      </div>

      {/* 4 KPI Cards (Doc Lines 719-731) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Institutes</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">All Active Institutes</div>
              <div className="text-2xl font-bold text-emerald-600 mt-1">{stats.active}</div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">All Inactive Institutes</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">{stats.inactive}</div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">All Rejected Institutes</div>
              <div className="text-2xl font-bold text-rose-600 mt-1">{stats.rejected}</div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
        </Card>
      </div>

      {/* Table Card */}
      <Card>
        <CardHeader className="p-4 border-b border-slate-100">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Search by institute name, ID, email, phone, city..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-9 h-10 text-sm bg-white border-slate-200 rounded-lg"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-10 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="All Status">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Submitted">Submitted</option>
                <option value="Pending">Pending</option>
                <option value="Under Review">Under Review</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          {selectedIds.length > 0 && (
            <div className="mt-3 p-2.5 bg-purple-50 border border-purple-200 rounded-lg flex items-center justify-between text-xs text-purple-900">
              <span className="font-semibold">✓ {selectedIds.length} institution(s) selected</span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleResetSelected}
                  className="h-7 text-xs bg-white text-rose-700 border-rose-300 hover:bg-rose-50"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1" /> Reset Selected
                </Button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-xs text-purple-700 hover:underline ml-2"
                >
                  Deselect All
                </button>
              </div>
            </div>
          )}
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="py-16 text-center text-sm text-slate-500">
              <div className="w-8 h-8 mx-auto mb-2 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
              Loading institutions...
            </div>
          ) : institutions.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <Building2 className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="font-semibold text-slate-600">No Institutions Found</p>
              <p className="text-xs mt-1">Click "Add Institute" to onboard your first school or coaching centre.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="p-3 text-center w-10">
                      <input
                        type="checkbox"
                        checked={institutions.length > 0 && selectedIds.length === institutions.length}
                        onChange={handleSelectAll}
                        className="rounded border-slate-300 text-purple-600 cursor-pointer"
                      />
                    </th>
                    <th className="p-3">Photo</th>
                    <th className="p-3">Institution Name</th>
                    <th className="p-3">Institution No.</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">WhatsApp</th>
                    <th className="p-3">Password</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Staff &amp; Students</th>
                    <th className="p-3">Progress</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {institutions.map((inst) => {
                    const isPwdVisible = !!passwordVisible[inst._id];
                    const pct = inst.profileCompletion || 0;
                    const barColor = pct >= 90 ? '#10b981' : pct >= 60 ? '#3b82f6' : '#f59e0b';

                    return (
                      <tr key={inst._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(inst._id)}
                            onChange={() => toggleSelectOne(inst._id)}
                            className="rounded border-slate-300 text-purple-600 cursor-pointer"
                          />
                        </td>
                        <td className="p-3">
                          <div className="w-9 h-9 rounded-lg bg-purple-100 text-purple-700 font-bold flex items-center justify-center overflow-hidden border border-purple-200">
                            {inst.logo ? (
                              <img
                                src={getPhotoUrl(inst.logo)}
                                alt={inst.institutionName}
                                className="w-full h-full object-cover"
                                onError={(e) => { e.target.style.display = 'none'; }}
                              />
                            ) : (
                              (inst.institutionName || 'IN').slice(0, 2).toUpperCase()
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{inst.institutionName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{inst.institutionId}</div>
                        </td>
                        <td className="p-3 font-mono text-slate-700">{inst.institutionNumber || '—'}</td>
                        <td className="p-3 text-slate-700">{inst.email}</td>
                        <td className="p-3 font-mono text-slate-700 whitespace-nowrap">
                          {inst.countryCode || '+91'} {inst.phone}
                        </td>
                        <td className="p-3 font-mono text-slate-700 whitespace-nowrap">
                          {inst.whatsappNumber ? `${inst.whatsappCountryCode || '+91'} ${inst.whatsappNumber}` : 'Not set'}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-1.5 font-mono">
                            <span>{isPwdVisible ? inst.rawPassword || 'N/A' : '••••••••'}</span>
                            <button
                              type="button"
                              onClick={() => setPasswordVisible((p) => ({ ...p, [inst._id]: !p[inst._id] }))}
                              className="text-slate-400 hover:text-slate-700"
                            >
                              {isPwdVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                            {inst.institutionType === 'Other' && inst.customInstitutionType
                              ? inst.customInstitutionType
                              : inst.institutionType}
                          </span>
                        </td>
                        <td className="p-3 uppercase font-semibold text-purple-700">{inst.role}</td>
                        <td className="p-3">
                          <div
                            onClick={() => handleOpenHierarchy(inst)}
                            className="flex flex-wrap gap-1 cursor-pointer"
                            title="Click to view Admins, Managers, Teachers & Students"
                          >
                            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-semibold border border-amber-100">
                              A: {inst.adminsCount ?? (inst.admins?.length || 0)}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold border border-blue-100">
                              M: {inst.managersCount ?? (inst.managers?.length || 0)}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-semibold border border-purple-100">
                              T: {inst.teachersCount ?? (inst.teachers?.length || 0)}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold border border-emerald-100">
                              S: {inst.studentsCount ?? 0}
                            </span>
                          </div>
                        </td>
                        <td className="p-3 min-w-[110px]">
                          <div className="flex items-center gap-1.5">
                            <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                            </div>
                            <span className="font-bold text-slate-700">{pct}%</span>
                          </div>
                        </td>
                        <td className="p-3">{getStatusBadge(inst.status)}</td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => handleOpenHierarchy(inst)} title="View Teachers & Students">
                              <GraduationCap className="w-4 h-4 text-emerald-600" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleOpenLinkStaff(inst)} title="Link Managers & Teachers">
                              <Link2 className="w-4 h-4 text-blue-600" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleOpenView(inst)} title="View Details">
                              <Eye className="w-4 h-4 text-slate-600" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(inst)} title="Edit">
                              <Edit2 className="w-4 h-4 text-indigo-600" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleBlock(inst)} title={inst.status === 'Inactive' ? 'Activate' : 'Block'}>
                              {inst.status === 'Inactive' ? (
                                <ShieldOff className="w-4 h-4 text-rose-600" />
                              ) : (
                                <Shield className="w-4 h-4 text-emerald-600" />
                              )}
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDelete(inst)} title="Delete">
                              <Trash2 className="w-4 h-4 text-rose-500" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-3">
              <div>
                Showing{' '}
                <span className="font-semibold text-slate-800">
                  {pagination.total === 0 ? 0 : (currentPage - 1) * pageSize + 1}
                </span>{' '}
                to{' '}
                <span className="font-semibold text-slate-800">
                  {Math.min(currentPage * pageSize, pagination.total)}
                </span>{' '}
                of <span className="font-semibold text-slate-800">{pagination.total}</span> entries
              </div>
              <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
                <span>Show:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="h-7 px-2 border border-slate-200 rounded text-xs bg-white text-slate-700 font-medium cursor-pointer"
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
                Page {currentPage} of {pagination.totalPages || 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(pagination.totalPages || 1, p + 1))}
                disabled={currentPage >= (pagination.totalPages || 1)}
                className="h-8 text-xs font-semibold"
              >
                Next <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* MODAL: ADD / EDIT / VIEW INSTITUTION */}
      {showFormModal && (
        <div className="modal-overlay" onClick={() => setShowFormModal(false)}>
          <div className="modal-content max-w-3xl flex flex-col max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header shrink-0 bg-white border-b border-slate-100">
              <h2 className="modal-title font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-purple-600" />
                {modalMode === 'create'
                  ? 'Add New Institution'
                  : modalMode === 'edit'
                  ? 'Edit Institution'
                  : 'Institution Details'}
              </h2>
              <button onClick={() => setShowFormModal(false)} className="modal-close">
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalMode === 'view' && selectedInst ? (
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-purple-50/60 border border-purple-100">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-purple-600 text-white font-bold text-xl flex items-center justify-center overflow-hidden">
                      {selectedInst.logo ? (
                        <img src={getPhotoUrl(selectedInst.logo)} alt={selectedInst.institutionName} className="w-full h-full object-cover" />
                      ) : (
                        (selectedInst.institutionName || 'IN').slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{selectedInst.institutionName}</h3>
                      <p className="text-xs font-mono text-slate-500">ID: {selectedInst.institutionId} • Reg: {selectedInst.institutionNumber || 'N/A'}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {getStatusBadge(selectedInst.status)}
                        <span className="text-xs font-bold text-purple-700">{selectedInst.profileCompletion || 0}% Complete</span>
                      </div>
                    </div>
                  </div>
                  {selectedInst.logo && (
                    <Button variant="outline" size="sm" onClick={() => window.open(getPhotoUrl(selectedInst.logo), '_blank')}>
                      <Eye className="w-4 h-4 mr-1" /> View Logo
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block">Username</span>
                    <span className="font-bold text-slate-800">{selectedInst.username}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block">Email</span>
                    <span className="font-bold text-slate-800">{selectedInst.email}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block">Phone / WhatsApp</span>
                    <span className="font-bold text-slate-800">{selectedInst.countryCode} {selectedInst.phone}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block">Institution Type</span>
                    <span className="font-bold text-slate-800">{selectedInst.institutionType}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block">Subscription Plan</span>
                    <span className="font-bold text-slate-800">{selectedInst.subscriptionPlan} ({selectedInst.subscriptionType})</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block">Website</span>
                    <span className="font-bold text-indigo-600 truncate block">{selectedInst.websiteUrl || 'N/A'}</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                  <span className="text-slate-400 block mb-1">Billing Address</span>
                  <div className="text-slate-800" dangerouslySetInnerHTML={{ __html: selectedInst.address || 'N/A' }} />
                  <p className="text-slate-500 mt-1">
                    {[selectedInst.district, selectedInst.state, selectedInst.pincode, selectedInst.country].filter(Boolean).join(', ')}
                  </p>
                </div>
              </div>
            ) : (
              <form id="inst-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">1. Select Role *</label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="w-full h-9 px-2.5 border border-slate-300 rounded-lg text-xs bg-white"
                    >
                      <option value="admin">Admin</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-700 block mb-1">2. Institution Name *</label>
                    <Input
                      value={formData.institutionName}
                      onChange={(e) => setFormData({ ...formData, institutionName: e.target.value })}
                      placeholder="Enter School, Institution, Academy or Coaching Centre name"
                      required
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">3. Institution ID (Auto)</label>
                    <Input
                      value={formData.institutionId}
                      onChange={(e) => setFormData({ ...formData, institutionId: e.target.value })}
                      placeholder="Auto-generated if empty"
                      className="h-9 text-xs bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">4. Reg. / Centre Code</label>
                    <Input
                      value={formData.institutionNumber}
                      onChange={(e) => setFormData({ ...formData, institutionNumber: e.target.value.replace(/[^a-zA-Z0-9-_]/g, '') })}
                      placeholder="Alphanumeric code"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">5. Institution Type</label>
                    <select
                      value={formData.institutionType}
                      onChange={(e) => setFormData({ ...formData, institutionType: e.target.value })}
                      className="w-full h-9 px-2.5 border border-slate-300 rounded-lg text-xs bg-white"
                    >
                      <option value="School">School</option>
                      <option value="Academy">Academy</option>
                      <option value="Coaching">Coaching Centre</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                {formData.institutionType === 'Other' && (
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Specify Institution Type *</label>
                    <Input
                      value={formData.customInstitutionType}
                      onChange={(e) => setFormData({ ...formData, customInstitutionType: e.target.value })}
                      placeholder="Enter custom institution type"
                      required
                      className="h-9 text-xs"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">6. Username *</label>
                    <Input
                      name="inst_username"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      placeholder="e.g. anand_school"
                      autoComplete="off"
                      readOnly={modalMode === 'create'}
                      onFocus={(e) => {
                        if (modalMode === 'create') e.currentTarget.removeAttribute('readonly');
                      }}
                      required
                      className="h-9 text-xs"
                    />
                    {usernameStatus && (
                      <p className={`text-[11px] font-medium mt-1 ${usernameStatus.available ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {usernameStatus.available ? `✓ ${usernameStatus.message}` : usernameStatus.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">7. E-Mail *</label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="Enter email (avoid personal official email)"
                      required
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">8. Phone *</label>
                    <div className="flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden">
                      <select
                        value={formData.countryCode}
                        onChange={(e) => setFormData({ ...formData, countryCode: e.target.value })}
                        className="h-9 px-2 bg-slate-50 border-r border-slate-200 text-xs font-bold"
                        style={{ width: '105px' }}
                      >
                        {countryCodes.map((c) => (
                          <option key={`p-${c.code}-${c.country}`} value={c.code}>
                            {c.flag} {c.code}
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                        maxLength={10}
                        placeholder="10-digit phone"
                        required
                        className="h-9 flex-1 px-2.5 text-xs outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-700">9. WhatsApp (Optional)</label>
                      <label className="flex items-center gap-1 cursor-pointer text-[10px] font-semibold text-slate-500">
                        <input
                          type="checkbox"
                          checked={formData.whatsappSameAsPhone}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              whatsappSameAsPhone: e.target.checked,
                              whatsappNumber: e.target.checked ? prev.phone : prev.whatsappNumber,
                              whatsappCountryCode: e.target.checked ? prev.countryCode : prev.whatsappCountryCode
                            }))
                          }
                        />
                        Same as Phone
                      </label>
                    </div>
                    <div className="flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden">
                      <select
                        value={formData.whatsappSameAsPhone ? formData.countryCode : formData.whatsappCountryCode}
                        onChange={(e) => setFormData({ ...formData, whatsappCountryCode: e.target.value })}
                        disabled={formData.whatsappSameAsPhone}
                        className="h-9 px-2 bg-slate-50 border-r border-slate-200 text-xs font-bold"
                        style={{ width: '105px' }}
                      >
                        {countryCodes.map((c) => (
                          <option key={`w-${c.code}-${c.country}`} value={c.code}>
                            {c.flag} {c.code}
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        value={formData.whatsappSameAsPhone ? formData.phone : formData.whatsappNumber}
                        onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                        readOnly={formData.whatsappSameAsPhone}
                        maxLength={10}
                        placeholder="WhatsApp number"
                        className="h-9 flex-1 px-2.5 text-xs outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-700">
                        10. Password {modalMode === 'create' ? '*' : '(Blank to keep)'}
                      </label>
                      {formData.password && (
                        <span className={`text-[10px] font-bold px-1.5 rounded border ${getPasswordStrength(formData.password).badge}`}>
                          {getPasswordStrength(formData.password).label}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <Input
                        type={showFormPassword ? 'text' : 'password'}
                        name="inst_password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        autoComplete="new-password"
                        readOnly={modalMode === 'create'}
                        onFocus={(e) => {
                          if (modalMode === 'create') e.currentTarget.removeAttribute('readonly');
                        }}
                        required={modalMode === 'create'}
                        placeholder="Enter password"
                        className="h-9 text-xs pr-9"
                      />
                      <button
                        type="button"
                        onClick={() => setShowFormPassword((s) => !s)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        {showFormPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">11. Institution Logo (Optional)</label>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setFormData({ ...formData, logo: e.target.files[0] })}
                      className="h-9 text-xs cursor-pointer"
                    />
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">12. Billing Address (Optional)</label>
                    <RichTextEditor
                      value={formData.address}
                      onChange={(html) => setFormData((prev) => ({ ...prev, address: html }))}
                      placeholder="Complete billing & dispatch address..."
                      minHeight="90px"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <Input placeholder="13. District / City" value={formData.district} onChange={(e) => setFormData({ ...formData, district: e.target.value })} className="h-8 text-xs bg-white" />
                    <Input placeholder="14. Pincode" value={formData.pincode} onChange={(e) => setFormData({ ...formData, pincode: e.target.value })} className="h-8 text-xs bg-white" />
                    <Input placeholder="15. State" value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })} className="h-8 text-xs bg-white" />
                    <Input placeholder="16. Country" value={formData.country} onChange={(e) => setFormData({ ...formData, country: e.target.value })} className="h-8 text-xs bg-white" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">17. Website URL</label>
                    <Input value={formData.websiteUrl} onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })} placeholder="https://..." className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">18. Subscription Plan</label>
                    <select value={formData.subscriptionPlan} onChange={(e) => setFormData({ ...formData, subscriptionPlan: e.target.value })} className="w-full h-9 px-2 border border-slate-300 rounded-lg text-xs bg-white">
                      <option value="Free Trial">Free Trial</option>
                      <option value="Basic">Basic</option>
                      <option value="Standard">Standard</option>
                      <option value="Premium">Premium</option>
                      <option value="Enterprise">Enterprise</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">19. Subscription Type</label>
                    <select value={formData.subscriptionType} onChange={(e) => setFormData({ ...formData, subscriptionType: e.target.value })} className="w-full h-9 px-2 border border-slate-300 rounded-lg text-xs bg-white">
                      <option value="Validity">Validity</option>
                      <option value="Lifetime">Lifetime</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">20. Start Date</label>
                    <Input type="date" value={formData.subscriptionStartDate} onChange={(e) => setFormData({ ...formData, subscriptionStartDate: e.target.value })} className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">21. End Date</label>
                    <Input type="date" value={formData.subscriptionEndDate} disabled={formData.subscriptionType === 'Lifetime'} onChange={(e) => setFormData({ ...formData, subscriptionEndDate: e.target.value })} className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">22. Status</label>
                    <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className="w-full h-9 px-2 border border-slate-300 rounded-lg text-xs bg-white">
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Pending">Pending</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                </div>
              </form>
            )}

            <div className="modal-footer shrink-0 bg-slate-50 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setShowFormModal(false)}>
                {modalMode === 'view' ? 'Close' : 'Cancel'}
              </Button>
              {modalMode !== 'view' && (
                <Button type="submit" form="inst-form" disabled={saving} className="bg-purple-600 hover:bg-purple-700 text-white font-semibold">
                  {saving ? 'Saving...' : modalMode === 'create' ? 'Create Institution' : 'Update Institution'}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PROFILE COMPLETION AUDIT */}
      {showCompletionModal && (
        <div className="modal-overlay" onClick={() => setShowCompletionModal(false)}>
          <div className="modal-content max-w-4xl flex flex-col max-h-[88vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header shrink-0 bg-white border-b border-slate-100">
              <h2 className="modal-title flex items-center gap-2 text-base font-bold text-slate-900">
                <CheckCircle2 className="w-5 h-5 text-indigo-600" /> Institute Profile Completion Audit
              </h2>
              <button onClick={() => setShowCompletionModal(false)} className="modal-close">
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const completeCount = completionList.filter((i) => (i.profileCompletion || 0) === 100).length;
              const incompleteCount = completionList.length - completeCount;
              const filtered = completionList.filter((i) => {
                const pct = i.profileCompletion || 0;
                if (completionFilter === 'complete' && pct < 100) return false;
                if (completionFilter === 'incomplete' && pct === 100) return false;
                if (completionSearch.trim() && !String(i.institutionName || '').toLowerCase().includes(completionSearch.toLowerCase())) return false;
                return true;
              });

              return (
                <>
                  <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 space-y-3 shrink-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-white border border-slate-200">Total: {completionList.length}</span>
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">100% Complete: {completeCount}</span>
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">Incomplete: {incompleteCount}</span>
                      </div>
                      <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white">
                        {['all', 'incomplete', 'complete'].map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setCompletionFilter(k)}
                            className={`px-3 py-1 text-xs font-semibold rounded-md ${completionFilter === k ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}
                          >
                            {k === 'all' ? 'All' : k === 'incomplete' ? 'Incomplete Only' : 'Completed'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Input
                      value={completionSearch}
                      onChange={(e) => setCompletionSearch(e.target.value)}
                      placeholder="Search institution..."
                      className="h-9 text-xs bg-white"
                    />
                  </div>
                  <div className="p-5 flex-1 overflow-y-auto space-y-2.5 bg-white">
                    {completionLoading ? (
                      <div className="py-10 text-center text-xs text-slate-500">Loading completion report...</div>
                    ) : filtered.length === 0 ? (
                      <div className="py-10 text-center text-xs text-slate-400">No matching institutions.</div>
                    ) : (
                      filtered.map((inst) => {
                        const pct = inst.profileCompletion || 0;
                        const missing = inst.incompleteFields || [];
                        return (
                          <div key={inst._id} className="p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="font-bold text-xs text-slate-900">{inst.institutionName}</div>
                              <div className="text-[11px] text-slate-400">{inst.email}</div>
                            </div>
                            <div className="flex-1 flex flex-wrap gap-1">
                              {missing.length > 0 ? (
                                missing.map((f) => (
                                  <span key={f} className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold">
                                    {f}
                                  </span>
                                ))
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                                  ✓ Complete
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-bold text-xs text-slate-800">{pct}%</span>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setShowCompletionModal(false);
                                  handleOpenEdit(inst);
                                }}
                                className="h-8 text-xs font-semibold border-indigo-200 text-indigo-700"
                              >
                                <Edit2 className="w-3.5 h-3.5 mr-1" /> Fix
                              </Button>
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
              <Button onClick={() => setShowCompletionModal(false)} className="bg-indigo-600 text-white font-semibold">Close Report</Button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM CONFIRM DIALOG */}
      {confirmDialog.open && (
        <div className="fixed inset-0 z-[9998] bg-slate-900/50 flex items-center justify-center p-4" onClick={() => !confirmLoading && setConfirmDialog((p) => ({ ...p, open: false }))}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-100 overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <h3 className="text-base font-bold text-slate-900">{confirmDialog.title}</h3>
              <p className="text-sm text-slate-600 mt-1.5">{confirmDialog.message}</p>
            </div>
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <Button variant="outline" disabled={confirmLoading} onClick={() => setConfirmDialog((p) => ({ ...p, open: false }))}>Cancel</Button>
              <Button
                disabled={confirmLoading}
                onClick={async () => {
                  try {
                    setConfirmLoading(true);
                    await confirmDialog.onConfirm?.();
                  } finally {
                    setConfirmLoading(false);
                    setConfirmDialog((p) => ({ ...p, open: false }));
                  }
                }}
                className={confirmDialog.variant === 'danger' ? 'bg-rose-600 text-white' : confirmDialog.variant === 'success' ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'}
              >
                {confirmLoading ? 'Processing...' : confirmDialog.confirmText}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: LINK ADMINS, MANAGERS & TEACHERS */}
      {showLinkModal && linkingInst && (
        <div className="modal-overlay" onClick={() => setShowLinkModal(false)}>
          <div className="modal-content max-w-5xl flex flex-col max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header shrink-0 bg-white border-b border-slate-100">
              <h2 className="modal-title font-bold text-slate-900 flex items-center gap-2">
                <Link2 className="w-5 h-5 text-blue-600" />
                Link Admins, Managers &amp; Teachers — {linkingInst.institutionName}
              </h2>
              <button onClick={() => setShowLinkModal(false)} className="modal-close">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 bg-slate-50/70">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={staffSearch}
                  onChange={(e) => setStaffSearch(e.target.value)}
                  placeholder="Search admins, managers or teachers by name or email..."
                  className="pl-9 h-9 text-xs bg-white"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              {linkingLoading ? (
                <div className="col-span-3 py-12 text-center text-sm text-slate-500">Loading staff list...</div>
              ) : (
                <>
                  {/* Admins List */}
                  <div className="border border-amber-200 rounded-xl overflow-hidden flex flex-col max-h-[380px]">
                    <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-100 flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                        <Shield className="w-4 h-4" /> Admins ({selectedAdminIds.length} selected)
                      </span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                      {(availableStaff.admins || [])
                        .filter((a) => !staffSearch || `${a.name} ${a.email}`.toLowerCase().includes(staffSearch.toLowerCase()))
                        .map((a) => {
                          const checked = selectedAdminIds.includes(a._id);
                          return (
                            <label
                              key={a._id}
                              className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer text-xs ${
                                checked ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setSelectedAdminIds((prev) =>
                                    prev.includes(a._id) ? prev.filter((id) => id !== a._id) : [...prev, a._id]
                                  )
                                }
                                className="mt-0.5 rounded text-amber-600"
                              />
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate">{a.name}</p>
                                <p className="text-[11px] text-slate-500 truncate">{a.email}</p>
                              </div>
                            </label>
                          );
                        })}
                      {(availableStaff.admins || []).length === 0 && (
                        <p className="text-xs text-slate-400 text-center py-6">No admins found</p>
                      )}
                    </div>
                  </div>
                  {/* Managers List */}
                  <div className="border border-blue-200 rounded-xl overflow-hidden flex flex-col max-h-[380px]">
                    <div className="px-4 py-2.5 bg-blue-50 border-b border-blue-100 flex items-center justify-between">
                      <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                        <UserCog className="w-4 h-4" /> Managers ({selectedManagerIds.length} selected)
                      </span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                      {availableStaff.managers
                        .filter((m) => !staffSearch || `${m.name} ${m.email}`.toLowerCase().includes(staffSearch.toLowerCase()))
                        .map((m) => {
                          const checked = selectedManagerIds.includes(m._id);
                          return (
                            <label
                              key={m._id}
                              className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer text-xs ${
                                checked ? 'bg-blue-50 border-blue-300' : 'bg-white border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setSelectedManagerIds((prev) =>
                                    prev.includes(m._id) ? prev.filter((id) => id !== m._id) : [...prev, m._id]
                                  )
                                }
                                className="mt-0.5 rounded text-blue-600"
                              />
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate">{m.name}</p>
                                <p className="text-[11px] text-slate-500 truncate">{m.email}</p>
                              </div>
                            </label>
                          );
                        })}
                      {availableStaff.managers.length === 0 && (
                        <p className="text-xs text-slate-400 text-center py-6">No managers found</p>
                      )}
                    </div>
                  </div>

                  {/* Teachers List */}
                  <div className="border border-purple-200 rounded-xl overflow-hidden flex flex-col max-h-[380px]">
                    <div className="px-4 py-2.5 bg-purple-50 border-b border-purple-100 flex items-center justify-between">
                      <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                        <Users className="w-4 h-4" /> Teachers ({selectedTeacherIds.length} selected)
                      </span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                      {availableStaff.teachers
                        .filter((t) => !staffSearch || `${t.name} ${t.email}`.toLowerCase().includes(staffSearch.toLowerCase()))
                        .map((t) => {
                          const checked = selectedTeacherIds.includes(t._id);
                          return (
                            <label
                              key={t._id}
                              className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer text-xs ${
                                checked ? 'bg-purple-50 border-purple-300' : 'bg-white border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setSelectedTeacherIds((prev) =>
                                    prev.includes(t._id) ? prev.filter((id) => id !== t._id) : [...prev, t._id]
                                  )
                                }
                                className="mt-0.5 rounded text-purple-600"
                              />
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate">{t.name}</p>
                                <p className="text-[11px] text-slate-500 truncate">{t.email}</p>
                                {t.createdBy?.name && (
                                  <p className="text-[10px] text-blue-600 mt-0.5">Manager: {t.createdBy.name}</p>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      {availableStaff.teachers.length === 0 && (
                        <p className="text-xs text-slate-400 text-center py-6">No teachers found</p>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end gap-2 bg-white shrink-0">
              <Button variant="outline" size="sm" onClick={() => setShowLinkModal(false)}>Cancel</Button>
              <Button size="sm" disabled={savingLinks} onClick={handleSaveLinks} className="bg-blue-600 hover:bg-blue-700 text-white">
                {savingLinks ? 'Saving...' : 'Save Links'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: INSTITUTION HIERARCHY (Managers -> Teachers -> Students) */}
      {showHierarchyModal && (
        <div className="modal-overlay" onClick={() => setShowHierarchyModal(false)}>
          <div className="modal-content max-w-4xl flex flex-col max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header shrink-0 bg-white border-b border-slate-100">
              <h2 className="modal-title font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-600" />
                Institution Hierarchy {hierarchyData?.institution ? `— ${hierarchyData.institution.institutionName}` : ''}
              </h2>
              <button onClick={() => setShowHierarchyModal(false)} className="modal-close">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {hierarchyLoading ? (
                <div className="py-16 text-center text-sm text-slate-500">Loading managers, teachers &amp; students...</div>
              ) : hierarchyData ? (
                <>
                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-100">
                      <p className="text-[11px] font-semibold text-amber-700 uppercase">Admins</p>
                      <p className="text-2xl font-bold text-amber-900">{hierarchyData.summary?.adminsCount || 0}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-100">
                      <p className="text-[11px] font-semibold text-blue-600 uppercase">Managers</p>
                      <p className="text-2xl font-bold text-blue-900">{hierarchyData.summary?.managersCount || 0}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-100">
                      <p className="text-[11px] font-semibold text-purple-600 uppercase">Teachers</p>
                      <p className="text-2xl font-bold text-purple-900">{hierarchyData.summary?.teachersCount || 0}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-100">
                      <p className="text-[11px] font-semibold text-emerald-600 uppercase">Students</p>
                      <p className="text-2xl font-bold text-emerald-900">{hierarchyData.summary?.studentsCount || 0}</p>
                    </div>
                  </div>

                  {/* Linked Admins */}
                  <div>
                    <h3 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Linked Admins</h3>
                    {hierarchyData.admins?.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {hierarchyData.admins.map((a) => (
                          <div key={a._id} className="p-3 rounded-xl border border-amber-200 bg-amber-50/40 flex items-center justify-between text-xs">
                            <div>
                              <p className="font-bold text-slate-900">{a.name}</p>
                              <p className="text-slate-500">{a.email} {a.phone ? `• ${a.phone}` : ''}</p>
                            </div>
                            <Badge className="bg-amber-100 text-amber-800 border-amber-200">Admin</Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">No admins linked yet.</p>
                    )}
                  </div>

                  {/* Linked Managers */}
                  <div>
                    <h3 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Linked Managers</h3>
                    {hierarchyData.managers?.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {hierarchyData.managers.map((m) => (
                          <div key={m._id} className="p-3 rounded-xl border border-blue-200 bg-blue-50/40 flex items-center justify-between text-xs">
                            <div>
                              <p className="font-bold text-slate-900">{m.name}</p>
                              <p className="text-slate-500">{m.email} {m.phone ? `• ${m.phone}` : ''}</p>
                            </div>
                            <Badge className="bg-blue-100 text-blue-700 border-blue-200">Manager</Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">No managers linked yet.</p>
                    )}
                  </div>

                  {/* Teachers & Their Students */}
                  <div>
                    <h3 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">
                      Teachers &amp; Students Under Each Teacher
                    </h3>
                    {hierarchyData.teachers?.length > 0 ? (
                      <div className="space-y-3">
                        {hierarchyData.teachers.map((teacher) => {
                          const isExpanded = !!expandedTeachers[teacher._id];
                          return (
                            <div key={teacher._id} className="border border-purple-200 rounded-xl overflow-hidden bg-white">
                              <div
                                onClick={() => setExpandedTeachers((p) => ({ ...p, [teacher._id]: !p[teacher._id] }))}
                                className="p-3.5 bg-purple-50/60 flex items-center justify-between cursor-pointer hover:bg-purple-50"
                              >
                                <div>
                                  <p className="text-sm font-bold text-slate-900">{teacher.name}</p>
                                  <p className="text-xs text-slate-500">
                                    {teacher.email} {teacher.phone ? `• ${teacher.phone}` : ''}
                                    {teacher.createdBy?.name ? ` • Manager: ${teacher.createdBy.name}` : ''}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                                    {teacher.studentsCount || 0} Students
                                  </span>
                                  {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                                </div>
                              </div>

                              {isExpanded && (
                                <div className="p-3 border-t border-purple-100">
                                  {teacher.students?.length > 0 ? (
                                    <div className="overflow-x-auto">
                                      <table className="w-full text-left text-xs border-collapse">
                                        <thead>
                                          <tr className="bg-slate-50 text-[11px] text-slate-500 uppercase border-b">
                                            <th className="p-2">Student Name</th>
                                            <th className="p-2">Email</th>
                                            <th className="p-2">Phone</th>
                                            <th className="p-2">Class</th>
                                            <th className="p-2">Batch</th>
                                            <th className="p-2">Level</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                          {teacher.students.map((st) => (
                                            <tr key={st._id} className="hover:bg-slate-50">
                                              <td className="p-2 font-semibold text-slate-900">{st.name}</td>
                                              <td className="p-2 text-slate-600">{st.email}</td>
                                              <td className="p-2 font-mono text-slate-600">{st.phone || '—'}</td>
                                              <td className="p-2">{st.classId?.name || st.className || '—'}</td>
                                              <td className="p-2">{st.batchId?.name || '—'}</td>
                                              <td className="p-2">{st.levelId?.name || '—'}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  ) : (
                                    <p className="text-xs text-slate-400 text-center py-3">No students added under this teacher yet.</p>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">No teachers linked to this institution yet.</p>
                    )}
                  </div>
                </>
              ) : null}
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end bg-white shrink-0">
              <Button variant="outline" size="sm" onClick={() => setShowHierarchyModal(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className="fixed top-5 right-5 z-[9999] max-w-sm w-full">
          <div className={`flex items-start gap-3 p-4 rounded-xl shadow-xl border ${toast.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-900' : toast.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
            <p className="text-xs font-semibold flex-1">{toast.message}</p>
            <button onClick={() => setToast(null)}><X className="w-4 h-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

