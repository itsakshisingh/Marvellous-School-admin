import { useState, useEffect } from 'react';
import { Plus, Upload, FileText, CheckCircle, XCircle, Filter, Search, Edit2, Trash2, Eye } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import * as questionAPI from '@/api/question.api';
import * as categoryAPI from '@/api/category.api';
import * as subCategoryAPI from '@/api/subCategory.api';
import * as subjectAPI from '@/api/subject.api';
import { getPhotoUrl } from '@/lib/utils';
import MDEditor from '@uiw/react-md-editor';
import './Questions.css';

export default function Questions() {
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
      const [questionsData, categoriesData, subCategoriesData, subjectsData, statsData] = await Promise.all([
        questionAPI.getAllQuestions(),
        categoryAPI.getAllCategories(),
        subCategoryAPI.getAllSubCategories(),
        subjectAPI.getAllSubjects(),
        questionAPI.getQuestionStats(),
      ]);
      setQuestions(questionsData);
      setCategories(categoriesData);
      setSubCategories(subCategoriesData);
      setSubjects(subjectsData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      alert('Failed to load data. Please try again.');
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
      setQuestions(filteredData);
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
      formDataToSend.append('subCategory', formData.subCategory);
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
          <Button variant="outline" onClick={() => setShowBulkUpload(true)}>
            <Upload className="w-4 h-4" />
            Bulk Upload
          </Button>
          <Button className="btn-primary" onClick={handleAddNew}>
            <Plus className="w-4 h-4" />
            Add Question
          </Button>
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

      {/* Add/Edit Modal - Simplified version */}
      {showModal && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowModal(false);
            }
          }}
        >
          <div className="modal-content modal-large">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingQuestion ? 'Edit Question' : 'Add New Question'}
              </h2>
              <button onClick={() => setShowModal(false)} className="modal-close">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-row">
                <div className="form-group">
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

                <div className="form-group">
                  <label className="form-label">Sub Category *</label>
                  <select
                    required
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

                <div className="form-group">
                  <label className="form-label">Subject *</label>
                  <select
                    required
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="form-select"
                    disabled={!formData.subCategory}
                  >
                    <option value="">Select Subject</option>
                    {subjects
                      .filter((subj) => subj.subCategory === formData.subCategory || subj.subCategory?._id === formData.subCategory)
                      .map((subj) => (
                        <option key={subj._id} value={subj._id}>
                          {subj.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Question Text *</label>
                <div data-color-mode="light">
                  <MDEditor
                    value={formData.questionText}
                    onChange={(value) => setFormData({ ...formData, questionText: value || '' })}
                    height={300}
                    preview="edit"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Use markdown: **bold**, *italic*, H~2~O (subscript), x^2^ (superscript)
                </p>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select
                    required
                    value={formData.type}
                    onChange={(e) => {
                      const newType = e.target.value;
                      // Set appropriate options based on type
                      let newOptions = formData.options;
                      if (newType === 'true_false') {
                        newOptions = [
                          { text: 'True' },
                          { text: 'False' }
                        ];
                      } else if (newType === 'mcq_single' || newType === 'mcq_multi') {
                        // Ensure 4 options for MCQ types
                        if (newOptions.length !== 4) {
                          newOptions = [
                            { text: '' },
                            { text: '' },
                            { text: '' },
                            { text: '' }
                          ];
                        }
                      } else {
                        // For other types (descriptive, numerical, fill_blank), keep 4 options available
                        if (newOptions.length !== 4) {
                          newOptions = [
                            { text: '' },
                            { text: '' },
                            { text: '' },
                            { text: '' }
                          ];
                        }
                      }
                      setFormData({
                        ...formData,
                        type: newType,
                        options: newOptions,
                        correctAnswer: '' // Always reset correctAnswer when type changes
                      });
                    }}
                    className="form-select"
                  >
                    <option value="mcq_single">MCQ Single</option>
                    <option value="mcq_multi">MCQ Multiple</option>
                    <option value="true_false">True/False</option>
                    <option value="numerical">Numerical</option>
                    <option value="descriptive">Descriptive</option>
                    <option value="fill_blank">Fill in the Blank</option>
                  </select>
                </div>

                <div className="form-group">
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

                <div className="form-group">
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

                <div className="form-group">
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

                <div className="form-group">
                  <label className="form-label">Time Limit (seconds) *</label>
                  <input
                    type="number"
                    required
                    value={formData.timeLimit}
                    onChange={(e) => setFormData({ ...formData, timeLimit: Number(e.target.value) })}
                    className="form-input"
                    min="1"
                    placeholder="e.g., 60"
                  />
                  <p className="mt-1 text-xs text-gray-500">Time allowed to answer this question in seconds</p>
                </div>
              </div>

              {/* Options - Available for ALL question types */}
              <div className="form-group">
                <label className="form-label">
                  Options {(formData.type === 'mcq_single' || formData.type === 'mcq_multi' || formData.type === 'true_false') && '*'}
                </label>
                {formData.options.map((option, index) => (
                  <input
                    key={index}
                    type="text"
                    value={option.text}
                    onChange={(e) => handleOptionChange(index, e.target.value)}
                    className="form-input mb-2"
                    placeholder={`Option ${String.fromCharCode(65 + index)}`}
                    required={formData.type === 'mcq_single' || formData.type === 'mcq_multi' || formData.type === 'true_false'}
                  />
                ))}
              </div>

              {(formData.type === 'mcq_single' || formData.type === 'mcq_multi') && (
                <div className="form-group">
                  <label className="form-label">Correct Answer *</label>
                  <input
                    type="text"
                    required
                    value={formData.correctAnswer}
                    onChange={(e) => setFormData({ ...formData, correctAnswer: e.target.value })}
                    className="form-input"
                    placeholder="e.g., A or A,C for multiple"
                  />
                </div>
              )}

            {formData.type === 'true_false' && (
              <div className="form-group">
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
              <div className="form-group">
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

            {(formData.type === 'descriptive' || formData.type === 'fill_blank') && (
              <div className="form-group">
                <label className="form-label">Correct Answer *</label>
                <input
                  type="text"
                  required
                  value={formData.correctAnswer}
                  onChange={(e) => setFormData({ ...formData, correctAnswer: e.target.value })}
                  className="form-input"
                  placeholder={formData.type === 'fill_blank' ? 'e.g., gravity' : 'e.g., photosynthesis'}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Question Image (Optional)</label>
              {editingQuestion?.questionImage && (
                <div className="mb-2">
                  <img
                    src={getPhotoUrl(editingQuestion.questionImage)}
                    alt="Current question"
                    className="object-cover w-32 h-32 border-2 border-gray-200 rounded-lg"
                    onError={(e) => e.target.style.display = 'none'}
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

            <div className="modal-footer">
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
  )
}
    </div >
  );
}

