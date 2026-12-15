import { useEffect, useState } from 'react';
import { Upload, FileText, Download, Eye, Trash2, Plus, Calendar, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import * as answerKeyAPI from '@/api/answerKey.api';
import * as examAPI from '@/api/exam.api';
import { hasPermission } from '@/config/permissions';
import './AnswerKeys.css';

const formatDateTime = (date) => {
  if (!date) return 'Not set';
  return new Date(date).toLocaleString('en-IN', { 
    dateStyle: 'medium', 
    timeStyle: 'short' 
  });
};

export default function AnswerKeys() {
  const userRole = (() => {
    try {
      return JSON.parse(localStorage.getItem('user'))?.role || 'admin';
    } catch {
      return 'admin';
    }
  })();
  const canManageKeys = hasPermission(userRole, 'VIEW_ANSWER_KEYS');

  const [answerKeys, setAnswerKeys] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  
  // Upload form state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedExam, setSelectedExam] = useState('');
  const [publishDate, setPublishDate] = useState('');
  const [uploadMethod, setUploadMethod] = useState('file'); // 'file' or 'json'
  const [selectedFile, setSelectedFile] = useState(null);
  const [jsonAnswers, setJsonAnswers] = useState([{ question: '', correctAnswer: '' }]);

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    published: 0,
    scheduled: 0,
    pending: 0
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      console.log('Fetching answer keys and exams...');
      
      // Try to fetch exams first (more critical for functionality)
      let examsData = [];
      let answerKeysData = [];

      try {
        examsData = await examAPI.getAllExams();
        console.log('Exams fetched successfully:', examsData?.length || 0);
        setConnectionError(false); // Reset connection error on success
      } catch (examError) {
        console.error('Failed to fetch exams:', examError);
        setConnectionError(true); // Set connection error
        examsData = [];
      }

      try {
        answerKeysData = await answerKeyAPI.getAllAnswerKeys();
        console.log('Answer keys fetched successfully:', answerKeysData?.length || 0);
      } catch (answerKeyError) {
        console.error('Failed to fetch answer keys:', answerKeyError);
        // Answer keys failure is less critical, continue with empty array
        answerKeysData = [];
      }

      setAnswerKeys(answerKeysData || []);
      setExams(examsData || []);

      // Calculate stats
      const total = answerKeysData?.length || 0;
      const now = new Date();
      const published = answerKeysData?.filter(ak => !ak.publishAt || new Date(ak.publishAt) <= now).length || 0;
      const scheduled = answerKeysData?.filter(ak => ak.publishAt && new Date(ak.publishAt) > now).length || 0;
      
      setStats({ 
        total, 
        published, 
        scheduled, 
        pending: total - published 
      });
    } catch (error) {
      console.error('Failed to fetch data:', error);
      // Ensure states are set to empty arrays
      setExams([]);
      setAnswerKeys([]);
      setStats({ total: 0, published: 0, scheduled: 0, pending: 0 });
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!canManageKeys) {
      alert('Access Denied: Super Admin has restricted Answer Keys management for your role.');
      return;
    }
    
    if (!selectedExam) {
      alert('Please select an exam');
      return;
    }

    if (uploadMethod === 'file' && !selectedFile) {
      alert('Please select a file');
      return;
    }

    if (uploadMethod === 'json' && jsonAnswers.some(a => !a.question || !a.correctAnswer)) {
      alert('Please fill all question-answer pairs');
      return;
    }

    try {
      setUploadLoading(true);

      if (uploadMethod === 'file') {
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('exam', selectedExam);
        if (publishDate) {
          formData.append('publishAt', new Date(publishDate).toISOString());
        }

        await answerKeyAPI.uploadAnswerKey(formData);
      } else {
        await answerKeyAPI.uploadAnswerKeyJSON({
          exam: selectedExam,
          answers: jsonAnswers,
          publishAt: publishDate ? new Date(publishDate).toISOString() : null
        });
      }

      alert('Answer key uploaded successfully!');
      setShowUploadModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Upload failed:', error);
      alert(error.response?.data?.message || 'Failed to upload answer key');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDelete = async (examId, examTitle) => {
    if (!canManageKeys) {
      alert('Access Denied: Super Admin has restricted Answer Keys management for your role.');
      return;
    }
    console.log('Deleting answer key for exam:', examId, examTitle);
    
    if (!examId) {
      alert('Invalid exam ID');
      return;
    }
    
    if (!confirm(`Delete answer key for "${examTitle || 'Unknown Exam'}"?`)) return;

    try {
      await answerKeyAPI.deleteAnswerKey(examId);
      alert('Answer key deleted successfully');
      fetchData(); // Refresh the data
    } catch (error) {
      console.error('Delete failed:', error);
      alert(error.response?.data?.message || 'Failed to delete answer key. Make sure backend is running.');
    }
  };

  const handleView = async (answerKey) => {
    console.log('Viewing answer key:', answerKey);
    
    try {
      // Check if answerKey has the required data
      if (!answerKey.exam || !answerKey.exam._id) {
        alert('Invalid answer key data - missing exam information');
        return;
      }
      
      const data = await answerKeyAPI.getAnswerKey(answerKey.exam._id);
      
      // Create a better view modal or redirect
      if (data.answers && data.answers.length > 0) {
        const answersText = data.answers.map((a, i) => 
          `Q${i + 1}: ${a.question}\nAnswer: ${a.correctAnswer}`
        ).join('\n\n');
        
        // Create a proper modal instead of alert
        const modalContent = `
          Answer Key for: ${answerKey.exam?.title || 'Unknown Exam'}
          Subject: ${answerKey.exam?.subject?.name || 'N/A'}
          
          ${answersText}
        `;
        
        // For now use alert, but we can create a proper modal later
        alert(modalContent);
      } else if (data.file) {
        alert(`Answer Key for: ${answerKey.exam?.title || 'Unknown Exam'}\n\nFile-based answer key. Use download button to view the file.`);
      } else {
        alert('No answer data available');
      }
    } catch (error) {
      console.error('View failed:', error);
      alert(error.response?.data?.message || 'Failed to view answer key. Make sure backend is running.');
    }
  };

  const resetForm = () => {
    setSelectedExam('');
    setPublishDate('');
    setSelectedFile(null);
    setJsonAnswers([{ question: '', correctAnswer: '' }]);
  };

  const addJsonAnswer = () => {
    setJsonAnswers([...jsonAnswers, { question: '', correctAnswer: '' }]);
  };

  const removeJsonAnswer = (index) => {
    setJsonAnswers(jsonAnswers.filter((_, i) => i !== index));
  };

  const updateJsonAnswer = (index, field, value) => {
    const updated = [...jsonAnswers];
    updated[index][field] = value;
    setJsonAnswers(updated);
  };

  const getStatusInfo = (answerKey) => {
    if (!answerKey.publishAt) {
      return { status: 'Published', color: 'bg-green-100 text-green-700' };
    }
    
    const publishTime = new Date(answerKey.publishAt);
    const now = new Date();
    
    if (publishTime > now) {
      return { status: 'Scheduled', color: 'bg-blue-100 text-blue-700' };
    } else {
      return { status: 'Published', color: 'bg-green-100 text-green-700' };
    }
  };

  if (loading) {
    return <div className="answer-keys-page"><div className="loading">Loading answer keys...</div></div>;
  }

  return (
    <div className="answer-keys-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Answer Keys Management</h1>
          <p className="page-description">Upload and manage exam answer keys</p>
        </div>
        <Button 
          onClick={() => setShowUploadModal(true)} 
          className="btn-primary"
          disabled={connectionError}
        >
          <Upload className="w-4 h-4" />
          Upload Answer Key
        </Button>
      </div>

      {/* Connection Error Alert */}
      {connectionError && (
        <div className="p-4 mb-6 border border-red-200 rounded-lg bg-red-50">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <div>
              <p className="font-medium text-red-800">Connection Error</p>
              <p className="text-sm text-red-600">
                Unable to connect to the backend server. Please ensure the backend is running on the correct port.
              </p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={fetchData}
                className="mt-2"
              >
                Retry Connection
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="mb-6 stats-grid">
        <Card>
          <CardContent className="pt-6">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Answer Keys</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-green-600 stat-value">{stats.published}</div>
            <div className="stat-label">Published</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-blue-600 stat-value">{stats.scheduled}</div>
            <div className="stat-label">Scheduled</div>
          </CardContent>
        </Card>
      </div>

      {/* Answer Keys Table */}
      <Card>
        <CardHeader>
          <CardTitle>Answer Keys ({answerKeys.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Exam Name</th>
                  <th>Subject</th>
                  <th>Questions</th>
                  <th>Published Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {answerKeys.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center">
                      <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                      <p className="text-gray-500">No answer keys uploaded yet</p>
                    </td>
                  </tr>
                ) : (
                  answerKeys.map((answerKey) => {
                    const statusInfo = getStatusInfo(answerKey);
                    return (
                      <tr key={answerKey._id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-purple-600" />
                            <span className="font-medium">{answerKey.exam?.title || 'Unknown Exam'}</span>
                          </div>
                        </td>
                        <td>{answerKey.exam?.subject?.name || 'N/A'}</td>
                        <td>{answerKey.answers?.length || 0} Questions</td>
                        <td>{formatDateTime(answerKey.publishAt || answerKey.createdAt)}</td>
                        <td>
                          <Badge className={statusInfo.color}>
                            {statusInfo.status}
                          </Badge>
                        </td>
                        <td>
                          <div className="action-buttons">
                            {answerKey.file && (
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => {
                                  console.log('Downloading file:', answerKey.file);
                                  // Try different URL formats
                                  const fileUrl = answerKey.file.startsWith('/') 
                                    ? `https://a2.onetradebot.com${answerKey.file}`
                                    : `https://a2.onetradebot.com/${answerKey.file}`;
                                  
                                  console.log('File URL:', fileUrl);
                                  window.open(fileUrl, '_blank');
                                }}
                                title="Download File"
                              >
                                <Download className="w-4 h-4" />
                              </Button>
                            )}
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => {
                                console.log('Delete button clicked for:', answerKey);
                                const examId = answerKey.exam?._id || answerKey._id;
                                const examTitle = answerKey.exam?.title || 'Unknown Exam';
                                handleDelete(examId, examTitle);
                              }}
                              title="Delete"
                              className="text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Upload Answer Key</h2>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setShowUploadModal(false)}
              >
                ×
              </Button>
            </div>
            
            <form onSubmit={handleUpload} className="modal-body">
              {/* Exam Selection */}
              <div className="form-group">
                <label>Select Exam *</label>
                <select 
                  value={selectedExam} 
                  onChange={(e) => setSelectedExam(e.target.value)}
                  required
                  disabled={loading}
                >
                  <option value="">
                    {loading ? 'Loading exams...' : exams.length === 0 ? 'No exams available' : 'Choose exam...'}
                  </option>
                  {exams.map((exam) => (
                    <option key={exam._id} value={exam._id}>
                      {exam.title} - {exam.subject?.name || 'No Subject'}
                    </option>
                  ))}
                </select>
                {!loading && exams.length === 0 && (
                  <small className="text-red-500">
                    No exams found. Please check if backend is running and exams are created.
                  </small>
                )}
              </div>

              {/* Publish Date */}
              <div className="form-group">
                <label>Publish Date (Optional)</label>
                <input
                  type="datetime-local"
                  value={publishDate}
                  onChange={(e) => setPublishDate(e.target.value)}
                  placeholder="Leave empty for immediate publishing"
                />
                <small className="text-gray-500">Leave empty to publish immediately</small>
              </div>

              {/* Upload Method */}
              <div className="form-group">
                <label>Upload Method</label>
                <div className="radio-group">
                  <label className="radio-option">
                    <input
                      type="radio"
                      value="file"
                      checked={uploadMethod === 'file'}
                      onChange={(e) => setUploadMethod(e.target.value)}
                    />
                    Upload File (PDF, Excel, etc.)
                  </label>
                  <label className="radio-option">
                    <input
                      type="radio"
                      value="json"
                      checked={uploadMethod === 'json'}
                      onChange={(e) => setUploadMethod(e.target.value)}
                    />
                    Enter Manually
                  </label>
                </div>
              </div>

              {/* File Upload */}
              {uploadMethod === 'file' && (
                <div className="form-group">
                  <label>Answer Key File *</label>
                  <input
                    type="file"
                    accept=".pdf,.xlsx,.xls,.csv,.doc,.docx"
                    onChange={(e) => setSelectedFile(e.target.files[0])}
                    required
                  />
                  <small className="text-gray-500">Supported: PDF, Excel, CSV, Word</small>
                </div>
              )}

              {/* Manual Entry */}
              {uploadMethod === 'json' && (
                <div className="form-group">
                  <label>Questions & Answers</label>
                  <div className="json-answers">
                    {jsonAnswers.map((answer, index) => (
                      <div key={index} className="answer-pair">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm font-medium">Q{index + 1}</span>
                          {jsonAnswers.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeJsonAnswer(index)}
                              className="text-red-500"
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                        <input
                          type="text"
                          placeholder="Question or Question Number"
                          value={answer.question}
                          onChange={(e) => updateJsonAnswer(index, 'question', e.target.value)}
                          className="mb-2"
                        />
                        <input
                          type="text"
                          placeholder="Correct Answer"
                          value={answer.correctAnswer}
                          onChange={(e) => updateJsonAnswer(index, 'correctAnswer', e.target.value)}
                        />
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addJsonAnswer}
                      className="mt-2"
                    >
                      <Plus className="w-4 h-4" /> Add Question
                    </Button>
                  </div>
                </div>
              )}

              <div className="modal-footer">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowUploadModal(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={uploadLoading}
                  className="btn-primary"
                >
                  {uploadLoading ? 'Uploading...' : 'Upload Answer Key'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
