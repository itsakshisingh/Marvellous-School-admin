import { useState, useEffect } from 'react';
import {
  Megaphone, Plus, Calendar, Clock, Video, FileText, CheckCircle2,
  Archive, Trash2, Edit3, Eye, Search, Filter, Info, Users, X,
  ExternalLink, Paperclip, ChevronRight, Upload, AlertCircle, Share2, Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import announcementAPI from '@/api/announcement.api';
import { usersAPI } from '@/api/users.api';
import './Announcements.css';

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'published', 'scheduled', 'draft', 'archived'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [editingId, setEditingId] = useState(null);

  // System users for inactive filtering
  const [systemUsers, setSystemUsers] = useState([]);
  const [userSearchTerm, setUserSearchTerm] = useState('');

  // Form State matching client requirements
  const initialForm = {
    title: '',
    category: 'Examination',
    description: '',
    audience: ['Students', 'Parents'],
    targetStatus: 'all', // 'all', 'active', 'inactive'
    selectedUsers: [],
    videoLink: '',
    attachments: [],
    startDate: '',
    expiryDate: '',
    deliveryType: 'instant', // 'instant', 'scheduled'
    scheduledAt: '',
    status: 'published',
  };

  const [formData, setFormData] = useState(initialForm);

  const categories = announcementAPI.getCategories();
  const audienceList = announcementAPI.getAudiences();

  useEffect(() => {
    fetchAnnouncements();
    fetchUsers();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const data = await announcementAPI.getAllAnnouncements();
      setAnnouncements(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const data = await usersAPI.getAllUsers();
      if (Array.isArray(data)) setSystemUsers(data);
      else if (data?.users) setSystemUsers(data.users);
    } catch (e) {
      console.warn(e);
    }
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData(initialForm);
    setShowCreateModal(true);
  };

  // Shift-Key Multi-Select Handler (Intercepts Shift key to add/toggle without browser's range selecting items in between)
  const handleAudienceItemClick = (val, e) => {
    const isShift = e.shiftKey || e.ctrlKey || e.metaKey;

    setFormData((prev) => {
      const current = Array.isArray(prev.audience) ? prev.audience : [prev.audience];
      const isSelected = current.includes(val);

      if (isShift) {
        // Multi-select with Shift/Ctrl key: toggles single item directly without range selection
        let updated;
        if (isSelected) {
          updated = current.filter((item) => item !== val);
        } else {
          updated = [...current, val];
        }
        return {
          ...prev,
          audience: updated.length ? updated : [val],
        };
      } else {
        // Direct click without shift:
        if (isSelected && current.length > 1) {
          const updated = current.filter((item) => item !== val);
          return { ...prev, audience: updated };
        }
        return { ...prev, audience: [val] };
      }
    });
  };

  const handleEdit = (ann) => {
    setEditingId(ann._id);
    setFormData({
      title: ann.title || '',
      category: ann.category || 'Examination',
      description: ann.description || '',
      audience: Array.isArray(ann.audience) ? ann.audience : [ann.audience || 'Students'],
      targetStatus: ann.targetStatus || 'all',
      selectedUsers: ann.selectedUsers || [],
      videoLink: ann.videoLink || '',
      attachments: ann.attachments || [],
      startDate: ann.startDate || '',
      expiryDate: ann.expiryDate || '',
      deliveryType: ann.deliveryType || 'instant',
      scheduledAt: ann.scheduledAt || '',
      status: ann.status || 'published',
    });
    setShowCreateModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this announcement?')) return;
    await announcementAPI.deleteAnnouncement(id);
    fetchAnnouncements();
  };

  const handleToggleArchive = async (id, isCurrentlyArchived) => {
    try {
      await announcementAPI.toggleArchive(id, !isCurrentlyArchived);
      alert(`Announcement ${isCurrentlyArchived ? 'restored to published' : 'moved to archive'} successfully!`);
      await fetchAnnouncements();
    } catch (e) {
      console.error('Error toggling archive:', e);
      alert('Failed to update archive status: ' + (e.response?.data?.message || e.message));
    }
  };

  const handleOpenPreview = (ann) => {
    setPreviewData(ann);
    setShowPreviewModal(true);
  };

  const handleSubmit = async (submitStatus = 'published') => {
    if (!formData.title.trim()) {
      alert('Please enter an announcement title');
      return;
    }

    const payload = {
      ...formData,
      status: formData.deliveryType === 'scheduled' ? 'scheduled' : submitStatus,
    };

    if (editingId) {
      await announcementAPI.updateAnnouncement(editingId, payload);
      alert('Announcement updated successfully!');
    } else {
      await announcementAPI.createAnnouncement(payload);
      alert('Announcement ' + (submitStatus === 'draft' ? 'saved as draft!' : 'published successfully!'));
    }

    setShowCreateModal(false);
    fetchAnnouncements();
  };

  // Rich text formatting helpers
  const applyFormat = (tag) => {
    setFormData((prev) => ({
      ...prev,
      description: prev.description + `<${tag}>Formatted text</${tag}> `,
    }));
  };

  // Helper for YouTube embed
  const getEmbedVideoUrl = (url) => {
    if (!url) return null;
    if (url.includes('youtube.com/watch?v=')) {
      return url.replace('watch?v=', 'embed/');
    }
    if (url.includes('youtu.be/')) {
      const id = url.split('youtu.be/')[1];
      return `https://www.youtube.com/embed/${id}`;
    }
    if (url.includes('vimeo.com/')) {
      const id = url.split('vimeo.com/')[1];
      return `https://player.vimeo.com/video/${id}`;
    }
    return null;
  };

  // Current user info for role scoping
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();
  const currentUserId = currentUser._id || currentUser.id;
  const currentUserRole = (currentUser.role || localStorage.getItem('userRole') || '').toLowerCase();

  // Role-scoped Announcements: Super Admin sees all; Admin sees only their own created announcements
  const roleScopedAnnouncements = announcements.filter((ann) => {
    if (currentUserRole === 'super_admin') return true;
    const creatorId = ann.createdBy?._id || ann.createdBy?.id || ann.createdBy;
    return creatorId && currentUserId && String(creatorId) === String(currentUserId);
  });

  // Filtered Announcements
  const filteredAnnouncements = roleScopedAnnouncements.filter((ann) => {
    const tabMatch =
      activeTab === 'all' ? ann.status !== 'archived' :
      activeTab === 'published' ? ann.status === 'published' :
      activeTab === 'scheduled' ? ann.status === 'scheduled' :
      activeTab === 'draft' ? ann.status === 'draft' :
      activeTab === 'archived' ? ann.status === 'archived' : true;

    const catMatch =
      selectedCategory === 'all' ? true : ann.category === selectedCategory;

    const searchMatch =
      !searchQuery.trim() ||
      ann.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ann.description && ann.description.toLowerCase().includes(searchQuery.toLowerCase()));

    return tabMatch && catMatch && searchMatch;
  });

  // Counts
  const counts = {
    all: roleScopedAnnouncements.filter((a) => a.status !== 'archived').length,
    published: roleScopedAnnouncements.filter((a) => a.status === 'published').length,
    scheduled: roleScopedAnnouncements.filter((a) => a.status === 'scheduled').length,
    draft: roleScopedAnnouncements.filter((a) => a.status === 'draft').length,
    archived: roleScopedAnnouncements.filter((a) => a.status === 'archived').length,
  };

  const getCategoryColor = (cat) => {
    switch (cat) {
      case 'Examination':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'PTM Schedule':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Academic':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Holidays':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Events':
        return 'bg-pink-100 text-pink-800 border-pink-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="announcements-page">
      {/* Header */}
      <div className="announcements-header">
        <div>
          <h1 className="announcements-title flex items-center gap-2">
            <Megaphone className="w-7 h-7 text-purple-600" /> Announcements
          </h1>
          <p className="announcements-subtitle">
            Share official information, circulars, academic notices, PTMs, exams, holidays & competition updates.
          </p>
        </div>
        <Button
          onClick={handleOpenCreate}
          style={{ backgroundColor: '#8b5cf6', color: 'white', padding: '10px 18px' }}
          className="flex items-center gap-2 shadow-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Create Announcement
        </Button>
      </div>

      {/* Tabs */}
      <div className="announcement-tabs">
        <Button
          size="sm"
          variant={activeTab === 'all' ? 'default' : 'outline'}
          onClick={() => setActiveTab('all')}
        >
          All Announcements ({counts.all})
        </Button>
        <Button
          size="sm"
          variant={activeTab === 'published' ? 'default' : 'outline'}
          onClick={() => setActiveTab('published')}
        >
          Published ({counts.published})
        </Button>
        <Button
          size="sm"
          variant={activeTab === 'scheduled' ? 'default' : 'outline'}
          onClick={() => setActiveTab('scheduled')}
        >
          Scheduled ({counts.scheduled})
        </Button>
        <Button
          size="sm"
          variant={activeTab === 'draft' ? 'default' : 'outline'}
          onClick={() => setActiveTab('draft')}
        >
          Drafts ({counts.draft})
        </Button>
        <Button
          size="sm"
          variant={activeTab === 'archived' ? 'default' : 'outline'}
          onClick={() => setActiveTab('archived')}
        >
          Archived ({counts.archived})
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 p-3 bg-white border border-slate-200 rounded-lg">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <span className="text-xs font-semibold text-gray-600">Category:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs border rounded p-1.5 bg-slate-50 font-medium"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="relative min-w-[280px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
          <Input
            placeholder="Search announcements..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>
      </div>

      {/* Announcements Grid */}
      {loading ? (
        <div className="flex justify-center items-center py-20 text-gray-400">Loading announcements...</div>
      ) : filteredAnnouncements.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-slate-200 rounded-xl bg-white">
          <Megaphone className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-700">No Announcements Found</h3>
          <p className="text-xs text-slate-500 mt-1">There are no announcements in this view currently.</p>
          <Button
            size="sm"
            onClick={handleOpenCreate}
            className="mt-4 bg-purple-600 hover:bg-purple-700 text-white text-xs"
          >
            Create New Announcement
          </Button>
        </div>
      ) : (
        <div className="announcements-grid">
          {filteredAnnouncements.map((ann) => {
            const isArchived = ann.status === 'archived';
            return (
              <div key={ann._id} className="announcement-card">
                <div>
                  <div className="announcement-card-header">
                    <Badge className={getCategoryColor(ann.category)}>{ann.category}</Badge>
                    <Badge
                      variant="outline"
                      className={`text-xs capitalize ${
                        ann.status === 'published' ? 'text-emerald-700 bg-emerald-50 border-emerald-200' :
                        ann.status === 'scheduled' ? 'text-blue-700 bg-blue-50 border-blue-200' :
                        ann.status === 'draft' ? 'text-amber-700 bg-amber-50 border-amber-200' :
                        ann.status === 'archived' ? 'text-slate-700 bg-slate-100 border-slate-300' :
                        'text-slate-600 bg-slate-100'
                      }`}
                    >
                      {ann.status}
                    </Badge>
                  </div>

                  <h3 className="announcement-card-title">{ann.title}</h3>

                  <div
                    className="announcement-card-desc"
                    dangerouslySetInnerHTML={{
                      __html: ann.description?.replace(/<[^>]*>?/gm, ' ').slice(0, 180) + '...',
                    }}
                  />

                  {/* Audience Meta */}
                  <div className="announcement-card-meta">
                    <span className="text-xs text-gray-500 font-medium">Audience:</span>
                    {ann.audience?.map((aud) => (
                      <span key={aud} className="audience-chip">
                        {aud}
                      </span>
                    ))}
                  </div>

                  {/* Video / File indicators */}
                  <div className="flex items-center gap-3 text-xs text-slate-500 mb-3">
                    {ann.videoLink && (
                      <span className="flex items-center gap-1 text-purple-700 font-medium">
                        <Video className="w-3.5 h-3.5" /> Video attached
                      </span>
                    )}
                    {ann.attachments?.length > 0 && (
                      <span className="flex items-center gap-1 text-slate-600 font-medium">
                        <Paperclip className="w-3.5 h-3.5" /> {ann.attachments.length} file(s)
                      </span>
                    )}
                  </div>

                  {/* Dates */}
                  {ann.startDate && (
                    <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-2">
                      <Calendar className="w-3.5 h-3.5" />
                      Starts: {new Date(ann.startDate).toLocaleDateString()}
                      {ann.expiryDate && ` — Expires: ${new Date(ann.expiryDate).toLocaleDateString()}`}
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="announcement-card-footer">
                  <span className="text-xs text-slate-400">
                    {new Date(ann.createdAt).toLocaleDateString()}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleOpenPreview(ann)}
                      title="Preview Announcement"
                      className="text-xs h-7 px-2 text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" /> Preview
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleEdit(ann)}
                      title="Edit"
                      className="text-xs h-7 px-2 text-slate-600"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleToggleArchive(ann._id, isArchived)}
                      title={isArchived ? 'Restore / Unarchive Announcement' : 'Move Announcement to Archive'}
                      className={`text-xs h-7 px-2 ${isArchived ? 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50' : 'text-amber-600 hover:text-amber-700 hover:bg-amber-50'}`}
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(ann._id)}
                      title="Delete"
                      className="text-xs h-7 px-2 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =========================================================
          CREATE / EDIT ANNOUNCEMENT MODAL
      ========================================================= */}
      {showCreateModal && (
        <div className="announcement-modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="announcement-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="announcement-modal-header">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-purple-600" />
                {editingId ? 'Edit Announcement' : 'Create New Announcement'}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setShowCreateModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="announcement-modal-body space-y-4">
              {/* Important Note Banner (Client Requirement) */}
              <div className="announcement-note-banner">
                <h4>
                  <Info className="w-4 h-4" /> Important Note:
                </h4>
                <p>
                  <strong>Purpose:</strong> Share official information, circulars, academic, competition, exams, holidays, updates and important notices.
                </p>
              </div>

              {/* 1. Select Recipients/Audience */}
              <div className="p-3 border rounded-lg bg-slate-50 space-y-2">
                <label className="text-xs font-bold text-purple-900 uppercase block">
                  1. Select Recipients / Audience *
                </label>

                {/* Multi-select Box with Shift Key (No native range select) */}
                <div
                  tabIndex={0}
                  className="announcement-audience-box"
                  role="listbox"
                  aria-multiselectable="true"
                >
                  {audienceList.map((aud) => {
                    const isSelected = Array.isArray(formData.audience)
                      ? formData.audience.includes(aud)
                      : formData.audience === aud;

                    return (
                      <div
                        key={aud}
                        role="option"
                        aria-selected={isSelected}
                        onClick={(e) => handleAudienceItemClick(aud, e)}
                        className={`announcement-audience-item ${isSelected ? 'selected' : ''}`}
                      >
                        <span className="flex-1 font-medium">{aud}</span>
                        {isSelected && (
                          <Check className="w-4 h-4 text-white flex-shrink-0 ml-2" />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <p className="text-xs text-purple-700 font-semibold flex items-center gap-1">
                    <Info className="w-3.5 h-3.5 text-purple-600" />
                    Note: Please use shift key to choose multiple dropdown options.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData((p) => ({ ...p, audience: [...audienceList] }))}
                      className="text-xs text-purple-600 hover:text-purple-800 underline font-medium cursor-pointer"
                    >
                      Select All
                    </button>
                    <span className="text-gray-300">|</span>
                    <button
                      type="button"
                      onClick={() => setFormData((p) => ({ ...p, audience: ['Students'] }))}
                      className="text-xs text-gray-500 hover:text-gray-700 underline font-medium cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                {/* Active or Inactive Flow */}
                <div className="pt-2 border-t border-slate-200 mt-2">
                  <label className="text-xs font-semibold text-gray-700">Target User Status:</label>
                  <div className="grid grid-cols-3 gap-2 mt-1">
                    {['all', 'active', 'inactive'].map((st) => (
                      <label
                        key={st}
                        className={`radio-card text-xs cursor-pointer ${
                          formData.targetStatus === st ? 'active' : ''
                        }`}
                      >
                        <input
                          type="radio"
                          name="annTargetStatus"
                          value={st}
                          checked={formData.targetStatus === st}
                          onChange={() => setFormData((p) => ({ ...p, targetStatus: st }))}
                          className="hidden"
                        />
                        <span className="capitalize">{st === 'all' ? 'All Users' : `${st} Only`}</span>
                      </label>
                    ))}
                  </div>

                  {formData.targetStatus === 'inactive' && (
                    <div className="mt-2 text-xs">
                      <Input
                        placeholder="Search inactive users by name/email/ID..."
                        value={userSearchTerm}
                        onChange={(e) => setUserSearchTerm(e.target.value)}
                        className="text-xs h-8 mb-2"
                      />
                      <div className="user-selection-box">
                        {systemUsers
                          .filter((u) => u.isActive === false || u.status === 'inactive')
                          .slice(0, 10)
                          .map((u) => (
                            <div
                              key={u._id}
                              onClick={() => {
                                const exists = formData.selectedUsers.includes(u._id);
                                setFormData((p) => ({
                                  ...p,
                                  selectedUsers: exists
                                    ? p.selectedUsers.filter((id) => id !== u._id)
                                    : [...p.selectedUsers, u._id],
                                }));
                              }}
                              className="user-selection-item text-xs"
                            >
                              <span>{formData.selectedUsers.includes(u._id) ? '☑' : '☐'}</span>
                              <span className="font-medium text-gray-800">{u.name || 'User'}</span>
                              <span className="text-gray-500">({u.email || u.role})</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Announcement Title */}
              <div>
                <label className="text-xs font-bold text-gray-800 uppercase block mb-1">
                  2. Announcement Title *
                </label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Enter official circular or notice title..."
                  className="text-sm"
                  required
                />
              </div>

              {/* 3. Announcement Category */}
              <div>
                <label className="text-xs font-bold text-gray-800 uppercase block mb-1">
                  3. Announcement Category *
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
                  className="w-full text-sm border rounded p-2 bg-white"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. Description with Rich Text Editor toolbar */}
              <div>
                <label className="text-xs font-bold text-gray-800 uppercase block mb-1">
                  4. Description (Rich Text Editor) *
                </label>
                <div className="rich-toolbar">
                  <button type="button" className="rich-btn" onClick={() => applyFormat('strong')}>
                    B
                  </button>
                  <button type="button" className="rich-btn" onClick={() => applyFormat('em')}>
                    I
                  </button>
                  <button type="button" className="rich-btn" onClick={() => applyFormat('u')}>
                    U
                  </button>
                  <button type="button" className="rich-btn" onClick={() => applyFormat('h4')}>
                    H4
                  </button>
                  <button type="button" className="rich-btn" onClick={() => applyFormat('li')}>
                    Bullet List
                  </button>
                  <button type="button" className="rich-btn" onClick={() => applyFormat('p')}>
                    Paragraph
                  </button>
                </div>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Compose official circular content. HTML tags allowed..."
                  className="rich-textarea"
                  rows={4}
                />
              </div>

              {/* 5. Attach Files or Video Link */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 border rounded-lg bg-slate-50">
                <div>
                  <label className="text-xs font-bold text-gray-800 block mb-1">
                    Attach Video Link (YouTube / Vimeo)
                  </label>
                  <Input
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={formData.videoLink}
                    onChange={(e) => setFormData((p) => ({ ...p, videoLink: e.target.value }))}
                    className="text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-800 block mb-1">
                    Attach Files (PDF, Images, Docs)
                  </label>
                  <Input
                    type="file"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files).map((f) => ({
                        name: f.name,
                        size: (f.size / 1024).toFixed(1) + ' KB',
                        type: f.type,
                      }));
                      setFormData((p) => ({ ...p, attachments: [...p.attachments, ...files] }));
                    }}
                    className="text-xs bg-white"
                  />
                  {formData.attachments?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {formData.attachments.map((att, i) => (
                        <span key={i} className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded flex items-center gap-1">
                          {att.name}
                          <X
                            className="w-3 h-3 cursor-pointer"
                            onClick={() =>
                              setFormData((p) => ({
                                ...p,
                                attachments: p.attachments.filter((_, idx) => idx !== i),
                              }))
                            }
                          />
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 6. Display Start Date & Time / Expiry Date & Time */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-800 block mb-1">
                    Display Start Date & Time
                  </label>
                  <Input
                    type="datetime-local"
                    value={formData.startDate}
                    onChange={(e) => setFormData((p) => ({ ...p, startDate: e.target.value }))}
                    className="text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-800 block mb-1">
                    Expiry Date & Time
                  </label>
                  <Input
                    type="datetime-local"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData((p) => ({ ...p, expiryDate: e.target.value }))}
                    className="text-xs"
                  />
                </div>
              </div>

              {/* 7. Delivery Type (Instant vs Scheduled) */}
              <div className="border-t pt-3">
                <label className="text-xs font-bold text-gray-800 block mb-1">
                  Delivery Type: Instant / Scheduled *
                </label>
                <div className="radio-group-cards">
                  <label className={`radio-card text-xs ${formData.deliveryType === 'instant' ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="annDelivery"
                      value="instant"
                      checked={formData.deliveryType === 'instant'}
                      onChange={() => setFormData((p) => ({ ...p, deliveryType: 'instant' }))}
                      className="hidden"
                    />
                    <span>Instant (Send Immediately)</span>
                  </label>

                  <label className={`radio-card text-xs ${formData.deliveryType === 'scheduled' ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="annDelivery"
                      value="scheduled"
                      checked={formData.deliveryType === 'scheduled'}
                      onChange={() => setFormData((p) => ({ ...p, deliveryType: 'scheduled' }))}
                      className="hidden"
                    />
                    <span>Scheduled (Choose Date & Time)</span>
                  </label>
                </div>

                {formData.deliveryType === 'scheduled' && (
                  <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded">
                    <label className="text-xs text-amber-800 font-semibold block mb-1">
                      Pick Future Schedule Date & Time *
                    </label>
                    <Input
                      type="datetime-local"
                      value={formData.scheduledAt}
                      onChange={(e) => setFormData((p) => ({ ...p, scheduledAt: e.target.value }))}
                      className="text-xs bg-white"
                      required
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="announcement-modal-footer">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleSubmit('draft')}
                className="text-xs text-amber-700 border-amber-300 hover:bg-amber-50"
              >
                Save as Draft
              </Button>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenPreview(formData)}
                  className="text-xs"
                >
                  <Eye className="w-3.5 h-3.5 mr-1" /> Preview
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleSubmit(formData.deliveryType === 'scheduled' ? 'scheduled' : 'published')}
                  style={{ backgroundColor: '#8b5cf6', color: 'white' }}
                  className="text-xs font-semibold"
                >
                  {formData.deliveryType === 'scheduled' ? 'Schedule Announcement' : 'Publish Announcement'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          PREVIEW ANNOUNCEMENT MODAL (Client Requirement)
      ========================================================= */}
      {showPreviewModal && previewData && (
        <div className="announcement-modal-overlay" onClick={() => setShowPreviewModal(false)}>
          <div className="announcement-modal-content max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="announcement-modal-header bg-purple-50">
              <div>
                <span className="text-xs font-bold text-purple-700 uppercase tracking-wide">
                  Circular Preview
                </span>
                <h2 className="text-lg font-bold text-gray-900 mt-1">{previewData.title || 'Untitled'}</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowPreviewModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="announcement-modal-body space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={getCategoryColor(previewData.category)}>{previewData.category}</Badge>
                {previewData.audience?.map((a) => (
                  <span key={a} className="audience-chip">
                    {a}
                  </span>
                ))}
              </div>

              {/* Start & Expiry dates */}
              {(previewData.startDate || previewData.expiryDate) && (
                <div className="text-xs text-slate-500 bg-slate-50 p-2 rounded flex items-center justify-between">
                  <span>Display: {previewData.startDate ? new Date(previewData.startDate).toLocaleString() : 'Immediate'}</span>
                  {previewData.expiryDate && <span>Expires: {new Date(previewData.expiryDate).toLocaleString()}</span>}
                </div>
              )}

              {/* Rendered HTML content */}
              <div
                className="p-4 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 leading-relaxed space-y-2"
                dangerouslySetInnerHTML={{
                  __html: previewData.description || '<p class="text-gray-400">No content provided.</p>',
                }}
              />

              {/* Video Player Embed */}
              {previewData.videoLink && (
                <div>
                  <h5 className="text-xs font-bold text-slate-700 uppercase mb-1">Attached Video:</h5>
                  {getEmbedVideoUrl(previewData.videoLink) ? (
                    <div className="preview-video-container">
                      <iframe
                        src={getEmbedVideoUrl(previewData.videoLink)}
                        title="Announcement Video"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <a
                      href={previewData.videoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-purple-600 underline flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Watch on external link
                    </a>
                  )}
                </div>
              )}

              {/* Attachments */}
              {previewData.attachments?.length > 0 && (
                <div>
                  <h5 className="text-xs font-bold text-slate-700 uppercase mb-2">Attached Documents:</h5>
                  <div className="grid grid-cols-2 gap-2">
                    {previewData.attachments.map((att, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 p-2 border rounded bg-slate-50 text-xs text-slate-700"
                      >
                        <FileText className="w-4 h-4 text-purple-600" />
                        <span className="font-medium truncate">{att.name}</span>
                        <span className="text-gray-400 ml-auto">{att.size}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="announcement-modal-footer">
              <span className="text-xs text-gray-500">Official Circular Preview</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowPreviewModal(false)}
              >
                Close Preview
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

