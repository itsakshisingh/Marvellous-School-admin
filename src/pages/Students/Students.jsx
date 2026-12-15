import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  X,
  GraduationCap,
  Target,
  Upload,
  Download,
  UserCheck,
  UserX,
  Sparkles,
  Trophy,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Shield,
  ShieldOff,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { usersAPI } from '@/api/users.api';
import { hasPermission } from '@/config/permissions';
import { getPhotoUrl, parsePhoneAndCountryCode } from '@/lib/utils';
import './Students.css';

export default function Students() {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('all');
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
  const [modalMode, setModalMode] = useState('create');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    phone: '',
    countryCode: '+91',
    whatsappNumber: '',
    whatsappCountryCode: '+91',
    dob: '',
    gender: 'male',
    className: '',
    schoolName: '',
    fatherName: '',
    billingAddress: '',
    competitionLevel: '',
    chooseLevel: '',
    chooseTerm: '',
    photo: null,
  });

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    newThisMonth: 0,
    competitions: 0,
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

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    filterStudents();
    calculateStats();
    setCurrentPage(1);
  }, [students, searchTerm, classFilter, statusFilter]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const data = await usersAPI.listUsers();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.users)
        ? data.users
        : Array.isArray(data?.data)
        ? data.data
        : [];
      const studentsList = list.filter(user => user && user.role === 'student');
      setStudents(studentsList);
      setFilteredStudents(studentsList);
    } catch (error) {
      console.error('Error fetching students:', error);
      setStudents([]);
      setFilteredStudents([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    const total = students.length;
    const active = students.filter(s => s.isActive !== false).length;
    const newThisMonth = students.filter(s => {
      if (!s.createdAt) return false;
      const created = new Date(s.createdAt);
      const now = new Date();
      return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
    }).length;
    const competitions = students.filter(s => s.competitionLevel).length;

    setStats({ total, active, newThisMonth, competitions });
  };

  const filterStudents = () => {
    let filtered = [...students];

    if (classFilter !== 'all') {
      filtered = filtered.filter(student => student.className === classFilter);
    }

    if (statusFilter === 'active') {
      filtered = filtered.filter(student => student.isActive !== false);
    } else if (statusFilter === 'inactive') {
      filtered = filtered.filter(student => student.isActive === false);
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(student =>
        student.name?.toLowerCase().includes(term) ||
        student.email?.toLowerCase().includes(term) ||
        student.phone?.includes(searchTerm) ||
        student.schoolName?.toLowerCase().includes(term) ||
        student.studentId?.toLowerCase().includes(term) ||
        student.rollNumber?.toLowerCase().includes(term)
      );
    }

    setFilteredStudents(filtered);
  };

  // Profile completion calculation (matching Users page)
  const calculateProfileCompletion = (student) => {
    if (!student || typeof student !== 'object') return { percent: 0 };
    const checks = [
      student.name,
      student.email,
      student.phone,
      student.whatsappNumber,
      student.photo,
      student.className,
      student.schoolName,
      student.fatherName,
      student.dob,
      student.billingAddress || student.address
    ];
    const completed = checks.filter((val) => val && String(val).trim().length > 0).length;
    return { percent: Math.round((completed / checks.length) * 100) };
  };

  // Toggle Active / Inactive status
  const handleToggleStatus = async (studentId, currentStatus) => {
    const nextStatus = currentStatus === false;
    try {
      await usersAPI.updateUserStatus(studentId, nextStatus);
      showToast(`Student ${nextStatus ? 'activated' : 'deactivated'} successfully`);
      fetchStudents();
    } catch (error) {
      console.error('Error toggling student status:', error);
      showToast(error.response?.data?.message || 'Failed to update student status', 'error');
    }
  };

  // Export filtered students to CSV/Excel
  const handleExportExcel = () => {
    if (filteredStudents.length === 0) {
      showToast('No students to export', 'error');
      return;
    }
    const headers = ['Name', 'ID', 'Email', 'Phone', 'WhatsApp', 'Class', 'School', 'Competition Level', 'Status'];
    const rows = filteredStudents.map((s) => [
      s.name || '',
      s.studentId || s.rollNumber || s.code || (s._id ? String(s._id).slice(-6) : ''),
      s.email || '',
      s.phone || '',
      s.whatsappNumber || '',
      s.className || '',
      s.schoolName || '',
      s.competitionLevel || '',
      s.isActive !== false ? 'Active' : 'Inactive'
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `students_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredStudents.length} students`);
  };

  const totalPages = Math.ceil(filteredStudents.length / pageSize) || 1;
  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredStudents.slice(start, start + pageSize);
  }, [filteredStudents, currentPage, pageSize]);

  // Helper function to format WhatsApp number correctly
  const formatWhatsAppNumber = (whatsappNumber) => {
    if (!whatsappNumber) return null;
    
    // Remove all non-digit characters
    let digits = whatsappNumber.replace(/\D/g, '');
    
    // If number has more than 12 digits, it means there are extra digits
    // We need to extract the last 10 digits and add country code
    if (digits.length > 12) {
      // Take last 10 digits (the actual phone number)
      const phoneNumber = digits.slice(-10);
      // Add country code 91
      digits = '91' + phoneNumber;
    }
    // If number starts with country code (91) and is exactly 12 digits, it's correct
    else if (digits.startsWith('91') && digits.length === 12) {
      // Already in correct format
      digits = digits;
    }
    // If number is 10 digits (without country code), add 91
    else if (digits.length === 10) {
      digits = '91' + digits;
    }
    // If number starts with 91 but less than 12 digits, it's incomplete
    else if (digits.startsWith('91') && digits.length < 12) {
      // Invalid format, return null
      return null;
    }
    
    return digits;
  };

  const handleAddStudent = () => {
    setModalMode('create');
    setSelectedStudent(null);
    setFormData({
      name: '', username: '', email: '', password: '', phone: '', countryCode: '+91', 
      whatsappNumber: '', whatsappCountryCode: '+91', dob: '', gender: 'male',
      className: '', schoolName: '', fatherName: '', billingAddress: '',
      competitionLevel: '', chooseLevel: '', chooseTerm: '', photo: null,
    });
    setShowModal(true);
  };

  const handleEditStudent = (student) => {
    setModalMode('edit');
    setSelectedStudent(student);
    
    // Extract country code from phone safely without truncating
    const { countryCode, phoneNumber } = parsePhoneAndCountryCode(student.phone);
    const { countryCode: whatsappCode, phoneNumber: whatsappNum } = parsePhoneAndCountryCode(student.whatsappNumber);
    
    // Format date for input field (YYYY-MM-DD)
    let formattedDob = '';
    if (student.dob) {
      const date = new Date(student.dob);
      if (!isNaN(date.getTime())) {
        // Format as YYYY-MM-DD for input type="date"
        formattedDob = date.toISOString().split('T')[0];
      }
    }
    
    setFormData({
      name: student.name || '',
      username: student.username || '',
      email: student.email || '',
      phone: phoneNumber,
      countryCode: countryCode,
      whatsappNumber: whatsappNum,
      whatsappCountryCode: whatsappCode,
      dob: formattedDob,
      gender: student.gender || 'male',
      className: student.className || '',
      schoolName: student.schoolName || '',
      fatherName: student.fatherName || '',
      billingAddress: student.billingAddress || '',
      competitionLevel: student.competitionLevel || '',
      chooseLevel: student.chooseLevel || '',
      chooseTerm: student.chooseTerm || '',
      photo: null,
    });
    setShowModal(true);
  };

  const handleViewStudent = (student) => {
    setModalMode('view');
    setSelectedStudent(student);
    setShowModal(true);
  };

  const handleDeleteStudent = async (studentId) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;

    try {
      await usersAPI.deleteUser(studentId);
      fetchStudents();
    } catch (error) {
      console.error('Error deleting student:', error);
      alert('Failed to delete student');
    }
  };

  const handleDownloadSampleTemplate = () => {
    const headers = [
      'Name',
      'Email',
      'Phone',
      'Password',
      'Class',
      'Gender',
      'School',
      'FatherName'
    ];
    const sampleRows = [
      ['Rohan Sharma', 'rohan.sharma@example.com', '9876543210', 'Student@123', '10th', 'Male', 'Delhi Public School', 'Rajesh Sharma'],
      ['Priya Patel', 'priya.patel@example.com', '9876543211', 'Student@123', '12th', 'Female', 'St. Xaviers High School', 'Suresh Patel'],
      ['Aman Verma', 'aman.verma@example.com', '9876543212', 'Student@123', '11th', 'Male', 'Kendriya Vidyalaya', 'Manoj Verma']
    ];
    const csvContent = [headers.join(','), ...sampleRows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'students_bulk_upload_sample.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleBulkUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
      'application/csv'
    ];
    if (!validTypes.includes(file.type) && !file.name.endsWith('.xlsx') && !file.name.endsWith('.xls') && !file.name.endsWith('.csv')) {
      alert('Please upload a valid Excel or CSV file (.xlsx, .xls, .csv)');
      e.target.value = '';
      return;
    }

    try {
      setUploading(true);
      const result = await usersAPI.bulkImportStudents(file);
      alert(`Successfully imported ${result.successCount || 0} students!\n${result.message || ''}`);
      fetchStudents(); // Refresh list
      e.target.value = ''; // Reset file input
    } catch (error) {
      console.error('Error uploading students:', error);
      const errorMsg = error.response?.data?.message || 'Failed to upload students. Please check the file format.';
      alert('Upload failed: ' + errorMsg);
      e.target.value = '';
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      // Validate phone number length (standard 8 to 15 digits)
      const cleanPhone = formData.phone ? formData.phone.replace(/\D/g, '') : '';
      if (cleanPhone && (cleanPhone.length < 8 || cleanPhone.length > 15)) {
        alert('Phone number must be between 8 and 15 digits');
        return;
      }

      // Validate WhatsApp number length (standard 8 to 15 digits if provided)
      const cleanWhatsapp = formData.whatsappNumber ? formData.whatsappNumber.replace(/\D/g, '') : '';
      if (cleanWhatsapp && (cleanWhatsapp.length < 8 || cleanWhatsapp.length > 15)) {
        alert('WhatsApp number must be between 8 and 15 digits');
        return;
      }

      // Combine country code with phone number
      const fullPhone = formData.countryCode + formData.phone;
      const fullWhatsapp = formData.whatsappNumber ? formData.whatsappCountryCode + formData.whatsappNumber : '';
      
      if (modalMode === 'create') {
        // Validate required fields
        const requiredFields = ['name', 'username', 'email', 'password', 'phone', 'dob', 'className', 'schoolName'];
        const missingFields = requiredFields.filter(field => !formData[field] || formData[field].trim() === '');

        if (missingFields.length > 0) {
          alert(`Please fill in all required fields: ${missingFields.join(', ')}`);
          return;
        }

        // Backend automatically sets role='student' and password='student@123'
        await usersAPI.createStudent({
          ...formData,
          phone: fullPhone,
          whatsappNumber: fullWhatsapp || undefined
        });
        alert('Student created successfully!');
      } else if (modalMode === 'edit') {
        // Always send as FormData for consistency with backend API
        const formDataToSend = new FormData();

        // Append all required fields
        formDataToSend.append('name', formData.name);
        formDataToSend.append('username', formData.username);
        formDataToSend.append('email', formData.email);
        formDataToSend.append('phone', fullPhone);
        if (fullWhatsapp) {
          formDataToSend.append('whatsappNumber', fullWhatsapp);
        }
        formDataToSend.append('dob', formData.dob);
        formDataToSend.append('gender', formData.gender);
        formDataToSend.append('className', formData.className);
        formDataToSend.append('schoolName', formData.schoolName);

        // Append optional fields only if they have values
        if (formData.password && formData.password.trim() !== '') {
          formDataToSend.append('password', formData.password);
        }
        if (formData.fatherName && formData.fatherName.trim() !== '') {
          formDataToSend.append('fatherName', formData.fatherName);
        }
        if (formData.billingAddress && formData.billingAddress.trim() !== '') {
          formDataToSend.append('billingAddress', formData.billingAddress);
        }
        if (formData.competitionLevel && formData.competitionLevel.trim() !== '') {
          formDataToSend.append('competitionLevel', formData.competitionLevel);
        }
        if (formData.chooseLevel && formData.chooseLevel.trim() !== '') {
          formDataToSend.append('chooseLevel', formData.chooseLevel);
        }
        if (formData.chooseTerm && formData.chooseTerm.trim() !== '') {
          formDataToSend.append('chooseTerm', formData.chooseTerm);
        }

        // Append photo if new one is selected
        if (formData.photo) {
          formDataToSend.append('photo', formData.photo);
        }

        await usersAPI.updateUser(selectedStudent._id, formDataToSend);
        alert('Student updated successfully!');
      }

      setShowModal(false);
      fetchStudents();
    } catch (error) {
      console.error('Error saving student:', error);
      const errorMsg = error.response?.data?.message || 'Failed to save student. Please check all required fields.';
      alert(errorMsg);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      setFormData(prev => ({ ...prev, [name]: files[0] }));
    } else if (name === 'phone' || name === 'whatsappNumber') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
      setFormData(prev => ({ ...prev, [name]: digitsOnly }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'S';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length === 0) return 'S';
    return parts.map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <div className="students-page space-y-6">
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
            All Students
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">
              Students ({filteredStudents.length})
            </span>
          </h1>
          <p className="text-sm text-slate-500">
            Manage student accounts, classes, schools, and competition details
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {canCreateUser && (
            <>
              <Button
                className="bg-purple-600 hover:bg-purple-700 text-white font-medium"
                onClick={handleAddStudent}
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Add New Student
              </Button>

              <div className="relative">
                <input
                  type="file"
                  id="bulk-upload"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleBulkUpload}
                  className="hidden"
                  disabled={uploading}
                />
                <Button
                  variant="outline"
                  onClick={() => document.getElementById('bulk-upload').click()}
                  disabled={uploading}
                  className="border-slate-300"
                >
                  <Upload className="w-4 h-4 mr-1.5" />
                  {uploading ? 'Uploading...' : 'Bulk Import Students'}
                </Button>
              </div>
            </>
          )}

          <Button
            variant="outline"
            onClick={handleDownloadSampleTemplate}
            className="border-slate-300"
            title="Download Sample CSV Template"
          >
            <Download className="w-4 h-4 mr-1.5" /> Download Sample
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
      <div className="student-stats-grid">
        <div className="student-stat-card">
          <div className="student-stat-info">
            <div className="stat-label">Total Students</div>
            <div className="stat-value">{stats.total}</div>
          </div>
          <div className="student-stat-icon bg-purple-50 text-purple-600">
            <GraduationCap className="w-6 h-6" />
          </div>
        </div>

        <div className="student-stat-card">
          <div className="student-stat-info">
            <div className="stat-label">Active Students</div>
            <div className="stat-value text-emerald-600">{stats.active}</div>
          </div>
          <div className="student-stat-icon bg-emerald-50 text-emerald-600">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="student-stat-card">
          <div className="student-stat-info">
            <div className="stat-label">New This Month</div>
            <div className="stat-value text-sky-600">{stats.newThisMonth}</div>
          </div>
          <div className="student-stat-icon bg-sky-50 text-sky-600">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>

        <div className="student-stat-card">
          <div className="student-stat-info">
            <div className="stat-label">In Competitions</div>
            <div className="stat-value text-amber-600">{stats.competitions}</div>
          </div>
          <div className="student-stat-icon bg-amber-50 text-amber-600">
            <Trophy className="w-6 h-6" />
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
                  placeholder="Search students by name, email, phone, or school..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 pr-8 h-10 text-sm bg-white border border-slate-200 rounded-lg shadow-sm"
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
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
              >
                <option value="all">All Classes</option>
                <option value="1st">1st Class</option>
                <option value="2nd">2nd Class</option>
                <option value="3rd">3rd Class</option>
                <option value="4th">4th Class</option>
                <option value="5th">5th Class</option>
                <option value="6th">6th Class</option>
                <option value="7th">7th Class</option>
                <option value="8th">8th Class</option>
                <option value="9th">9th Class</option>
                <option value="10th">10th Class</option>
                <option value="11th">11th Class</option>
                <option value="12th">12th Class</option>
                <option value="None">None of this</option>
              </select>

              <select
                className="h-10 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-sm shrink-0 cursor-pointer"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses (Active & Inactive)</option>
                <option value="active">Active Students Only</option>
                <option value="inactive">Inactive / Blocked Only</option>
              </select>

              {(searchTerm || classFilter !== 'all' || statusFilter !== 'all') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setClassFilter('all');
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
                <p className="text-xs text-slate-500 font-medium">Loading student records...</p>
              </div>
            </div>
          ) : paginatedStudents.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-sm">
              <GraduationCap className="w-8 h-8 mx-auto mb-2 opacity-40" />
              No student accounts found matching your filter criteria.
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: '60px' }} className="text-center">Photo</th>
                    <th style={{ minWidth: '150px' }}>Name</th>
                    <th style={{ minWidth: '100px' }}>ID / Code</th>
                    <th style={{ minWidth: '130px' }}>Password</th>
                    <th style={{ minWidth: '80px' }}>Class</th>
                    <th style={{ minWidth: '180px' }}>Email</th>
                    <th style={{ minWidth: '125px' }}>Phone</th>
                    <th style={{ minWidth: '130px' }}>WhatsApp</th>
                    <th style={{ minWidth: '125px' }}>Competition</th>
                    <th style={{ minWidth: '120px' }}>Progress</th>
                    <th style={{ minWidth: '100px' }} className="text-center">Status</th>
                    <th style={{ minWidth: '160px', width: '160px' }} className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedStudents.map((student) => {
                    const initials = getInitials(student.name);
                    const completion = calculateProfileCompletion(student);
                    return (
                      <tr
                        key={student._id}
                        style={{
                          backgroundColor: student.isActive === false ? '#fff5f5' : undefined,
                          borderLeft: student.isActive === false ? '3px solid #ef4444' : undefined
                        }}
                      >
                        {/* Photo */}
                        <td>
                          <div
                            className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 text-white font-bold text-xs flex items-center justify-center overflow-hidden shrink-0 shadow-sm mx-auto"
                            title={student.name || 'Student'}
                          >
                            {student.photo ? (
                              <img
                                src={getPhotoUrl(student.photo)}
                                alt={student.name || 'Student'}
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
                            {student.name || 'Unnamed Student'}
                          </div>
                        </td>

                        {/* ID / Code */}
                        <td>
                          <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 whitespace-nowrap">
                            {student.studentId || student.rollNumber || student.code || (student._id ? String(student._id).slice(-6) : 'N/A')}
                          </span>
                        </td>

                        {/* Password */}
                        <td>
                          <div className="flex items-center gap-1.5 font-mono text-xs text-slate-700">
                            <span>
                              {passwordVisible[student._id]
                                ? (student.rawPassword || 'N/A')
                                : '••••••••'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setPasswordVisible((prev) => ({
                                  ...prev,
                                  [student._id]: !prev[student._id]
                                }))
                              }
                              className="text-slate-400 hover:text-slate-700"
                              title={passwordVisible[student._id] ? 'Hide Password' : 'Show Password'}
                            >
                              {passwordVisible[student._id] ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>

                        {/* Class */}
                        <td>
                          <span className="inline-flex px-2.5 py-0.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 whitespace-nowrap">
                            {student.className || 'N/A'}
                          </span>
                        </td>

                        {/* Email */}
                        <td>
                          <span className="text-xs text-slate-700 font-mono truncate max-w-[190px] block" title={student.email || 'N/A'}>
                            {student.email || 'N/A'}
                          </span>
                        </td>

                        {/* Phone */}
                        <td>
                          <span
                            className="text-xs text-slate-700 font-mono truncate max-w-[130px] block"
                            title={student.phone || 'N/A'}
                          >
                            {student.phone || 'N/A'}
                          </span>
                        </td>

                        {/* WhatsApp */}
                        <td>
                          {student.whatsappNumber ? (
                            <a
                              href={`https://api.whatsapp.com/send?phone=${formatWhatsAppNumber(student.whatsappNumber)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-emerald-600 font-semibold hover:underline whitespace-nowrap"
                              title={`Chat on WhatsApp: ${student.whatsappNumber}`}
                            >
                              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate max-w-[115px]">{student.whatsappNumber}</span>
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">Not set</span>
                          )}
                        </td>

                        {/* Competition Level */}
                        <td>
                          {student.competitionLevel ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200/70 whitespace-nowrap">
                              <Target className="w-3 h-3 text-purple-600" />
                              {student.competitionLevel}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">Not enrolled</span>
                          )}
                        </td>

                        {/* Progress */}
                        <td>
                          <div className="student-progress-wrap" title={`${completion.percent}% completed`}>
                            <div className="student-progress-bar">
                              <div
                                className="student-progress-fill"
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
                        <td className="text-center">
                          <Badge
                            className={`cursor-pointer text-[11px] font-semibold whitespace-nowrap ${
                              student.isActive !== false
                                ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                                : 'bg-rose-100 text-rose-700 border-rose-200'
                            }`}
                            onClick={() => handleToggleStatus(student._id, student.isActive)}
                            title="Click to toggle status"
                          >
                            {student.isActive !== false ? (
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

                        {/* Actions (Matching Users Page) */}
                        <td className="text-right whitespace-nowrap">
                          <div className="action-buttons">
                            <button
                              type="button"
                              onClick={() => handleViewStudent(student)}
                              title="View Details"
                              className="action-btn btn-view"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {canEditUser && (
                              <button
                                type="button"
                                onClick={() => handleEditStudent(student)}
                                title="Edit Student"
                                className="action-btn btn-edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}

                            {canBlockUser && (
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(student._id, student.isActive)}
                                title={student.isActive === false ? 'Unblock Student' : 'Block Student'}
                                className="action-btn btn-block"
                              >
                                {student.isActive === false ? (
                                  <ShieldOff className="w-4 h-4 text-rose-600" />
                                ) : (
                                  <Shield className="w-4 h-4 text-slate-600" />
                                )}
                              </button>
                            )}

                            {canDeleteUser && (
                              <button
                                type="button"
                                onClick={() => handleDeleteStudent(student._id)}
                                title="Delete Student"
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
                  {filteredStudents.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
                </span>{' '}
                to{' '}
                <span className="font-semibold text-slate-800">
                  {Math.min(currentPage * pageSize, filteredStudents.length)}
                </span>{' '}
                of <span className="font-semibold text-slate-800">{filteredStudents.length}</span> entries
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
                {modalMode === 'create' && 'Add New Student'}
                {modalMode === 'edit' && 'Edit Student'}
                {modalMode === 'view' && 'Student Details'}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setShowModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            {modalMode === 'view' ? (
              <div className="modal-body">
                {/* Student Photo */}
                {selectedStudent?.photo && (
                  <div className="mb-4 text-center">
                    <img
                      src={getPhotoUrl(selectedStudent.photo)}
                      alt={selectedStudent.name}
                      className="w-32 h-32 rounded-full object-cover mx-auto border-4 border-purple-200"
                      onError={(e) => e.target.style.display = 'none'}
                    />
                  </div>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label>Name</label>
                    <p className="font-medium">{selectedStudent?.name}</p>
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <p className="font-medium">{selectedStudent?.email}</p>
                  </div>
                  <div className="form-group">
                    <label>Password</label>
                    <p className="font-medium font-mono">{selectedStudent?.rawPassword || 'N/A'}</p>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Phone</label>
                    <p className="font-medium">{selectedStudent?.phone}</p>
                  </div>
                  <div className="form-group">
                    <label>WhatsApp Number</label>
                    <p className="font-medium">{selectedStudent?.whatsappNumber || 'N/A'}</p>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Gender</label>
                    <p className="font-medium capitalize">{selectedStudent?.gender || 'N/A'}</p>
                  </div>
                  <div className="form-group">
                    <label>Date of Birth</label>
                    <p className="font-medium">{selectedStudent?.dob ? new Date(selectedStudent.dob).toLocaleDateString() : 'N/A'}</p>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Class</label>
                    <p className="font-medium">{selectedStudent?.className || 'N/A'}</p>
                  </div>
                  <div className="form-group">
                    <label>School</label>
                    <p className="font-medium">{selectedStudent?.schoolName || 'N/A'}</p>
                  </div>
                </div>
                <div className="form-group">
                  <label>Father's Name</label>
                  <p className="font-medium">{selectedStudent?.fatherName || 'N/A'}</p>
                </div>
                <div className="form-group">
                  <label>Competition Level</label>
                  <p className="font-medium">{selectedStudent?.competitionLevel || 'N/A'}</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-row">
                    <div className="form-group">
                      <label>Name *</label>
                      <Input
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        required
                        placeholder="Enter student name"
                      />
                    </div>
                    <div className="form-group">
                      <label>Username *</label>
                      <Input
                        name="username"
                        value={formData.username}
                        onChange={handleInputChange}
                        required
                        placeholder="Enter username"
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Email *</label>
                      <Input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                        placeholder="student@example.com"
                      />
                    </div>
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
                          placeholder="10-digit mobile number"
                          style={{ flex: 1 }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* WhatsApp Number field */}
                  <div className="form-group">
                    <label>WhatsApp Number (Optional)</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <select
                        name="whatsappCountryCode"
                        value={formData.whatsappCountryCode}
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
                        name="whatsappNumber"
                        value={formData.whatsappNumber}
                        onChange={handleInputChange}
                        maxLength={10}
                        placeholder="10-digit WhatsApp number"
                        style={{ flex: 1 }}
                      />
                    </div>
                    <p className="mt-1 text-sm text-gray-500">
                      Leave blank if same as phone number
                    </p>
                  </div>

                  {/* Password field */}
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
                      placeholder={modalMode === 'create' ? "Enter password" : "Leave blank to keep current password"}
                      minLength={8}
                    />
                    <p className="mt-1 text-sm text-gray-500">
                      {modalMode === 'create' ? 'Minimum 8 characters' : 'Minimum 8 characters (if changing)'}
                    </p>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Date of Birth *</label>
                      <Input
                        type="date"
                        name="dob"
                        value={formData.dob}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Gender *</label>
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleInputChange}
                        required
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Class *</label>
                    <select
                      name="className"
                      value={formData.className}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="">Select Class</option>
                      <option value="1st">1st</option>
                      <option value="2nd">2nd</option>
                      <option value="3rd">3rd</option>
                      <option value="4th">4th</option>
                      <option value="5th">5th</option>
                      <option value="6th">6th</option>
                      <option value="7th">7th</option>
                      <option value="8th">8th</option>
                      <option value="9th">9th</option>
                      <option value="10th">10th</option>
                      <option value="11th">11th</option>
                      <option value="12th">12th</option>
                      <option value="None">None of this</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>School Name *</label>
                    <Input
                      name="schoolName"
                      value={formData.schoolName}
                      onChange={handleInputChange}
                      required
                      placeholder="Enter school name"
                    />
                  </div>

                  <div className="form-group">
                    <label>Father's Name</label>
                    <Input
                      name="fatherName"
                      value={formData.fatherName}
                      onChange={handleInputChange}
                      placeholder="Enter father's name"
                    />
                  </div>

                  <div className="form-group">
                    <label>Billing Address</label>
                    <Input
                      name="billingAddress"
                      value={formData.billingAddress}
                      onChange={handleInputChange}
                      placeholder="Enter billing address"
                    />
                  </div>

                  <div className="form-group">
                    <label>Profile Photo</label>
                    {modalMode === 'edit' && selectedStudent?.photo && (
                      <div className="mb-2">
                        <img
                          src={getPhotoUrl(selectedStudent.photo)}
                          alt="Current photo"
                          className="w-20 h-20 rounded-full object-cover border-2 border-gray-200"
                          onError={(e) => e.target.style.display = 'none'}
                        />
                        <p className="mt-1 text-xs text-gray-500">Current photo</p>
                      </div>
                    )}
                    <Input
                      type="file"
                      name="photo"
                      onChange={handleInputChange}
                      accept="image/*"
                    />
                    <p className="mt-1 text-sm text-gray-500">
                      {modalMode === 'edit' ? 'Upload new photo to replace current one (optional)' : 'Upload student photo (optional)'}
                    </p>
                  </div>

                  <div className="form-group">
                    <label>Competition Level</label>
                    <select
                      name="competitionLevel"
                      value={formData.competitionLevel}
                      onChange={handleInputChange}
                    >
                      <option value="">Select Level</option>
                      <option value="State">State</option>
                      <option value="National">National</option>
                      <option value="International">International</option>
                      <option value="Olympiad">Olympiad</option>
                      <option value="Scholarship">Scholarship</option>
                      <option value="Practice">Practice</option>
                    </select>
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
                    {modalMode === 'create' ? 'Create Student' : 'Update Student'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )
      }
    </div >
  );
}
