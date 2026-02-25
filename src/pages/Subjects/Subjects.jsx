import { useState, useEffect } from 'react';
import { Plus, BookOpen, Edit2, Trash2, Search, Filter } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import * as subjectAPI from '@/api/subject.api';
import * as categoryAPI from '@/api/category.api';
import * as subCategoryAPI from '@/api/subCategory.api';
import './Subjects.css';

export default function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [filteredSubCategories, setFilteredSubCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubCategory, setSelectedSubCategory] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    subCategory: '',
    isActive: true,
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedCategory) {
      const filtered = subCategories.filter(
        (sub) => sub.category === selectedCategory || sub.category?._id === selectedCategory
      );
      setFilteredSubCategories(filtered);
    } else {
      setFilteredSubCategories(subCategories);
    }
  }, [selectedCategory, subCategories]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [subjectsData, categoriesData, subCategoriesData] = await Promise.all([
        subjectAPI.getAllSubjects(),
        categoryAPI.getAllCategories(),
        subCategoryAPI.getAllSubCategories(),
      ]);
      setSubjects(subjectsData);
      setCategories(categoriesData);
      setSubCategories(subCategoriesData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      alert('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingSubject) {
        await subjectAPI.updateSubject(editingSubject._id, formData);
        alert('Subject updated successfully!');
      } else {
        await subjectAPI.createSubject(formData);
        alert('Subject created successfully!');
      }
      setShowModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Failed to save subject:', error);
      alert(error.response?.data?.message || 'Failed to save subject');
    }
  };

  const handleDelete = async (subjectId) => {
    if (!confirm('Are you sure you want to delete this subject?')) return;
    try {
      await subjectAPI.deleteSubject(subjectId);
      alert('Subject deleted successfully!');
      fetchData();
    } catch (error) {
      console.error('Failed to delete subject:', error);
      alert('Failed to delete subject');
    }
  };

  const handleEdit = (subject) => {
    setEditingSubject(subject);
    setFormData({
      name: subject.name,
      category: subject.category?._id || subject.category,
      subCategory: subject.subCategory?._id || subject.subCategory,
      isActive: subject.isActive,
    });
    setSelectedCategory(subject.category?._id || subject.category);
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingSubject(null);
    resetForm();
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: '',
      subCategory: '',
      isActive: true,
    });
    setSelectedCategory('');
    setSelectedSubCategory('');
    setEditingSubject(null);
  };

  const filteredSubjects = subjects.filter((subject) => {
    const matchesSearch = subject.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory
      ? (subject.category?._id || subject.category) === filterCategory
      : true;
    
    // Hide subjects whose category or subcategory has been deleted
    const hasValidCategory = subject.category?.name || categories.find(cat => cat._id === subject.category);
    const hasValidSubCategory = subject.subCategory?.name || subCategories.find(sub => sub._id === subject.subCategory);
    
    return matchesSearch && matchesCategory && hasValidCategory && hasValidSubCategory;
  });

  const getCategoryName = (categoryId) => {
    const category = categories.find((cat) => cat._id === categoryId);
    return category?.name || 'Unknown';
  };

  const getSubCategoryName = (subCategoryId) => {
    const subCategory = subCategories.find((sub) => sub._id === subCategoryId);
    return subCategory?.name || 'Unknown';
  };

  if (loading) {
    return (
      <div className="subjects-page">
        <div className="loading-state">Loading subjects...</div>
      </div>
    );
  }
  return (
    <div className="subjects-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Subjects Management</h1>
          <p className="page-description">
            Manage all subjects ({filteredSubjects.length} total)
          </p>
        </div>
        <Button onClick={handleAddNew} className="btn-primary">
          <Plus className="w-4 h-4" />
          Add Subject
        </Button>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="search-box">
          <Search className="w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search subjects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-group">
          <Filter className="w-4 h-4 text-gray-500" />
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="filter-select"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Subjects Grid */}
      <div className="subjects-grid">
        {filteredSubjects.length === 0 ? (
          <div className="empty-state">
            <BookOpen className="w-12 h-12 text-gray-300" />
            <p className="text-gray-500">No subjects found</p>
          </div>
        ) : (
          filteredSubjects.map((subject) => (
            <Card key={subject._id} className="subject-card">
              <div className="subject-header">
                <div className="subject-icon-wrapper">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div className="subject-info">
                  <h3 className="subject-name">{subject.name}</h3>
                  <p className="subject-category">
                    <span style={{ fontSize: '11px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Category: </span>
                    {subject.category?.name || getCategoryName(subject.category) || 'Unknown'}
                  </p>
                  <p className="subject-subcategory">
                    <span style={{ fontSize: '11px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Sub Category: </span>
                    {subject.subCategory?.name || getSubCategoryName(subject.subCategory) || 'Unknown'}
                  </p>
                </div>
              </div>

              <div className="subject-actions">
                <Button
                  onClick={() => handleEdit(subject)}
                  variant="ghost"
                  size="sm"
                  className="action-btn"
                >
                  <Edit2 className="w-4 h-4" />
                </Button>
                <Button
                  onClick={() => handleDelete(subject._id)}
                  variant="ghost"
                  size="sm"
                  className="action-btn text-red-500 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <div className={`subject-status ${subject.isActive ? 'active' : 'inactive'}`}>
                {subject.isActive ? 'Active' : 'Inactive'}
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
                {editingSubject ? 'Edit Subject' : 'Add New Subject'}
              </h2>
              <button onClick={() => setShowModal(false)} className="modal-close">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Subject Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="form-input"
                  placeholder="Enter subject name"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  required
                  value={formData.category}
                  onChange={(e) => {
                    setFormData({ ...formData, category: e.target.value, subCategory: '' });
                    setSelectedCategory(e.target.value);
                  }}
                  className="form-select"
                >
                  <option value="">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Sub Category *</label>
                <select
                  required
                  value={formData.subCategory}
                  onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
                  className="form-select"
                  disabled={!selectedCategory}
                >
                  <option value="">Select Sub Category</option>
                  {filteredSubCategories.map((sub) => (
                    <option key={sub._id} value={sub._id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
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
                {editingSubject && (
                  <Button
                    type="button"
                    onClick={() => {
                      // Keep same category and subcategory, but reset for new subject
                      const currentCategory = formData.category;
                      const currentSubCategory = formData.subCategory;
                      setEditingSubject(null);
                      setFormData({
                        name: '',
                        category: currentCategory,
                        subCategory: currentSubCategory,
                        isActive: true,
                      });
                      setSelectedCategory(currentCategory);
                      // Modal stays open with same category/subcategory
                    }}
                    variant="outline"
                    className="btn-secondary"
                    style={{ marginLeft: 'auto', marginRight: '8px' }}
                  >
                    <Plus className="w-4 h-4" />
                    Another Subject
                  </Button>
                )}
                <Button type="submit" className="btn-submit">
                  {editingSubject ? 'Update Subject' : 'Create Subject'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
