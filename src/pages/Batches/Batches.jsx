import { useState, useEffect } from 'react';
import { Plus, Users, Edit2, Trash2, Search, RefreshCw, Calendar } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import * as batchAPI from '@/api/batch.api';
import './Batches.css';

export default function Batches() {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    startDate: '',
    endDate: '',
    isActive: true,
  });

  useEffect(() => {
    fetchBatches();
  }, []);

  const fetchBatches = async () => {
    try {
      setLoading(true);
      const data = await batchAPI.getAllBatches();
      setBatches(data);
    } catch (error) {
      console.error('Failed to fetch batches:', error);
      alert('Failed to load batches. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const dataToSend = {
        ...formData,
        startDate: formData.startDate ? new Date(formData.startDate).toISOString() : undefined,
        endDate: formData.endDate ? new Date(formData.endDate).toISOString() : undefined,
      };

      if (editingBatch) {
        await batchAPI.updateBatch(editingBatch._id, dataToSend);
        alert('Batch updated successfully!');
      } else {
        await batchAPI.createBatch(dataToSend);
        alert('Batch created successfully!');
      }
      setShowModal(false);
      resetForm();
      fetchBatches();
    } catch (error) {
      console.error('Failed to save batch:', error);
      alert(error.response?.data?.message || 'Failed to save batch');
    }
  };

  const handleDelete = async (batchId) => {
    if (!confirm('Are you sure you want to delete this batch?')) return;
    try {
      await batchAPI.deleteBatch(batchId);
      alert('Batch deleted successfully!');
      fetchBatches();
    } catch (error) {
      console.error('Failed to delete batch:', error);
      alert('Failed to delete batch');
    }
  };

  const handleEdit = (batch) => {
    setEditingBatch(batch);
    setFormData({
      name: batch.name,
      startDate: batch.startDate ? new Date(batch.startDate).toISOString().slice(0, 10) : '',
      endDate: batch.endDate ? new Date(batch.endDate).toISOString().slice(0, 10) : '',
      isActive: batch.isActive,
    });
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingBatch(null);
    resetForm();
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      startDate: '',
      endDate: '',
      isActive: true,
    });
    setEditingBatch(null);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const filteredBatches = batches.filter((batch) =>
    batch.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="batches-page">
        <div className="loading-state">Loading batches...</div>
      </div>
    );
  }

  return (
    <div className="batches-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Batches Management</h1>
          <p className="page-description">
            Manage student batches ({filteredBatches.length} total)
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchBatches} variant="outline">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          <Button onClick={handleAddNew} className="btn-primary">
            <Plus className="w-4 h-4" />
            Add Batch
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="search-section">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
          <input
            type="text"
            placeholder="Search batches..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
          />
        </div>
      </div>

      {/* Batches Grid */}
      <div className="batches-grid">
        {filteredBatches.length === 0 ? (
          <div className="empty-state">
            <Users className="w-12 h-12 text-gray-300" />
            <p className="text-gray-500">
              {searchTerm ? 'No batches found matching your search' : 'No batches available. Click "Add Batch" to create one.'}
            </p>
          </div>
        ) : (
          filteredBatches.map((batch) => (
            <Card key={batch._id} className="batch-card">
              <div className="batch-header">
                <div className="batch-icon-wrapper">
                  <Users className="w-6 h-6" />
                </div>
                <div className="batch-info">
                  <h3 className="batch-name">{batch.name}</h3>
                  <div className="batch-dates">
                    <div className="date-item">
                      <Calendar className="w-3 h-3" />
                      <span className="text-xs">Start: {formatDate(batch.startDate)}</span>
                    </div>
                    <div className="date-item">
                      <Calendar className="w-3 h-3" />
                      <span className="text-xs">End: {formatDate(batch.endDate)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="batch-actions">
                <Button
                  onClick={() => handleEdit(batch)}
                  variant="ghost"
                  size="sm"
                  className="action-btn"
                >
                  <Edit2 className="w-4 h-4" />
                </Button>
                <Button
                  onClick={() => handleDelete(batch._id)}
                  variant="ghost"
                  size="sm"
                  className="action-btn text-red-500 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <div className={`batch-status ${batch.isActive ? 'active' : 'inactive'}`}>
                {batch.isActive ? 'Active' : 'Inactive'}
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
                {editingBatch ? 'Edit Batch' : 'Add New Batch'}
              </h2>
              <button onClick={() => setShowModal(false)} className="modal-close">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Batch Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="form-input"
                  placeholder="e.g., Foundation 2025, Advanced Batch 2026"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">End Date</label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  className="form-input"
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
                  {editingBatch ? 'Update Batch' : 'Create Batch'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
