import { useEffect, useState } from "react";
import { Plus, Edit, Trash2, Eye, Search, CheckCircle, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import * as instructionAPI from "@/api/instruction.api";
import "./Instructions.css";

export default function Instructions() {
  const [instructions, setInstructions] = useState([]);
  const [filteredInstructions, setFilteredInstructions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedInstruction, setSelectedInstruction] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    isActive: true,
  });

  useEffect(() => {
    fetchInstructions();
  }, []);

  useEffect(() => {
    let filtered = [...instructions];
    if (searchTerm) {
      filtered = filtered.filter(instruction =>
        instruction.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        instruction.content?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    setFilteredInstructions(filtered);
  }, [instructions, searchTerm]);

  const fetchInstructions = async () => {
    try {
      setLoading(true);
      const response = await instructionAPI.getAllInstructions();
      setInstructions(response || []);
    } catch (error) {
      console.error('Failed to fetch instructions:', error);
      alert('Failed to load instructions');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setSelectedInstruction(null);
    setFormData({
      title: '',
      content: '',
      isActive: true,
    });
    setShowCreateModal(true);
  };

  const handleEdit = (instruction) => {
    setSelectedInstruction(instruction);
    setFormData({
      title: instruction.title || '',
      content: instruction.content || '',
      isActive: instruction.isActive !== undefined ? instruction.isActive : true,
    });
    setShowEditModal(true);
  };

  const handleView = (instruction) => {
    setSelectedInstruction(instruction);
    setShowViewModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this instruction?')) return;
    try {
      await instructionAPI.deleteInstruction(id);
      alert('Instruction deleted!');
      fetchInstructions();
    } catch (error) {
      console.error('Failed to delete instruction:', error);
      alert('Failed to delete instruction');
    }
  };

  const handleSubmitCreate = async (e) => {
    e.preventDefault();
    
    console.log('=== INSTRUCTION CREATE DEBUG ===');
    console.log('Form Data:', formData);
    console.log('Title:', formData.title);
    console.log('Content:', formData.content);
    console.log('Content Length:', formData.content?.length || 0);
    
    try {
      const response = await instructionAPI.createInstruction(formData);
      console.log('Create Response:', response);
      alert('Instruction created successfully!');
      setShowCreateModal(false);
      fetchInstructions();
    } catch (error) {
      console.error('Failed to create instruction:', error);
      alert('Failed to create instruction');
    }
  };

  const handleSubmitEdit = async (e) => {
    e.preventDefault();
    try {
      await instructionAPI.updateInstruction(selectedInstruction._id, formData);
      alert('Instruction updated!');
      setShowEditModal(false);
      fetchInstructions();
    } catch (error) {
      console.error('Failed to update instruction:', error);
      alert(error.response?.data?.message || 'Failed to update instruction');
    }
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
  };

  const toggleStatus = async (instruction) => {
    try {
      await instructionAPI.updateInstruction(instruction._id, {
        isActive: !instruction.isActive
      });
      alert(`Instruction ${!instruction.isActive ? 'activated' : 'deactivated'}!`);
      fetchInstructions();
    } catch (error) {
      console.error('Failed to toggle status:', error);
      alert('Failed to update status');
    }
  };

  if (loading) {
    return <div className="instructions-page"><div className="loading-state">Loading instructions...</div></div>;
  }

  return (
    <div className="instructions-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Instructions Management</h1>
          <p className="page-description">Create and manage reusable instructions for exams</p>
        </div>
        <Button onClick={handleAddNew} className="btn-primary">
          <Plus size={18} /> Create Instruction
        </Button>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <Card className="stat-card">
          <CardContent className="pt-6">
            <div className="stat-value">{instructions.length}</div>
            <div className="stat-label">Total Instructions</div>
          </CardContent>
        </Card>
        <Card className="stat-card">
          <CardContent className="pt-6">
            <div className="text-green-600 stat-value">
              {instructions.filter(i => i.isActive).length}
            </div>
            <div className="stat-label">Active</div>
          </CardContent>
        </Card>
        <Card className="stat-card">
          <CardContent className="pt-6">
            <div className="text-gray-600 stat-value">
              {instructions.filter(i => !i.isActive).length}
            </div>
            <div className="stat-label">Inactive</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="filters-container">
            <div className="relative flex-1 max-w-md">
              <Search size={18} className="text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <input
                type="text"
                placeholder="Search instructions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="pt-6">
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Created By</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInstructions.length === 0 ? (
                  <tr className="empty-row">
                    <td colSpan="5">No instructions found. Create your first instruction!</td>
                  </tr>
                ) : (
                  filteredInstructions.map(instruction => (
                    <tr key={instruction._id}>
                      <td>
                        <div className="instruction-title-cell">
                          <div className="font-semibold">{instruction.title}</div>
                          <div className="text-sm text-gray-500 mt-1">
                            {instruction.content?.substring(0, 100)}...
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge className={instruction.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                          {instruction.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td>
                        <div className="text-sm">
                          {instruction.createdBy?.name || 'Unknown'}
                        </div>
                      </td>
                      <td className="text-sm">
                        {new Date(instruction.createdAt).toLocaleDateString()}
                      </td>
                      <td>
                        <div className="action-buttons">
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            onClick={() => handleView(instruction)} 
                            title="View Details" 
                            className="flex items-center gap-1 text-blue-600 hover:text-blue-700"
                          >
                            <Eye size={14} />
                            <span className="text-xs">View</span>
                          </Button>

                          <Button 
                            size="sm" 
                            variant="ghost" 
                            onClick={() => handleEdit(instruction)} 
                            title="Edit" 
                            className="flex items-center gap-1 text-indigo-600 hover:text-indigo-700"
                          >
                            <Edit size={14} />
                            <span className="text-xs">Edit</span>
                          </Button>

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => toggleStatus(instruction)}
                            title={instruction.isActive ? 'Deactivate' : 'Activate'}
                            className={`flex items-center gap-1 ${
                              instruction.isActive ? 'text-yellow-600' : 'text-green-600'
                            }`}
                          >
                            {instruction.isActive ? (
                              <>
                                <XCircle size={14} />
                                <span className="text-xs">Deactivate</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle size={14} />
                                <span className="text-xs">Activate</span>
                              </>
                            )}
                          </Button>

                          <Button 
                            size="sm" 
                            variant="ghost" 
                            onClick={() => handleDelete(instruction._id)} 
                            title="Delete" 
                            className="flex items-center gap-1 text-red-600"
                          >
                            <Trash2 size={14} />
                            <span className="text-xs">Delete</span>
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

      {/* Create Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Instruction</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmitCreate} className="modal-body">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input 
                  type="text" 
                  name="title" 
                  value={formData.title} 
                  onChange={handleFormChange} 
                  className="form-input" 
                  required 
                  placeholder="Enter instruction title" 
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Content *</label>
                <textarea 
                  name="content" 
                  value={formData.content} 
                  onChange={handleFormChange} 
                  className="form-input" 
                  rows="10" 
                  required 
                  placeholder="Enter detailed instruction content (HTML/Markdown supported)"
                />
                <p className="form-help">
                  💡 You can use HTML tags for formatting. This content will be displayed to students.
                </p>
              </div>

              <div className="form-group">
                <label className="checkbox-label">
                  <input 
                    type="checkbox" 
                    name="isActive" 
                    checked={formData.isActive} 
                    onChange={handleFormChange} 
                  />
                  <span>Active (Make this instruction available)</span>
                </label>
              </div>

              <div className="modal-footer">
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                <Button type="submit" className="btn-primary">Create Instruction</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Instruction</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmitEdit} className="modal-body">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input 
                  type="text" 
                  name="title" 
                  value={formData.title} 
                  onChange={handleFormChange} 
                  className="form-input" 
                  required 
                  placeholder="Enter instruction title" 
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Content *</label>
                <textarea 
                  name="content" 
                  value={formData.content} 
                  onChange={handleFormChange} 
                  className="form-input" 
                  rows="10" 
                  required 
                  placeholder="Enter detailed instruction content (HTML/Markdown supported)"
                />
                <p className="form-help">
                  💡 You can use HTML tags for formatting. This content will be displayed to students.
                </p>
              </div>

              <div className="form-group">
                <label className="checkbox-label">
                  <input 
                    type="checkbox" 
                    name="isActive" 
                    checked={formData.isActive} 
                    onChange={handleFormChange} 
                  />
                  <span>Active (Make this instruction available)</span>
                </label>
              </div>

              <div className="modal-footer">
                <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>Cancel</Button>
                <Button type="submit" className="btn-primary">Update Instruction</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && selectedInstruction && (
        <div className="modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Instruction Details</h2>
              <button onClick={() => setShowViewModal(false)} className="modal-close">×</button>
            </div>
            <div className="modal-body">
              <div className="instruction-details">
                <div className="detail-header">
                  <h3>{selectedInstruction.title}</h3>
                  <Badge className={selectedInstruction.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                    {selectedInstruction.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                
                <div className="detail-meta">
                  <p><strong>Created By:</strong> {selectedInstruction.createdBy?.name || 'Unknown'}</p>
                  <p><strong>Created:</strong> {new Date(selectedInstruction.createdAt).toLocaleDateString()}</p>
                  <p><strong>Last Updated:</strong> {new Date(selectedInstruction.updatedAt).toLocaleDateString()}</p>
                </div>

                <div className="detail-content">
                  <h4>Content:</h4>
                  <div 
                    className="content-display"
                    dangerouslySetInnerHTML={{ __html: selectedInstruction.content }}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <Button variant="outline" onClick={() => setShowViewModal(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
