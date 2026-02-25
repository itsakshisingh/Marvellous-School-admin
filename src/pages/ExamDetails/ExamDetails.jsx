import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, DollarSign, Users, BookOpen, Shield, FileText, Award, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import * as examAPI from '@/api/exam.api';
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

  useEffect(() => {
    fetchExamDetails();
  }, [examId]);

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
      console.log('=== END DEBUG ===');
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
                <div className="info-item full-width">
                  <span className="info-label">Age Range</span>
                  <span className="info-value">
                    {exam.category?.minAge && exam.category?.maxAge 
                      ? `${exam.category.minAge} - ${exam.category.maxAge} years`
                      : exam.category?.minAge 
                        ? `${exam.category.minAge}+ years`
                        : exam.category?.maxAge
                          ? `Up to ${exam.category.maxAge} years`
                          : 'No age restriction'}
                  </span>
                </div>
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
          {exam.instructions && (
            <Card className="detail-card">
              <CardContent className="pt-6">
                <h2 className="section-title">
                  <FileText size={20} />
                  Exam Instructions
                </h2>
                <div 
                  className="instructions-content"
                  dangerouslySetInnerHTML={{ __html: exam.instructions }}
                />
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
                <div className="questions-list">
                  {exam.questions.slice(0, 5).map((question, index) => (
                    <div key={question._id} className="question-item">
                      <div className="question-number">Q{index + 1}</div>
                      <div className="question-text">{question.questionText}</div>
                      <div className="question-meta">
                        <Badge variant="outline">{question.type}</Badge>
                        <Badge variant="outline">{question.difficulty}</Badge>
                        <span className="question-marks">{question.marks} marks</span>
                      </div>
                    </div>
                  ))}
                  {exam.questions.length > 5 && (
                    <div className="more-questions">
                      +{exam.questions.length - 5} more questions
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
