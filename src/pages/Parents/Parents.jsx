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
    countryCode: '+91',
    whatsappNumber: '',
    whatsappCountryCode: '+91',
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

  // Helper function to format WhatsApp number correctly
  const formatWhatsAppNumber = (whatsappNumber) => {
    if (!whatsappNumber) return null;
    
    let digits = whatsappNumber.replace(/\D/g, '');
    
    if (digits.length > 12) {
      const phoneNumber = digits.slice(-10);
      digits = '91' + phoneNumber;
    }
    else if (digits.startsWith('91') && digits.length === 12) {
      digits = digits;
    }
    else if (digits.length === 10) {
      digits = '91' + digits;
    }
    else if (digits.startsWith('91') && digits.length < 12) {
      return null;
    }
    
    return digits;
  };

  const handleAddParent = () => {
    setModalMode('create');
    setSelectedParent(null);
    setFormData({ name: '', email: '', phone: '', countryCode: '+91', whatsappNumber: '', whatsappCountryCode: '+91', password: '', address: '', photo: null });
    setShowModal(true);
  };

  const handleEditParent = (parent) => {
    setModalMode('edit');
    setSelectedParent(parent);
    
    // Extract country code from phone if it exists
    let phoneNumber = parent.phone || '';
    let countryCode = '+91';
    
    if (phoneNumber.startsWith('+')) {
      const match = phoneNumber.match(/^(\+\d{1,4})/);
      if (match) {
        countryCode = match[1];
        phoneNumber = phoneNumber.substring(countryCode.length);
      }
    }
    
    // Extract country code from whatsapp if it exists
    let whatsappNum = parent.whatsappNumber || '';
    let whatsappCode = '+91';
    
    if (whatsappNum.startsWith('+')) {
      const match = whatsappNum.match(/^(\+\d{1,4})/);
      if (match) {
        whatsappCode = match[1];
        whatsappNum = whatsappNum.substring(whatsappCode.length);
      }
    }
    
    setFormData({
      name: parent.name || '',
      email: parent.email || '',
      phone: phoneNumber,
      countryCode: countryCode,
      whatsappNumber: whatsappNum,
      whatsappCountryCode: whatsappCode,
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
      // Combine country code with phone number
      const fullPhone = formData.phone ? `${formData.countryCode}${formData.phone}` : '';
      const fullWhatsapp = formData.whatsappNumber ? `${formData.whatsappCountryCode}${formData.whatsappNumber}` : '';
      
      const dataToSubmit = { 
        ...formData, 
        phone: fullPhone,
        whatsappNumber: fullWhatsapp || undefined
      };
      delete dataToSubmit.countryCode;
      delete dataToSubmit.whatsappCountryCode;
      
      if (modalMode === 'create') {
        await parentsAPI.createParent(dataToSubmit);
      } else if (modalMode === 'edit') {
        // If photo is being updated, send as FormData
        if (dataToSubmit.photo) {
          const formDataToSend = new FormData();
          formDataToSend.append('name', dataToSubmit.name);
          formDataToSend.append('email', dataToSubmit.email);
          formDataToSend.append('phone', dataToSubmit.phone);
          if (fullWhatsapp) {
            formDataToSend.append('whatsappNumber', fullWhatsapp);
          }
          if (dataToSubmit.password) {
            formDataToSend.append('password', dataToSubmit.password);
          }
          if (dataToSubmit.address) {
            formDataToSend.append('address', dataToSubmit.address);
          }
          formDataToSend.append('photo', dataToSubmit.photo);
          await parentsAPI.updateParent(selectedParent._id, formDataToSend);
        } else {
          // Send as JSON if no photo
          delete dataToSubmit.photo;
          if (!dataToSubmit.password) {
            delete dataToSubmit.password;
          }
          await parentsAPI.updateParent(selectedParent._id, dataToSubmit);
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
                  <th>WhatsApp</th>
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
                        {parent.whatsappNumber ? (
                          <a 
                            href={`https://api.whatsapp.com/send?phone=${formatWhatsAppNumber(parent.whatsappNumber)}`}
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
                              transition: 'opacity 0.2s',
                              fontSize: '0.875rem'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.7'}
                            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                            title={`Chat on WhatsApp: ${parent.whatsappNumber}`}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                            </svg>
                            {parent.whatsappNumber}
                          </a>
                        ) : (
                          <span className="text-sm text-gray-400">Not set</span>
                        )}
                      </td>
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
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <select
                        name="countryCode"
                        value={formData.countryCode}
                        onChange={handleInputChange}
                        style={{
                          width: '110px',
                          padding: '8px 12px',
                          border: '1px solid #d1d5db',
                          borderRadius: '6px',
                          fontSize: '14px',
                          backgroundColor: 'white',
                          cursor: 'pointer',
                          outline: 'none',
                        }}
                      >
                        <option value="+91">IN +91</option>
                        <option value="+1">US +1</option>
                        <option value="+44">GB +44</option>
                        <option value="+61">AU +61</option>
                        <option value="+81">JP +81</option>
                        <option value="+86">CN +86</option>
                        <option value="+33">FR +33</option>
                        <option value="+49">DE +49</option>
                        <option value="+7">RU +7</option>
                        <option value="+55">BR +55</option>
                        <option value="+27">ZA +27</option>
                        <option value="+971">AE +971</option>
                        <option value="+65">SG +65</option>
                        <option value="+60">MY +60</option>
                        <option value="+92">PK +92</option>
                        <option value="+880">BD +880</option>
                        <option value="+94">LK +94</option>
                        <option value="+977">NP +977</option>
                      </select>
                      <Input
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        required
                        placeholder="1234567890"
                        style={{ flex: 1 }}
                      />
                    </div>
                    <p className="mt-1 text-sm text-gray-500">Select country code and enter phone number</p>
                  </div>

                  {/* WhatsApp Number Field */}
                  <div className="form-group">
                    <label>WhatsApp Number (Optional)</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <select
                        name="whatsappCountryCode"
                        value={formData.whatsappCountryCode || '+91'}
                        onChange={handleInputChange}
                        style={{
                          width: '120px',
                          padding: '8px 12px',
                          border: '1px solid #e5e7eb',
                          borderRadius: '6px',
                          fontSize: '14px',
                          backgroundColor: 'white',
                          cursor: 'pointer',
                          outline: 'none',
                        }}
                      >
                        <option value="+91">IN +91</option>
                        <option value="+1">US +1</option>
                        <option value="+44">GB +44</option>
                        <option value="+61">AU +61</option>
                        <option value="+971">AE +971</option>
                        <option value="+65">SG +65</option>
                        <option value="+60">MY +60</option>
                        <option value="+92">PK +92</option>
                        <option value="+880">BD +880</option>
                        <option value="+94">LK +94</option>
                        <option value="+977">NP +977</option>
                      </select>
                      <Input
                        type="tel"
                        name="whatsappNumber"
                        value={formData.whatsappNumber || ''}
                        onChange={handleInputChange}
                        placeholder="Enter WhatsApp number"
                        style={{ flex: 1 }}
                      />
                    </div>
                    <p className="mt-1 text-sm text-gray-500">Leave blank if same as phone number</p>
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

