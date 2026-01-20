import { useState, useEffect } from 'react';
import { Plus, FileText, Download, Upload, Eye, Edit2, Trash2, Search, ListChecks } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import * as questionPaperAPI from '@/api/questionPaper.api';
import * as categoryAPI from '@/api/category.api';
import * as subCategoryAPI from '@/api/subCategory.api';
import * as questionAPI from '@/api/question.api';
import './QuestionPapers.css';

export default function QuestionPapers() {
  const [papers, setPapers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [editingPaper, setEditingPaper] = useState(null);
  const [selectedPaper, setSelectedPaper] = useState(null);
  const [selectedQuestions, setSelectedQuestions] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    difficulty: 'easy',
    category: '',
    subCategory: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [papersData, categoriesData, subCategoriesData, questionsData] = await Promise.all([
        questionPaperAPI.getAllQuestionPapers(),
        categoryAPI.getAllCategories(),
        subCategoryAPI.getAllSubCategories(),
        questionAPI.getAllQuestions(),
      ]);
      setPapers(papersData);
      setCategories(categoriesData);
      setSubCategories(subCategoriesData);
      setQuestions(questionsData);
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
      if (editingPaper) {
        await questionPaperAPI.updateQuestionPaper(editingPaper._id, formData);
        alert('Question Paper updated successfully!');
      } else {
        await questionPaperAPI.createQuestionPaper(formData);
        alert('Question Paper created successfully!');
      }
      setShowModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Failed to save question paper:', error);
      alert(error.response?.data?.message || 'Failed to save question paper');
    }
  };

  const handleDelete = async (paperId) => {
    if (!confirm('Are you sure you want to delete this question paper?')) return;
    try {
      await questionPaperAPI.deleteQuestionPaper(paperId);
      alert('Question Paper deleted successfully!');
      fetchData();
    } catch (error) {
      console.error('Failed to delete question paper:', error);
      alert('Failed to delete question paper');
    }
  };

  const handleAssignQuestions = async () => {
    if (selectedQuestions.length === 0) {
      alert('Please select at least one question');
      return;
    }
    try {
      await questionPaperAPI.assignQuestionsToP(selectedPaper._id, selectedQuestions);
      alert('Questions assigned successfully!');
      setShowAssignModal(false);
      setSelectedQuestions([]);
      fetchData();
    } catch (error) {
      console.error('Failed to assign questions:', error);
      alert('Failed to assign questions');
    }
  };

  const handleEdit = (paper) => {
    setEditingPaper(paper);
    setFormData({
      name: paper.name,
      description: paper.description || '',
      difficulty: paper.difficulty,
      category: paper.category?._id || paper.category,
      subCategory: paper.subCategory?._id || paper.subCategory,
    });
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingPaper(null);
    resetForm();
    setShowModal(true);
  };

  const handleOpenAssignModal = (paper) => {
    setSelectedPaper(paper);
    setSelectedQuestions(paper.questions?.map(q => q._id || q) || []);
    setShowAssignModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      difficulty: 'easy',
      category: '',
      subCategory: '',
    });
    setEditingPaper(null);
  };

  const toggleQuestionSelection = (questionId) => {
    setSelectedQuestions(prev =>
      prev.includes(questionId)
        ? prev.filter(id => id !== questionId)
        : [...prev, questionId]
    );
  };

  const filteredPapers = papers.filter((paper) =>
    paper.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getDifficultyBadge = (difficulty) => {
    const colors = {
      easy: 'bg-green-100 text-green-700',
      medium: 'bg-yellow-100 text-yellow-700',
      hard: 'bg-red-100 text-red-700',
    };
    return <Badge className={colors[difficulty]}>{difficulty}</Badge>;
  };

  const getTotalMarks = (paper) => {
    if (!paper.questions || paper.questions.length === 0) return 0;
    return paper.questions.reduce((sum, q) => sum + (q.marks || 1), 0);
  };

  if (loading) {
    return (
      <div className="question-papers-page">
        <div className="loading-state">Loading question papers...</div>
      </div>
    );
  }
  return (
    <div className="question-papers-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Question Papers</h1>
          <p className="page-description">
            Manage question paper templates and assignments ({filteredPapers.length} total)
          </p>
        </div>
        <div className="header-actions">
          <Button className="btn-primary" onClick={handleAddNew}>
            <Plus className="w-4 h-4" />
            Create Paper
          </Button>
        </div>
      </div>

      <div className="stats-grid">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Papers</CardTitle>
            <FileText className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{papers.length}</div>
            <p className="text-xs text-muted-foreground">All question papers</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Papers</CardTitle>
            <Eye className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {papers.filter(p => p.isActive).length}
            </div>
            <p className="text-xs text-muted-foreground">Currently in use</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Questions</CardTitle>
            <ListChecks className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {papers.reduce((sum, p) => sum + (p.questions?.length || 0), 0)}
            </div>
            <p className="text-xs text-muted-foreground">Assigned questions</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="search-section">
        <div className="search-box">
          <Search className="w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search question papers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Question Papers List</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Paper Name</th>
                  <th>Category</th>
                  <th>Sub Category</th>
                  <th>Difficulty</th>
                  <th>Questions</th>
                  <th>Total Marks</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPapers.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="empty-row">
                      <FileText className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                      <p className="text-gray-500">No question papers found</p>
                    </td>
                  </tr>
                ) : (
                  filteredPapers.map((paper) => (
                    <tr key={paper._id}>
                      <td className="font-medium">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-gray-400" />
                          {paper.name}
                        </div>
                      </td>
                      <td>{paper.category?.name || 'N/A'}</td>
                      <td>{paper.subCategory?.name || 'N/A'}</td>
                      <td>{getDifficultyBadge(paper.difficulty)}</td>
                      <td>{paper.questions?.length || 0}</td>
                      <td>{getTotalMarks(paper)}</td>
                      <td>
                        <Badge className={paper.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}>
                          {paper.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenAssignModal(paper)}
                            title="Assign Questions"
                          >
                            <ListChecks className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(paper)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600"
                            onClick={() => handleDelete(paper._id)}
                          >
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
                {editingPaper ? 'Edit Question Paper' : 'Create New Question Paper'}
              </h2>
              <button onClick={() => setShowModal(false)} className="modal-close">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Paper Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="form-input"
                  placeholder="Enter paper name"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="form-textarea"
                  placeholder="Enter description (optional)"
                  rows="3"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value, subCategory: '' })}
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
                  {editingPaper ? 'Update Paper' : 'Create Paper'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Questions Modal */}
      {showAssignModal && (
        <div 
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowAssignModal(false);
            }
          }}
        >
          <div className="modal-content modal-large">
            <div className="modal-header">
              <h2 className="modal-title">
                Assign Questions to "{selectedPaper?.name}"
              </h2>
              <button onClick={() => setShowAssignModal(false)} className="modal-close">
                ×
              </button>
            </div>

            <div className="modal-form">
              <div className="selected-count">
                {selectedQuestions.length} question(s) selected
              </div>

              <div className="questions-list">
                {questions
                  .filter(q => 
                    (q.category === selectedPaper?.category || q.category?._id === selectedPaper?.category) &&
                    (q.subCategory === selectedPaper?.subCategory || q.subCategory?._id === selectedPaper?.subCategory) &&
                    q.status === 'approved'
                  )
                  .map((question) => (
                    <div key={question._id} className="question-item">
                      <input
                        type="checkbox"
                        checked={selectedQuestions.includes(question._id)}
                        onChange={() => toggleQuestionSelection(question._id)}
                        className="question-checkbox"
                      />
                      <div className="question-details">
                        <p className="question-text">{question.questionText}</p>
                        <div className="question-meta">
                          <span className="text-xs text-gray-500">
                            {question.type} • {question.marks} marks • {question.difficulty}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>

              <div className="modal-footer">
                <Button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  variant="outline"
                  className="btn-cancel"
                >
                  Cancel
                </Button>
                <Button onClick={handleAssignQuestions} className="btn-submit">
                  Assign {selectedQuestions.length} Question(s)
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
