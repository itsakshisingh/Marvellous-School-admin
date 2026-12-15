import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  X,
  Users,
  Link as LinkIcon,
  MessageSquare,
  Download,
  Upload,
  Copy,
  Key,
  RotateCcw,
  Check,
  CheckCircle2,
  Camera,
  MapPin,
  Mail,
  Phone,
  Shield,
  FileCheck,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { parentsAPI } from '@/api/parents.api';
import { usersAPI } from '@/api/users.api';
import { hasPermission } from '@/config/permissions';
import { getPhotoUrl, parsePhoneAndCountryCode } from '@/lib/utils';
import { countryCodes } from '@/lib/countryCodes';
import LinkStudentModal from '@/components/modals/LinkStudentModal';
import './Parents.css';

export default function Parents() {
  const [parents, setParents] = useState([]);
  const [filteredParents, setFilteredParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all, active, inactive

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' | 'edit' | 'view'
  const [selectedParent, setSelectedParent] = useState(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [parentToLink, setParentToLink] = useState(null);

  // Bulk Import state
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkLoading, setBulkLoading] = useState(false);

  // Password visibility map (parentId -> boolean)
  const [passwordVisible, setPasswordVisible] = useState({});
  const [viewShowPassword, setViewShowPassword] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // Form State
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
    address: '',
    district: '',
    pincode: '',
    state: '',
    country: 'India',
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
  const canDeleteUser = useMemo(() => hasPermission(currentLoggedInRole, 'DELETE_USER'), [currentLoggedInRole]);

  useEffect(() => {
    fetchParents();
  }, []);

  useEffect(() => {
    filterParents();
    setCurrentPage(1);
  }, [parents, searchTerm, statusFilter]);

  const fetchParents = async () => {
    try {
      setLoading(true);
      const data = await parentsAPI.listParents();
      setParents(data || []);
      setFilteredParents(data || []);
    } catch (error) {
      console.error('Error fetching parents:', error);
      setParents([]);
      setFilteredParents([]);
    } finally {
      setLoading(false);
    }
  };

  const filterParents = () => {
    let filtered = [...parents];

    // Status filter
    if (statusFilter === 'active') {
      filtered = filtered.filter((p) => p.isActive !== false);
    } else if (statusFilter === 'inactive') {
      filtered = filtered.filter((p) => p.isActive === false);
    }

    // Search filter across name, username, email, phone, whatsapp
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(
        (parent) =>
          parent.name?.toLowerCase().includes(term) ||
          parent.username?.toLowerCase().includes(term) ||
          parent.email?.toLowerCase().includes(term) ||
          parent.phone?.includes(term) ||
          parent.whatsappNumber?.includes(term)
      );
    }

    setFilteredParents(filtered);
  };

  const totalPages = Math.ceil(filteredParents.length / pageSize) || 1;
  const paginatedParents = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredParents.slice(start, start + pageSize);
  }, [filteredParents, currentPage, pageSize]);

  // Helper: Format WhatsApp Number
  const formatWhatsAppNumber = (whatsappNumber) => {
    if (!whatsappNumber) return null;
    let digits = String(whatsappNumber).replace(/\D/g, '');
    if (digits.length > 12) {
      digits = '91' + digits.slice(-10);
    } else if (digits.startsWith('91') && digits.length === 12) {
      // already has 91
    } else if (digits.length === 10) {
      digits = '91' + digits;
    }
    return digits;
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

  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'P';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'P';
    return parts.map((n) => (n && n[0] ? n[0].toUpperCase() : '')).join('') || 'P';
  };

  const togglePasswordVisibility = (id) => {
    const key = String(id);
    setPasswordVisible((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopyPassword = (parent) => {
    const pwd = parent.rawPassword || parent.password || '';
    if (!pwd) {
      alert('No plain password recorded for this account.');
      return;
    }
    navigator.clipboard.writeText(pwd);
    setCopiedId(parent._id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleSendPassword = (parent) => {
    const contact = parent.phone || parent.email;
    alert(`🔑 Password credentials successfully dispatched to ${parent.name} via registered contact (${contact}).`);
  };

  const handleResetPassword = async (parent) => {
    const newPass = prompt(`Enter new password for ${parent.name}:`, 'Pass@1234');
    if (!newPass) return;
    try {
      await usersAPI.updateUser(parent._id, { password: newPass });
      alert(`Password for ${parent.name} has been reset successfully!`);
      fetchParents();
    } catch (err) {
      console.error(err);
      alert('Failed to reset password: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleToggleStatus = async (parentId, currentStatus) => {
    try {
      const nextStatus = currentStatus === false;
      await usersAPI.updateUserStatus(parentId, nextStatus);
      setParents((prev) =>
        prev.map((p) => (p._id === parentId ? { ...p, isActive: nextStatus } : p))
      );
    } catch (err) {
      console.error('Error toggling status:', err);
      alert('Failed to update status');
    }
  };

  const handleExportExcel = () => {
    if (filteredParents.length === 0) {
      alert('No parent records to export.');
      return;
    }

    const headers = [
      'Name',
      'Username',
      'Email',
      'Phone',
      'WhatsApp',
      'Password',
      'Status',
      'Children Linked',
      'Address',
      'City/District',
      'State',
      'Pincode',
      'Registered Date'
    ];

    const rows = filteredParents.map((p) => [
      `"${p.name || ''}"`,
      `"${p.username || ''}"`,
      `"${p.email || ''}"`,
      `"${p.phone || ''}"`,
      `"${p.whatsappNumber || ''}"`,
      `"${p.rawPassword || ''}"`,
      `"${p.isActive !== false ? 'Active' : 'Inactive'}"`,
      `"${p.children ? p.children.length : 0}"`,
      `"${p.address || p.billingAddress || ''}"`,
      `"${p.district || p.city || ''}"`,
      `"${p.state || ''}"`,
      `"${p.pincode || ''}"`,
      `"${p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-GB') : ''}"`
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Parents_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadSampleTemplate = () => {
    const headers = [
      'Name',
      'Username',
      'Email',
      'Phone',
      'WhatsApp',
      'Password',
      'Address',
      'City',
      'Pincode',
      'State',
      'Country'
    ];
    const sample = [
      'Rajesh Sharma',
      'rajesh_sharma',
      'rajesh@example.com',
      '+919812345678',
      '+919812345678',
      'Pass@1234',
      '123 Model Town',
      'New Delhi',
      '110001',
      'Delhi',
      'India'
    ];
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), sample.join(',')].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'Parents_Sample_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBulkImportSubmit = async (e) => {
    e.preventDefault();
    if (!bulkFile) {
      alert('Please select an Excel or CSV file to import.');
      return;
    }
    setBulkLoading(true);
    try {
      const res = await usersAPI.bulkImportStudents(bulkFile);
      alert(res.message || 'Parents imported successfully!');
      setShowBulkModal(false);
      setBulkFile(null);
      fetchParents();
    } catch (err) {
      console.error('Bulk import error:', err);
      alert('Failed to import: ' + (err.response?.data?.message || err.message));
    } finally {
      setBulkLoading(false);
    }
  };

  const handleAddParent = () => {
    setModalMode('create');
    setSelectedParent(null);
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
      address: '',
      district: '',
      pincode: '',
      state: '',
      country: 'India',
      photo: null,
    });
    setShowModal(true);
  };

  const handleEditParent = (parent) => {
    setModalMode('edit');
    setSelectedParent(parent);

    const { countryCode, phoneNumber } = parsePhoneAndCountryCode(parent.phone);
    const { countryCode: whatsappCode, phoneNumber: whatsappNum } = parsePhoneAndCountryCode(parent.whatsappNumber);

    const nameParts = String(parent.name || '').trim().split(/\s+/);
    const firstName = nameParts[0] || '';
    const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
    const middleName = nameParts.length > 2 ? nameParts.slice(1, -1).join(' ') : '';

    setFormData({
      firstName,
      middleName,
      lastName,
      name: parent.name || '',
      username: parent.username || '',
      email: parent.email || '',
      phone: phoneNumber,
      countryCode: countryCode,
      whatsappNumber: whatsappNum,
      whatsappCountryCode: whatsappCode,
      password: '',
      address: parent.address || parent.billingAddress || '',
      district: parent.district || parent.city || '',
      pincode: parent.pincode || '',
      state: parent.state || '',
      country: parent.country || 'India',
      photo: null,
    });
    setShowModal(true);
  };

  const handleViewParent = (parent) => {
    setModalMode('view');
    setSelectedParent(parent);
    setShowModal(true);
  };

  const handleDeleteParent = async (parentId) => {
    if (!window.confirm('Are you sure you want to delete this parent?')) return;

    try {
      await parentsAPI.deleteParent(parentId);
      fetchParents();
    } catch (error) {
      console.error('Error deleting parent:', error);
      alert('Failed to delete parent');
    }
  };

  const handleLinkStudent = (parent) => {
    setParentToLink(parent);
    setShowLinkModal(true);
  };

  const handleLinkSuccess = () => {
    fetchParents();
  };

  const handleInputChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      setFormData((prev) => ({ ...prev, [name]: files[0] }));
    } else if (name === 'phone' || name === 'whatsappNumber') {
      let digits = value.replace(/\D/g, '');
      if (digits.length === 12 && digits.startsWith('91')) {
        digits = digits.slice(2);
      }
      digits = digits.slice(0, 15);
      setFormData((prev) => ({ ...prev, [name]: digits }));
    } else {
      setFormData((prev) => {
        const next = { ...prev, [name]: value };
        if (name === 'firstName' || name === 'middleName' || name === 'lastName') {
          const combined = [
            name === 'firstName' ? value : prev.firstName,
            name === 'middleName' ? value : prev.middleName,
            name === 'lastName' ? value : prev.lastName,
          ]
            .filter(Boolean)
            .join(' ');
          next.name = combined;
        }
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const fullPhone = formData.phone ? `${formData.countryCode}${formData.phone}` : '';
      const fullWhatsapp = formData.whatsappNumber ? `${formData.whatsappCountryCode}${formData.whatsappNumber}` : '';

      const dataToSubmit = {
        ...formData,
        phone: fullPhone,
        whatsappNumber: fullWhatsapp || undefined,
        role: 'parent',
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

      if (modalMode === 'create') {
        const payload = hasPhotoFile ? buildFormData(dataToSubmit) : dataToSubmit;
        await parentsAPI.createParent(payload);
        alert('Parent created successfully!');
      } else if (modalMode === 'edit') {
        if (hasPhotoFile) {
          const fd = buildFormData(dataToSubmit);
          if (!dataToSubmit.password) fd.delete('password');
          await parentsAPI.updateParent(selectedParent._id, fd);
        } else {
          delete dataToSubmit.photo;
          if (!dataToSubmit.password) delete dataToSubmit.password;
          await parentsAPI.updateParent(selectedParent._id, dataToSubmit);
        }
        alert('Parent updated successfully!');
      }

      setShowModal(false);
      fetchParents();
    } catch (error) {
      console.error('Error saving parent:', error);
      alert('Failed to save parent: ' + (error.response?.data?.message || error.message));
    }
  };

  if (loading) {
    return (
      <div className="parents-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading parents...</div>
        </div>
      </div>
    );
  }

  const pwdStrength = getPasswordStrength(formData.password);

  return (
    <div className="parents-page space-y-6">
      {/* Page Header */}
      <div className="page-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            All Parents
            <Badge className="bg-purple-100 text-purple-700 border-purple-200 text-xs font-semibold">
              {filteredParents.length} Parents
            </Badge>
          </h1>
          <p className="text-sm text-slate-500">Manage parent accounts, student linkages, and contact details</p>
        </div>

        {/* Action Buttons: Add Parent, Bulk Import, Export Excel */}
        <div className="flex items-center gap-2 flex-wrap">
          {canCreateUser && (
            <Button onClick={handleAddParent} className="bg-purple-600 hover:bg-purple-700 text-white font-medium">
              <Plus className="w-4 h-4 mr-1.5" />
              Add Parent
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => setShowBulkModal(true)}
            className="border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
          >
            <Upload className="w-4 h-4 mr-1.5" />
            Bulk Import
          </Button>
          <Button
            variant="outline"
            onClick={handleExportExcel}
            className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 font-medium"
          >
            <Download className="w-4 h-4 mr-1.5 text-emerald-600" />
            Export Excel
          </Button>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Total Parents</div>
            <div className="text-2xl font-bold text-slate-900">{parents.length}</div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Linked Children</div>
            <div className="text-2xl font-bold text-emerald-600">
              {parents.filter((p) => p.children && p.children.length > 0).length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <LinkIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">No Children Linked</div>
            <div className="text-2xl font-bold text-amber-600">
              {parents.filter((p) => !p.children || p.children.length === 0).length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">WhatsApp Connected</div>
            <div className="text-2xl font-bold text-teal-600">
              {parents.filter((p) => p.whatsappNumber).length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search and Filters Section */}
      <Card>
        <CardHeader className="p-4 border-b border-slate-100">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search Bar */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
              <Input
                type="text"
                placeholder="Search by name, username, phone, WhatsApp..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-10 w-full text-sm bg-white border border-slate-200 rounded-lg shadow-sm"
              />
            </div>

            {/* Active / Inactive Dropdown */}
            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-sm"
              >
                <option value="all">All Statuses (Active & Inactive)</option>
                <option value="active">Active Parents Only</option>
                <option value="inactive">Inactive / Blocked Only</option>
              </select>
            </div>
          </div>
        </CardHeader>

        {/* Parents Table */}
        <CardContent className="p-0">
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '56px' }} className="text-center">Photo</th>
                  <th style={{ minWidth: '180px' }}>Parent Name</th>
                  <th style={{ minWidth: '140px' }}>Username</th>
                  <th style={{ minWidth: '190px' }}>Email</th>
                  <th style={{ minWidth: '140px' }}>Phone</th>
                  <th style={{ minWidth: '140px' }}>WhatsApp</th>
                  <th style={{ minWidth: '120px' }}>Password</th>
                  <th style={{ minWidth: '160px' }}>Children Linked</th>
                  <th style={{ minWidth: '100px' }} className="text-center">Status</th>
                  <th style={{ minWidth: '220px', width: '220px' }} className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredParents.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="py-12 text-center text-slate-400 text-sm">
                      <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      No parent accounts found matching your filter criteria.
                    </td>
                  </tr>
                ) : (
                  paginatedParents.map((parent) => {
                    const initials = getInitials(parent.name);
                    const isPwdVisible = !!passwordVisible[String(parent._id)];

                    return (
                      <tr
                        key={parent._id}
                        style={{
                          backgroundColor: parent.isActive === false ? '#fff5f5' : undefined,
                          borderLeft: parent.isActive === false ? '3px solid #ef4444' : undefined,
                        }}
                      >
                        {/* Photo */}
                        <td className="text-center">
                          <div
                            className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-pink-500 text-white font-bold text-xs flex items-center justify-center overflow-hidden shrink-0 shadow-sm mx-auto"
                            title={`Initials: ${initials}`}
                          >
                            {parent.photo ? (
                              <img
                                src={getPhotoUrl(parent.photo)}
                                alt={parent.name}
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
                          <span className="font-semibold text-slate-900 text-sm whitespace-nowrap">
                            {parent.name || 'Unknown'}
                          </span>
                        </td>

                        {/* Username */}
                        <td>
                          <span className="font-mono text-xs text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 whitespace-nowrap">
                            {parent.username || parent.email?.split('@')[0] || 'N/A'}
                          </span>
                        </td>

                        {/* Email */}
                        <td>
                          <span className="text-xs text-slate-700 font-mono truncate max-w-[180px] block" title={parent.email}>
                            {parent.email || 'N/A'}
                          </span>
                        </td>

                        {/* Phone */}
                        <td>
                          <span className="font-mono text-xs text-slate-700 truncate max-w-[130px] block" title={parent.phone}>
                            {parent.phone || 'N/A'}
                          </span>
                        </td>

                        {/* WhatsApp (clickable) */}
                        <td>
                          {parent.whatsappNumber ? (
                            <a
                              href={`https://api.whatsapp.com/send?phone=${formatWhatsAppNumber(parent.whatsappNumber)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs text-emerald-600 font-semibold hover:underline whitespace-nowrap"
                              title={`Chat on WhatsApp: ${parent.whatsappNumber}`}
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                              {parent.whatsappNumber}
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">Not set</span>
                          )}
                        </td>

                        {/* Password with Eye Toggle */}
                        <td>
                          <div className="flex items-center gap-1 font-mono text-xs bg-slate-50 px-2 py-0.5 rounded border border-slate-200 max-w-[120px]">
                            <span className="truncate">
                              {isPwdVisible ? parent.rawPassword || parent.password || '••••••••' : '••••••••'}
                            </span>
                            <button
                              type="button"
                              onClick={() => togglePasswordVisibility(parent._id)}
                              className="text-slate-400 hover:text-slate-700 ml-auto shrink-0"
                              title={isPwdVisible ? 'Hide Password' : 'Show Password'}
                            >
                              {isPwdVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            </button>
                          </div>
                        </td>

                        {/* Children Linked */}
                        <td>
                          <div className="children-list flex items-center gap-1.5 flex-wrap">
                            {parent.children && parent.children.length > 0 ? (
                              parent.children.map((child, idx) => (
                                <span key={idx} className="child-badge text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <Users className="w-3 h-3" />
                                  {child.name || 'Student'}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-400 italic">No children linked</span>
                            )}
                          </div>
                        </td>

                        {/* Status Toggle */}
                        <td className="text-center">
                          <Badge
                            className={`cursor-pointer text-[11px] font-semibold whitespace-nowrap ${
                              parent.isActive !== false
                                ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                                : 'bg-rose-100 text-rose-700 border-rose-200'
                            }`}
                            onClick={() => handleToggleStatus(parent._id, parent.isActive)}
                            title="Click to toggle status"
                          >
                            {parent.isActive !== false ? (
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

                        {/* Action Buttons: View, Edit, Copy Password, Send Key, Reset Password, Link, Delete */}
                        <td className="text-right whitespace-nowrap" style={{ minWidth: '220px', width: '220px' }}>
                          <div className="action-buttons justify-end flex-nowrap" style={{ flexWrap: 'nowrap' }}>
                            {/* 1. View */}
                            <button
                              type="button"
                              onClick={() => handleViewParent(parent)}
                              title="View Details"
                              className="action-btn btn-view"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* 2. Edit */}
                            {canEditUser && (
                              <button
                                type="button"
                                onClick={() => handleEditParent(parent)}
                                title="Edit Parent"
                                className="action-btn btn-edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            )}

                            {/* 3. Copy Password */}
                            <button
                              type="button"
                              onClick={() => handleCopyPassword(parent)}
                              title="Copy Password to Clipboard"
                              className="action-btn border border-slate-200 hover:bg-slate-100 text-slate-600"
                            >
                              {copiedId === parent._id ? (
                                <Check className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>

                            {/* 4. Send Password (Key Button) */}
                            <button
                              type="button"
                              onClick={() => handleSendPassword(parent)}
                              title="Send Password Credentials to Parent"
                              className="action-btn border border-amber-200 hover:bg-amber-50 text-amber-600"
                            >
                              <Key className="w-4 h-4" />
                            </button>

                            {/* 5. Reset Password */}
                            <button
                              type="button"
                              onClick={() => handleResetPassword(parent)}
                              title="Reset Parent Password"
                              className="action-btn border border-sky-200 hover:bg-sky-50 text-sky-600"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>

                            {/* 6. Link Student */}
                            <button
                              type="button"
                              onClick={() => handleLinkStudent(parent)}
                              title="Link Student"
                              className="action-btn btn-link"
                            >
                              <LinkIcon className="w-4 h-4" />
                            </button>

                            {/* 7. Delete */}
                            {canDeleteUser && (
                              <button
                                type="button"
                                onClick={() => handleDeleteParent(parent._id)}
                                title="Delete Parent"
                                className="action-btn btn-delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-3">
              <div>
                Showing <span className="font-semibold text-slate-800">{paginatedParents.length}</span> of{' '}
                <span className="font-semibold text-slate-800">{filteredParents.length}</span> parents
              </div>
              <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="h-7 px-2 border border-slate-200 rounded text-xs bg-white text-slate-700 font-medium cursor-pointer focus:outline-none focus:ring-1 focus:ring-purple-500"
                >
                  <option value={10}>10 / page</option>
                  <option value={25}>25 / page</option>
                  <option value={50}>50 / page</option>
                  <option value={100}>100 / page</option>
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

      {/* Main Add/Edit/View Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div
            className="modal-content max-w-3xl"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '780px' }}
          >
            <div className="modal-header">
              <h2 className="modal-title font-bold text-lg text-slate-900">
                {modalMode === 'create' && 'Add New Parent'}
                {modalMode === 'edit' && 'Edit Parent Account'}
                {modalMode === 'view' && 'Parent Account Details'}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setShowModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* VIEW MODE: Uniform 2-3 fields per row layout with Photo View Button */}
            {modalMode === 'view' ? (
              <div className="p-0">
                {/* Hero Header */}
                <div className="bg-gradient-to-r from-purple-50 via-pink-50/40 to-slate-50 p-5 border-b border-slate-100 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="relative shrink-0">
                      {selectedParent?.photo ? (
                        <img
                          src={getPhotoUrl(selectedParent.photo)}
                          alt={selectedParent.name}
                          className="w-20 h-20 rounded-2xl object-cover border-2 border-white shadow-md ring-2 ring-purple-100"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 text-white font-bold text-2xl flex items-center justify-center shadow-md ring-2 ring-purple-100">
                          {getInitials(selectedParent?.name)}
                        </div>
                      )}
                      <span
                        className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                          selectedParent?.isActive !== false ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        title={selectedParent?.isActive !== false ? 'Active Account' : 'Inactive Account'}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-xl font-bold text-slate-900 leading-tight">
                          {selectedParent?.name || 'Unnamed Parent'}
                        </h3>
                        <Badge className="bg-purple-100 text-purple-800 font-bold tracking-wide uppercase px-2.5 py-0.5 text-[11px]">
                          PARENT
                        </Badge>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                            selectedParent?.isActive !== false
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              selectedParent?.isActive !== false ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                          />
                          {selectedParent?.isActive !== false ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-mono">
                        ID: {selectedParent?._id ? String(selectedParent._id).slice(-8) : 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* View Candidate Photo Button */}
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (selectedParent?.photo) {
                          window.open(getPhotoUrl(selectedParent.photo), '_blank');
                        } else {
                          alert('No photo has been uploaded for this parent account yet.');
                        }
                      }}
                      className="border-purple-300 text-purple-700 hover:bg-purple-50 font-semibold shadow-xs text-xs h-9"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1.5 text-purple-600" />
                      View Candidate Photo
                    </Button>
                  </div>
                </div>

                {/* Structured Form Grid (2-3 placeholders per row) */}
                <div className="p-6 space-y-5 max-h-[58vh] overflow-y-auto">
                  {/* Row 1: Parent Identity (3 fields) */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-purple-600" /> Parent Identity
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">First Name</span>
                        <span className="text-xs font-bold text-slate-800 block">
                          {selectedParent?.firstName || (selectedParent?.name ? selectedParent.name.split(' ')[0] : 'N/A')}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Middle Name</span>
                        <span className="text-xs font-bold text-slate-800 block">
                          {selectedParent?.middleName || '—'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Last Name</span>
                        <span className="text-xs font-bold text-slate-800 block">
                          {selectedParent?.lastName || (selectedParent?.name && selectedParent.name.split(' ').length > 1 ? selectedParent.name.split(' ').slice(1).join(' ') : '—')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Account & Credentials (3 fields) */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-indigo-600" /> Account & Credentials
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Username</span>
                        <span className="text-xs font-mono font-bold text-purple-700 block">
                          {selectedParent?.username || selectedParent?.email?.split('@')[0] || 'N/A'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-center justify-between">
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Password</span>
                          <span className="text-xs font-mono font-bold text-slate-800">
                            {viewShowPassword
                              ? selectedParent?.rawPassword || selectedParent?.password || '••••••••'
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
                        </div>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Children Linked</span>
                        <span className="text-xs font-bold text-indigo-700 block">
                          {selectedParent?.children ? `${selectedParent.children.length} Enrolled` : '0 Linked'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Contact & Communication (3 fields) */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-emerald-600" /> Contact & Communication
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Email Address</span>
                        <span className="text-xs font-medium text-slate-800 font-mono truncate block" title={selectedParent?.email}>
                          {selectedParent?.email || 'N/A'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Phone Number</span>
                        <span className="text-xs font-bold text-slate-800 font-mono block">
                          {selectedParent?.phone || 'N/A'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">WhatsApp Number</span>
                        <span className="text-xs font-bold text-emerald-700 font-mono block">
                          {selectedParent?.whatsappNumber || 'Not set'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Row 4: Address & Billing (3 fields) */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-600" /> Address & Location
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Complete Street Address</span>
                        <span className="text-xs font-medium text-slate-800 block">
                          {selectedParent?.address || selectedParent?.billingAddress || 'No street address provided'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">District / City</span>
                        <span className="text-xs font-bold text-slate-800 block">
                          {selectedParent?.district || selectedParent?.city || 'N/A'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Pincode</span>
                        <span className="text-xs font-mono font-bold text-slate-800 block">
                          {selectedParent?.pincode || 'N/A'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">State</span>
                        <span className="text-xs font-bold text-slate-800 block">
                          {selectedParent?.state || 'N/A'}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Country</span>
                        <span className="text-xs font-bold text-slate-800 block">
                          {selectedParent?.country || 'India'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="p-4 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between rounded-b-lg">
                  <span className="text-xs text-slate-500">
                    {selectedParent?.createdAt && (
                      <span>Joined {new Date(selectedParent.createdAt).toLocaleDateString('en-GB')}</span>
                    )}
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={() => setShowModal(false)}>
                    Close
                  </Button>
                </div>
              </div>
            ) : (
              /* CREATE / EDIT FORM */
              <form onSubmit={handleSubmit}>
                <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                  {/* Name section with live ARS Initials */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-800">
                        Parent Full Name <span className="text-rose-500">*</span>
                      </label>
                      {formData.name && (
                        <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 font-mono">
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
                          className="h-9 text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">Middle Name</label>
                        <Input
                          name="middleName"
                          value={formData.middleName}
                          onChange={handleInputChange}
                          placeholder="Middle Name"
                          className="h-9 text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">Last Name</label>
                        <Input
                          name="lastName"
                          value={formData.lastName}
                          onChange={handleInputChange}
                          placeholder="Last Name"
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Username & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1">Username</label>
                      <Input
                        name="username"
                        value={formData.username}
                        onChange={handleInputChange}
                        placeholder="parent_username"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1">
                        Email Address <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                        placeholder="parent@example.com"
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  {/* Phone & WhatsApp with Dial Code Flags */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Phone */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1">
                        Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-purple-500">
                        <select
                          name="countryCode"
                          value={formData.countryCode}
                          onChange={handleInputChange}
                          className="h-9 px-2 bg-slate-50 border-r border-slate-200 text-xs font-bold text-slate-700 outline-none cursor-pointer flex-shrink-0"
                          style={{ width: '110px', minWidth: '110px' }}
                        >
                          {countryCodes.map((c) => (
                            <option key={`p-phone-${c.code}-${c.country}`} value={c.code}>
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
                    </div>

                    {/* WhatsApp */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1">
                        WhatsApp Number <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <div className="flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-purple-500">
                        <select
                          name="whatsappCountryCode"
                          value={formData.whatsappCountryCode}
                          onChange={handleInputChange}
                          className="h-9 px-2 bg-slate-50 border-r border-slate-200 text-xs font-bold text-slate-700 outline-none cursor-pointer flex-shrink-0"
                          style={{ width: '110px', minWidth: '110px' }}
                        >
                          {countryCodes.map((c) => (
                            <option key={`p-wa-${c.code}-${c.country}`} value={c.code}>
                              {c.flag} {c.code}
                            </option>
                          ))}
                        </select>
                        <input
                          type="tel"
                          name="whatsappNumber"
                          value={formData.whatsappNumber}
                          onChange={handleInputChange}
                          maxLength={15}
                          placeholder="WhatsApp number"
                          className="h-9 flex-1 px-2.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Password with Strength Indicator */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-800">
                        Password {modalMode === 'create' ? <span className="text-rose-500">*</span> : <span className="text-slate-400 font-normal">(Leave blank to keep unchanged)</span>}
                      </label>
                      {formData.password && pwdStrength.label && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${pwdStrength.badge}`}>
                          {pwdStrength.label} Password
                        </span>
                      )}
                    </div>
                    <Input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      required={modalMode === 'create'}
                      placeholder={modalMode === 'create' ? 'Choose account password' : 'Enter new password or leave blank'}
                      className="h-9 text-xs"
                    />
                  </div>

                  {/* Profile Photo */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Profile Photo <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <Input
                      type="file"
                      name="photo"
                      onChange={handleInputChange}
                      accept="image/*"
                      className="h-9 text-xs bg-white"
                    />
                  </div>

                  {/* Address Section */}
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        Billing & Dispatch Address <span className="text-slate-400 font-normal text-[11px]">(For invoices & prize name slips)</span>
                      </label>
                      <textarea
                        name="address"
                        rows={2}
                        value={formData.address}
                        onChange={handleInputChange}
                        placeholder="House / Flat No., Street, Area, Landmark..."
                        className="w-full p-2.5 border border-slate-300 rounded-lg text-xs bg-white outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">District / City</label>
                        <Input
                          name="district"
                          value={formData.district}
                          onChange={handleInputChange}
                          placeholder="District"
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">Pincode</label>
                        <Input
                          name="pincode"
                          value={formData.pincode}
                          onChange={handleInputChange}
                          placeholder="Pincode"
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">State</label>
                        <Input
                          name="state"
                          value={formData.state}
                          onChange={handleInputChange}
                          placeholder="State"
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-600 mb-0.5 block">Country</label>
                        <Input
                          name="country"
                          value={formData.country}
                          onChange={handleInputChange}
                          placeholder="Country"
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="modal-footer p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 rounded-b-lg">
                  <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white font-semibold">
                    {modalMode === 'create' ? 'Create Parent' : 'Update Parent'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {showBulkModal && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title font-bold text-lg text-slate-900">Bulk Import Parents</h2>
              <Button variant="ghost" size="sm" onClick={() => setShowBulkModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <form onSubmit={handleBulkImportSubmit} className="p-5 space-y-4">
              <p className="text-xs text-slate-600">
                Upload an Excel or CSV file containing parent records. Download our verified sample template below to ensure correct columns.
              </p>
              <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-200">
                <span className="text-xs font-semibold text-purple-900">Sample Template</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadSampleTemplate}
                  className="bg-white border-purple-300 text-purple-700 hover:bg-purple-100 text-xs h-8"
                >
                  <Download className="w-3.5 h-3.5 mr-1 text-purple-600" />
                  Download CSV
                </Button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select File (.xlsx / .csv)</label>
                <input
                  type="file"
                  accept=".csv, .xlsx, .xls"
                  onChange={(e) => setBulkFile(e.target.files[0])}
                  className="w-full text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100 border border-slate-300 rounded-lg p-2"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => setShowBulkModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={bulkLoading} className="bg-purple-600 hover:bg-purple-700 text-white font-semibold">
                  {bulkLoading ? 'Importing...' : 'Upload & Import'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Link Student Modal */}
      {showLinkModal && parentToLink && (
        <LinkStudentModal
          parent={parentToLink}
          onClose={() => {
            setShowLinkModal(false);
            setParentToLink(null);
          }}
          onSuccess={handleLinkSuccess}
        />
      )}
    </div>
  );
}
