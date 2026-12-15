import { useState, useEffect, useMemo } from 'react';
import { Plus, Upload, FileText, CheckCircle, XCircle, Filter, Search, Edit2, Trash2, Eye } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import * as questionAPI from '@/api/question.api';
import * as categoryAPI from '@/api/category.api';
import * as subCategoryAPI from '@/api/subCategory.api';
import * as subjectAPI from '@/api/subject.api';
import { getPhotoUrl } from '@/lib/utils';
import { hasPermission } from '@/config/permissions';
import RichTextEditor from '@/components/RichTextEditor/RichTextEditor';
import './Questions.css';

export default function Questions() {
  const currentLoggedInRole = useMemo(() => {
    try {
      const uStr = localStorage.getItem('user');
      if (uStr) {
        const u = JSON.parse(uStr);
        return (u.role || '').toLowerCase();
      }
    } catch (_) {}
    return '';
  }, []);

  const canManageQuestions = useMemo(() => hasPermission(currentLoggedInRole, 'MANAGE_QUESTIONS'), [currentLoggedInRole]);

  const [questions, setQuestions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [subCategoryFilter, setSubCategoryFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [stats, setStats] = useState({ total: 0, approved: 0, pending: 0 });
  const [formData, setFormData] = useState({
    questionText: '',
    type: 'mcq_single',
    options: [
      { text: '' },
      { text: '' },
      { text: '' },
      { text: '' },
    ],
    correctAnswer: '',
    marks: 1,
    negativeMarks: 0,
    timeLimit: 60,
    difficulty: 'easy',
    category: '',
    subCategory: '',
    subject: '',
    file: null,
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (categoryFilter || subCategoryFilter || subjectFilter || statusFilter) {
      filterQuestionsData();
    } else {
      fetchData();
    }
  }, [categoryFilter, subCategoryFilter, subjectFilter, statusFilter]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [qRes, cRes, scRes, sRes, statsRes] = await Promise.allSettled([
        questionAPI.getAllQuestions(),
        categoryAPI.getAllCategories(),
        subCategoryAPI.getAllSubCategories(),
        subjectAPI.getAllSubjects(),
        questionAPI.getQuestionStats(),
      ]);

      if (qRes.status === 'fulfilled' && qRes.value) {
        const rawQ = qRes.value?.data || qRes.value?.questions || qRes.value;
        setQuestions(Array.isArray(rawQ) ? rawQ : []);
      }
      if (cRes.status === 'fulfilled' && cRes.value) {
        const rawC = cRes.value?.data || cRes.value?.categories || cRes.value;
        setCategories(Array.isArray(rawC) ? rawC : []);
      }
      if (scRes.status === 'fulfilled' && scRes.value) {
        const rawSC = scRes.value?.data || scRes.value?.subCategories || scRes.value;
        setSubCategories(Array.isArray(rawSC) ? rawSC : []);
      }
      if (sRes.status === 'fulfilled' && sRes.value) {
        const rawS = sRes.value?.data || sRes.value?.subjects || sRes.value;
        setSubjects(Array.isArray(rawS) ? rawS : []);
      }
      if (statsRes.status === 'fulfilled' && statsRes.value) {
        const rawStats = statsRes.value?.data || statsRes.value;
        if (rawStats && typeof rawStats === 'object') {
          setStats(rawStats);
        }
      }
    } catch (error) {
      console.error('Failed to fetch questions data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterQuestionsData = async () => {
    try {
      setLoading(true);
      const filters = {};
      if (categoryFilter) filters.category = categoryFilter;
      if (subCategoryFilter) filters.subCategory = subCategoryFilter;
      if (subjectFilter) filters.subject = subjectFilter;
      if (statusFilter) filters.status = statusFilter;

      const filteredData = await questionAPI.filterQuestions(filters);
      const rawFiltered = filteredData?.data || filteredData?.questions || filteredData;
      setQuestions(Array.isArray(rawFiltered) ? rawFiltered : []);
    } catch (error) {
      console.error('Failed to filter questions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Create FormData for multipart/form-data (file upload)
      const formDataToSend = new FormData();
      
      // Validate correct answer for MCQ types
      if ((formData.type === 'mcq_single' || formData.type === 'mcq_multi') && !String(formData.correctAnswer || '').trim()) {
        alert('Please select at least one correct option using the checkbox.');
        return;
      }

      // Append all fields
      formDataToSend.append('questionText', formData.questionText);
      formDataToSend.append('type', formData.type);
      formDataToSend.append('options', JSON.stringify(formData.options));
      formDataToSend.append('correctAnswer', formData.correctAnswer);
      formDataToSend.append('marks', formData.marks);
      formDataToSend.append('negativeMarks', formData.negativeMarks);
      formDataToSend.append('timeLimit', formData.timeLimit);
      formDataToSend.append('difficulty', formData.difficulty);
      formDataToSend.append('category', formData.category);
      if (formData.subCategory) {
        formDataToSend.append('subCategory', formData.subCategory);
      }
      formDataToSend.append('subject', formData.subject);
      
      // Append file if selected
      if (formData.file) {
        formDataToSend.append('file', formData.file);
      }
      
      if (editingQuestion) {
        await questionAPI.updateQuestion(editingQuestion._id, formDataToSend);
        alert('Question updated successfully!');
      } else {
        await questionAPI.createQuestion(formDataToSend);
        alert('Question created successfully!');
      }
      setShowModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Failed to save question:', error);
      alert(error.response?.data?.message || 'Failed to save question');
    }
  };

  const handleDelete = async (questionId) => {
    if (!confirm('Are you sure you want to delete this question?')) return;
    try {
      await questionAPI.deleteQuestion(questionId);
      alert('Question deleted successfully!');
      fetchData();
    } catch (error) {
      console.error('Failed to delete question:', error);
      alert('Failed to delete question');
    }
  };

  const handleApprove = async (questionId) => {
    try {
      await questionAPI.approveQuestion(questionId);
      alert('Question approved successfully!');
      fetchData();
    } catch (error) {
      console.error('Failed to approve question:', error);
      alert('Failed to approve question');
    }
  };

  const handleReject = async (questionId) => {
    try {
      await questionAPI.rejectQuestion(questionId);
      alert('Question rejected successfully!');
      fetchData();
    } catch (error) {
      console.error('Failed to reject question:', error);
      alert('Failed to reject question');
    }
  };

  const handleEdit = (question) => {
    setEditingQuestion(question);
    setFormData({
      questionText: question.questionText,
      type: question.type,
      options: question.options,
      correctAnswer: question.correctAnswer,
      marks: question.marks,
      negativeMarks: question.negativeMarks,
      timeLimit: question.timeLimit,
      difficulty: question.difficulty,
      category: question.category?._id || question.category,
      subCategory: question.subCategory?._id || question.subCategory,
      subject: question.subject?._id || question.subject,
      file: null,
    });
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingQuestion(null);
    resetForm();
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      questionText: '',
      type: 'mcq_single',
      options: [
        { text: '' },
        { text: '' },
        { text: '' },
        { text: '' },
      ],
      correctAnswer: '',
      marks: 1,
      negativeMarks: 0,
      timeLimit: 60,
      difficulty: 'easy',
      category: '',
      subCategory: '',
      subject: '',
      file: null,
    });
    setEditingQuestion(null);
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...formData.options];
    newOptions[index] = { text: value };
    setFormData({ ...formData, options: newOptions });
  };

  const filteredQuestions = questions.filter((q) =>
    q.questionText.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-100 text-green-700"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-700"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge className="bg-yellow-100 text-yellow-700">Pending</Badge>;
    }
  };

  const getDifficultyBadge = (difficulty) => {
    const colors = {
      easy: 'bg-green-100 text-green-700',
      medium: 'bg-yellow-100 text-yellow-700',
      hard: 'bg-red-100 text-red-700',
    };
    return <Badge className={colors[difficulty]}>{difficulty}</Badge>;
  };

  if (loading) {
    return (
      <div className="questions-page">
        <div className="loading-state">Loading questions...</div>
      </div>
    );
  }

  if (!canManageQuestions) {
    return (
      <div className="questions-page">
        <div className="p-8 text-center bg-white rounded-lg border border-gray-200 shadow-sm mt-6">
          <div className="w-12 h-12 mx-auto mb-3 text-red-500 bg-red-100 rounded-full flex items-center justify-center font-bold text-xl">🔒</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Access Restricted</h2>
          <p className="text-gray-600 max-w-md mx-auto">
            Super Admin has disabled your permission to manage Question Bank & MCQs. Please contact your administrator if you need access.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="questions-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Questions Bank</h1>
          <p className="page-description">
            Manage all questions ({filteredQuestions.length} total)
          </p>
        </div>
        <div className="header-actions">
          {canManageQuestions && (
            <>
              <Button variant="outline" onClick={() => setShowBulkUpload(true)}>
                <Upload className="w-4 h-4" />
                Bulk Upload
              </Button>
              <Button className="btn-primary" onClick={handleAddNew}>
                <Plus className="w-4 h-4" />
                Add Question
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <Card className="stat-card">
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Total Questions</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-value text-green-600">{stats.approved}</div>
          <div className="stat-label">Approved</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-value text-yellow-600">{stats.pending}</div>
          <div className="stat-label">Pending</div>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="filters-container">
            <div className="search-box">
              <Search className="w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search questions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>

            <div className="filter-selects">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="filter-select"
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setSubCategoryFilter('');
                  setSubjectFilter('');
                }}
                className="filter-select"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <select
                value={subCategoryFilter}
                onChange={(e) => {
                  setSubCategoryFilter(e.target.value);
                  setSubjectFilter('');
                }}
                className="filter-select"
                disabled={!categoryFilter}
              >
                <option value="">All Sub Categories</option>
                {subCategories
                  .filter((sub) => sub.category === categoryFilter || sub.category?._id === categoryFilter)
                  .map((sub) => (
                    <option key={sub._id} value={sub._id}>
                      {sub.name}
                    </option>
                  ))}
              </select>

              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="filter-select"
                disabled={!subCategoryFilter}
              >
                <option value="">All Subjects</option>
                {subjects
                  .filter((subj) => subj.subCategory === subCategoryFilter || subj.subCategory?._id === subCategoryFilter)
                  .map((subj) => (
                    <option key={subj._id} value={subj._id}>
                      {subj.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Question</th>
                  <th>Image</th>
                  <th>Type</th>
                  <th>Subject</th>
                  <th>Difficulty</th>
                  <th>Marks</th>
                  <th>Time Limit</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuestions.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="empty-row">
                      <FileText className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                      <p className="text-gray-500">No questions found</p>
                    </td>
                  </tr>
                ) : (
                  filteredQuestions.map((question) => (
                    <tr key={question._id}>
                      <td>
                        <div className="question-preview">
                          <FileText className="w-4 h-4 text-gray-400" />
                          <span>{question.questionText.substring(0, 60)}...</span>
                        </div>
                      </td>
                      <td>
                        {question.questionImage ? (
                          <img
                            src={getPhotoUrl(question.questionImage)}
                            alt="Question"
                            className="object-cover w-12 h-12 rounded"
                            onError={(e) => e.target.style.display = 'none'}
                          />
                        ) : (
                          <span className="text-xs text-gray-400">No image</span>
                        )}
                      </td>
                      <td>{question.type}</td>
                      <td>{question.subject?.name || 'N/A'}</td>
                      <td>{getDifficultyBadge(question.difficulty)}</td>
                      <td>{question.marks}</td>
                      <td>
                        <span className="text-sm text-gray-600">{question.timeLimit}s</span>
                      </td>
                      <td>{getStatusBadge(question.status)}</td>
                      <td>
                        <div className="action-buttons">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(question)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          {question.status === 'pending' && (
                            <>
                              <Button variant="ghost" size="sm" className="text-green-600" onClick={() => handleApprove(question._id)}>
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleReject(question._id)}>
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                          <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDelete(question._id)}>
                            <Trash2 className="w-4 h-4" />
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

      {/* Add/Edit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowModal(false);
            }
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              width: '100%',
              maxWidth: '900px',
              maxHeight: '90vh',
              background: '#f8fafc',
              borderRadius: '16px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: 'white',
                borderBottom: '1px solid #e5e7eb',
                padding: '18px 24px',
              }}
            >
              <div>
                <h2 className="modal-title" style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#111827' }}>
                  {editingQuestion ? 'Edit Question' : 'Add New Question'}
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#6b7280' }}>
                  Select category, write the question, and configure options &amp; answer
                </p>
              </div>
              <button onClick={() => setShowModal(false)} className="modal-close">
                ×
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
            >
              <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
              {/* 1. Category & Subject */}
              <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#1e1b4b', marginBottom: '16px', paddingBottom: '10px', borderBottom: '2px solid #e0e7ff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📚</span> 1. Category &amp; Subject
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Category *</label>
                    <select
                      required
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value, subCategory: '', subject: '' })}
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

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Sub Category</label>
                    <select
                      value={formData.subCategory}
                      onChange={(e) => setFormData({ ...formData, subCategory: e.target.value, subject: '' })}
                      className="form-select"
                      disabled={!formData.category}
                    >
                      <option value="">Select Sub Category</option>
                      {subCategories
                        .filter((sub) => sub.category === formData.category || sub.category?._id === formData.category)
                        .map((sub) => (
                          <option key={sub._id} value={sub._id}>
                            {sub.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Subject *</label>
                    <select
                      required
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      className="form-select"
                      disabled={!formData.category}
                    >
                      <option value="">Select Subject</option>
                      {subjects
                        .filter((subj) => {
                          if (formData.subCategory) {
                            return subj.subCategory === formData.subCategory || subj.subCategory?._id === formData.subCategory;
                          }
                          return subj.category === formData.category || subj.category?._id === formData.category;
                        })
                        .map((subj) => (
                          <option key={subj._id} value={subj._id}>
                            {subj.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 2. Question Content & Image */}
              <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#1e1b4b', marginBottom: '16px', paddingBottom: '10px', borderBottom: '2px solid #e0e7ff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📝</span> 2. Question Text &amp; Media
                </h3>
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                    <label className="form-label" style={{ margin: 0 }}>Question Text *</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
                      <span style={{ fontSize: '11px', color: '#6b7280', marginRight: '4px', fontWeight: '600' }}>Math / Formula:</span>
                      {[
                        { label: 'x²', insert: '<sup>2</sup>' },
                        { label: 'xₙ', insert: '<sub>n</sub>' },
                        { label: '√', insert: '√' },
                        { label: '÷', insert: '÷' },
                        { label: '×', insert: '×' },
                        { label: '±', insert: '±' },
                        { label: '≠', insert: '≠' },
                        { label: '≤', insert: '≤' },
                        { label: '≥', insert: '≥' },
                        { label: 'π', insert: 'π' },
                        { label: 'θ', insert: 'θ' },
                        { label: 'α', insert: 'α' },
                        { label: 'β', insert: 'β' },
                        { label: '°', insert: '°' },
                        { label: '∑', insert: '∑' },
                        { label: '∫', insert: '∫' },
                        { label: '→', insert: '→' },
                        { label: '½', insert: '½' },
                      ].map((sym) => (
                        <button
                          key={sym.label}
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({
                              ...prev,
                              questionText: (prev.questionText || '') + sym.insert,
                            }))
                          }
                          title={`Insert ${sym.label}`}
                          style={{
                            padding: '2px 7px',
                            fontSize: '12px',
                            fontWeight: '600',
                            borderRadius: '6px',
                            border: '1px solid #d1d5db',
                            background: '#f9fafb',
                            color: '#1e1b4b',
                            cursor: 'pointer',
                          }}
                        >
                          {sym.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <RichTextEditor
                    value={formData.questionText}
                    onChange={(value) => setFormData({ ...formData, questionText: value || '' })}
                    placeholder="Write your question, numbers, or formulas here..."
                    minHeight="180px"
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Question Image (Optional)</label>
                  {editingQuestion?.questionImage && (
                    <div className="mb-2">
                      <img
                        src={getPhotoUrl(editingQuestion.questionImage)}
                        alt="Current question"
                        className="object-cover w-28 h-28 border-2 border-gray-200 rounded-lg"
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                      <p className="mt-1 text-xs text-gray-500">Current image</p>
                    </div>
                  )}
                  <input
                    type="file"
                    onChange={(e) => setFormData({ ...formData, file: e.target.files[0] })}
                    accept="image/*"
                    className="form-input"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    {editingQuestion ? 'Upload new image to replace current one (optional)' : 'Upload question image (optional)'}
                  </p>
                </div>
              </div>

              {/* 3. Question Settings */}
              <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#1e1b4b', marginBottom: '16px', paddingBottom: '10px', borderBottom: '2px solid #e0e7ff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>⚙️</span> 3. Question Settings
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Type *</label>
                    <select
                      required
                      value={formData.type}
                      onChange={(e) => {
                        const newType = e.target.value;
                        let newOptions = formData.options;
                        if (newType === 'true_false') {
                          newOptions = [{ text: 'True' }, { text: 'False' }];
                        } else if (newOptions.length !== 4) {
                          newOptions = [{ text: '' }, { text: '' }, { text: '' }, { text: '' }];
                        }
                        setFormData({
                          ...formData,
                          type: newType,
                          options: newOptions,
                          correctAnswer: ''
                        });
                      }}
                      className="form-select"
                    >
                      <option value="mcq_single">MCQ Single</option>
                      <option value="mcq_multi">MCQ Multiple</option>
                      <option value="true_false">True/False</option>
                      <option value="numerical">Numerical</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Difficulty *</label>
                    <select
                      required
                      value={formData.difficulty}
                      onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                      className="form-select"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Marks *</label>
                    <input
                      type="number"
                      required
                      value={formData.marks}
                      onChange={(e) => setFormData({ ...formData, marks: Number(e.target.value) })}
                      className="form-input"
                      min="1"
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Negative Marks</label>
                    <input
                      type="number"
                      value={formData.negativeMarks}
                      onChange={(e) => setFormData({ ...formData, negativeMarks: Number(e.target.value) })}
                      className="form-input"
                      min="0"
                      step="0.25"
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Time Limit (sec) *</label>
                    <input
                      type="number"
                      required
                      value={formData.timeLimit}
                      onChange={(e) => setFormData({ ...formData, timeLimit: Number(e.target.value) })}
                      className="form-input"
                      min="1"
                      placeholder="e.g., 60"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Options & Correct Answer */}
              <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', paddingBottom: '10px', borderBottom: '2px solid #e0e7ff' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#1e1b4b', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>✅</span> 4. Options &amp; Correct Answer
                  </h3>
                  {(formData.type === 'mcq_single' || formData.type === 'mcq_multi') && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          options: [...formData.options, { text: '' }],
                        })
                      }
                      style={{
                        background: '#4f46e5', color: 'white', border: 'none', borderRadius: '8px',
                        padding: '6px 12px', fontSize: '13px', fontWeight: '600', cursor: 'pointer',
                      }}
                    >
                      + Add Option
                    </button>
                  )}
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label className="form-label" style={{ margin: 0 }}>
                      Options {(formData.type === 'mcq_single' || formData.type === 'mcq_multi' || formData.type === 'true_false') && '*'}
                    </label>
                    {(formData.type === 'mcq_single' || formData.type === 'mcq_multi') && (
                      <span style={{ fontSize: '12px', color: '#6b7280' }}>
                        Tick the checkbox next to the correct option{formData.type === 'mcq_multi' ? '(s)' : ''}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px' }}>
                    {formData.options.map((option, index) => {
                      const letter = String.fromCharCode(65 + index);
                      const selectedLetters = Array.isArray(formData.correctAnswer)
                        ? formData.correctAnswer
                        : String(formData.correctAnswer || '')
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean);
                      const isCorrect = selectedLetters.includes(letter);

                      const toggleCorrect = () => {
                        if (formData.type === 'mcq_single') {
                          setFormData({ ...formData, correctAnswer: isCorrect ? '' : letter });
                        } else if (formData.type === 'mcq_multi') {
                          const updated = isCorrect
                            ? selectedLetters.filter((l) => l !== letter)
                            : [...selectedLetters, letter];
                          setFormData({ ...formData, correctAnswer: updated.join(',') });
                        }
                      };

                      const removeOption = () => {
                        if (formData.options.length <= 2) return;
                        const newOpts = formData.options.filter((_, i) => i !== index);
                        // Re-map selected letters after removal
                        const remapped = selectedLetters
                          .filter((l) => l !== letter)
                          .map((l) => {
                            const oldIdx = l.charCodeAt(0) - 65;
                            return oldIdx > index ? String.fromCharCode(65 + oldIdx - 1) : l;
                          });
                        setFormData({
                          ...formData,
                          options: newOpts,
                          correctAnswer: formData.type === 'mcq_single' ? (remapped[0] || '') : remapped.join(','),
                        });
                      };

                      return (
                        <div
                          key={index}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 10px',
                            borderRadius: '10px',
                            border: isCorrect ? '1px solid #10b981' : '1px solid #e5e7eb',
                            background: isCorrect ? '#ecfdf5' : '#ffffff',
                          }}
                        >
                          {(formData.type === 'mcq_single' || formData.type === 'mcq_multi') && (
                            <label
                              title="Mark as correct answer"
                              style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', flexShrink: 0 }}
                            >
                              <input
                                type="checkbox"
                                checked={isCorrect}
                                onChange={toggleCorrect}
                                style={{ width: '17px', height: '17px', accentColor: '#10b981', margin: 0, cursor: 'pointer' }}
                              />
                            </label>
                          )}
                          <span style={{
                            width: '30px', height: '32px', borderRadius: '8px',
                            background: isCorrect ? '#10b981' : '#eef2ff',
                            color: isCorrect ? '#ffffff' : '#4338ca',
                            fontWeight: '700', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                          }}>
                            {letter}
                          </span>
                          <input
                            type="text"
                            value={option.text}
                            onChange={(e) => handleOptionChange(index, e.target.value)}
                            className="form-input"
                            style={{ margin: 0, flex: 1 }}
                            placeholder={`Option ${letter}`}
                            required={formData.type === 'mcq_single' || formData.type === 'mcq_multi' || formData.type === 'true_false'}
                          />
                          {(formData.type === 'mcq_single' || formData.type === 'mcq_multi') && formData.options.length > 2 && (
                            <button
                              type="button"
                              onClick={removeOption}
                              title="Remove option"
                              style={{
                                background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px',
                                padding: '6px 10px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', flexShrink: 0
                              }}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {(formData.type === 'mcq_single' || formData.type === 'mcq_multi') && (
                  <div style={{ fontSize: '13px', color: '#065f46', background: '#ecfdf5', padding: '8px 12px', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
                    Selected Correct Answer: <strong>{Array.isArray(formData.correctAnswer) ? formData.correctAnswer.join(', ') : (formData.correctAnswer || 'None selected yet')}</strong>
                  </div>
                )}

                {formData.type === 'true_false' && (
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Correct Answer *</label>
                    <select
                      required
                      value={formData.correctAnswer}
                      onChange={(e) => setFormData({ ...formData, correctAnswer: e.target.value === 'true' })}
                      className="form-select"
                    >
                      <option value="">Select Answer</option>
                      <option value="true">True</option>
                      <option value="false">False</option>
                    </select>
                  </div>
                )}

                {formData.type === 'numerical' && (
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Correct Answer *</label>
                    <input
                      type="number"
                      required
                      value={formData.correctAnswer}
                      onChange={(e) => setFormData({ ...formData, correctAnswer: Number(e.target.value) })}
                      className="form-input"
                      placeholder="Enter numerical answer"
                    />
                  </div>
                )}
              </div>

              </div>

              <div
                style={{
                  flexShrink: 0,
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '12px',
                  backgroundColor: 'white',
                  padding: '16px 24px',
                  borderTop: '1px solid #e5e7eb',
                }}
              >
                <Button
                  type="button"
                  onClick={() => setShowModal(false)}
                  variant="outline"
                  className="btn-cancel"
                >
                  Cancel
                </Button>
                <Button type="submit" className="btn-submit">
                  {editingQuestion ? 'Update Question' : 'Create Question'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div >
  );
}

