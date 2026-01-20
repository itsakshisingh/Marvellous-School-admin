import { useState, useEffect } from 'react';
import { Plus, GraduationCap, Edit2, Trash2, Search } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import * as examTypeAPI from '@/api/examType.api';
import './ExamTypes.css';

export default function ExamTypes() {
  const [examTypes, setExamTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingExamType, setEditingExamType] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isActive: true,
  });

  useEffect(() => {
    fetchExamTypes();
  }, []);

  const fetchExamTypes = async () => {
    try {
      setLoading(true);
      const data = await examTypeAPI.getAllExamTypes();
      setExamTypes(data);
    } catch (error) {
      console.error('Failed to fetch exam types:', error);
      alert('Failed to load exam types. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingExamType) {
        await examTypeAPI.updateExamType(editingExamType._id, formData);
        alert('Exam Type updated successfully!');
      } else {
        await examTypeAPI.createExamType(formData);
        alert('Exam Type created successfully!');
      }
      setShowModal(false);
      resetForm();
      fetchExamTypes();
    } catch (error) {
      console.error('Failed to save exam type:', error);
      alert(error.response?.data?.message || 'Failed to save exam type');
    }
  };

  const handleDelete = async (examTypeId) => {
    if (!confirm('Are you sure you want to delete this exam type?')) return;
    try {
      await examTypeAPI.deleteExamType(examTypeId);
      alert('Exam Type deleted successfully!');
      fetchExamTypes();
    } catch (error) {
      console.error('Failed to delete exam type:', error);
      alert('Failed to delete exam type');
    }
  };

  const handleEdit = (examType) => {
    setEditingExamType(examType);
    setFormData({
      name: examType.name,
      description: examType.description || '',
      isActive: examType.isActive,
    });
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingExamType(null);
    resetForm();
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      isActive: true,
    });
    setEditingExamType(null);
  };

  const filteredExamTypes = examTypes.filter((type) =>
    type.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="exam-types-page">
        <div className="loading-state">Loading exam types...</div>
      </div>
    );
  }

  return (
    <div className="exam-types-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Types</h1>
          <p className="page-description">
            Manage different types of exams ({filteredExamTypes.length} total)
          </p>
        </div>
        <Button onClick={handleAddNew} className="btn-primary">
          <Plus className="w-4 h-4" />
          Add Exam Type
        </Button>
      </div>

      {/* Search Bar */}
      <div className="search-section">
        <div className="search-box">
          <Search className="w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search exam types..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {/* Exam Types Grid */}
      <div className="exam-types-grid">
        {filteredExamTypes.length === 0 ? (
          <div className="empty-state">
            <GraduationCap className="w-12 h-12 text-gray-300" />
            <p className="text-gray-500">No exam types found</p>
          </div>
        ) : (
          filteredExamTypes.map((type) => (
            <Card key={type._id} className="exam-type-card">
              <div className="exam-type-header">
                <div className="exam-type-icon">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div className={`exam-type-status ${type.isActive ? 'active' : 'inactive'}`}>
                  {type.isActive ? 'Active' : 'Inactive'}
                </div>
              </div>
              
              <h3 className="exam-type-name">{type.name}</h3>
              {type.description && (
                <p className="exam-type-description">{type.description}</p>
              )}

              <div className="exam-type-actions">
                <Button
                  onClick={() => handleEdit(type)}
                  variant="ghost"
                  size="sm"
                  className="action-btn"
                >
                  <Edit2 className="w-4 h-4" />
                </Button>
                <Button
                  onClick={() => handleDelete(type._id)}
                  variant="ghost"
                  size="sm"
                  className="action-btn text-red-500 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div 
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowModal(false);
            }
          }}
        >
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingExamType ? 'Edit Exam Type' : 'Add New Exam Type'}
              </h2>
              <button onClick={() => setShowModal(false)} className="modal-close">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Exam Type Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="form-input"
                  placeholder="Enter exam type name"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="form-textarea"
                  placeholder="Enter description (optional)"
                  rows="3"
                />
              </div>

              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="form-checkbox"
                  />
                  <span>Active</span>
                </label>
              </div>

              <div className="modal-footer">
                <Button
                  type="button"
                  onClick={() => setShowModal(false)}
                  variant="outline"
                  className="btn-cancel"
                >
                  Cancel
                </Button>
                <Button type="submit" className="btn-submit">
                  {editingExamType ? 'Update Exam Type' : 'Create Exam Type'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
