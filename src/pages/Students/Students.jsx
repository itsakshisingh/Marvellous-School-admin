import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Eye, X, GraduationCap, BookOpen, Target, Upload } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { usersAPI } from '@/api/users.api';
import { studentsAPI } from '@/api/students.api';
import { getPhotoUrl } from '@/lib/utils';
import './Students.css';

export default function Students() {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('all');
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

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    filterStudents();
    calculateStats();
  }, [students, searchTerm, classFilter]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const data = await usersAPI.listUsers();
      const studentsList = data?.filter(user => user.role === 'student') || [];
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

    if (searchTerm) {
      filtered = filtered.filter(student =>
        student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.phone?.includes(searchTerm) ||
        student.schoolName?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredStudents(filtered);
  };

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
    
    // Extract country code from phone if it exists
    let phoneNumber = student.phone || '';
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
    let whatsappNum = student.whatsappNumber || '';
    let whatsappCode = '+91';
    
    if (whatsappNum.startsWith('+')) {
      const match = whatsappNum.match(/^(\+\d{1,4})/);
      if (match) {
        whatsappCode = match[1];
        whatsappNum = whatsappNum.substring(whatsappCode.length);
      }
    }
    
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

  const handleBulkUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'];
    if (!validTypes.includes(file.type) && !file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      alert('Please upload a valid Excel file (.xlsx or .xls)');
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
      // Validate phone number length (should be exactly 10 digits)
      if (formData.phone && formData.phone.replace(/\D/g, '').length !== 10) {
        alert('Phone number must be exactly 10 digits');
        return;
      }

      // Validate WhatsApp number length (should be exactly 10 digits if provided)
      if (formData.whatsappNumber && formData.whatsappNumber.replace(/\D/g, '').length !== 10) {
        alert('WhatsApp number must be exactly 10 digits');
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

  if (loading) {
    return (
      <div className="students-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading students...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="students-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Students Management</h1>
          <p className="page-description">Manage student accounts and preferences</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <input
              type="file"
              id="bulk-upload"
              accept=".xlsx,.xls"
              onChange={handleBulkUpload}
              className="hidden"
              disabled={uploading}
            />
            <Button
              onClick={() => document.getElementById('bulk-upload').click()}
              variant="outline"
              disabled={uploading}
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : 'Bulk Upload'}
            </Button>
          </div>
          <Button onClick={handleAddStudent} className="btn-primary">
            <Plus className="w-4 h-4" />
            Add Student
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card purple">
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-label">Active Students</div>
          <div className="stat-value">{stats.active}</div>
        </div>
        <div className="stat-card green">
          <div className="stat-label">New This Month</div>
          <div className="stat-value">{stats.newThisMonth}</div>
        </div>
        <div className="stat-card orange">
          <div className="stat-label">In Competitions</div>
          <div className="stat-value">{stats.competitions}</div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="filters-section">
            <div className="search-box">
              <Search className="w-4 h-4 search-icon" />
              <Input
                type="text"
                placeholder="Search students by name, email, phone, or school..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select
              className="filter-select"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option value="all">All Classes</option>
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
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class</th>
                  <th>School</th>
                  <th>Phone</th>
                  <th>WhatsApp</th>
                  <th>Competition Level</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-gray-500">
                      No students found
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => (
                    <tr key={student._id}>
                      <td>
                        <div className="student-info">
                          <div className="student-avatar" style={{ position: 'relative', overflow: 'hidden' }}>
                            {student.photo ? (
                              <img
                                src={getPhotoUrl(student.photo)}
                                alt={student.name}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                  position: 'absolute',
                                  top: 0,
                                  left: 0,
                                  borderRadius: '50%'
                                }}
                                onError={(e) => e.target.style.display = 'none'}
                              />
                            ) : (
                              getInitials(student.name)
                            )}
                          </div>
                          <div className="student-details">
                            <span className="student-name">{student.name}</span>
                            <span className="student-id">ID: {student._id?.slice(-6)}</span>
                          </div>
                        </div>
                      </td>
                      <td>{student.className || 'N/A'}</td>
                      <td>{student.schoolName || 'N/A'}</td>
                      <td>
                        <div className="text-gray-700 text-sm">{student.phone || 'N/A'}</div>
                      </td>
                      <td>
                        {student.whatsappNumber ? (
                          <a 
                            href={`https://api.whatsapp.com/send?phone=${formatWhatsAppNumber(student.whatsappNumber)}`}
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
                              transition: 'opacity 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.7'}
                            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                            title={`Chat on WhatsApp: ${student.whatsappNumber}`}
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                            </svg>
                            {student.whatsappNumber}
                          </a>
                        ) : (
                          <span className="text-sm text-gray-400">Not set</span>
                        )}
                      </td>
                      <td>
                        {student.competitionLevel ? (
                          <Badge className="text-purple-700 bg-purple-100">
                            <Target className="w-3 h-3 mr-1" />
                            {student.competitionLevel}
                          </Badge>
                        ) : (
                          <span className="text-sm text-gray-400">Not enrolled</span>
                        )}
                      </td>
                      <td>
                        <Badge className={student.isActive !== false ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}>
                          {student.isActive !== false ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewStudent(student)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditStudent(student)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteStudent(student._id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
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
                        name="whatsappNumber"
                        value={formData.whatsappNumber}
                        onChange={handleInputChange}
                        placeholder="9876543210"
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
