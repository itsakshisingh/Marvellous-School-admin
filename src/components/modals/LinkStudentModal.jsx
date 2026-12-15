import { useState, useEffect } from 'react';
import { X, Search, Link as LinkIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import api from '@/lib/api';
import './LinkStudentModal.css';

export default function LinkStudentModal({ parent, onClose, onSuccess }) {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    filterStudents();
  }, [students, searchTerm]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users/list');
      const allUsers = response.data;
      // Filter only students
      const studentsList = Array.isArray(allUsers) 
        ? allUsers.filter(u => u.role === 'student') 
        : [];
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

  const filterStudents = () => {
    let filtered = [...students];

    if (searchTerm) {
      filtered = filtered.filter(student => 
        student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.phone?.includes(searchTerm)
      );
    }

    setFilteredStudents(filtered);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedStudent) {
      alert('Please select a student to link');
      return;
    }

    try {
      await api.post('/parents/link-student', {
        parentId: parent._id,
        studentId: selectedStudent._id,
      });
      
      alert('Student linked successfully!');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error linking student:', error);
      alert(error.response?.data?.message || 'Failed to link student');
    }
  };

  const isStudentAlreadyLinked = (studentId) => {
    return parent.children?.some(child => child._id === studentId);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content link-student-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Link Student to Parent</h2>
            <p className="text-sm text-gray-500 mt-1">
              Parent: <span className="font-medium">{parent.name}</span>
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="modal-body">
          <div className="search-section">
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
              <Input
                type="text"
                placeholder="Search students by name, email, or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-10 w-full"
              />
            </div>
          </div>

          <div className="students-list">
            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading students...</div>
            ) : filteredStudents.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No students found</div>
            ) : (
              <div className="students-grid">
                {filteredStudents.map((student) => {
                  const isLinked = isStudentAlreadyLinked(student._id);
                  const isSelected = selectedStudent?._id === student._id;

                  return (
                    <div
                      key={student._id}
                      className={`student-card ${isSelected ? 'selected' : ''} ${isLinked ? 'disabled' : ''}`}
                      onClick={() => !isLinked && setSelectedStudent(student)}
                    >
                      <div className="student-info">
                        <div className="student-name">{student.name}</div>
                        <div className="student-email">{student.email}</div>
                        {student.phone && (
                          <div className="student-phone">{student.phone}</div>
                        )}
                      </div>
                      <div className="student-actions">
                        {isLinked ? (
                          <Badge variant="secondary" className="bg-gray-200">
                            Already Linked
                          </Badge>
                        ) : isSelected ? (
                          <Badge className="bg-blue-500">
                            <LinkIcon className="w-3 h-3 mr-1" />
                            Selected
                          </Badge>
                        ) : (
                          <Badge variant="outline">Select</Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            className="btn-primary"
            disabled={!selectedStudent}
          >
            <LinkIcon className="w-4 h-4 mr-2" />
            Link Student
          </Button>
        </div>
      </div>
    </div>
  );
}
