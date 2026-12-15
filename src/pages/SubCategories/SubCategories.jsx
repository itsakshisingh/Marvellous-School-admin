import { useState, useEffect } from 'react';
import { Plus, FolderTree, Trash2, RefreshCw, Search, Edit2, BookOpen, ChevronDown, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import subCategoryAPI from '@/api/subCategory.api';
import categoryAPI from '@/api/category.api';
import subjectAPI from '@/api/subject.api';
import './SubCategories.css';

export default function SubCategories() {
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [editingSubCategory, setEditingSubCategory] = useState(null);
  const [editingSubject, setEditingSubject] = useState(null);
  const [expandedSubCategories, setExpandedSubCategories] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubCategory, setSelectedSubCategory] = useState(null);
  const [formData, setFormData] = useState({
    category: '',
    name: '',
    type: 'age',
    startAge: '',
    endAge: '',
    batchValue: '',
  });
  const [subjectFormData, setSubjectFormData] = useState({
    name: '',
    category: '',
    subCategory: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [categoriesRes, subCategoriesRes] = await Promise.allSettled([
        categoryAPI.getAllCategories(),
        subCategoryAPI.getAllSubCategories(),
      ]);

      const categoriesRaw = categoriesRes.status === 'fulfilled' ? categoriesRes.value : [];
      const subCategoriesRaw = subCategoriesRes.status === 'fulfilled' ? subCategoriesRes.value : [];

      const normalizedCats = Array.isArray(categoriesRaw)
        ? categoriesRaw
        : (categoriesRaw?.categories || categoriesRaw?.data || []);
      const normalizedSubs = Array.isArray(subCategoriesRaw)
        ? subCategoriesRaw
        : (subCategoriesRaw?.subCategories || subCategoriesRaw?.data || subCategoriesRaw?.subcategories || []);

      setCategories(normalizedCats);
      setSubCategories(normalizedSubs);
      
      // Fetch subjects for all subcategories
      const allSubjects = [];
      for (const subCat of normalizedSubs) {
        if (!subCat || !subCat._id) continue;
        try {
          const categoryId = subCat.category?._id || subCat.category;
          if (categoryId) {
            const subjects = await subjectAPI.getSubjectsByCategoryAndSub(categoryId, subCat._id);
            const subjectsList = Array.isArray(subjects) ? subjects : (subjects?.data || subjects?.subjects || []);
            allSubjects.push(...subjectsList.map(s => ({ ...s, subCategoryId: subCat._id })));
          }
        } catch (err) {
          // ignore individual subcategory subject load errors
        }
      }
      setSubjects(allSubjects);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const subCategoryData = {
        category: formData.category,
        name: formData.name,
        type: formData.type,
      };

      if (formData.type === 'age') {
        subCategoryData.startAge = parseInt(formData.startAge);
        subCategoryData.endAge = parseInt(formData.endAge);
      } else {
        subCategoryData.batchValue = formData.batchValue;
      }

      if (editingSubCategory) {
        await subCategoryAPI.updateSubCategory(editingSubCategory._id, subCategoryData);
        alert('Sub-category updated successfully!');
      } else {
        await subCategoryAPI.createSubCategory(subCategoryData);
        alert('Sub-category created successfully!');
      }
      
      setShowAddModal(false);
      setEditingSubCategory(null);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error saving sub-category:', error);
      alert(error.response?.data?.message || 'Failed to save sub-category');
    }
  };

  const handleDelete = async (subCategoryId) => {
    if (!confirm('Are you sure you want to delete this sub-category?')) {
      return;
    }

    try {
      await subCategoryAPI.deleteSubCategory(subCategoryId);
      alert('Sub-category deleted successfully!');
      fetchData();
    } catch (error) {
      console.error('Error deleting sub-category:', error);
      alert('Failed to delete sub-category');
    }
  };

  const handleEdit = (subCategory) => {
    setEditingSubCategory(subCategory);
    setFormData({
      category: subCategory.category._id || subCategory.category,
      name: subCategory.name,
      type: subCategory.type,
      startAge: subCategory.startAge || '',
      endAge: subCategory.endAge || '',
      batchValue: subCategory.batchValue || '',
    });
    setShowAddModal(true);
  };

  const resetForm = () => {
    setFormData({
      category: '',
      name: '',
      type: 'age',
      startAge: '',
      endAge: '',
      batchValue: '',
    });
  };

  const resetSubjectForm = () => {
    setSubjectFormData({
      name: '',
      category: '',
      subCategory: '',
    });
  };

  const handleSubjectSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingSubject) {
        await subjectAPI.updateSubject(editingSubject._id, subjectFormData);
        alert('Subject updated successfully!');
      } else {
        await subjectAPI.createSubject(subjectFormData);
        alert('Subject created successfully!');
      }
      
      setShowSubjectModal(false);
      setEditingSubject(null);
      resetSubjectForm();
      fetchData();
    } catch (error) {
      console.error('Error saving subject:', error);
      alert(error.response?.data?.message || 'Failed to save subject');
    }
  };

  const handleDeleteSubject = async (subjectId) => {
    if (!confirm('Are you sure you want to delete this subject?')) {
      return;
    }

    try {
      await subjectAPI.deleteSubject(subjectId);
      alert('Subject deleted successfully!');
      fetchData();
    } catch (error) {
      console.error('Error deleting subject:', error);
      alert('Failed to delete subject');
    }
  };

  const handleAddSubject = (subCategory, categoryId) => {
    setSelectedSubCategory(subCategory);
    setSubjectFormData({
      name: '',
      category: categoryId,
      subCategory: subCategory._id,
    });
    setEditingSubject(null);
    setShowSubjectModal(true);
  };

  const handleEditSubject = (subject) => {
    setEditingSubject(subject);
    setSubjectFormData({
      name: subject.name,
      category: subject.category._id || subject.category,
      subCategory: subject.subCategory._id || subject.subCategory,
    });
    setShowSubjectModal(true);
  };

  const toggleSubCategory = (subCatId) => {
    setExpandedSubCategories(prev => ({
      ...prev,
      [subCatId]: !prev[subCatId]
    }));
  };

  const getSubCategoriesByCategory = (categoryId) => {
    return subCategories.filter(sub => 
      (sub.category?._id === categoryId || sub.category === categoryId)
    );
  };

  const getSubjectsBySubCategory = (subCategoryId) => {
    return subjects.filter(sub => sub.subCategoryId === subCategoryId);
  };

  const safeCategories = Array.isArray(categories) ? categories : [];
  const filteredCategories = searchQuery
    ? safeCategories.filter(cat =>
        cat?.name && cat.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : safeCategories;

  if (loading) {
    return (
      <div className="subcategories-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading subcategories...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="subcategories-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Sub-Categories Management</h1>
          <p className="page-description">Manage subcategories under main categories</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchData} variant="outline">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          <Button 
            className="btn-primary"
            onClick={() => {
              setEditingSubCategory(null);
              resetForm();
              setShowAddModal(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Add Sub-Category
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {filteredCategories.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No categories found. Please create categories first.
        </div>
      ) : (
        <div className="categories-section">
          {filteredCategories.map((category) => {
            const categorySubs = getSubCategoriesByCategory(category._id);
            
            return (
              <Card key={category._id} className="category-section">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FolderTree className="w-5 h-5 text-purple-600" />
                      {category.name}
                    </div>
                    <Badge className="bg-purple-100 text-purple-700">
                      {categorySubs.length} Sub-categories
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {categorySubs.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      No subcategories yet. Click "Add Sub-Category" to create one.
                    </div>
                  ) : (
                    <div className="subcategories-grid">
                      {categorySubs.map((sub) => {
                        const subjectsList = getSubjectsBySubCategory(sub._id);
                        const isExpanded = expandedSubCategories[sub._id];
                        
                        return (
                          <div key={sub._id} className="subcategory-card-container">
                            <div className="subcategory-card">
                              <div className="subcategory-info">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => toggleSubCategory(sub._id)}
                                    className="p-1 hover:bg-gray-100 rounded"
                                  >
                                    {isExpanded ? (
                                      <ChevronDown className="w-4 h-4" />
                                    ) : (
                                      <ChevronRight className="w-4 h-4" />
                                    )}
                                  </button>
                                  <h4 className="subcategory-name">{sub.name}</h4>
                                </div>
                                <div className="flex gap-2 items-center mt-1">
                                  <Badge variant="outline" className="text-xs">
                                    {sub.type === 'age' ? 'Age-Based' : 'Batch-Based'}
                                  </Badge>
                                  {sub.type === 'age' ? (
                                    <span className="text-xs text-gray-500">
                                      Age: {sub.startAge}-{sub.endAge}
                                    </span>
                                  ) : (
                                    <span className="text-xs text-gray-500">
                                      Batch: {sub.batchValue}
                                    </span>
                                  )}
                                  <Badge className="bg-blue-100 text-blue-700 text-xs">
                                    {subjectsList.length} Subjects
                                  </Badge>
                                </div>
                              </div>
                              <div className="subcategory-actions">
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => handleAddSubject(sub, category._id)}
                                  title="Add Subject"
                                >
                                  <Plus className="w-4 h-4 text-green-600" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => handleEdit(sub)}
                                >
                                  <Edit2 className="w-4 h-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => handleDelete(sub._id)}
                                >
                                  <Trash2 className="w-4 h-4 text-red-500" />
                                </Button>
                              </div>
                            </div>
                            
                            {/* Subjects List */}
                            {isExpanded && (
                              <div className="subjects-list">
                                {subjectsList.length === 0 ? (
                                  <div className="text-center py-4 text-gray-400 text-sm">
                                    No subjects yet. Click + to add subjects.
                                  </div>
                                ) : (
                                  <div className="space-y-2">
                                    {subjectsList.map((subject) => (
                                      <div key={subject._id} className="subject-item">
                                        <div className="flex items-center gap-2">
                                          <BookOpen className="w-4 h-4 text-blue-500" />
                                          <span className="text-sm font-medium">{subject.name}</span>
                                        </div>
                                        <div className="flex gap-1">
                                          <Button 
                                            variant="ghost" 
                                            size="sm"
                                            onClick={() => handleEditSubject(subject)}
                                          >
                                            <Edit2 className="w-3 h-3" />
                                          </Button>
                                          <Button 
                                            variant="ghost" 
                                            size="sm"
                                            onClick={() => handleDeleteSubject(subject._id)}
                                          >
                                            <Trash2 className="w-3 h-3 text-red-500" />
                                          </Button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">
              {editingSubCategory ? 'Edit Sub-Category' : 'Add New Sub-Category'}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Category</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Sub-Category Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Physics - Class 10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Type *
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="age">Age-Based</option>
                    <option value="batch">Batch-Based</option>
                  </select>
                </div>

                {formData.type === 'age' ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Start Age *
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        max="25"
                        value={formData.startAge}
                        onChange={(e) => setFormData({ ...formData, startAge: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="10"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        End Age *
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        max="25"
                        value={formData.endAge}
                        onChange={(e) => setFormData({ ...formData, endAge: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="15"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Batch Value *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.batchValue}
                      onChange={(e) => setFormData({ ...formData, batchValue: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Batch 2024"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-2 mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingSubCategory(null);
                    resetForm();
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 btn-primary">
                  {editingSubCategory ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Subject Modal */}
      {showSubjectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">
              {editingSubject ? 'Edit Subject' : 'Add New Subject'}
            </h2>
            <form onSubmit={handleSubjectSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Subject Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={subjectFormData.name}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Physics, Chemistry, Biology"
                  />
                </div>

                {!editingSubject && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Category
                      </label>
                      <select
                        disabled
                        value={subjectFormData.category}
                        className="w-full px-3 py-2 border rounded-lg bg-gray-100"
                      >
                        {categories.map((cat) => (
                          <option key={cat._id} value={cat._id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Sub-Category
                      </label>
                      <input
                        type="text"
                        disabled
                        value={selectedSubCategory?.name || ''}
                        className="w-full px-3 py-2 border rounded-lg bg-gray-100"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex gap-2 mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowSubjectModal(false);
                    setEditingSubject(null);
                    resetSubjectForm();
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 btn-primary">
                  {editingSubject ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
