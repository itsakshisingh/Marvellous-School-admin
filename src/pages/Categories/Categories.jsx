import { useEffect, useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  FolderTree,
  Layers,
  BookOpen,
  ChevronRight,
  CheckCircle2,
  X,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import * as categoryAPI from '@/api/category.api';
import * as subCategoryAPI from '@/api/subCategory.api';
import * as subjectAPI from '@/api/subject.api';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Selected parent filters for the 3-step hierarchy
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState('');

  // Search terms per column
  const [catSearch, setCatSearch] = useState('');
  const [subSearch, setSubSearch] = useState('');
  const [subjSearch, setSubjSearch] = useState('');

  // Modals: 'category' | 'subCategory' | 'subject' | null
  const [modalType, setModalType] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  // Unified form state
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: '',
    subCategory: '',
    isActive: true,
  });

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [catsData, subsData, subjsData] = await Promise.all([
        categoryAPI.getAllCategories(),
        subCategoryAPI.getAllSubCategories(),
        subjectAPI.getAllSubjects(),
      ]);
      const cats = Array.isArray(catsData) ? catsData : catsData?.categories || [];
      const subs = Array.isArray(subsData) ? subsData : subsData?.subCategories || [];
      const subjs = Array.isArray(subjsData) ? subjsData : subjsData?.subjects || [];
      setCategories(cats);
      setSubCategories(subs);
      setSubjects(subjs);
    } catch (err) {
      console.error('Failed to load categories/subcategories/subjects:', err);
    } finally {
      setLoading(false);
    }
  };

  const selectedCategory = useMemo(
    () => categories.find((c) => c._id === selectedCategoryId) || null,
    [categories, selectedCategoryId]
  );

  const selectedSubCategory = useMemo(
    () => subCategories.find((s) => s._id === selectedSubCategoryId) || null,
    [subCategories, selectedSubCategoryId]
  );

  const filteredCategories = useMemo(() => {
    return categories.filter((c) =>
      c.name?.toLowerCase().includes(catSearch.toLowerCase())
    );
  }, [categories, catSearch]);

  const filteredSubCategories = useMemo(() => {
    return subCategories.filter((s) => {
      const catId = s.category?._id || s.category;
      if (selectedCategoryId && catId !== selectedCategoryId) return false;
      if (subSearch && !s.name?.toLowerCase().includes(subSearch.toLowerCase())) return false;
      return true;
    });
  }, [subCategories, selectedCategoryId, subSearch]);

  const filteredSubjects = useMemo(() => {
    return subjects.filter((subj) => {
      const catId = subj.category?._id || subj.category;
      const subId = subj.subCategory?._id || subj.subCategory;
      if (selectedCategoryId && catId !== selectedCategoryId) return false;
      if (selectedSubCategoryId && subId !== selectedSubCategoryId) return false;
      if (subjSearch && !subj.name?.toLowerCase().includes(subjSearch.toLowerCase())) return false;
      return true;
    });
  }, [subjects, selectedCategoryId, selectedSubCategoryId, subjSearch]);

  const openModal = (type, item = null) => {
    setModalType(type);
    setEditingItem(item);
    if (item) {
      setForm({
        name: item.name || '',
        description: item.description || '',
        category: item.category?._id || item.category || selectedCategoryId || '',
        subCategory: item.subCategory?._id || item.subCategory || selectedSubCategoryId || '',
        isActive: item.isActive ?? true,
      });
    } else {
      setForm({
        name: '',
        description: '',
        category: selectedCategoryId || '',
        subCategory: selectedSubCategoryId || '',
        isActive: true,
      });
    }
  };

  const closeModal = () => {
    setModalType(null);
    setEditingItem(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      if (modalType === 'category') {
        const payload = {
          name: form.name.trim(),
          description: form.description.trim(),
          isActive: form.isActive,
        };
        if (editingItem) {
          await categoryAPI.updateCategory(editingItem._id, payload);
        } else {
          const created = await categoryAPI.createCategory(payload);
          const newId = created?._id || created?.category?._id;
          if (newId) {
            setSelectedCategoryId(newId);
            setSelectedSubCategoryId('');
          }
        }
      } else if (modalType === 'subCategory') {
        if (!form.category) {
          alert('Please select a Category first.');
          setSaving(false);
          return;
        }
        const payload = {
          name: form.name.trim(),
          category: form.category,
          description: form.description.trim(),
        };
        if (editingItem) {
          await subCategoryAPI.updateSubCategory(editingItem._id, payload);
        } else {
          const created = await subCategoryAPI.createSubCategory(payload);
          const newId = created?._id || created?.subCategory?._id;
          if (newId) setSelectedSubCategoryId(newId);
        }
      } else if (modalType === 'subject') {
        if (!form.category) {
          alert('Please select a Category first.');
          setSaving(false);
          return;
        }
        const payload = {
          name: form.name.trim(),
          category: form.category,
          subCategory: form.subCategory || undefined,
          description: form.description.trim(),
        };
        if (editingItem) {
          await subjectAPI.updateSubject(editingItem._id, payload);
        } else {
          await subjectAPI.createSubject(payload);
        }
      }
      closeModal();
      await fetchAllData();
    } catch (err) {
      console.error('Save error:', err);
      alert(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (type, item, e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      if (type === 'category') {
        await categoryAPI.deleteCategory(item._id);
        if (selectedCategoryId === item._id) {
          setSelectedCategoryId('');
          setSelectedSubCategoryId('');
        }
      } else if (type === 'subCategory') {
        await subCategoryAPI.deleteSubCategory(item._id);
        if (selectedSubCategoryId === item._id) {
          setSelectedSubCategoryId('');
        }
      } else if (type === 'subject') {
        await subjectAPI.deleteSubject(item._id);
      }
      fetchAllData();
    } catch (err) {
      console.error('Delete error:', err);
      alert(err.response?.data?.message || 'Failed to delete');
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header & Step Guide */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Categories, Sub-Categories &amp; Subjects</h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage your academic structure in 3 simple steps from left to right.
            </p>
          </div>
          {(selectedCategoryId || selectedSubCategoryId) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedCategoryId('');
                setSelectedSubCategoryId('');
              }}
            >
              Show All (Clear Selection)
            </Button>
          )}
        </div>

        {/* Visual 3-Step Flow */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
            <FolderTree size={14} /> Step 1: Create Category
          </span>
          <ChevronRight size={16} className="text-gray-400" />
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
            <Layers size={14} /> Step 2: Select Category &amp; Add Sub-Category
          </span>
          <ChevronRight size={16} className="text-gray-400" />
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <BookOpen size={14} /> Step 3: Select Sub-Category &amp; Add Subject
          </span>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading academic structure...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* COLUMN 1: CATEGORIES */}
          <Card className="border-2 border-indigo-100 shadow-sm">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Step 1</span>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <FolderTree size={18} className="text-indigo-600" />
                    Categories ({filteredCategories.length})
                  </h2>
                </div>
                <Button size="sm" onClick={() => openModal('category')} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  <Plus size={15} className="mr-1" /> Add
                </Button>
              </div>

              <div className="relative">
                <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search categories..."
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                {filteredCategories.length === 0 ? (
                  <div className="text-center py-8 text-sm text-gray-400">
                    No categories yet. Click &quot;Add&quot; to create one.
                  </div>
                ) : (
                  filteredCategories.map((cat) => {
                    const isSelected = selectedCategoryId === cat._id;
                    const subCount = subCategories.filter((s) => (s.category?._id || s.category) === cat._id).length;
                    return (
                      <div
                        key={cat._id}
                        onClick={() => {
                          setSelectedCategoryId(isSelected ? '' : cat._id);
                          setSelectedSubCategoryId('');
                        }}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-indigo-50 border-indigo-500 shadow-sm'
                            : 'bg-white border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-gray-900 flex items-center gap-1.5 truncate">
                            {isSelected && <CheckCircle2 size={15} className="text-indigo-600 flex-shrink-0" />}
                            <span className="truncate">{cat.name}</span>
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5">
                            {subCount} sub-categor{subCount === 1 ? 'y' : 'ies'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openModal('category', cat);
                            }}
                            className="p-1.5 text-gray-500 hover:text-indigo-600 rounded-md hover:bg-indigo-50"
                            title="Edit Category"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={(e) => handleDelete('category', cat, e)}
                            className="p-1.5 text-gray-500 hover:text-red-600 rounded-md hover:bg-red-50"
                            title="Delete Category"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          {/* COLUMN 2: SUB-CATEGORIES */}
          <Card className="border-2 border-purple-100 shadow-sm">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600">Step 2</span>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Layers size={18} className="text-purple-600" />
                    Sub-Categories ({filteredSubCategories.length})
                  </h2>
                </div>
                <Button size="sm" onClick={() => openModal('subCategory')} className="bg-purple-600 hover:bg-purple-700 text-white">
                  <Plus size={15} className="mr-1" /> Add
                </Button>
              </div>

              {selectedCategory && (
                <div className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg flex items-center justify-between">
                  <span>Filtered by Category: <strong>{selectedCategory.name}</strong></span>
                  <button onClick={() => { setSelectedCategoryId(''); setSelectedSubCategoryId(''); }} className="hover:underline">
                    Clear
                  </button>
                </div>
              )}

              <div className="relative">
                <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search sub-categories..."
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                {filteredSubCategories.length === 0 ? (
                  <div className="text-center py-8 text-sm text-gray-400">
                    {selectedCategory
                      ? `No sub-categories under "${selectedCategory.name}". Click "Add" to create one.`
                      : 'No sub-categories found.'}
                  </div>
                ) : (
                  filteredSubCategories.map((sub) => {
                    const isSelected = selectedSubCategoryId === sub._id;
                    const subjCount = subjects.filter((s) => (s.subCategory?._id || s.subCategory) === sub._id).length;
                    const parentName = sub.category?.name || categories.find((c) => c._id === sub.category)?.name;
                    return (
                      <div
                        key={sub._id}
                        onClick={() => setSelectedSubCategoryId(isSelected ? '' : sub._id)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-purple-50 border-purple-500 shadow-sm'
                            : 'bg-white border-gray-200 hover:border-purple-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-gray-900 flex items-center gap-1.5 truncate">
                            {isSelected && <CheckCircle2 size={15} className="text-purple-600 flex-shrink-0" />}
                            <span className="truncate">{sub.name}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            {parentName && (
                              <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700">
                                {parentName}
                              </Badge>
                            )}
                            <span className="text-xs text-gray-500">{subjCount} subject{subjCount === 1 ? '' : 's'}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openModal('subCategory', sub);
                            }}
                            className="p-1.5 text-gray-500 hover:text-purple-600 rounded-md hover:bg-purple-50"
                            title="Edit Sub-Category"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={(e) => handleDelete('subCategory', sub, e)}
                            className="p-1.5 text-gray-500 hover:text-red-600 rounded-md hover:bg-red-50"
                            title="Delete Sub-Category"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          {/* COLUMN 3: SUBJECTS */}
          <Card className="border-2 border-emerald-100 shadow-sm">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Step 3</span>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <BookOpen size={18} className="text-emerald-600" />
                    Subjects ({filteredSubjects.length})
                  </h2>
                </div>
                <Button size="sm" onClick={() => openModal('subject')} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  <Plus size={15} className="mr-1" /> Add
                </Button>
              </div>

              {(selectedCategory || selectedSubCategory) && (
                <div className="text-xs bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-lg flex items-center justify-between">
                  <span className="truncate">
                    {selectedCategory?.name || 'All'}
                    {selectedSubCategory ? ` → ${selectedSubCategory.name}` : ''}
                  </span>
                  {selectedSubCategory && (
                    <button onClick={() => setSelectedSubCategoryId('')} className="hover:underline ml-2 flex-shrink-0">
                      Clear Sub
                    </button>
                  )}
                </div>
              )}

              <div className="relative">
                <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search subjects..."
                  value={subjSearch}
                  onChange={(e) => setSubjSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                {filteredSubjects.length === 0 ? (
                  <div className="text-center py-8 text-sm text-gray-400">
                    No subjects found. Click &quot;Add&quot; to create one.
                  </div>
                ) : (
                  filteredSubjects.map((subj) => {
                    const catName = subj.category?.name || categories.find((c) => c._id === subj.category)?.name;
                    const subName = subj.subCategory?.name || subCategories.find((s) => s._id === subj.subCategory)?.name;
                    return (
                      <div
                        key={subj._id}
                        className="p-3 rounded-xl border border-gray-200 bg-white hover:border-emerald-300 transition-all flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-gray-900 truncate">{subj.name}</div>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            {catName && (
                              <Badge variant="outline" className="text-[11px] bg-indigo-50 text-indigo-700 border-indigo-200">
                                {catName}
                              </Badge>
                            )}
                            {subName && (
                              <Badge variant="outline" className="text-[11px] bg-purple-50 text-purple-700 border-purple-200">
                                {subName}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openModal('subject', subj);
                            }}
                            className="p-1.5 text-gray-500 hover:text-emerald-600 rounded-md hover:bg-emerald-50"
                            title="Edit Subject"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={(e) => handleDelete('subject', subj, e)}
                            className="p-1.5 text-gray-500 hover:text-red-600 rounded-md hover:bg-red-50"
                            title="Delete Subject"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Unified Add / Edit Modal */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeModal}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="text-lg font-bold text-gray-900">
                {editingItem ? 'Edit ' : 'Create '}
                {modalType === 'category' ? 'Category' : modalType === 'subCategory' ? 'Sub-Category' : 'Subject'}
              </h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {(modalType === 'subCategory' || modalType === 'subject') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value, subCategory: '' })}
                    required
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {modalType === 'subject' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sub-Category</label>
                  <select
                    value={form.subCategory}
                    onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select Sub-Category (Optional)</option>
                    {subCategories
                      .filter((s) => !form.category || (s.category?._id || s.category) === form.category)
                      .map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {modalType === 'category' ? 'Category' : modalType === 'subCategory' ? 'Sub-Category' : 'Subject'} Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  placeholder={`Enter ${modalType} name`}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Optional description"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={closeModal}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  {saving ? 'Saving...' : editingItem ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
