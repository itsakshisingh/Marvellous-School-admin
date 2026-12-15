import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, DollarSign, Users, BookOpen, Shield, FileText, Award, AlertCircle, Layers, Plus, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import * as examAPI from '@/api/exam.api';
import * as examLevelAPI from '@/api/examLevel.api';
import CreateLevelModal from '@/components/modals/CreateLevelModal';
import AssignQuestionsModal from '@/components/modals/AssignQuestionsModal';
import './ExamDetails.css';

const formatDateTime = (date) => {
  if (!date) return "Not Scheduled";
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return "Invalid Date";
    const options = {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata'
    };
    return d.toLocaleString('en-IN', options);
  } catch (error) {
    return "Date Error";
  }
};

export default function ExamDetails() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [examLevels, setExamLevels] = useState([]);
  const [showCreateLevelModal, setShowCreateLevelModal] = useState(false);
  const [showAssignQuestionsModal, setShowAssignQuestionsModal] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState(null);

  useEffect(() => {
    fetchExamDetails();
    fetchExamLevels();
  }, [examId]);

  const fetchExamLevels = async () => {
    try {
      const data = await examLevelAPI.getLevelsByExam(examId);
      setExamLevels(Array.isArray(data) ? data : data?.levels || []);
    } catch (error) {
      console.error('Error fetching exam levels:', error);
    }
  };

  const handleCreateLevel = async (levelData) => {
    try {
      await examLevelAPI.createLevel({ ...levelData, exam: examId });
      setShowCreateLevelModal(false);
      fetchExamLevels();
      fetchExamDetails();
    } catch (error) {
      console.error('Error creating level:', error);
    }
  };

  const handleDeleteLevel = async (levelId) => {
    if (!window.confirm('Are you sure you want to delete this level?')) return;
    try {
      await examLevelAPI.deleteLevel(levelId);
      fetchExamLevels();
      fetchExamDetails();
    } catch (error) {
      console.error('Error deleting level:', error);
    }
  };

  const handleAssignQuestions = async (questionIds) => {
    if (!selectedLevel) return;
    try {
      await examLevelAPI.assignQuestions({
        levelId: selectedLevel._id,
        questions: questionIds,
      });
      setShowAssignQuestionsModal(false);
      setSelectedLevel(null);
      fetchExamLevels();
    } catch (error) {
      console.error('Error assigning questions to level:', error);
    }
  };

  const fetchExamDetails = async () => {
    try {
      setLoading(true);
      const data = await examAPI.getExamDetails(examId);
      console.log('=== EXAM DETAILS API RESPONSE ===');
      console.log('Full Response:', JSON.stringify(data, null, 2));
      console.log('subCategory:', data.subCategory);
      console.log('subCategory type:', typeof data.subCategory);
      console.log('category:', data.category);
      console.log('minAge:', data.minAge);
      console.log('maxAge:', data.maxAge);
      console.log('allowedClasses:', data.allowedClasses);
      console.log('batches:', data.batches);
      console.log('level:', data.level);
      console.log('isCommonExam:', data.isCommonExam);
      console.log('=== INSTRUCTION TEMPLATE DEBUG ===');
      console.log('instructionTemplate:', data.instructionTemplate);
      console.log('instructionTemplate content:', data.instructionTemplate?.content);
      console.log('instructions field:', data.instructions);
      console.log('=== END INSTRUCTION DEBUG ===');
      setExam(data);
    } catch (error) {
      console.error('Failed to fetch exam details:', error);
      alert('Failed to load exam details');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="exam-details-page">
        <div className="loading-state">Loading exam details...</div>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="exam-details-page">
        <div className="error-state">
          <AlertCircle size={48} className="text-red-500" />
          <p>Exam not found</p>
          <Button onClick={() => navigate('/admin/exams')}>Go Back</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="exam-details-page">
      {/* Header */}
      <div className="details-header">
        <Button variant="ghost" onClick={() => navigate('/admin/exams')} className="back-button">
          <ArrowLeft size={20} />
          Back to Exams
        </Button>
        <div className="header-content">
          <h1 className="exam-title">{exam.title}</h1>
          <div className="header-badges">
            <Badge className={exam.isPublished ? 'bg-green-600' : 'bg-gray-600'}>
              {exam.isPublished ? 'Published' : 'Draft'}
            </Badge>
            {exam.isMock && <Badge className="bg-purple-600">Mock Test</Badge>}
            {exam.isCommonExam && <Badge className="bg-blue-600">Common Exam</Badge>}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="quick-stats">
        <div className="stat-item">
          <Clock className="stat-icon" />
          <div>
            <div className="stat-value">{exam.duration} min</div>
            <div className="stat-label">Duration</div>
          </div>
        </div>
        <div className="stat-item">
          <Award className="stat-icon" />
          <div>
            <div className="stat-value">{exam.totalMarks}</div>
            <div className="stat-label">Total Marks</div>
          </div>
        </div>
        <div className="stat-item">
          <DollarSign className="stat-icon" />
          <div>
            <div className="stat-value">₹{exam.fee}</div>
            <div className="stat-label">Fee</div>
          </div>
        </div>
        <div className="stat-item">
          <FileText className="stat-icon" />
          <div>
            <div className="stat-value">{exam.questions?.length || 0}</div>
            <div className="stat-label">Questions</div>
          </div>
        </div>
      </div>

      <div className="details-grid">
        {/* Left Column */}
        <div className="details-left">

          {/* ⭐ EXAM LEVELS MANAGEMENT — Prominent at top */}
          <Card className="detail-card border-2 border-indigo-200 bg-indigo-50/60">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-indigo-200">
                <h2 className="flex items-center gap-2 text-lg font-bold text-indigo-700 m-0">
                  <Layers size={20} />
                  Exam Levels ({examLevels.length})
                </h2>
                <Button
                  size="sm"
                  onClick={() => setShowCreateLevelModal(true)}
                  className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <Plus size={16} />
                  Create Level
                </Button>
              </div>
              {examLevels.length === 0 ? (
                <div className="text-center py-4">
                  <Layers size={36} className="mx-auto text-indigo-300 mb-2" />
                  <p className="text-sm text-indigo-600 font-medium">No levels yet.</p>
                  <p className="text-xs text-gray-500 mt-1">Click &quot;+ Create Level&quot; to add Level 1, Level 2, etc. and assign questions to each.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {examLevels.map((lvl, idx) => (
                    <div
                      key={lvl._id}
                      className="flex items-center justify-between p-3 border border-indigo-200 rounded-lg bg-white"
                    >
                      <div>
                        <div className="font-semibold text-gray-900">
                          Level {lvl.order || idx + 1}: {lvl.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {lvl.questions?.length || 0} Questions | Pass: {lvl.passPercentage}%
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-indigo-300 text-indigo-700 hover:bg-indigo-50"
                          onClick={() => {
                            setSelectedLevel(lvl);
                            setShowAssignQuestionsModal(true);
                          }}
                        >
                          <Plus size={12} className="mr-1" />
                          Add Questions
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteLevel(lvl._id)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Basic Information */}
          <Card className="detail-card">
            <CardContent className="pt-6">
              <h2 className="section-title">
                <BookOpen size={20} />
                Basic Information
              </h2>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Category</span>
                  <span className="info-value">{exam.category?.name || 'Unknown'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Sub-Category</span>
                  <span className="info-value">
                    {exam.subCategory 
                      ? (typeof exam.subCategory === 'object' && exam.subCategory.name 
                          ? exam.subCategory.name 
                          : 'Not Populated')
                      : 'Not Set'}
                  </span>
                </div>
                <div className="info-item">
                  <span className="info-label">Subject</span>
                  <span className="info-value">{exam.subject?.name || 'Unknown'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Status</span>
                  <span className="info-value capitalize">{exam.status}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Exam Configuration */}
          <Card className="detail-card">
            <CardContent className="pt-6">
              <h2 className="section-title">
                <Shield size={20} />
                Exam Configuration
              </h2>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Negative Marking</span>
                  <span className="info-value">{exam.negativeMarking}x</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Max Attempts</span>
                  <span className="info-value">{exam.isMock ? 'Unlimited' : exam.maxAttempts}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Show Instant Result</span>
                  <span className="info-value">{exam.showInstantResult ? 'Yes' : 'No'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Levels Enabled</span>
                  <span className="info-value">{exam.levelsEnabled ? 'Yes' : 'No'}</span>
                </div>
                {exam.levelsEnabled && (
                  <>
                    <div className="info-item">
                      <span className="info-label">Total Levels</span>
                      <span className="info-value">{exam.totalLevels}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Created Levels</span>
                      <span className="info-value">{exam.actualLevels || 0}</span>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Eligibility */}
          <Card className="detail-card">
            <CardContent className="pt-6">
              <h2 className="section-title">
                <Users size={20} />
                Eligibility Criteria
              </h2>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Level</span>
                  <span className="info-value">
                    {exam.level?.name || (exam.level ? 'Level ID: ' + exam.level : 'Not Set')}
                  </span>
                </div>
                <div className="info-item">
                  <span className="info-label">Common Exam</span>
                  <span className="info-value">{exam.isCommonExam ? 'Yes (Visible to All)' : 'No'}</span>
                </div>
                <div className="info-item full-width">
                  <span className="info-label">Allowed Classes</span>
                  <span className="info-value">
                    {(() => {
                      // If exam has specific classes selected
                      if (exam.allowedClasses && exam.allowedClasses.length > 0) {
                        return exam.allowedClasses.map(cls => cls.name || cls).join(', ');
                      }
                      // If no classes selected, show category's allowed classes
                      if (exam.category?.allowedClasses && exam.category.allowedClasses.length > 0) {
                        return exam.category.allowedClasses.join(', ') + ' (From Category)';
                      }
                      // Otherwise all classes
                      return 'All Classes';
                    })()}
                  </span>
                </div>
                <div className="info-item full-width">
                  <span className="info-label">Batches</span>
                  <span className="info-value">
                    {exam.batches && exam.batches.length > 0 
                      ? exam.batches.map(batch => batch.name || batch).join(', ')
                      : exam.isCommonExam 
                        ? 'All Batches (Common Exam)'
                        : 'All Batches'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Security Settings */}
          <Card className="detail-card">
            <CardContent className="pt-6">
              <h2 className="section-title">
                <Shield size={20} />
                Security Settings
              </h2>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Fullscreen Required</span>
                  <span className="info-value">{exam.fullscreenRequired ? 'Yes' : 'No'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Tab Switch Limit</span>
                  <span className="info-value">{exam.tabSwitchLimit}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Camera Required</span>
                  <span className="info-value">{exam.cameraRequired ? 'Yes' : 'No'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Microphone Required</span>
                  <span className="info-value">{exam.microphoneRequired ? 'Yes' : 'No'}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="details-right">
          {/* Scheduling */}
          <Card className="detail-card">
            <CardContent className="pt-6">
              <h2 className="section-title">
                <Calendar size={20} />
                Scheduling
              </h2>
              
              {exam.startTime && (
                <div className="schedule-highlight-box">
                  <div className="schedule-item">
                    <Clock className="schedule-icon text-orange-600" size={20} />
                    <div>
                      <div className="schedule-label">SCHEDULED START TIME</div>
                      <div className="schedule-date">{new Date(exam.startTime).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</div>
                      <div className="schedule-time">{new Date(exam.startTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}</div>
                    </div>
                  </div>
                  
                  {exam.endTime && (
                    <div className="schedule-item mt-3">
                      <Clock className="schedule-icon text-red-600" size={20} />
                      <div>
                        <div className="schedule-label">SCHEDULED END TIME</div>
                        <div className="schedule-date">{new Date(exam.endTime).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</div>
                        <div className="schedule-time">{new Date(exam.endTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}</div>
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {!exam.startTime && (
                <div className="info-grid">
                  <div className="info-item full-width">
                    <span className="info-label">Start Time</span>
                    <span className="info-value">Not Scheduled</span>
                  </div>
                  <div className="info-item full-width">
                    <span className="info-label">End Time</span>
                    <span className="info-value">Not Scheduled</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Instructions */}
          {exam.instructionTemplate || exam.instructions ? (
            <Card className="detail-card">
              <CardContent className="pt-6">
                <h2 className="section-title">
                  <FileText size={20} />
                  Exam Instructions
                </h2>
                {exam.instructionTemplate && (
                  <div className="mb-4">
                    <div className="template-info">
                      <Badge variant="outline" className="text-purple-600 bg-purple-50 mb-2">
                        📋 Template: {exam.instructionTemplate.title}
                      </Badge>
                    </div>
                    <div 
                      className="instructions-content"
                      dangerouslySetInnerHTML={{ __html: exam.instructionTemplate.content }}
                    />
                  </div>
                )}
                {exam.instructions && !exam.instructionTemplate && (
                  <div 
                    className="instructions-content"
                    dangerouslySetInnerHTML={{ __html: exam.instructions }}
                  />
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="detail-card">
              <CardContent className="pt-6">
                <h2 className="section-title">
                  <FileText size={20} />
                  Exam Instructions
                </h2>
                <div className="text-gray-500 text-center py-4">
                  No instructions set for this exam
                </div>
              </CardContent>
            </Card>
          )}

          {/* Questions Preview */}
          {exam.questions && exam.questions.length > 0 && (
            <Card className="detail-card">
              <CardContent className="pt-6">
                <h2 className="section-title">
                  <FileText size={20} />
                  Questions ({exam.questions.length})
                </h2>
                <div className="space-y-3">
                  {exam.questions.slice(0, 5).map((question, index) => (
                    <div key={question._id} className="flex items-start justify-between gap-3 p-3 border border-gray-200 rounded-lg bg-gray-50/70">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <span className="inline-flex items-center justify-center px-2.5 py-1 text-xs font-bold text-indigo-700 bg-indigo-100 rounded-md flex-shrink-0">
                          Q{index + 1}
                        </span>
                        <div
                          className="text-sm text-gray-800 leading-relaxed prose prose-sm max-w-none"
                          dangerouslySetInnerHTML={{ __html: question.questionText || '' }}
                        />
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap justify-end">
                        <Badge variant="outline" className="text-xs">{question.type}</Badge>
                        <Badge variant="outline" className="text-xs capitalize">{question.difficulty}</Badge>
                        <Badge className="text-xs bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                          {question.marks} marks
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {exam.questions.length > 5 && (
                    <div className="text-center py-2 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-lg">
                      +{exam.questions.length - 5} more questions
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Create Level Modal */}
      <CreateLevelModal
        open={showCreateLevelModal}
        onClose={() => setShowCreateLevelModal(false)}
        onSubmit={handleCreateLevel}
      />

      {/* Assign Questions Modal */}
      <AssignQuestionsModal
        open={showAssignQuestionsModal}
        level={selectedLevel}
        onClose={() => {
          setShowAssignQuestionsModal(false);
          setSelectedLevel(null);
        }}
        onSubmit={handleAssignQuestions}
      />
    </div>
  );
}
