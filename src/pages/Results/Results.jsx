// Results Management Page - Admin/Teacher can announce, upload, and manage exam results
import { useEffect, useState } from 'react';
import { CheckCircle, Trophy, Clock, AlertCircle, Eye, BarChart3, RefreshCw, FileText, Upload, Save, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  getAllResults,
  getAllExamsWithResults,
  getResultsByExam,
  evaluateResults,
  publishResults,
  getAnalytics,
  announceResult,
  uploadResultFile,
  manualAddResult
} from '@/api/result.api';
import { getAllExams } from '@/api/exam.api';
import './Results.css';

export default function Results() {
  const [results, setResults] = useState([]);
  const [exams, setExams] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, published, pending
  const [selectedExam, setSelectedExam] = useState(null);
  const [selectedExamFilter, setSelectedExamFilter] = useState(''); // For exam dropdown filter
  const [filteredExamResults, setFilteredExamResults] = useState(null); // Complete exam results data
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);
  const [examResultsData, setExamResultsData] = useState(null);
  const [loadingAction, setLoadingAction] = useState(false);
  const [loadingResults, setLoadingResults] = useState(false);

  // Result management states
  const [resultAnnouncement, setResultAnnouncement] = useState({
    resultPublishDate: '',
    resultAnnouncedDate: ''
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileType, setFileType] = useState('excel');
  const [manualResult, setManualResult] = useState({
    userId: '',
    score: '',
    remarks: '',
    percentage: '',
    grade: '',
    status: 'pending'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [examsWithResultsData, allExamsData, analyticsData] = await Promise.all([
        getAllExamsWithResults().catch(() => []),
        getAllExams().catch(() => []),
        getAnalytics()
      ]);

      console.log('Exams with Results:', examsWithResultsData);
      console.log('All Exams:', allExamsData);
      console.log('Analytics Data:', analyticsData);

      // Use exams with results if available, otherwise use all exams
      let examsToShow = examsWithResultsData && examsWithResultsData.length > 0
        ? examsWithResultsData
        : allExamsData.map(exam => ({
          _id: exam._id,
          title: exam.title,
          category: exam.category,
          subCategory: exam.subCategory,
          subject: exam.subject,
          duration: exam.duration,
          totalMarks: exam.totalMarks,
          startTime: exam.startTime,
          resultPublishTime: exam.resultPublishTime,
          showInstantResult: exam.showInstantResult,
          resultsCount: exam.resultsCount || 0,
          attemptsCount: exam.attemptsCount || 0,
          publishedCount: exam.publishedCount || 0,
          isPending: exam.isPending !== false
        }));

      console.log('Final Exams to Show:', examsToShow);
      setExams(examsToShow);
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      console.error('Error details:', error.response?.data || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (exam) => {
    try {
      setSelectedExam(exam);
      setLoadingResults(true);
      setShowDetailsModal(true);

      const data = await getResultsByExam(exam._id);
      setExamResultsData(data);
    } catch (error) {
      console.error('Failed to fetch result details:', error);
      alert('Failed to fetch result details');
    } finally {
      setLoadingResults(false);
    }
  };

  const handleManageResults = async (exam) => {
    try {
      setSelectedExam(exam);
      setLoadingResults(true);
      setShowManageModal(true);

      const data = await getResultsByExam(exam._id);
      setExamResultsData(data);

      // Pre-fill announcement dates if available
      if (data.exam?.resultPublishTime) {
        setResultAnnouncement({
          resultPublishDate: new Date(data.exam.resultPublishTime).toISOString().slice(0, 16),
          resultAnnouncedDate: new Date().toISOString().slice(0, 16)
        });
      }
    } catch (error) {
      console.error('Failed to fetch exam results:', error);
      alert('Failed to load exam results');
    } finally {
      setLoadingResults(false);
    }
  };

  const handleEvaluate = async (examId) => {
    if (!confirm('Are you sure you want to evaluate results for this exam?')) return;

    try {
      setLoadingAction(true);
      await evaluateResults(examId);
      alert('Results evaluated successfully!');
      fetchData();
    } catch (error) {
      console.error('Failed to evaluate results:', error);
      alert('Failed to evaluate results');
    } finally {
      setLoadingAction(false);
    }
  };

  const handlePublishResults = async (examId) => {
    if (!confirm('Are you sure you want to publish results for this exam? This action cannot be undone.')) return;

    try {
      setLoadingAction(true);
      await publishResults(examId);
      alert('Results published successfully!');
      fetchData();
    } catch (error) {
      console.error('Failed to publish results:', error);
      alert('Failed to publish results');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleAnnounceResult = async () => {
    if (!resultAnnouncement.resultPublishDate) {
      alert('Please select result publish date');
      return;
    }

    try {
      setLoadingAction(true);
      await announceResult(
        selectedExam._id,
        new Date(resultAnnouncement.resultPublishDate).toISOString(),
        new Date(resultAnnouncement.resultAnnouncedDate || new Date()).toISOString()
      );
      alert('Result announcement scheduled successfully!');
      handleManageResults(selectedExam);
    } catch (error) {
      console.error('Failed to announce result:', error);
      alert('Failed to announce result');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleUploadFile = async () => {
    if (!selectedFile) {
      alert('Please select a file');
      return;
    }

    try {
      setLoadingAction(true);
      await uploadResultFile(selectedExam._id, selectedFile, fileType);
      alert('Result file uploaded successfully!');
      setSelectedFile(null);
      handleManageResults(selectedExam);
    } catch (error) {
      console.error('Failed to upload result file:', error);
      alert('Failed to upload result file');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleManualResultSubmit = async () => {
    if (!manualResult.userId || manualResult.score === '') {
      alert('Please fill userId and score');
      return;
    }

    try {
      setLoadingAction(true);
      await manualAddResult({
        examId: selectedExam._id,
        ...manualResult,
        score: parseInt(manualResult.score),
        percentage: manualResult.percentage ? parseFloat(manualResult.percentage) : undefined
      });
      alert('Result added/updated successfully!');
      setManualResult({
        userId: '', score: '', remarks: '', percentage: '', grade: '', status: 'pending'
      });
      handleManageResults(selectedExam);
    } catch (error) {
      console.error('Failed to add/update result:', error);
      alert('Failed to add/update result');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleExamFilterChange = async (examId) => {
    setSelectedExamFilter(examId);

    if (!examId) {
      // If "All Exams" selected, clear filter
      setFilteredExamResults(null);
      return;
    }

    try {
      setLoadingResults(true);
      // Call API to get results for this specific exam
      const data = await getResultsByExam(examId);
      console.log('Filtered exam results for exam:', examId, data);
      // Store the complete response (exam, totalAttempts, totalParticipants, studentResults)
      setFilteredExamResults(data);
    } catch (error) {
      console.error('Failed to fetch exam results:', error);
      setFilteredExamResults(null);
    } finally {
      setLoadingResults(false);
    }
  };

  const handleEvaluateResults = async (examId) => {
    if (!confirm('Are you sure you want to evaluate results for this exam?')) return;

    try {
      setLoadingAction(true);
      await evaluateResults(examId);
      alert('Results evaluated successfully!');
      fetchData();
    } catch (error) {
      console.error('Failed to evaluate results:', error);
      alert('Failed to evaluate results');
    } finally {
      setLoadingAction(false);
    }
  };

  const getExamStats = (examId) => {
    const exam = exams.find(e => e._id === examId);
    if (!exam) return null;

    // Show exam even if no attempts yet (for result management)
    return {
      totalStudents: exam.attemptsCount || 0,
      passed: Math.floor((exam.attemptsCount || 0) * 0.6), // Estimate, will be accurate after evaluation
      avgScore: 0, // Will be calculated after evaluation
      topScorer: null,
      published: exam.publishedCount || 0,
      isPending: exam.isPending !== false
    };
  };

  const filteredExams = exams.filter(exam => {
    const stats = getExamStats(exam._id);
    if (!stats) return false;

    if (filter === 'published') return !stats.isPending;
    if (filter === 'pending') return stats.isPending;
    return true;
  });

  if (loading) {
    return (
      <div className="results-page">
        <div className="loading">Loading results...</div>
      </div>
    );
  }

  return (
    <div className="results-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Results Management</h1>
          <p className="page-description">View and manage exam results</p>
        </div>
        <Button onClick={fetchData} disabled={loadingAction}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Analytics Cards */}
      {analytics && (
        <div className="stats-grid">
          <Card>
            <CardContent className="p-6">
              <div className="stat-card">
                <BarChart3 className="w-8 h-8 text-blue-500" />
                <div className="stat-info">
                  <p className="stat-label">Total Results</p>
                  <p className="stat-value">{analytics.totalResults}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="stat-card">
                <CheckCircle className="w-8 h-8 text-green-500" />
                <div className="stat-info">
                  <p className="stat-label">Published</p>
                  <p className="stat-value">{analytics.publishedResults}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="stat-card">
                <Clock className="w-8 h-8 text-yellow-500" />
                <div className="stat-info">
                  <p className="stat-label">Pending</p>
                  <p className="stat-value">{analytics.pendingResults}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', marginBottom: '1.5rem', alignItems: 'flex-end' }}>
        {/* Exam Dropdown Filter */}
        <div style={{ flex: '1', minWidth: '250px' }}>
          <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151', fontSize: '0.875rem' }}>
            Filter by Exam:
          </label>
          <select
            value={selectedExamFilter}
            onChange={(e) => handleExamFilterChange(e.target.value)}
            style={{
              width: '100%',
              padding: '0.625rem 0.75rem',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '0.875rem',
              backgroundColor: 'white',
              cursor: 'pointer'
            }}
          >
            <option value="">All Exams</option>
            {exams.map((exam) => (
              <option key={exam._id} value={exam._id}>
                {exam.title}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter Buttons */}
        <div className="filters" style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All Results
          </button>
          <button
            className={`filter-btn ${filter === 'published' ? 'active' : ''}`}
            onClick={() => setFilter('published')}
          >
            Published
          </button>
          <button
            className={`filter-btn ${filter === 'pending' ? 'active' : ''}`}
            onClick={() => setFilter('pending')}
          >
            Pending
          </button>
          <button
            className="filter-btn"
            onClick={fetchData}
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>


      {/* Filtered Exam Results Display */}
      {loadingResults ? (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-600">Loading exam results...</p>
          </CardContent>
        </Card>
      ) : filteredExamResults ? (
        <div className="space-y-6">
          {/* Exam Info Card */}
          <Card>
            <CardHeader className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl">{filteredExamResults.exam?.title}</CardTitle>
                  <p className="text-purple-100 mt-1">
                    Started: {new Date(filteredExamResults.exam?.startTime).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold">{filteredExamResults.exam?.totalQuestions}</div>
                  <div className="text-sm text-purple-100">Total Questions</div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{filteredExamResults.totalAttempts}</div>
                  <div className="text-sm text-gray-600 mt-1">Total Attempts</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">{filteredExamResults.totalParticipants}</div>
                  <div className="text-sm text-gray-600 mt-1">Participants</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {filteredExamResults.studentResults?.length || 0}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">Results</div>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-sm font-semibold text-orange-600">
                    {filteredExamResults.exam?.showInstantResult ? 'Instant Result' : 'Scheduled Result'}
                  </div>
                  <div className="text-xs text-gray-600 mt-1">Result Type</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Student Results Table */}
          <Card>
            <CardHeader>
              <CardTitle>Student Results ({filteredExamResults.studentResults?.length || 0})</CardTitle>
            </CardHeader>
            <CardContent>
              {!filteredExamResults.studentResults || filteredExamResults.studentResults.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                  <p>No student has attempted this exam yet</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Student</th>
                        <th>Score</th>
                        <th>Accuracy</th>
                        <th>Correct</th>
                        <th>Wrong</th>
                        <th>Attempted</th>
                        <th>Time Taken</th>
                        <th>Submitted At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredExamResults.studentResults.map((result, index) => (
                        <tr key={result.attemptId}>
                          <td>
                            <div className="flex items-center gap-2">
                              {result.summary.rank === 1 && <Trophy className="w-5 h-5 text-yellow-500" />}
                              <span className="font-semibold">#{result.summary.rank}</span>
                            </div>
                          </td>
                          <td>
                            <div>
                              <div className="font-medium">{result.student?.name || 'N/A'}</div>
                              <div className="text-xs text-gray-500">{result.student?.email || 'N/A'}</div>
                            </div>
                          </td>
                          <td>
                            <div className="font-bold text-lg">
                              {result.summary.score || 0} / {result.summary.totalMarks || 0}
                            </div>
                          </td>
                          <td>
                            <Badge className={`${result.summary.accuracy >= 75 ? 'bg-green-100 text-green-700' :
                                result.summary.accuracy >= 50 ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-red-100 text-red-700'
                              }`}>
                              {result.summary.accuracy?.toFixed(1) || 0}%
                            </Badge>
                          </td>
                          <td>
                            <span className="text-green-600 font-semibold">
                              ✓ {result.summary.correctCount || 0}
                            </span>
                          </td>
                          <td>
                            <span className="text-red-600 font-semibold">
                              ✗ {result.summary.wrongCount || 0}
                            </span>
                          </td>
                          <td>
                            <div className="text-sm">
                              <div>{result.summary.attemptedQuestions || 0} / {result.summary.totalQuestions || 0}</div>
                              <div className="text-xs text-gray-500">
                                {result.summary.unattemptedQuestions || 0} skipped
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-1">
                              <Clock className="w-4 h-4 text-gray-400" />
                              <span>{Math.floor((result.summary.totalTimeTaken || 0) / 60)}m {(result.summary.totalTimeTaken || 0) % 60}s</span>
                            </div>
                          </td>
                          <td>
                            <div className="text-sm">
                              {new Date(result.summary.submittedAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">Select an Exam to View Results</h3>
            <p className="text-gray-500">Choose an exam from the dropdown above to see detailed results</p>
          </CardContent>
        </Card>
      )}


      {/* Results Table - REMOVED as per user request */}
      {/* The table that displayed exam results has been removed */}

      {/* Exams List with Results Count */}
      {!selectedExamFilter && (
        <Card>
          <CardHeader>
            <CardTitle>All Exams with Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Exam Title</th>
                    <th>Category</th>
                    <th>Duration</th>
                    <th>Total Marks</th>
                    <th>Attempts</th>
                    <th>Results</th>
                    <th>Published</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExams.length === 0 ? (
                    <tr className="empty-row">
                      <td colSpan="9">No exams found</td>
                    </tr>
                  ) : (
                    filteredExams.map(exam => (
                      <tr key={exam._id}>
                        <td className="font-medium">{exam.title}</td>
                        <td className="text-sm">{exam.category?.name || 'N/A'}</td>
                        <td className="text-sm">{exam.duration || 0} min</td>
                        <td className="text-sm">{exam.totalMarks || 0}</td>
                        <td>
                          <Badge className="bg-blue-100 text-blue-700">
                            {exam.attemptsCount || 0}
                          </Badge>
                        </td>
                        <td>
                          <Badge className="bg-green-100 text-green-700">
                            {exam.resultsCount || 0}
                          </Badge>
                        </td>
                        <td>
                          <Badge className="bg-purple-100 text-purple-700">
                            {exam.publishedCount || 0}
                          </Badge>
                        </td>
                        <td>
                          {exam.isPending ? (
                            <Badge className="bg-yellow-100 text-yellow-700">Pending</Badge>
                          ) : (
                            <Badge className="bg-green-100 text-green-700">Published</Badge>
                          )}
                        </td>
                        <td>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleExamFilterChange(exam._id)}
                              title="View Results"
                            >
                              <Eye size={16} />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleManageResults(exam)}
                              title="Manage Results"
                            >
                              <FileText size={16} />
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
      )}


      {/* Details Modal */}
      <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedExam?.title} - Results Details</DialogTitle>
            <DialogDescription>
              Detailed results for all students who attempted this exam
            </DialogDescription>
          </DialogHeader>

          {loadingResults ? (
            <div className="text-center py-8">Loading results...</div>
          ) : (
            <div className="space-y-4">
              {examResultsData?.results?.length > 0 ? (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Student Name</th>
                      <th>Email</th>
                      <th>Score</th>
                      <th>Percentage</th>
                      <th>Grade</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {examResultsData.results.map((result, index) => (
                      <tr key={result._id}>
                        <td>
                          {result.rank ? (
                            <span className="font-bold">#{result.rank}</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="font-medium">{result.user?.name || 'Unknown'}</td>
                        <td className="text-gray-600">{result.user?.email || 'N/A'}</td>
                        <td>
                          <span className="font-bold text-blue-600">{result.score || 0}</span>
                        </td>
                        <td>{result.percentage ? `${result.percentage}%` : '-'}</td>
                        <td>{result.grade || '-'}</td>
                        <td>
                          {result.status === 'published' ? (
                            <Badge className="bg-green-100 text-green-700">Published</Badge>
                          ) : (
                            <Badge className="bg-yellow-100 text-yellow-700">Pending</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No results available for this exam
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Manage Results Modal */}
      <Dialog open={showManageModal} onOpenChange={setShowManageModal}>
        <DialogContent className="max-w-5xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Results - {selectedExam?.title}</DialogTitle>
            <DialogDescription>
              Announce, upload, and manage exam results
            </DialogDescription>
          </DialogHeader>

          {loadingResults ? (
            <div className="text-center py-8">Loading...</div>
          ) : (
            <div className="space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-3 gap-4">
                <Card>
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold">{examResultsData?.totalResults || 0}</div>
                    <div className="text-sm text-gray-600">Total Results</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold">{examResultsData?.totalAttempts || 0}</div>
                    <div className="text-sm text-gray-600">Total Attempts</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold">
                      {examResultsData?.results?.filter(r => r.status === 'published').length || 0}
                    </div>
                    <div className="text-sm text-gray-600">Published</div>
                  </CardContent>
                </Card>
              </div>

              {/* Announce Result Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Announce Result Date
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Result Publish Date *</label>
                      <input
                        type="datetime-local"
                        value={resultAnnouncement.resultPublishDate}
                        onChange={(e) => setResultAnnouncement(prev => ({
                          ...prev,
                          resultPublishDate: e.target.value
                        }))}
                        className="w-full px-3 py-2 border rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Announced Date</label>
                      <input
                        type="datetime-local"
                        value={resultAnnouncement.resultAnnouncedDate}
                        onChange={(e) => setResultAnnouncement(prev => ({
                          ...prev,
                          resultAnnouncedDate: e.target.value
                        }))}
                        className="w-full px-3 py-2 border rounded-md"
                      />
                    </div>
                  </div>
                  <Button onClick={handleAnnounceResult} disabled={loadingAction} size="sm">
                    <Clock className="w-4 h-4 mr-2" />
                    Schedule Announcement
                  </Button>
                </CardContent>
              </Card>

              {/* Upload File Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Upload className="w-5 h-5" />
                    Upload Result File
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">File Type</label>
                      <select
                        value={fileType}
                        onChange={(e) => setFileType(e.target.value)}
                        className="w-full px-3 py-2 border rounded-md"
                      >
                        <option value="excel">Excel (.xlsx, .xls)</option>
                        <option value="pdf">PDF (.pdf)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Choose File</label>
                      <input
                        type="file"
                        accept={fileType === 'excel' ? '.xlsx,.xls' : '.pdf'}
                        onChange={(e) => setSelectedFile(e.target.files[0])}
                        className="w-full px-3 py-2 border rounded-md"
                      />
                    </div>
                  </div>
                  {selectedFile && (
                    <div className="text-sm text-gray-600">
                      Selected: {selectedFile.name}
                    </div>
                  )}
                  <Button onClick={handleUploadFile} disabled={loadingAction || !selectedFile} size="sm" variant="outline">
                    <Upload className="w-4 h-4 mr-2" />
                    Upload File
                  </Button>
                </CardContent>
              </Card>

              {/* Manual Result Entry */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Save className="w-5 h-5" />
                    Add/Update Result Manually
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-sm font-medium mb-2">Student ID *</label>
                      <input
                        type="text"
                        value={manualResult.userId}
                        onChange={(e) => setManualResult(prev => ({ ...prev, userId: e.target.value }))}
                        placeholder="Student User ID"
                        className="w-full px-3 py-2 border rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Score *</label>
                      <input
                        type="number"
                        value={manualResult.score}
                        onChange={(e) => setManualResult(prev => ({ ...prev, score: e.target.value }))}
                        placeholder="Score"
                        className="w-full px-3 py-2 border rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Percentage</label>
                      <input
                        type="number"
                        value={manualResult.percentage}
                        onChange={(e) => setManualResult(prev => ({ ...prev, percentage: e.target.value }))}
                        placeholder="Percentage"
                        className="w-full px-3 py-2 border rounded-md"
                        step="0.01"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Grade</label>
                      <input
                        type="text"
                        value={manualResult.grade}
                        onChange={(e) => setManualResult(prev => ({ ...prev, grade: e.target.value }))}
                        placeholder="A+, B, C..."
                        className="w-full px-3 py-2 border rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Status</label>
                      <select
                        value={manualResult.status}
                        onChange={(e) => setManualResult(prev => ({ ...prev, status: e.target.value }))}
                        className="w-full px-3 py-2 border rounded-md"
                      >
                        <option value="pending">Pending</option>
                        <option value="published">Published</option>
                      </select>
                    </div>
                    <div className="col-span-3">
                      <label className="block text-sm font-medium mb-2">Remarks</label>
                      <input
                        type="text"
                        value={manualResult.remarks}
                        onChange={(e) => setManualResult(prev => ({ ...prev, remarks: e.target.value }))}
                        placeholder="Optional remarks"
                        className="w-full px-3 py-2 border rounded-md"
                      />
                    </div>
                  </div>
                  <Button onClick={handleManualResultSubmit} disabled={loadingAction} size="sm">
                    <Save className="w-4 h-4 mr-2" />
                    Save Result
                  </Button>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="flex gap-3">
                  <Button onClick={() => handleEvaluateResults(selectedExam._id)} disabled={loadingAction} variant="outline" size="sm">
                    Auto-Evaluate Results
                  </Button>
                  <Button onClick={() => handlePublishResults(selectedExam._id)} disabled={loadingAction} size="sm" className="bg-green-600 hover:bg-green-700">
                    Publish All Results
                  </Button>
                </CardContent>
              </Card>

              {/* Current Results */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Current Results</CardTitle>
                </CardHeader>
                <CardContent>
                  {examResultsData?.results?.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left p-2">Rank</th>
                            <th className="text-left p-2">Student</th>
                            <th className="text-left p-2">Score</th>
                            <th className="text-left p-2">%</th>
                            <th className="text-left p-2">Grade</th>
                            <th className="text-left p-2">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {examResultsData.results.map((result) => (
                            <tr key={result._id} className="border-b">
                              <td className="p-2">{result.rank || '-'}</td>
                              <td className="p-2">
                                <div className="font-medium">{result.user?.name || 'Unknown'}</div>
                                <div className="text-xs text-gray-600">{result.user?.email}</div>
                              </td>
                              <td className="p-2 font-bold">{result.score || 0}</td>
                              <td className="p-2">{result.percentage ? `${result.percentage}%` : '-'}</td>
                              <td className="p-2">{result.grade || '-'}</td>
                              <td className="p-2">
                                <Badge className={result.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}>
                                  {result.status}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      No results found. Evaluate results or add manually.
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div >
  );
}
