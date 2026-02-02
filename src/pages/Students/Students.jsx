import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Eye, X, GraduationCap, BookOpen, Target } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { usersAPI } from '@/api/users.api';
import { studentsAPI } from '@/api/students.api';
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
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    phone: '',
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

  const handleAddStudent = () => {
    setModalMode('create');
    setSelectedStudent(null);
    setFormData({
      name: '', username: '', email: '', password: '', phone: '', dob: '', gender: 'male',
      className: '', schoolName: '', fatherName: '', billingAddress: '',
      competitionLevel: '', chooseLevel: '', chooseTerm: '', photo: null,
    });
    setShowModal(true);
  };

  const handleEditStudent = (student) => {
    setModalMode('edit');
    setSelectedStudent(student);
    setFormData({
      name: student.name || '',
      username: student.username || '',
      email: student.email || '',
      phone: student.phone || '',
      dob: student.dob || '',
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (modalMode === 'create') {
        // Validate required fields
        const requiredFields = ['name', 'username', 'email', 'password', 'phone', 'dob', 'className', 'schoolName'];
        const missingFields = requiredFields.filter(field => !formData[field] || formData[field].trim() === '');

        if (missingFields.length > 0) {
          alert(`Please fill in all required fields: ${missingFields.join(', ')}`);
          return;
        }

        // Backend automatically sets role='student' and password='student@123'
        await usersAPI.createStudent(formData);
        alert('Student created successfully!');
      } else if (modalMode === 'edit') {
        await usersAPI.updateUser(selectedStudent._id, formData);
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
    if (!name) return 'S';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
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
        <Button onClick={handleAddStudent} className="btn-primary">
          <Plus className="w-4 h-4" />
          Add Student
        </Button>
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
              <option value="5th">5th</option>
              <option value="6th">6th</option>
              <option value="7th">7th</option>
              <option value="8th">8th</option>
              <option value="9th">9th</option>
              <option value="10th">10th</option>
              <option value="11th">11th</option>
              <option value="12th">12th</option>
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
                  <th>Competition Level</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-gray-500">
                      No students found
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => (
                    <tr key={student._id}>
                      <td>
                        <div className="student-info">
                          <div className="student-avatar">
                            {student.photo ? (
                              <img
                                src={student.photo}
                                alt={student.name}
                                className="w-full h-full object-cover rounded-full"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextSibling.style.display = 'flex';
                                }}
                              />
                            ) : null}
                            <div style={{ display: student.photo ? 'none' : 'flex' }} className="w-full h-full items-center justify-center">
                              {getInitials(student.name)}
                            </div>
                          </div>
                          <div className="student-details">
                            <span className="student-name">{student.name}</span>
                            <span className="student-id">{student.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>{student.className || 'N/A'}</td>
                      <td>{student.schoolName || 'N/A'}</td>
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
                  <div className="form-group mb-4 text-center">
                    <img
                      src={selectedStudent.photo}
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
                    <label>Gender</label>
                    <p className="font-medium capitalize">{selectedStudent?.gender || 'N/A'}</p>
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
                <div className="form-row">
                  <div className="form-group">
                    <label>Competition Level</label>
                    <p className="font-medium">{selectedStudent?.competitionLevel || 'N/A'}</p>
                  </div>
                  <div className="form-group">
                    <label>Choose Level</label>
                    <p className="font-medium">{selectedStudent?.chooseLevel || 'N/A'}</p>
                  </div>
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
                      <Input
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        required
                        placeholder="9876543210"
                      />
                    </div>
                  </div>

                  {/* Password field for create mode */}
                  {modalMode === 'create' && (
                    <div className="form-group">
                      <label>Password *</label>
                      <Input
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        required
                        placeholder="Enter password"
                        minLength={8}
                      />
                      <p className="mt-1 text-sm text-gray-500">Minimum 8 characters</p>
                    </div>
                  )}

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
                      <option value="5th">5th</option>
                      <option value="6th">6th</option>
                      <option value="7th">7th</option>
                      <option value="8th">8th</option>
                      <option value="9th">9th</option>
                      <option value="10th">10th</option>
                      <option value="11th">11th</option>
                      <option value="12th">12th</option>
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

                  {modalMode === 'create' && (
                    <div className="form-group">
                      <label>Photo</label>
                      <Input
                        type="file"
                        name="photo"
                        onChange={handleInputChange}
                        accept="image/*"
                      />
                      <p className="mt-1 text-sm text-gray-500">Upload student photo (optional)</p>
                    </div>
                  )}

                  <div className="form-row">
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
                    <div className="form-group">
                      <label>Choose Level</label>
                      <select
                        name="chooseLevel"
                        value={formData.chooseLevel}
                        onChange={handleInputChange}
                      >
                        <option value="">Select Level</option>
                        <option value="Level 1">Level 1</option>
                        <option value="Level 2">Level 2</option>
                        <option value="Level 3">Level 3</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Choose Term</label>
                    <select
                      name="chooseTerm"
                      value={formData.chooseTerm}
                      onChange={handleInputChange}
                    >
                      <option value="">Select Term</option>
                      <option value="Term 1">Term 1</option>
                      <option value="Term 2">Term 2</option>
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
      )}
    </div>
  );
}
