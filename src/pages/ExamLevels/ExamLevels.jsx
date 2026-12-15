import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Edit, Trash2, ListPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import * as examAPI from '@/api/exam.api';
import * as examLevelAPI from '@/api/examLevel.api';
import CreateLevelModal from '@/components/modals/CreateLevelModal';
import EditLevelModal from '@/components/modals/EditLevelModal';
import AssignQuestionsModal from '@/components/modals/AssignQuestionsModal';
import { hasPermission } from '@/config/permissions';
import './ExamLevels.css';

export default function ExamLevels() {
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

  const canManageLevels = useMemo(() => hasPermission(currentLoggedInRole, 'VIEW_EXAM_LEVELS'), [currentLoggedInRole]);

  const [searchParams] = useSearchParams();
  const examIdFromUrl = searchParams.get('examId');
  
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState(examIdFromUrl || null);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState(null);

  useEffect(() => {
    fetchExams();
  }, []);

  useEffect(() => {
    if (selectedExamId) {
      fetchLevels(selectedExamId);
    }
  }, [selectedExamId]);

  // Handle examId from URL parameters
  useEffect(() => {
    if (examIdFromUrl && examIdFromUrl !== selectedExamId) {
      setSelectedExamId(examIdFromUrl);
    }
  }, [examIdFromUrl]);

  const fetchExams = async () => {
    try {
      const data = await examAPI.getAllExams();
      setExams(data || []);
    } catch (error) {
      console.error('Error fetching exams:', error);
    }
  };

  const fetchLevels = async (examId) => {
    try {
      setLoading(true);
      const data = await examLevelAPI.getLevelsByExam(examId);
      setLevels(data || []);
    } catch (error) {
      console.error('Error fetching levels:', error);
      setLevels([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLevel = async (levelData) => {
    try {
      await examLevelAPI.createLevel({ ...levelData, exam: selectedExamId });
      fetchLevels(selectedExamId);
      setShowCreateModal(false);
    } catch (error) {
      console.error('Error creating level:', error);
      alert('Failed to create level');
    }
  };

  const handleUpdateLevel = async (levelData) => {
    try {
      await examLevelAPI.updateLevel(selectedLevel._id, levelData);
      fetchLevels(selectedExamId);
      setShowEditModal(false);
      setSelectedLevel(null);
    } catch (error) {
      console.error('Error updating level:', error);
      alert('Failed to update level');
    }
  };

  const handleDeleteLevel = async (levelId) => {
    if (!confirm('Are you sure you want to delete this level?')) return;

    try {
      await examLevelAPI.deleteLevel(levelId);
      fetchLevels(selectedExamId);
    } catch (error) {
      console.error('Error deleting level:', error);
      alert('Failed to delete level');
    }
  };

  const handleAssignQuestions = async (questionIds) => {
    try {
      await examLevelAPI.assignQuestions({
        levelId: selectedLevel._id,
        questions: questionIds,
      });
      fetchLevels(selectedExamId);
      setShowAssignModal(false);
      setSelectedLevel(null);
    } catch (error) {
      console.error('Error assigning questions:', error);
      alert('Failed to assign questions');
    }
  };

  const filteredExams = exams.filter((exam) =>
    exam.title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedExam = exams.find((e) => e._id === selectedExamId);

  if (!canManageLevels) {
    return (
      <div className="exam-levels-page">
        <div className="p-8 text-center bg-white rounded-lg border border-gray-200 shadow-sm mt-6">
          <div className="w-12 h-12 mx-auto mb-3 text-red-500 bg-red-100 rounded-full flex items-center justify-center font-bold text-xl">🔒</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Access Restricted</h2>
          <p className="text-gray-600 max-w-md mx-auto">
            Super Admin has disabled your permission to manage Exam Levels. Please contact your administrator if you need access.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="exam-levels-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Levels</h1>
          <p className="page-description">
            Select an exam and manage its levels
          </p>
        </div>
        {selectedExamId && (
          <Button onClick={() => setShowCreateModal(true)} className="btn-primary">
            <Plus className="w-5 h-5" />
            Create Level
          </Button>
        )}
      </div>

      {/* Exam Selector */}
      <div className="exam-selector">
        <div className="search-box">
          <Search className="w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search exams..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="exam-grid">
          {filteredExams.map((exam) => (
            <div
              key={exam._id}
              className={`exam-card ${selectedExamId === exam._id ? 'selected' : ''}`}
              onClick={() => setSelectedExamId(exam._id)}
            >
              <h3 className="exam-title">{exam.title}</h3>
              {exam.category && (
                <Badge variant="secondary" className="mt-2">
                  {exam.category.name}
                </Badge>
              )}
            </div>
          ))}
        </div>

        {filteredExams.length === 0 && (
          <p className="text-center text-gray-500 py-8">No exams found</p>
        )}
      </div>

      {/* Levels Section */}
      {selectedExamId && (
        <div className="levels-section">
          <div className="section-header">
            <h2 className="section-title">
              Levels for: {selectedExam?.title}
            </h2>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="spinner"></div>
              <p className="text-gray-500 mt-2">Loading levels...</p>
            </div>
          ) : levels.length === 0 ? (
            <div className="empty-state">
              <p className="text-gray-500">No levels created yet</p>
              <Button
                onClick={() => setShowCreateModal(true)}
                className="mt-4"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create First Level
              </Button>
            </div>
          ) : (
            <div className="levels-grid">
              {levels.map((level) => (
                <div key={level._id} className="level-card">
                  <div className="level-header">
                    <h3 className="level-name">{level.name}</h3>
                    <div className="level-badges">
                      <Badge variant="outline">Order: {level.order}</Badge>
                      <Badge variant="secondary">
                        Pass: {level.passPercentage}%
                      </Badge>
                    </div>
                  </div>

                  <div className="level-info">
                    <p className="text-sm text-gray-600 mb-3">
                      Questions: <strong>{level.questions?.length || 0}</strong>
                    </p>

                    {/* Display Assigned Questions */}
                    {level.questions && level.questions.length > 0 && (
                      <div className="questions-list">
                        <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                          Assigned Questions:
                        </p>
                        <div className="space-y-3">
                          {level.questions.map((question, index) => (
                            <div
                              key={question._id || index}
                              className="p-3 bg-gray-50 rounded-lg border border-gray-200"
                            >
                              <div className="flex items-start gap-2 mb-2">
                                <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-purple-100 text-purple-700 rounded-full text-xs font-semibold">
                                  {index + 1}
                                </span>
                                <span className="text-sm text-gray-800 flex-1">
                                  {typeof question === 'string'
                                    ? question
                                    : question.questionText || 'Question'}
                                </span>
                              </div>
                              
                              {typeof question === 'object' && question.questionText && (
                                <div className="flex flex-wrap gap-2 mt-2 ml-8">
                                  <Badge className="text-xs bg-blue-100 text-blue-700">
                                    {question.difficulty || 'N/A'}
                                  </Badge>
                                  <Badge className="text-xs bg-green-100 text-green-700">
                                    {question.marks || 0} marks
                                  </Badge>
                                  <Badge className="text-xs bg-orange-100 text-orange-700">
                                    ⏱️ {question.timeLimit || 0}s
                                  </Badge>
                                  <Badge className="text-xs bg-gray-100 text-gray-700">
                                    {question.type || 'N/A'}
                                  </Badge>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="level-actions pt-3 border-t border-gray-100 flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedLevel(level);
                        setShowEditModal(true);
                      }}
                      className="flex-1 text-xs"
                    >
                      <Edit className="w-3.5 h-3.5 mr-1" />
                      Edit
                    </Button>

                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedLevel(level);
                        setShowAssignModal(true);
                      }}
                      className="flex-1 text-xs bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      <ListPlus className="w-3.5 h-3.5 mr-1" />
                      Assign Questions
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteLevel(level._id)}
                      className="text-xs text-rose-600 hover:bg-rose-50 border-rose-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  {/* Add Another Level Button */}
                  <div className="add-level-section">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => setShowCreateModal(true)}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Another Level
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <CreateLevelModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateLevel}
      />

      <EditLevelModal
        open={showEditModal}
        level={selectedLevel}
        onClose={() => {
          setShowEditModal(false);
          setSelectedLevel(null);
        }}
        onSave={handleUpdateLevel}
      />

      <AssignQuestionsModal
        open={showAssignModal}
        level={selectedLevel}
        onClose={() => {
          setShowAssignModal(false);
          setSelectedLevel(null);
        }}
        onSubmit={handleAssignQuestions}
      />
    </div>
  );
}

