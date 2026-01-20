import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, FolderTree, RefreshCw, Search, BookOpen } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import categoryAPI from '@/api/category.api';
import './Categories.css';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    minAge: '',
    maxAge: '',
    allowedClasses: [],
    isActive: true,
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await categoryAPI.getAllCategories();
      setCategories(data);
    } catch (error) {
      console.error('Error fetching categories:', error);
      alert('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const categoryData = {
        ...formData,
        minAge: parseInt(formData.minAge),
        maxAge: parseInt(formData.maxAge),
      };

      if (editingCategory) {
        await categoryAPI.updateCategory(editingCategory._id, categoryData);
        alert('Category updated successfully!');
      } else {
        await categoryAPI.createCategory(categoryData);
        alert('Category created successfully!');
      }
      
      setShowAddModal(false);
      setEditingCategory(null);
      resetForm();
      fetchCategories();
    } catch (error) {
      console.error('Error saving category:', error);
      alert('Failed to save category');
    }
  };

  const handleDelete = async (categoryId) => {
    if (!confirm('Are you sure you want to delete this category? This action cannot be undone.')) {
      return;
    }

    try {
      await categoryAPI.deleteCategory(categoryId);
      alert('Category deleted successfully!');
      fetchCategories();
    } catch (error) {
      console.error('Error deleting category:', error);
      alert('Failed to delete category');
    }
  };

  const handleEdit = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || '',
      minAge: category.minAge,
      maxAge: category.maxAge,
      allowedClasses: category.allowedClasses || [],
      isActive: category.isActive,
    });
    setShowAddModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      minAge: '',
      maxAge: '',
      allowedClasses: [],
      isActive: true,
    });
  };

  const handleClassToggle = (className) => {
    setFormData(prev => ({
      ...prev,
      allowedClasses: prev.allowedClasses.includes(className)
        ? prev.allowedClasses.filter(c => c !== className)
        : [...prev.allowedClasses, className]
    }));
  };

  const filteredCategories = searchQuery
    ? categories.filter(cat =>
        cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cat.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : categories;

  if (loading) {
    return (
      <div className="categories-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading categories...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="categories-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Categories Management</h1>
          <p className="page-description">Manage exam categories and subcategories</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchCategories} variant="outline">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          <Button 
            className="btn-primary"
            onClick={() => {
              setEditingCategory(null);
              resetForm();
              setShowAddModal(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Add Category
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute w-4 h-4 text-gray-400 transform -translate-y-1/2 left-3 top-1/2" />
          <input
            type="text"
            placeholder="Search categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full py-2 pl-10 pr-4 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {filteredCategories.length === 0 ? (
        <div className="py-12 text-center text-gray-500">
          {searchQuery ? 'No categories found matching your search' : 'No categories available. Click "Add Category" to create one.'}
        </div>
      ) : (
        <div className="categories-grid">
          {filteredCategories.map((category) => (
            <Card key={category._id} className="category-card">
              <CardHeader>
                <div className="category-header">
                  <div className="category-icon">
                    <FolderTree className="w-6 h-6" />
                  </div>
                  <div className="category-actions">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleEdit(category)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleDelete(category._id)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <h3 className="category-name">{category.name}</h3>
                <p className="category-description">
                  {category.description || 'No description available'}
                </p>
                <div className="category-stats">
                  <span>Age: {category.minAge}-{category.maxAge}</span>
                  <span>•</span>
                  <span>{category.allowedClasses?.length || 0} Classes</span>
                </div>
                <div className="mt-2">
                  <span className={`px-2 py-1 rounded text-xs ${
                    category.isActive 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {category.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="mb-4 text-xl font-bold">
              {editingCategory ? 'Edit Category' : 'Add New Category'}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block mb-1 text-sm font-medium">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Mathematics"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-sm font-medium">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Category description"
                    rows="3"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block mb-1 text-sm font-medium">
                      Min Age *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="25"
                      value={formData.minAge}
                      onChange={(e) => setFormData({ ...formData, minAge: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="6"
                    />
                  </div>

                  <div>
                    <label className="block mb-1 text-sm font-medium">
                      Max Age *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="25"
                      value={formData.maxAge}
                      onChange={(e) => setFormData({ ...formData, maxAge: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="18"
                    />
                  </div>
                </div>

                <div>
                  <label className="block mb-2 text-sm font-medium">
                    Allowed Classes *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'].map(className => (
                      <label key={className} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.allowedClasses.includes(className)}
                          onChange={() => handleClassToggle(className)}
                          className="rounded"
                        />
                        <span className="text-sm">{className}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded"
                  />
                  <label htmlFor="isActive" className="text-sm font-medium cursor-pointer">
                    Active
                  </label>
                </div>
              </div>

              <div className="flex gap-2 mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingCategory(null);
                    resetForm();
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 btn-primary">
                  {editingCategory ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
