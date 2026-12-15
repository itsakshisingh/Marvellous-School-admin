import { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Play,
  Lock,
  RotateCcw,
  Edit3,
  Trash2,
  FileText,
  Video,
  Link as LinkIcon,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  FolderTree,
  GraduationCap,
  Sparkles,
  ExternalLink,
  X,
  UploadCloud,
  FileCheck,
  Layers,
  Tag,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { learningResourcesAPI } from '@/api/learningResource.api';
import { getAllCategories } from '@/api/category.api';
import { getAllSubCategories } from '@/api/subCategory.api';
import { getAllClasses } from '@/api/class.api';
import { getPhotoUrl } from '@/lib/utils';
import './LearningResources.css';

export default function LearningResources() {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    published: 0,
    totalDownloads: 0,
    totalViews: 0,
    filesAndLinks: 0,
    studyVideos: 0,
  });

  // Metadata Dropdowns
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [classes, setClasses] = useState([]);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterFlow, setFilterFlow] = useState('category'); // 'category' (Flow 1) or 'class' (Flow 2)
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState('all');
  const [selectedClass, setSelectedClass] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  // Pagination State (Backend-driven)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [serverPagination, setServerPagination] = useState({ total: 0, page: 1, limit: 10, pages: 1 });

  // Modals
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);

  // Form State (8 fields matching client document)
  const initialForm = {
    assignType: 'category', // 'category' or 'class'
    categories: '',
    subCategories: '',
    allowedClasses: '',
    contentType: 'file', // 'file' or 'link'
    linkPlatform: 'youtube', // 'youtube', 'vimeo', 'external'
    linkUrl: '',
    title: '',
    description: '',
    resourceType: 'study-material', // 'video', 'worksheet', 'model-test-paper', 'study-material'
    tags: '',
    status: 'published', // 'published', 'draft', 'unpublished'
    allowDownload: true,
    file: null,
  };

  const [formData, setFormData] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const isFirstSearchMount = useRef(true);

  // Load initial data
  useEffect(() => {
    loadStats();
    loadDropdowns();
    loadResources();
  }, []);

  // Debounced auto-search when typing in search bar (skips initial mount)
  useEffect(() => {
    if (isFirstSearchMount.current) {
      isFirstSearchMount.current = false;
      return;
    }
    const timer = setTimeout(() => {
      loadResources(
        searchTerm,
        selectedType,
        selectedStatus,
        selectedCategory,
        selectedSubCategory,
        selectedClass,
        filterFlow
      );
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const loadStats = async () => {
    try {
      const data = await learningResourcesAPI.getStats();
      if (data) setStats(data);
    } catch (e) {
      console.warn('Error loading stats:', e);
    }
  };

  const loadDropdowns = async () => {
    try {
      const [cats, subCats, cls] = await Promise.allSettled([
        getAllCategories(),
        getAllSubCategories(),
        getAllClasses(),
      ]);

      if (cats.status === 'fulfilled') {
        const cVal = cats.value;
        setCategories(Array.isArray(cVal) ? cVal : cVal?.categories || cVal?.data || []);
      }
      if (subCats.status === 'fulfilled') {
        const scVal = subCats.value;
        setSubCategories(Array.isArray(scVal) ? scVal : scVal?.subCategories || scVal?.data || []);
      }
      if (cls.status === 'fulfilled') {
        const clVal = cls.value;
        setClasses(Array.isArray(clVal) ? clVal : clVal?.classes || clVal?.data || []);
      }
    } catch (e) {
      console.warn('Error loading dropdowns:', e);
    }
  };

  const loadResources = async (
    search = searchTerm,
    type = selectedType,
    status = selectedStatus,
    cat = selectedCategory,
    subCat = selectedSubCategory,
    cls = selectedClass,
    flow = filterFlow,
    page = 1,
    limit = pageSize
  ) => {
    try {
      setLoading(true);
      const params = {
        page,
        limit,
      };

      if (search.trim()) params.search = search.trim();
      if (type !== 'all') params.resourceType = type;
      if (status !== 'all') params.status = status;

      if (flow === 'category') {
        if (cat !== 'all') params.categoryId = cat;
        if (subCat !== 'all') params.subCategoryId = subCat;
      } else {
        if (cls !== 'all') params.classId = cls;
      }

      const res = await learningResourcesAPI.getAll(params);
      if (res?.data) {
        let list = res.data;
        if (status !== 'all') {
          list = list.filter((item) => {
            const stat = (item.status || (item.isPublished ? 'published' : 'unpublished')).toLowerCase();
            return stat === status.toLowerCase();
          });
        }
        setResources(list);
        if (res.pagination) {
          setServerPagination({
            total: res.pagination.total ?? list.length,
            page: res.pagination.page ?? page,
            limit: res.pagination.limit ?? limit,
            pages: res.pagination.pages || res.pagination.totalPages || Math.ceil((res.pagination.total ?? list.length) / limit) || 1,
          });
          setCurrentPage(res.pagination.page ?? page);
        } else {
          setServerPagination({ total: list.length, page, limit, pages: Math.ceil(list.length / limit) || 1 });
          setCurrentPage(page);
        }
      } else {
        setResources([]);
        setServerPagination({ total: 0, page: 1, limit, pages: 1 });
      }
    } catch (err) {
      console.error('Error fetching resources:', err);
      setResources([]);
    } finally {
      setLoading(false);
    }
  };

  // Clear Filters Handler
  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setSelectedSubCategory('all');
    setSelectedClass('all');
    setSelectedType('all');
    setSelectedStatus('all');
    setCurrentPage(1);
    loadResources('', 'all', 'all', 'all', 'all', 'all', filterFlow, 1, pageSize);
  };

  const isFilterActive =
    Boolean(searchTerm.trim()) ||
    selectedCategory !== 'all' ||
    selectedSubCategory !== 'all' ||
    selectedClass !== 'all' ||
    selectedType !== 'all' ||
    selectedStatus !== 'all';

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingResource(null);
    setFormData(initialForm);
    setShowUploadModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (item) => {
    setEditingResource(item);
    setFormData({
      assignType: item.allowedClasses?.length > 0 ? 'class' : 'category',
      categories: item.categories?.[0]?._id || item.categories?.[0] || '',
      subCategories: item.subCategories?.[0]?._id || item.subCategories?.[0] || '',
      allowedClasses: item.allowedClasses?.[0]?._id || item.allowedClasses?.[0] || '',
      contentType: item.contentType || (item.linkUrl ? 'link' : 'file'),
      linkPlatform: item.linkPlatform || 'youtube',
      linkUrl: item.linkUrl || '',
      title: item.title || '',
      description: item.description || '',
      resourceType: item.resourceType || 'study-material',
      tags: Array.isArray(item.tags) ? item.tags.join(', ') : item.tags || '',
      status: item.status || (item.isPublished ? 'published' : 'unpublished'),
      allowDownload: item.allowDownload !== false,
      file: null,
    });
    setShowUploadModal(true);
  };

  // Form Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      alert('Please provide a title for the resource.');
      return;
    }

    if (formData.contentType === 'file' && !formData.file && !editingResource) {
      alert('Please select a file to upload.');
      return;
    }

    if (formData.contentType === 'link' && !formData.linkUrl.trim()) {
      alert('Please provide a valid URL for the resource.');
      return;
    }

    try {
      setSubmitting(true);
      if (editingResource) {
        // Update resource (supports replacing uploaded file via FormData)
        if (formData.contentType === 'file' && formData.file) {
          const data = new FormData();
          data.append('file', formData.file);
          data.append('title', formData.title);
          data.append('description', formData.description);
          data.append('resourceType', formData.resourceType);
          data.append('status', formData.status);
          data.append('allowDownload', formData.allowDownload);
          data.append('isPublished', formData.status === 'published');
          data.append('contentType', 'file');
          data.append('tags', formData.tags || '');
          data.append('categories', formData.assignType === 'category' && formData.categories ? formData.categories : '');
          data.append('subCategories', formData.assignType === 'category' && formData.subCategories ? formData.subCategories : '');
          data.append('allowedClasses', formData.assignType === 'class' && formData.allowedClasses ? formData.allowedClasses : '');
          await learningResourcesAPI.update(editingResource._id, data);
        } else {
          const payload = {
            title: formData.title,
            description: formData.description,
            resourceType: formData.resourceType,
            status: formData.status,
            allowDownload: formData.allowDownload,
            isPublished: formData.status === 'published',
            tags: formData.tags.split(',').map((t) => t.trim()).filter(Boolean),
            categories: formData.assignType === 'category' && formData.categories ? [formData.categories] : [],
            subCategories: formData.assignType === 'category' && formData.subCategories ? [formData.subCategories] : [],
            allowedClasses: formData.assignType === 'class' && formData.allowedClasses ? [formData.allowedClasses] : [],
          };
          if (formData.contentType === 'link') {
            payload.contentType = 'link';
            payload.linkUrl = formData.linkUrl;
            payload.linkPlatform = formData.linkPlatform;
          }
          await learningResourcesAPI.update(editingResource._id, payload);
        }
        alert('Learning resource updated successfully!');
      } else {
        // Create new resource
        if (formData.contentType === 'file' && formData.file) {
          const data = new FormData();
          data.append('file', formData.file);
          data.append('title', formData.title);
          data.append('description', formData.description);
          data.append('resourceType', formData.resourceType);
          data.append('status', formData.status);
          data.append('allowDownload', formData.allowDownload);
          data.append('contentType', 'file');
          if (formData.tags) data.append('tags', formData.tags);
          if (formData.assignType === 'category') {
            if (formData.categories) data.append('categories', formData.categories);
            if (formData.subCategories) data.append('subCategories', formData.subCategories);
          } else {
            if (formData.allowedClasses) data.append('allowedClasses', formData.allowedClasses);
          }
          await learningResourcesAPI.create(data);
        } else {
          // Link creation
          const payload = {
            title: formData.title,
            description: formData.description,
            resourceType: formData.resourceType,
            status: formData.status,
            allowDownload: formData.allowDownload,
            contentType: 'link',
            linkUrl: formData.linkUrl,
            linkPlatform: formData.linkPlatform,
            tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
            categories: formData.assignType === 'category' && formData.categories ? [formData.categories] : [],
            subCategories: formData.assignType === 'category' && formData.subCategories ? [formData.subCategories] : [],
            allowedClasses: formData.assignType === 'class' && formData.allowedClasses ? [formData.allowedClasses] : [],
          };
          await learningResourcesAPI.create(payload);
        }
        alert('Learning resource uploaded successfully!');
      }

      setShowUploadModal(false);
      loadResources();
      loadStats();
    } catch (err) {
      alert('Operation failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Handler
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this learning resource?')) return;
    try {
      await learningResourcesAPI.delete(id);
      alert('Resource deleted successfully.');
      loadResources();
      loadStats();
    } catch (err) {
      alert('Delete failed: ' + (err.response?.data?.message || err.message));
    }
  };

  // Download Handler
  const handleDownload = (res) => {
    if (res.contentType === 'link' || res.linkUrl) {
      window.open(res.linkUrl, '_blank');
      return;
    }
    learningResourcesAPI.download(res._id);
    // Refresh stats to reflect new download count
    setTimeout(loadStats, 1500);
  };

  // Preview Handler (also calls GET /:id to increment dynamic viewCount on backend)
  const handlePreview = async (item) => {
    setPreviewItem(item);
    setShowPreviewModal(true);
    try {
      const res = await learningResourcesAPI.getById(item._id);
      if (res?.data) {
        setPreviewItem(res.data);
        setResources((prev) => prev.map((r) => (r._id === res.data._id ? res.data : r)));
        loadStats();
      }
    } catch (err) {
      console.warn('Error incrementing view count:', err);
    }
  };

  // Helper for status badge
  const getStatusBadge = (res) => {
    const stat = res.status || (res.isPublished ? 'published' : 'unpublished');
    if (stat === 'published') {
      return (
        <span className="lr-badge lr-badge-published flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5" /> Published
        </span>
      );
    } else if (stat === 'draft') {
      return (
        <span className="lr-badge lr-badge-draft flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" /> Draft
        </span>
      );
    } else {
      return (
        <span className="lr-badge lr-badge-unpub flex items-center gap-1">
          <XCircle className="w-3.5 h-3.5" /> Unpublished
        </span>
      );
    }
  };

  // Helper for type badge (Modern, compact pill)
  const getTypeBadge = (type) => {
    switch (type) {
      case 'video':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 shadow-2xs whitespace-nowrap">
            <Video className="w-3.5 h-3.5 text-purple-600" /> Video
          </span>
        );
      case 'worksheet':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs whitespace-nowrap">
            <FileCheck className="w-3.5 h-3.5 text-emerald-600" /> Worksheet
          </span>
        );
      case 'model-test-paper':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs whitespace-nowrap">
            <FileText className="w-3.5 h-3.5 text-amber-600" /> Model Test Paper
          </span>
        );
      case 'class-notes':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200 shadow-2xs whitespace-nowrap">
            <FileText className="w-3.5 h-3.5 text-sky-600" /> Class Notes
          </span>
        );
      case 'practice-questions':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200 shadow-2xs whitespace-nowrap">
            <FileCheck className="w-3.5 h-3.5 text-teal-600" /> Practice Questions
          </span>
        );
      case 'other':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs whitespace-nowrap">
            <Layers className="w-3.5 h-3.5 text-slate-600" /> Other
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-2xs whitespace-nowrap">
            <BookOpen className="w-3.5 h-3.5 text-indigo-600" /> Study Material
          </span>
        );
    }
  };

  return (
    <div className="lr-page">
      {/* Page Header */}
      <div className="lr-header">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="lr-title flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-2xs">
                <BookOpen className="w-5 h-5" />
              </div>
              Learning Resources
            </h1>
            <Badge className="bg-purple-100 text-purple-700 font-semibold text-xs border border-purple-200 shadow-2xs">
              Super Admin Control
            </Badge>
          </div>
          <p className="lr-subtitle">
            Upload, categorize, manage and distribute academic files, study links, worksheets, and videos for students.
          </p>
        </div>
        <div>
          <Button
            onClick={handleOpenCreate}
            style={{ backgroundColor: '#4f46e5', color: '#fff' }}
            className="flex items-center gap-2 font-semibold shadow-sm hover:opacity-95 rounded-lg px-4 h-10"
          >
            <Plus className="w-4 h-4" /> Upload Learning Resource
          </Button>
        </div>
      </div>

      {/* 5 KPI Stat Cards */}
      <div className="lr-stats-grid">
        <Card className="lr-stat-card">
          <div className="flex items-center justify-between">
            <div>
              <div className="lr-stat-label">Total Resources</div>
              <div className="lr-stat-value">{stats.total}</div>
            </div>
            <div className="lr-stat-icon bg-indigo-50 text-indigo-600 border border-indigo-100">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="lr-stat-sub text-slate-500 mt-2 font-medium">All uploaded study materials</div>
        </Card>

        <Card className="lr-stat-card">
          <div className="flex items-center justify-between">
            <div>
              <div className="lr-stat-label">All Files & Links</div>
              <div className="lr-stat-value text-blue-600">{stats.filesAndLinks ?? 0}</div>
            </div>
            <div className="lr-stat-icon bg-blue-50 text-blue-600 border border-blue-100">
              <LinkIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="lr-stat-sub text-blue-600 mt-2 font-medium">Documents, PDFs & URLs</div>
        </Card>

        <Card className="lr-stat-card">
          <div className="flex items-center justify-between">
            <div>
              <div className="lr-stat-label">All Study Videos</div>
              <div className="lr-stat-value text-rose-600">{stats.studyVideos}</div>
            </div>
            <div className="lr-stat-icon bg-rose-50 text-rose-600 border border-rose-100">
              <Video className="w-5 h-5" />
            </div>
          </div>
          <div className="lr-stat-sub text-rose-600 mt-2 font-medium">YouTube, Vimeo & Video files</div>
        </Card>

        <Card className="lr-stat-card">
          <div className="flex items-center justify-between">
            <div>
              <div className="lr-stat-label">Total Published</div>
              <div className="lr-stat-value text-emerald-600">{stats.published}</div>
            </div>
            <div className="lr-stat-icon bg-emerald-50 text-emerald-600 border border-emerald-100">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="lr-stat-sub text-emerald-600 mt-2 font-medium">Live on student portal</div>
        </Card>

        <Card className="lr-stat-card">
          <div className="flex items-center justify-between">
            <div>
              <div className="lr-stat-label">Total Downloads</div>
              <div className="lr-stat-value text-purple-600">{stats.totalDownloads}</div>
            </div>
            <div className="lr-stat-icon bg-purple-50 text-purple-600 border border-purple-100">
              <Download className="w-5 h-5" />
            </div>
          </div>
          <div className="lr-stat-sub text-purple-600 mt-2 font-medium">Student downloads tracked</div>
        </Card>
      </div>

      {/* Multi-Level Filters Bar */}
      <Card className="lr-filter-card">
        {/* Top Filter Header: Search + Flow Tabs + Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 min-w-[280px]">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <Input
              placeholder="Search resource title, file name, tags..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadResources(searchTerm)}
              className="pl-9 h-10 text-sm bg-slate-50/70 hover:bg-white focus:bg-white rounded-lg border-slate-200 shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Filter Flow Selector */}
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100/80">
              <button
                type="button"
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  filterFlow === 'category'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                onClick={() => {
                  setFilterFlow('category');
                  setSelectedClass('all');
                  loadResources(searchTerm, selectedType, selectedStatus, selectedCategory, selectedSubCategory, 'all', 'category');
                }}
              >
                1. Category Flow
              </button>
              <button
                type="button"
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  filterFlow === 'class'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                onClick={() => {
                  setFilterFlow('class');
                  setSelectedCategory('all');
                  setSelectedSubCategory('all');
                  loadResources(searchTerm, selectedType, selectedStatus, 'all', 'all', selectedClass, 'class');
                }}
              >
                2. Class Flow
              </button>
            </div>

            {/* Clear Filters Button (If active) */}
            {isFilterActive && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearFilters}
                className="h-9 px-3 text-rose-600 border-rose-200 hover:bg-rose-50 flex items-center gap-1.5 font-semibold text-xs rounded-lg shadow-2xs"
                title="Reset all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
              </Button>
            )}

            {/* Refresh Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                loadResources(searchTerm, selectedType, selectedStatus, selectedCategory, selectedSubCategory, selectedClass, filterFlow);
                loadStats();
              }}
              className="h-9 w-9 p-0 rounded-lg border-slate-200 text-slate-600 hover:text-indigo-600 shadow-2xs"
              title="Refresh Resources"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
            </Button>
          </div>
        </div>

        {/* Dropdown Filters Row */}
        <div className="flex flex-wrap items-center gap-3 mt-3 pt-3 border-t border-slate-100">
          {filterFlow === 'category' ? (
            <>
              {/* Category Dropdown */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-500">Category:</span>
                <select
                  className="lr-select"
                  value={selectedCategory}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedCategory(val);
                    setSelectedSubCategory('all');
                    loadResources(searchTerm, selectedType, selectedStatus, val, 'all', selectedClass, 'category');
                  }}
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sub-Category Dropdown */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-500">Sub-Category:</span>
                <select
                  className="lr-select"
                  value={selectedSubCategory}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedSubCategory(val);
                    loadResources(searchTerm, selectedType, selectedStatus, selectedCategory, val, selectedClass, 'category');
                  }}
                >
                  <option value="all">All Sub-Categories</option>
                  {subCategories
                    .filter((sc) => selectedCategory === 'all' || sc.category === selectedCategory || sc.category?._id === selectedCategory)
                    .map((sc) => (
                      <option key={sc._id} value={sc._id}>
                        {sc.name}
                      </option>
                    ))}
                </select>
              </div>
            </>
          ) : (
            /* Class Dropdown */
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500">Class:</span>
              <select
                className="lr-select"
                value={selectedClass}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedClass(val);
                  loadResources(searchTerm, selectedType, selectedStatus, selectedCategory, selectedSubCategory, val, 'class');
                }}
              >
                <option value="all">All Classes</option>
                {classes.map((cls) => (
                  <option key={cls._id} value={cls._id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Resource Types Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500">Types:</span>
            <select
              className="lr-select"
              value={selectedType}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedType(val);
                loadResources(searchTerm, val, selectedStatus, selectedCategory, selectedSubCategory, selectedClass, filterFlow);
              }}
            >
              <option value="all">All Types</option>
              <option value="video">Video</option>
              <option value="worksheet">Worksheet</option>
              <option value="model-test-paper">Model Test Paper</option>
              <option value="study-material">Study Material</option>
              <option value="class-notes">Class Notes</option>
              <option value="practice-questions">Practice Questions</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Status Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500">Status:</span>
            <select
              className="lr-select"
              value={selectedStatus}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedStatus(val);
                loadResources(searchTerm, selectedType, val, selectedCategory, selectedSubCategory, selectedClass, filterFlow);
              }}
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="unpublished">Unpublished</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Main Table View */}
      <Card className="lr-table-card">
        <div className="lr-table-wrapper">
          <table className="lr-table">
            <thead>
              <tr>
                <th style={{ minWidth: '240px' }}>Resource Name</th>
                <th style={{ minWidth: '140px' }}>Type</th>
                <th style={{ minWidth: '160px' }}>Assigned To</th>
                <th style={{ minWidth: '160px' }}>File / Link</th>
                <th style={{ minWidth: '140px' }}>Views / Downloads</th>
                <th style={{ minWidth: '110px' }}>Status</th>
                <th style={{ minWidth: '110px' }}>Date Added</th>
                <th style={{ minWidth: '150px' }} className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-12 text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading learning resources...
                  </td>
                </tr>
              ) : resources.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-12 text-slate-400">
                    <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No learning resources found matching criteria.
                  </td>
                </tr>
              ) : (
                resources.map((item) => (
                  <tr key={item._id}>
                    {/* Resource Name */}
                    <td>
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-2xs ${
                            item.resourceType === 'video' || item.fileType === 'mp4'
                              ? 'bg-purple-50 text-purple-600 border-purple-100'
                              : item.fileType === 'xlsx' || item.fileType === 'xls'
                              ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                              : item.fileType === 'pdf'
                              ? 'bg-rose-50 text-rose-600 border-rose-100'
                              : 'bg-indigo-50 text-indigo-600 border-indigo-100'
                          }`}
                        >
                          {item.resourceType === 'video' || item.fileType === 'mp4' ? (
                            <Video className="w-5 h-5" />
                          ) : item.contentType === 'link' ? (
                            <LinkIcon className="w-5 h-5" />
                          ) : (
                            <FileText className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0 max-w-[240px]">
                          <div
                            className="font-semibold text-slate-900 text-sm truncate hover:text-indigo-600 cursor-pointer"
                            onClick={() => handlePreview(item)}
                            title={item.title}
                          >
                            {item.title}
                          </div>
                          {item.description ? (
                            <div className="text-xs text-slate-500 truncate" title={item.description}>
                              {item.description}
                            </div>
                          ) : null}
                          {item.tags?.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {item.tags.slice(0, 3).map((t, idx) => (
                                <span key={idx} className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                                  #{t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Type */}
                    <td>{getTypeBadge(item.resourceType)}</td>

                    {/* Assigned To */}
                    <td>
                      {item.allowedClasses?.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100 shadow-2xs">
                          <GraduationCap className="w-3.5 h-3.5" /> Class: {item.allowedClasses[0]?.name || 'Assigned'}
                        </span>
                      ) : item.categories?.length > 0 ? (
                        <div className="text-xs">
                          <div className="font-semibold text-slate-800">{item.categories[0]?.name || 'Category'}</div>
                          {item.subCategories?.[0] && (
                            <div className="text-[11px] text-indigo-600 font-medium flex items-center gap-1 mt-0.5">
                              <span>↳</span> {item.subCategories[0]?.name}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">All Students</span>
                      )}
                    </td>

                    {/* File / Link */}
                    <td>
                      {item.contentType === 'link' || item.linkUrl ? (
                        <a
                          href={item.linkUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline max-w-[160px] truncate"
                          title={item.linkUrl}
                        >
                          <LinkIcon className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
                          <span className="truncate">{item.linkUrl.replace(/^https?:\/\/(www\.)?/, '')}</span>
                        </a>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                          <span className="font-bold text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 uppercase border border-slate-200 font-mono shadow-2xs">
                            {item.fileType || 'PDF'}
                          </span>
                          {item.fileSize > 0 && (
                            <span className="text-[11px] text-slate-400 font-medium">
                              ({(item.fileSize / (1024 * 1024)).toFixed(1)} MB)
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Views / Downloads */}
                    <td>
                      {item.resourceType === 'video' || item.fileType === 'mp4' || item.contentType === 'link' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 shadow-2xs whitespace-nowrap">
                          <Eye className="w-3.5 h-3.5 text-purple-600" />
                          <span>{item.viewCount || item.downloadCount || 0} views</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs whitespace-nowrap">
                          <Download className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{item.downloadCount || 0} downloads</span>
                        </span>
                      )}
                    </td>

                    {/* Status */}
                    <td>{getStatusBadge(item)}</td>

                    {/* Date */}
                    <td className="text-xs font-medium text-slate-500 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>

                    {/* 4 Action Buttons: View/Play, Edit, Download, Delete */}
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        {/* 1. View / Play Content Button */}
                        <button
                          type="button"
                          onClick={() => handlePreview(item)}
                          className={`lr-action-btn ${
                            item.resourceType === 'video' || item.fileType === 'mp4' ? 'btn-play' : 'btn-view'
                          }`}
                          title={
                            item.resourceType === 'video' || item.fileType === 'mp4'
                              ? 'Play Video'
                              : 'View Resource Content'
                          }
                        >
                          {item.resourceType === 'video' || item.fileType === 'mp4' ? (
                            <Play className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {/* 2. Edit Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="lr-action-btn btn-edit"
                          title="Edit Resource Details"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {/* 3. Download Button */}
                        <button
                          type="button"
                          onClick={() => item.allowDownload !== false && handleDownload(item)}
                          disabled={item.allowDownload === false}
                          className={`lr-action-btn ${
                            item.allowDownload === false ? 'btn-download-disabled' : 'btn-download'
                          }`}
                          title={
                            item.allowDownload === false
                              ? 'Downloads disabled for this resource'
                              : 'Download Resource'
                          }
                        >
                          {item.allowDownload === false ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {/* 4. Delete Button */}
                        <button
                          type="button"
                          onClick={() => handleDelete(item._id)}
                          className="lr-action-btn btn-delete"
                          title="Delete Resource"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Backend Pagination Bar */}
        <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <div>
              Showing{' '}
              <span className="font-semibold text-slate-800">
                {serverPagination.total === 0 ? 0 : (currentPage - 1) * pageSize + 1}
              </span>{' '}
              to{' '}
              <span className="font-semibold text-slate-800">
                {Math.min(currentPage * pageSize, serverPagination.total)}
              </span>{' '}
              of <span className="font-semibold text-slate-800">{serverPagination.total}</span> entries
            </div>
            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
              <span>Show:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  const newSize = Number(e.target.value);
                  setPageSize(newSize);
                  setCurrentPage(1);
                  loadResources(searchTerm, selectedType, selectedStatus, selectedCategory, selectedSubCategory, selectedClass, filterFlow, 1, newSize);
                }}
                className="h-7 px-2 border border-slate-200 rounded text-xs bg-white text-slate-700 font-medium cursor-pointer focus:outline-none focus:ring-1 focus:ring-purple-500"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const prevPage = Math.max(1, currentPage - 1);
                loadResources(searchTerm, selectedType, selectedStatus, selectedCategory, selectedSubCategory, selectedClass, filterFlow, prevPage, pageSize);
              }}
              disabled={currentPage <= 1 || loading}
              className="h-8 text-xs font-semibold"
            >
              <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Previous
            </Button>
            <span className="px-2 font-medium">
              Page {currentPage} of {serverPagination.pages || 1}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const nextPage = Math.min(serverPagination.pages || 1, currentPage + 1);
                loadResources(searchTerm, selectedType, selectedStatus, selectedCategory, selectedSubCategory, selectedClass, filterFlow, nextPage, pageSize);
              }}
              disabled={currentPage >= (serverPagination.pages || 1) || loading}
              className="h-8 text-xs font-semibold"
            >
              Next <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </Card>

      {/* ─────────────────────────────────────────────────────────────────
          MODAL 1: UPLOAD & EDIT LEARNING RESOURCE FORM (8 FIELDS)
         ───────────────────────────────────────────────────────────────── */}
      {showUploadModal && (
        <div className="lr-modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header (Sticky at top) */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                  <BookOpen className="w-4 h-4" />
                </div>
                {editingResource ? 'Edit Learning Resource' : 'Upload Learning Resource'}
              </h2>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body (Scrollable with smooth scrolling) */}
            <form id="lr-upload-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Field 1: Assign To (Category & Sub-Category OR Class) */}
              <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200">
                <label className="text-xs font-bold text-slate-700 block mb-2 uppercase tracking-wide">
                  1. Assign To *
                </label>
                <div className="flex items-center gap-6 mb-3">
                  <label className="flex items-center gap-2 text-sm text-slate-700 font-medium cursor-pointer">
                    <input
                      type="radio"
                      name="assignType"
                      checked={formData.assignType === 'category'}
                      onChange={() => setFormData((prev) => ({ ...prev, assignType: 'category' }))}
                      className="text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    Category & Sub-Category
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700 font-medium cursor-pointer">
                    <input
                      type="radio"
                      name="assignType"
                      checked={formData.assignType === 'class'}
                      onChange={() => setFormData((prev) => ({ ...prev, assignType: 'class' }))}
                      className="text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    Class
                  </label>
                </div>

                {formData.assignType === 'category' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block mb-1">Select Category</span>
                      <select
                        className="lr-select w-full"
                        value={formData.categories}
                        onChange={(e) => setFormData((prev) => ({ ...prev, categories: e.target.value }))}
                      >
                        <option value="">-- Choose Category --</option>
                        {categories.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block mb-1">Select Sub-Category</span>
                      <select
                        className="lr-select w-full"
                        value={formData.subCategories}
                        onChange={(e) => setFormData((prev) => ({ ...prev, subCategories: e.target.value }))}
                      >
                        <option value="">-- Choose Sub-Category --</option>
                        {subCategories
                          .filter((sc) => !formData.categories || sc.category === formData.categories || sc.category?._id === formData.categories)
                          .map((sc) => (
                            <option key={sc._id} value={sc._id}>
                              {sc.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div>
                    <span className="text-xs font-semibold text-slate-500 block mb-1">Select Class</span>
                    <select
                      className="lr-select w-full"
                      value={formData.allowedClasses}
                      onChange={(e) => setFormData((prev) => ({ ...prev, allowedClasses: e.target.value }))}
                    >
                      <option value="">-- Choose Class --</option>
                      {classes.map((cls) => (
                        <option key={cls._id} value={cls._id}>
                          {cls.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Field 2: Select File Type (File Upload OR Link) */}
              <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200">
                <label className="text-xs font-bold text-slate-700 block mb-2 uppercase tracking-wide">
                  2. Select File Type *
                </label>
                <div className="flex items-center gap-6 mb-3">
                  <label className="flex items-center gap-2 text-sm text-slate-700 font-medium cursor-pointer">
                    <input
                      type="radio"
                      name="contentType"
                      checked={formData.contentType === 'file'}
                      onChange={() => setFormData((prev) => ({ ...prev, contentType: 'file' }))}
                      className="text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    Upload File (PDF, Docs, Sheets)
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700 font-medium cursor-pointer">
                    <input
                      type="radio"
                      name="contentType"
                      checked={formData.contentType === 'link'}
                      onChange={() => setFormData((prev) => ({ ...prev, contentType: 'link' }))}
                      className="text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    Add Link (YouTube, Vimeo, Web Link)
                  </label>
                </div>

                {formData.contentType === 'file' ? (
                  <div>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.mp4"
                      onChange={(e) => setFormData((prev) => ({ ...prev, file: e.target.files[0] }))}
                      className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                    />
                    {editingResource && !formData.file && (
                      <p className="text-xs text-slate-400 mt-1.5 flex items-center gap-1 font-medium">
                        <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Current file: <span className="text-slate-600 font-semibold">{editingResource.fileName}</span> (Leave empty to keep current file)
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block mb-1">Platform</span>
                      <select
                        className="lr-select w-full"
                        value={formData.linkPlatform}
                        onChange={(e) => setFormData((prev) => ({ ...prev, linkPlatform: e.target.value }))}
                      >
                        <option value="youtube">YouTube</option>
                        <option value="vimeo">Vimeo</option>
                        <option value="external">Direct Web Link</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <span className="text-xs font-semibold text-slate-500 block mb-1">Link URL *</span>
                      <Input
                        placeholder="https://www.youtube.com/watch?v=..."
                        value={formData.linkUrl}
                        onChange={(e) => setFormData((prev) => ({ ...prev, linkUrl: e.target.value }))}
                        className="h-9.5 text-xs rounded-lg"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Field 3: Title */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1 uppercase tracking-wide">
                  3. Title *
                </label>
                <Input
                  placeholder="e.g. Chapter 4: Light & Optics Comprehensive Notes"
                  value={formData.title}
                  onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                  required
                  className="h-10 text-sm rounded-lg"
                />
              </div>

              {/* Field 4: Description */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1 uppercase tracking-wide">
                  4. Description
                </label>
                <textarea
                  placeholder="Brief overview of what students will learn from this study resource..."
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  className="w-full p-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  rows={2}
                />
              </div>

              {/* Field 5 & 6: Resource Type & Status */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1 uppercase tracking-wide">
                    5. Resource Type *
                  </label>
                  <select
                    className="lr-select w-full"
                    value={formData.resourceType}
                    onChange={(e) => setFormData((prev) => ({ ...prev, resourceType: e.target.value }))}
                  >
                    <option value="video">Video</option>
                    <option value="worksheet">Worksheet</option>
                    <option value="model-test-paper">Model Test Paper</option>
                    <option value="study-material">Study Material</option>
                    <option value="class-notes">Class Notes</option>
                    <option value="practice-questions">Practice Questions</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1 uppercase tracking-wide">
                    6. Status *
                  </label>
                  <select
                    className="lr-select w-full"
                    value={formData.status}
                    onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
                  >
                    <option value="published">Publish</option>
                    <option value="draft">Draft</option>
                    <option value="unpublished">Unpublish</option>
                  </select>
                </div>
              </div>

              {/* Field 7: Tags */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1 uppercase tracking-wide">
                  7. Tags (Comma Separated)
                </label>
                <Input
                  placeholder="e.g. physics, optics, exam-prep, revision"
                  value={formData.tags}
                  onChange={(e) => setFormData((prev) => ({ ...prev, tags: e.target.value }))}
                  className="h-10 text-sm rounded-lg"
                />
              </div>

              {/* Field 8: Download Permission Control Toggle */}
              <div className="flex items-center justify-between p-3.5 bg-slate-50/80 rounded-xl border border-slate-200">
                <div>
                  <span className="text-xs font-bold text-slate-700 block uppercase tracking-wide">
                    8. Allow Student Download Permission
                  </span>
                  <span className="text-xs text-slate-500">
                    Control whether students and portals can download this file. If OFF, download button is locked.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, allowDownload: !prev.allowDownload }))}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    formData.allowDownload ? 'bg-indigo-600' : 'bg-slate-300'
                  }`}
                  role="switch"
                  aria-checked={formData.allowDownload}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      formData.allowDownload ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </form>

            {/* Modal Footer (Sticky pinned at bottom) */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
              <Button type="button" variant="outline" onClick={() => setShowUploadModal(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                form="lr-upload-form"
                disabled={submitting}
                style={{ backgroundColor: '#4f46e5', color: '#fff' }}
                className="font-semibold px-6 rounded-lg shadow-sm"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" /> Saving...
                  </span>
                ) : (
                  <span>{editingResource ? 'Update Resource' : 'Upload Resource'}</span>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────
          MODAL 2: INLINE CONTENT VIEWER (VIEW ON SAME WEBSITE)
         ───────────────────────────────────────────────────────────────── */}
      {showPreviewModal && previewItem && (
        <div className="lr-modal-overlay" onClick={() => setShowPreviewModal(false)}>
          <div
            className="lr-modal-content lr-preview-content max-w-3xl w-full flex flex-col shadow-2xl rounded-2xl border border-slate-200"
            style={{ maxHeight: '85vh', height: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-white shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
                  {previewItem.resourceType === 'video' ? (
                    <Video className="w-4 h-4 text-rose-600" />
                  ) : previewItem.fileUrl?.endsWith('.pdf') ? (
                    <FileText className="w-4 h-4 text-indigo-600" />
                  ) : (
                    <LinkIcon className="w-4 h-4 text-purple-600" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-sm leading-tight truncate">
                    {previewItem.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                    {getTypeBadge(previewItem.resourceType)}
                    <span>•</span>
                    <span className="font-medium text-slate-600">
                      {previewItem.contentType === 'link' ? 'Web Link' : 'Uploaded File'}
                    </span>
                    {previewItem.categoryName && (
                      <>
                        <span>•</span>
                        <span className="text-slate-600 font-medium">{previewItem.categoryName}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowPreviewModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors ml-2 shrink-0"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Fitted Video Container */}
            <div className="p-4 bg-slate-900/5 flex flex-col items-center justify-center shrink-0">
              {(() => {
                const getYouTubeEmbedUrl = (rawUrl) => {
                  if (!rawUrl) return null;
                  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
                  const match = rawUrl.match(regExp);
                  if (match && match[2] && match[2].length === 11) {
                    return `https://www.youtube.com/embed/${match[2]}?controls=1&rel=0&enablejsapi=1`;
                  }
                  return null;
                };

                const isLink = previewItem.contentType === 'link' || Boolean(previewItem.linkUrl);
                const ytEmbedUrl = isLink ? getYouTubeEmbedUrl(previewItem.linkUrl) : null;

                if (isLink) {
                  if (ytEmbedUrl) {
                    return (
                      <div className="w-full flex flex-col space-y-2">
                        <div
                          className="relative w-full rounded-xl overflow-hidden bg-black shadow-lg"
                          style={{ maxHeight: '52vh', aspectRatio: '16/9' }}
                        >
                          <iframe
                            src={ytEmbedUrl}
                            title={previewItem.title}
                            className="absolute inset-0 w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                          />
                        </div>
                      </div>
                    );
                  }

                  if (previewItem.linkUrl?.includes('vimeo.com')) {
                    const vimeoMatch = previewItem.linkUrl.match(/vimeo\.com\/(\d+)/);
                    const vimeoEmbed = vimeoMatch ? `https://player.vimeo.com/video/${vimeoMatch[1]}?title=0&byline=0&portrait=0` : previewItem.linkUrl;
                    return (
                      <div className="w-full flex flex-col space-y-2">
                        <div
                          className="relative w-full rounded-xl overflow-hidden bg-black shadow-lg"
                          style={{ maxHeight: '52vh', aspectRatio: '16/9' }}
                        >
                          <iframe
                            src={vimeoEmbed}
                            title={previewItem.title}
                            className="absolute inset-0 w-full h-full border-0"
                            allow="autoplay; fullscreen; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="w-full p-8 text-center bg-white rounded-xl border border-slate-200 shadow-sm space-y-3">
                      <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center">
                        <LinkIcon className="w-7 h-7 text-indigo-600" />
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm">{previewItem.title}</h4>
                      <p className="text-xs text-slate-500 max-w-md mx-auto truncate font-mono bg-slate-50 p-2 rounded border border-slate-100">
                        {previewItem.linkUrl}
                      </p>
                      <a
                        href={previewItem.linkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-all"
                      >
                        <ExternalLink className="w-4 h-4" /> Open Link in New Tab
                      </a>
                    </div>
                  );
                }

                // MP4 or direct video file upload
                if (
                  previewItem.fileType === 'mp4' ||
                  previewItem.fileUrl?.toLowerCase().endsWith('.mp4') ||
                  (previewItem.resourceType === 'video' && previewItem.fileUrl)
                ) {
                  const videoUrl = getPhotoUrl(previewItem.fileUrl);
                  return (
                    <div className="w-full flex flex-col space-y-2">
                      <div
                        className="relative w-full rounded-xl overflow-hidden bg-black shadow-lg"
                        style={{ maxHeight: '52vh', aspectRatio: '16/9' }}
                      >
                        <video
                          src={videoUrl}
                          controls
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </div>
                  );
                }

                // PDF file preview with full URL
                if (previewItem.fileUrl?.toLowerCase().endsWith('.pdf') || previewItem.fileType === 'pdf') {
                  const pdfUrl = getPhotoUrl(previewItem.fileUrl);

                  if (previewItem.fileSize === 0) {
                    return (
                      <div className="w-full p-8 text-center bg-white rounded-xl border border-slate-200 shadow-sm space-y-3">
                        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center border border-amber-100">
                          <FileText className="w-7 h-7 text-amber-600" />
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm">{previewItem.title}</h4>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-50 text-amber-800 text-xs font-semibold border border-amber-200">
                          <span>File size: 0.0 MB (Sample Test / Placeholder Record)</span>
                        </div>
                        <p className="text-xs text-slate-500 max-w-md mx-auto">
                          Yeh resource database mein sample test draft ke roop mein add kiya gaya tha jisme koi physical PDF file upload nahi ki gayi thi.
                        </p>
                        <p className="text-xs text-indigo-600 font-medium">
                          Naya PDF view karne ke liye 'Edit' button se actual file upload karein ya naya resource add karein.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="flex flex-col space-y-2 w-full">
                      <div className="h-[55vh] w-full rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-white">
                        <iframe src={pdfUrl} title={previewItem.title} className="w-full h-full border-0" />
                      </div>
                      <div className="flex justify-end gap-2">
                        <a
                          href={pdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-indigo-600 hover:underline flex items-center gap-1 font-medium bg-white px-3 py-1 rounded border border-slate-200"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Open PDF in full window
                        </a>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="w-full p-8 text-center bg-white rounded-xl border border-slate-200 shadow-sm space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 mx-auto flex items-center justify-center">
                      <FileText className="w-7 h-7 text-purple-600" />
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm">{previewItem.fileName || previewItem.title}</h4>
                    <p className="text-xs text-slate-500">
                      Type: <span className="uppercase font-bold text-slate-700">{previewItem.fileType}</span> • Size:{' '}
                      {previewItem.fileSize ? `${(previewItem.fileSize / (1024 * 1024)).toFixed(2)} MB` : 'N/A'}
                    </p>
                    {previewItem.allowDownload !== false ? (
                      <Button
                        onClick={() => handleDownload(previewItem)}
                        className="bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs px-5 py-2 rounded-lg"
                      >
                        <Download className="w-4 h-4 mr-1.5" /> Download & View File
                      </Button>
                    ) : (
                      <span className="text-xs text-amber-600 inline-flex items-center gap-1 font-medium bg-amber-50 px-3 py-1.5 rounded-md border border-amber-200">
                        <Lock className="w-3.5 h-3.5" /> Downloads are disabled for this resource
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 shrink-0">
              <div className="flex items-center gap-3">
                <span>
                  {previewItem.resourceType === 'video' || previewItem.fileType === 'mp4' ? 'Views:' : 'Downloads:'}{' '}
                  <strong className="text-slate-800">
                    {previewItem.resourceType === 'video' || previewItem.fileType === 'mp4'
                      ? (previewItem.viewCount || previewItem.downloadCount || 0)
                      : (previewItem.downloadCount || 0)}
                  </strong>
                </span>
                {previewItem.allowDownload === false && (
                  <span className="text-amber-600 flex items-center gap-1 text-[11px] font-medium bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    <Lock className="w-3 h-3" /> Download Disabled
                  </span>
                )}
                {previewItem.description && (
                  <span className="text-slate-400 truncate max-w-xs" title={previewItem.description}>
                    • {previewItem.description}
                  </span>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPreviewModal(false)}
                className="text-xs font-semibold px-4 border-slate-300"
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

