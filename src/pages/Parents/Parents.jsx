import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Eye, X, Users, Link as LinkIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { parentsAPI } from '@/api/parents.api';
import { usersAPI } from '@/api/users.api';
import { getPhotoUrl } from '@/lib/utils';
import LinkStudentModal from '@/components/modals/LinkStudentModal';
import './Parents.css';

export default function Parents() {
  const [parents, setParents] = useState([]);
  const [filteredParents, setFilteredParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedParent, setSelectedParent] = useState(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [parentToLink, setParentToLink] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    address: '',
    photo: null,
  });

  useEffect(() => {
    fetchParents();
  }, []);

  useEffect(() => {
    filterParents();
  }, [parents, searchTerm]);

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

    if (searchTerm) {
      filtered = filtered.filter(parent =>
        parent.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        parent.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        parent.phone?.includes(searchTerm)
      );
    }

    setFilteredParents(filtered);
  };

  const handleAddParent = () => {
    setModalMode('create');
    setSelectedParent(null);
    setFormData({ name: '', email: '', phone: '', password: '', address: '', photo: null });
    setShowModal(true);
  };

  const handleEditParent = (parent) => {
    setModalMode('edit');
    setSelectedParent(parent);
    setFormData({
      name: parent.name || '',
      email: parent.email || '',
      phone: parent.phone || '',
      password: '',
      address: parent.address || '',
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (modalMode === 'create') {
        await parentsAPI.createParent(formData);
      } else if (modalMode === 'edit') {
        // If photo is being updated, send as FormData
        if (formData.photo) {
          const formDataToSend = new FormData();
          formDataToSend.append('name', formData.name);
          formDataToSend.append('email', formData.email);
          formDataToSend.append('phone', formData.phone);
          if (formData.password) {
            formDataToSend.append('password', formData.password);
          }
          if (formData.address) {
            formDataToSend.append('address', formData.address);
          }
          formDataToSend.append('photo', formData.photo);
          await parentsAPI.updateParent(selectedParent._id, formDataToSend);
        } else {
          // Send as JSON if no photo
          const dataToSend = { ...formData };
          delete dataToSend.photo;
          if (!dataToSend.password) {
            delete dataToSend.password;
          }
          await parentsAPI.updateParent(selectedParent._id, dataToSend);
        }
      }

      setShowModal(false);
      fetchParents();
    } catch (error) {
      console.error('Error saving parent:', error);
      alert('Failed to save parent');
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
    if (!name || typeof name !== 'string') return 'P';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length === 0) return 'P';
    return parts.map(n => n[0]).join('').toUpperCase().slice(0, 2);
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

  return (
    <div className="parents-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Parents Management</h1>
          <p className="page-description">Manage parent accounts and their children</p>
        </div>
        <Button onClick={handleAddParent} className="btn-primary">
          <Plus className="w-4 h-4" />
          Add Parent
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="filters-section">
            <div className="search-box">
              <Search className="w-4 h-4 search-icon" />
              <Input
                type="text"
                placeholder="Search parents by name, email, or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Parent Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Children</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredParents.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-gray-500">
                      No parents found
                    </td>
                  </tr>
                ) : (
                  filteredParents.map((parent) => (
                    <tr key={parent._id}>
                      <td>
                        <div className="parent-info">
                          <div className="user-avatar" style={{ width: '40px', height: '40px', position: 'relative', overflow: 'hidden', marginRight: '12px', borderRadius: '50%', background: 'linear-gradient(135deg, #ec4899 0%, #f472b6 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '600', fontSize: '0.875rem' }}>
                            {parent.photo ? (
                              <img
                                src={getPhotoUrl(parent.photo)}
                                alt={parent.name}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                  position: 'absolute',
                                  top: 0,
                                  left: 0
                                }}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            ) : (
                              getInitials(parent.name)
                            )}
                          </div>
                          <span className="parent-name">{parent.name}</span>
                        </div>
                      </td>
                      <td className="parent-email">{parent.email}</td>
                      <td>{parent.phone}</td>
                      <td>
                        <div className="children-list">
                          {parent.children && parent.children.length > 0 ? (
                            parent.children.map((child, idx) => (
                              <span key={idx} className="child-badge">
                                <Users className="w-3 h-3" />
                                {child.name || 'Student'}
                              </span>
                            ))
                          ) : (
                            <span className="text-sm text-gray-400">No children linked</span>
                          )}
                        </div>
                      </td>
                      <td>
                        {parent.createdAt
                          ? new Date(parent.createdAt).toLocaleDateString()
                          : 'N/A'}
                      </td>
                      <td>
                        <div className="action-buttons">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleLinkStudent(parent)}
                            title="Link Student"
                          >
                            <LinkIcon className="w-4 h-4 text-blue-500" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewParent(parent)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditParent(parent)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteParent(parent._id)}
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
                {modalMode === 'create' && 'Add New Parent'}
                {modalMode === 'edit' && 'Edit Parent'}
                {modalMode === 'view' && 'Parent Details'}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setShowModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            {modalMode === 'view' ? (
              <div className="modal-body">
                {/* Parent Photo */}
                {selectedParent?.photo && (
                  <div className="form-group mb-4 text-center">
                    <img
                      src={getPhotoUrl(selectedParent.photo)}
                      alt={selectedParent.name}
                      className="w-32 h-32 rounded-full object-cover mx-auto border-4 border-pink-200"
                      onError={(e) => e.target.style.display = 'none'}
                    />
                  </div>
                )}
                <div className="form-group">
                  <label>Name</label>
                  <p className="font-medium">{selectedParent?.name}</p>
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <p className="font-medium">{selectedParent?.email}</p>
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <p className="font-medium">{selectedParent?.phone}</p>
                </div>
                {/* <div className="form-group">
                  <label>Address</label>
                  <p className="font-medium">{selectedParent?.billingAddress || selectedParent?.address || 'N/A'}</p>
                </div> */}
                <div className="form-group">
                  <label>Children Linked</label>
                  <div className="mt-2">
                    {selectedParent?.children && selectedParent.children.length > 0 ? (
                      <div className="space-y-2">
                        {selectedParent.children.map((child, idx) => (
                          <div key={idx} className="p-3 border rounded bg-gray-50">
                            <div className="font-medium text-sm">{child.name || typeof child === 'string' ? `Student ID: ${child}` : 'Unknown Student'}</div>
                            <div className="text-xs text-gray-600 mt-1">
                              {/* <div>Email: {child.email || 'N/A'}</div>
                              <div>ID: {child._id || child.id || child}</div> */}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-400">No children linked</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label>Name *</label>
                    <Input
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                      placeholder="Enter parent name"
                    />
                  </div>

                  <div className="form-group">
                    <label>Email *</label>
                    <Input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      placeholder="parent@example.com"
                    />
                  </div>

                  <div className="form-group">
                    <label>Phone *</label>
                    <Input
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      required
                      placeholder="+91 1234567890"
                    />
                  </div>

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
                    />
                  </div>

                  <div className="form-group">
                    <label>Address</label>
                    <Input
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      placeholder="Enter address"
                    />
                  </div>

                  <div className="form-group">
                    <label>Profile Photo</label>
                    <Input
                      type="file"
                      name="photo"
                      onChange={handleInputChange}
                      accept="image/*"
                    />
                    <p className="mt-1 text-sm text-gray-500">Upload profile photo (optional)</p>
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
                    {modalMode === 'create' ? 'Create Parent' : 'Update Parent'}
                  </Button>
                </div>
              </form>
            )}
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
