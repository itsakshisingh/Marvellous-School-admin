import { useEffect, useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  GraduationCap,
  Users,
  TrendingUp,
  X,
  Calendar,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import * as classAPI from '@/api/class.api';
import * as batchAPI from '@/api/batch.api';
import * as levelAPI from '@/api/level.api';

export default function Classes() {
  const [classes, setClasses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);

  const [classSearch, setClassSearch] = useState('');
  const [batchSearch, setBatchSearch] = useState('');
  const [levelSearch, setLevelSearch] = useState('');

  // Modal state: 'class' | 'batch' | 'level' | null
  const [modalType, setModalType] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    isActive: true,
  });

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [classesData, batchesData, levelsData] = await Promise.all([
        classAPI.getAllClasses(),
        batchAPI.getAllBatches(),
        levelAPI.getAllLevels(),
      ]);
      setClasses(Array.isArray(classesData) ? classesData : classesData?.classes || []);
      setBatches(Array.isArray(batchesData) ? batchesData : batchesData?.batches || []);
      setLevels(Array.isArray(levelsData) ? levelsData : levelsData?.levels || []);
    } catch (err) {
      console.error('Failed to load classes/batches/levels:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredClasses = useMemo(
    () => classes.filter((c) => c.name?.toLowerCase().includes(classSearch.toLowerCase())),
    [classes, classSearch]
  );

  const filteredBatches = useMemo(
    () => batches.filter((b) => b.name?.toLowerCase().includes(batchSearch.toLowerCase())),
    [batches, batchSearch]
  );

  const filteredLevels = useMemo(
    () => levels.filter((l) => l.name?.toLowerCase().includes(levelSearch.toLowerCase())),
    [levels, levelSearch]
  );

  const openModal = (type, item = null) => {
    setModalType(type);
    setEditingItem(item);
    if (item) {
      setForm({
        name: item.name || '',
        description: item.description || '',
        startDate: item.startDate ? new Date(item.startDate).toISOString().slice(0, 10) : '',
        endDate: item.endDate ? new Date(item.endDate).toISOString().slice(0, 10) : '',
        isActive: item.isActive ?? true,
      });
    } else {
      setForm({
        name: '',
        description: '',
        startDate: '',
        endDate: '',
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
      if (modalType === 'class') {
        const payload = {
          name: form.name.trim(),
          description: form.description.trim(),
          isActive: form.isActive,
        };
        if (editingItem) {
          await classAPI.updateClass(editingItem._id, payload);
        } else {
          await classAPI.createClass(payload);
        }
      } else if (modalType === 'batch') {
        const payload = {
          name: form.name.trim(),
          description: form.description.trim(),
          startDate: form.startDate || undefined,
          endDate: form.endDate || undefined,
          isActive: form.isActive,
        };
        if (editingItem) {
          await batchAPI.updateBatch(editingItem._id, payload);
        } else {
          await batchAPI.createBatch(payload);
        }
      } else if (modalType === 'level') {
        const payload = {
          name: form.name.trim(),
          description: form.description.trim(),
          isActive: form.isActive,
        };
        if (editingItem) {
          await levelAPI.updateLevel(editingItem._id, payload);
        } else {
          await levelAPI.createLevel(payload);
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

  const handleDelete = async (type, item) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      if (type === 'class') await classAPI.deleteClass(item._id);
      else if (type === 'batch') await batchAPI.deleteBatch(item._id);
      else if (type === 'level') await levelAPI.deleteLevel(item._id);
      fetchAllData();
    } catch (err) {
      console.error('Delete error:', err);
      alert(err.response?.data?.message || 'Failed to delete');
    }
  };

  const formatDate = (d) => {
    if (!d) return null;
    try {
      return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return null;
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">Classes, Batches &amp; Levels</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage student eligibility groups in one place — used dynamically in Exam Creation and Student Preferences.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
            <GraduationCap size={14} /> Classes (e.g., 8th, 9th, 10th)
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            <Users size={14} /> Batches (e.g., Foundation 2025)
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <TrendingUp size={14} /> Levels (e.g., Level 1, Beginner)
          </span>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading classes, batches, and levels...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* COLUMN 1: CLASSES */}
          <Card className="border-2 border-indigo-100 shadow-sm">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <GraduationCap size={18} className="text-indigo-600" />
                  Classes ({filteredClasses.length})
                </h2>
                <Button size="sm" onClick={() => openModal('class')} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  <Plus size={15} className="mr-1" /> Add
                </Button>
              </div>

              <div className="relative">
                <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search classes..."
                  value={classSearch}
                  onChange={(e) => setClassSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                {filteredClasses.length === 0 ? (
                  <div className="text-center py-8 text-sm text-gray-400">No classes found.</div>
                ) : (
                  filteredClasses.map((cls) => (
                    <div
                      key={cls._id}
                      className="p-3 rounded-xl border border-gray-200 bg-white hover:border-indigo-300 transition-all flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-gray-900 truncate">{cls.name}</div>
                        {cls.description && (
                          <div className="text-xs text-gray-500 truncate mt-0.5">{cls.description}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => openModal('class', cls)}
                          className="p-1.5 text-gray-500 hover:text-indigo-600 rounded-md hover:bg-indigo-50"
                          title="Edit Class"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete('class', cls)}
                          className="p-1.5 text-gray-500 hover:text-red-600 rounded-md hover:bg-red-50"
                          title="Delete Class"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* COLUMN 2: BATCHES */}
          <Card className="border-2 border-blue-100 shadow-sm">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Users size={18} className="text-blue-600" />
                  Batches ({filteredBatches.length})
                </h2>
                <Button size="sm" onClick={() => openModal('batch')} className="bg-blue-600 hover:bg-blue-700 text-white">
                  <Plus size={15} className="mr-1" /> Add
                </Button>
              </div>

              <div className="relative">
                <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search batches..."
                  value={batchSearch}
                  onChange={(e) => setBatchSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                {filteredBatches.length === 0 ? (
                  <div className="text-center py-8 text-sm text-gray-400">No batches found.</div>
                ) : (
                  filteredBatches.map((batch) => (
                    <div
                      key={batch._id}
                      className="p-3 rounded-xl border border-gray-200 bg-white hover:border-blue-300 transition-all flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-gray-900 truncate">{batch.name}</div>
                        {(batch.startDate || batch.endDate) && (
                          <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                            <Calendar size={12} />
                            <span>
                              {formatDate(batch.startDate) || '—'} to {formatDate(batch.endDate) || '—'}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => openModal('batch', batch)}
                          className="p-1.5 text-gray-500 hover:text-blue-600 rounded-md hover:bg-blue-50"
                          title="Edit Batch"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete('batch', batch)}
                          className="p-1.5 text-gray-500 hover:text-red-600 rounded-md hover:bg-red-50"
                          title="Delete Batch"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* COLUMN 3: LEVELS */}
          <Card className="border-2 border-emerald-100 shadow-sm">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <TrendingUp size={18} className="text-emerald-600" />
                  Levels ({filteredLevels.length})
                </h2>
                <Button size="sm" onClick={() => openModal('level')} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  <Plus size={15} className="mr-1" /> Add
                </Button>
              </div>

              <div className="relative">
                <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search levels..."
                  value={levelSearch}
                  onChange={(e) => setLevelSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                {filteredLevels.length === 0 ? (
                  <div className="text-center py-8 text-sm text-gray-400">No levels found.</div>
                ) : (
                  filteredLevels.map((lvl) => (
                    <div
                      key={lvl._id}
                      className="p-3 rounded-xl border border-gray-200 bg-white hover:border-emerald-300 transition-all flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-gray-900 truncate">{lvl.name}</div>
                        <div className="mt-1 flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={`text-[11px] ${
                              lvl.isActive !== false
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {lvl.isActive !== false ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => openModal('level', lvl)}
                          className="p-1.5 text-gray-500 hover:text-emerald-600 rounded-md hover:bg-emerald-50"
                          title="Edit Level"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete('level', lvl)}
                          className="p-1.5 text-gray-500 hover:text-red-600 rounded-md hover:bg-red-50"
                          title="Delete Level"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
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
                {modalType === 'class' ? 'Class' : modalType === 'batch' ? 'Batch' : 'Level'}
              </h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {modalType === 'class' ? 'Class' : modalType === 'batch' ? 'Batch' : 'Level'} Name *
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

              {modalType === 'batch' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                    <input
                      type="date"
                      value={form.endDate}
                      onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}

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
