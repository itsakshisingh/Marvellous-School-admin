import { useState, useEffect } from 'react';
import { Plus, TrendingUp, Edit2, Trash2, Search, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import * as levelAPI from '@/api/level.api';
import './Levels.css';

export default function Levels() {
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingLevel, setEditingLevel] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isActive: true,
  });

  useEffect(() => {
    fetchLevels();
  }, []);

  const fetchLevels = async () => {
    try {
      setLoading(true);
      const data = await levelAPI.getAllLevels();
      setLevels(data);
    } catch (error) {
      console.error('Failed to fetch levels:', error);
      alert('Failed to load levels. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingLevel) {
        await levelAPI.updateLevel(editingLevel._id, formData);
        alert('Level updated successfully!');
      } else {
        await levelAPI.createLevel(formData);
        alert('Level created successfully!');
      }
      setShowModal(false);
      resetForm();
      fetchLevels();
    } catch (error) {
      console.error('Failed to save level:', error);
      alert(error.response?.data?.message || 'Failed to save level');
    }
  };

  const handleDelete = async (levelId) => {
    if (!confirm('Are you sure you want to delete this level?')) return;
    try {
      await levelAPI.deleteLevel(levelId);
      alert('Level deleted successfully!');
      fetchLevels();
    } catch (error) {
      console.error('Failed to delete level:', error);
      alert('Failed to delete level');
    }
  };

  const handleEdit = (level) => {
    setEditingLevel(level);
    setFormData({
      name: level.name,
      description: level.description || '',
      isActive: level.isActive,
    });
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingLevel(null);
    resetForm();
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      isActive: true,
    });
    setEditingLevel(null);
  };

  const filteredLevels = levels.filter((level) =>
    level.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    level.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="levels-page">
        <div className="loading-state">Loading levels...</div>
      </div>
    );
  }

  return (
    <div className="levels-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Levels Management</h1>
          <p className="page-description">
            Manage difficulty levels ({filteredLevels.length} total)
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchLevels} variant="outline">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          <Button onClick={handleAddNew} className="btn-primary">
            <Plus className="w-4 h-4" />
            Add Level
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="search-section">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
          <input
            type="text"
            placeholder="Search levels..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
          />
        </div>
      </div>

      {/* Levels Grid */}
      <div className="levels-grid">
        {filteredLevels.length === 0 ? (
          <div className="empty-state">
            <TrendingUp className="w-12 h-12 text-gray-300" />
            <p className="text-gray-500">
              {searchTerm ? 'No levels found matching your search' : 'No levels available. Click "Add Level" to create one.'}
            </p>
          </div>
        ) : (
          filteredLevels.map((level) => (
            <Card key={level._id} className="level-card">
              <div className="level-header">
                <div className="level-icon-wrapper">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div className="level-info">
                  <h3 className="level-name">{level.name}</h3>
                  <p className="level-description">
                    {level.description || 'No description available'}
                  </p>
                </div>
              </div>

              <div className="level-actions">
                <Button
                  onClick={() => handleEdit(level)}
                  variant="ghost"
                  size="sm"
                  className="action-btn"
                >
                  <Edit2 className="w-4 h-4" />
                </Button>
                <Button
                  onClick={() => handleDelete(level._id)}
                  variant="ghost"
                  size="sm"
                  className="action-btn text-red-500 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <div className={`level-status ${level.isActive ? 'active' : 'inactive'}`}>
                {level.isActive ? 'Active' : 'Inactive'}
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
                {editingLevel ? 'Edit Level' : 'Add New Level'}
              </h2>
              <button onClick={() => setShowModal(false)} className="modal-close">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Level Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="form-input"
                  placeholder="e.g., Beginner, Intermediate, Advanced"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="form-input"
                  placeholder="Level description (optional)"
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
                  {editingLevel ? 'Update Level' : 'Create Level'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
