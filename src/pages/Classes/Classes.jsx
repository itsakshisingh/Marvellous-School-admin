import { useState, useEffect } from 'react';
import { Plus, GraduationCap, Edit2, Trash2, Search, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import * as classAPI from '@/api/class.api';
import './Classes.css';

export default function Classes() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isActive: true,
  });

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      setLoading(true);
      const data = await classAPI.getAllClasses();
      setClasses(data);
    } catch (error) {
      console.error('Failed to fetch classes:', error);
      alert('Failed to load classes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingClass) {
        await classAPI.updateClass(editingClass._id, formData);
        alert('Class updated successfully!');
      } else {
        await classAPI.createClass(formData);
        alert('Class created successfully!');
      }
      setShowModal(false);
      resetForm();
      fetchClasses();
    } catch (error) {
      console.error('Failed to save class:', error);
      alert(error.response?.data?.message || 'Failed to save class');
    }
  };

  const handleDelete = async (classId) => {
    if (!confirm('Are you sure you want to delete this class?')) return;
    try {
      await classAPI.deleteClass(classId);
      alert('Class deleted successfully!');
      fetchClasses();
    } catch (error) {
      console.error('Failed to delete class:', error);
      alert('Failed to delete class');
    }
  };

  const handleEdit = (classItem) => {
    setEditingClass(classItem);
    setFormData({
      name: classItem.name,
      description: classItem.description || '',
      isActive: classItem.isActive,
    });
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingClass(null);
    resetForm();
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      isActive: true,
    });
    setEditingClass(null);
  };

  const filteredClasses = classes.filter((classItem) =>
    classItem.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    classItem.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="classes-page">
        <div className="loading-state">Loading classes...</div>
      </div>
    );
  }

  return (
    <div className="classes-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Classes Management</h1>
          <p className="page-description">
            Manage student classes ({filteredClasses.length} total)
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchClasses} variant="outline">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          <Button onClick={handleAddNew} className="btn-primary">
            <Plus className="w-4 h-4" />
            Add Class
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="search-section">
        <div className="search-box">
          <Search className="w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search classes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {/* Classes Grid */}
      <div className="classes-grid">
        {filteredClasses.length === 0 ? (
          <div className="empty-state">
            <GraduationCap className="w-12 h-12 text-gray-300" />
            <p className="text-gray-500">
              {searchTerm ? 'No classes found matching your search' : 'No classes available. Click "Add Class" to create one.'}
            </p>
          </div>
        ) : (
          filteredClasses.map((classItem) => (
            <Card key={classItem._id} className="class-card">
              <div className="class-header">
                <div className="class-icon-wrapper">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div className="class-info">
                  <h3 className="class-name">{classItem.name}</h3>
                  <p className="class-description">
                    {classItem.description || 'No description available'}
                  </p>
                </div>
              </div>

              <div className="class-actions">
                <Button
                  onClick={() => handleEdit(classItem)}
                  variant="ghost"
                  size="sm"
                  className="action-btn"
                >
                  <Edit2 className="w-4 h-4" />
                </Button>
                <Button
                  onClick={() => handleDelete(classItem._id)}
                  variant="ghost"
                  size="sm"
                  className="action-btn text-red-500 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <div className={`class-status ${classItem.isActive ? 'active' : 'inactive'}`}>
                {classItem.isActive ? 'Active' : 'Inactive'}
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
                {editingClass ? 'Edit Class' : 'Add New Class'}
              </h2>
              <button onClick={() => setShowModal(false)} className="modal-close">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Class Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="form-input"
                  placeholder="e.g., 8th Standard, 10th Board"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="form-input"
                  placeholder="Class description (optional)"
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
                  {editingClass ? 'Update Class' : 'Create Class'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
