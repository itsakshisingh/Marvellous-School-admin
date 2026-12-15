import { useState, useEffect, useMemo } from 'react';
import { Eye, Calendar, Users, TrendingUp, Search, Download, AlertCircle, RefreshCcw, Trash2, ArrowLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import * as examAttemptAPI from '@/api/examAttempt.api';
import * as examAPI from '@/api/exam.api';
import { studentsAPI } from '@/api/students.api';
import './ExamAttempts.css';

export default function ExamAttempts() {
  const [attempts, setAttempts] = useState([]);
  const [filteredAttempts, setFilteredAttempts] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [examFilter, setExamFilter] = useState('');
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [selectedStudentKey, setSelectedStudentKey] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const STUDENTS_PER_PAGE = 10;
  const [resetting, setResetting] = useState(false);

  const groupedStudents = useMemo(() => {
    const map = new Map();
    for (const attempt of filteredAttempts) {
      const key =
        attempt.student?._id ||
        attempt.student?.id ||
        attempt.student?.email ||
        attempt.student?.name ||
        'unknown';
      if (!map.has(key)) {
        map.set(key, {
          key,
          student: attempt.student || { name: 'Unknown Student' },
          attempts: [],
        });
      }
      map.get(key).attempts.push(attempt);
    }
    return Array.from(map.values());
  }, [filteredAttempts]);

  const selectedStudentGroup = useMemo(
    () => groupedStudents.find((g) => g.key === selectedStudentKey) || null,
    [groupedStudents, selectedStudentKey]
  );

  const totalPages = Math.max(1, Math.ceil(groupedStudents.length / STUDENTS_PER_PAGE));

  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * STUDENTS_PER_PAGE;
    return groupedStudents.slice(start, start + STUDENTS_PER_PAGE);
  }, [groupedStudents, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, examFilter]);

  const handleDeleteAttempt = async (attempt, e) => {
    if (e) e.stopPropagation();
    const id = attempt.attemptId || attempt._id;
    if (!id) return;
    if (!window.confirm(`Delete attempt for "${attempt.exam?.title || 'this exam'}"?`)) return;
    try {
      await examAttemptAPI.deleteAttempt(id);
      await fetchData();
    } catch (error) {
      console.error('Failed to delete attempt:', error);
      alert(error.response?.data?.message || 'Failed to delete exam attempt');
    }
  };

  const [stats, setStats] = useState({
    active: 0,
    completed: 0,
    total: 0,
    avgTime: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    let filtered = [...attempts];

    if (searchTerm) {
      filtered = filtered.filter(attempt =>
        attempt.student?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        attempt.exam?.title?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter) {
      filtered = filtered.filter(attempt => attempt.status === statusFilter);
    }

    if (examFilter) {
      filtered = filtered.filter(attempt => attempt.exam?.examId === examFilter);
    }

    setFilteredAttempts(filtered);
  }, [attempts, searchTerm, statusFilter, examFilter]);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch exams and all attempts in parallel
      const [examsData, attemptsResponse] = await Promise.all([
        examAPI.getAllExams(),
        examAttemptAPI.getAllAttempts()
      ]);

      const allAttemptsData = attemptsResponse.attempts || attemptsResponse || [];

      setExams(examsData || []);
      setAttempts(allAttemptsData);

      // Calculate stats based on API response structure
      // All attempts in response are submitted (status field not present in API)
      const total = allAttemptsData.length;
      
      // Active attempts would need a separate API call or different endpoint
      // For now, we'll count based on summary data
      const active = 0; // API doesn't return active attempts in this endpoint
      
      // All returned attempts are completed/submitted
      const completed = total;

      // Calculate average time (in minutes) from totalTimeTaken (which is in seconds)
      const attemptsWithTime = allAttemptsData.filter(a => 
        a.summary?.totalTimeTaken && a.summary.totalTimeTaken > 0
      );
      
      const avgTime = attemptsWithTime.length > 0
        ? Math.round(
            attemptsWithTime.reduce((sum, a) => sum + a.summary.totalTimeTaken, 0) / 
            attemptsWithTime.length / 60 // Convert seconds to minutes
          )
        : 0;

      setStats({ active, completed, total, avgTime });
    } catch (error) {
      console.error('Failed to fetch data:', error);
      alert('Failed to load data. Please check if you are logged in.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (attempt) => {
    setSelectedAttempt(attempt);
    setShowViewModal(true);
  };

  const handleResetExam = async () => {
    if (!selectedAttempt?.student?._id || !selectedAttempt?.exam?._id) {
      alert('Missing student or exam information');
      return;
    }

    if (!confirm(`Are you sure you want to reset ${selectedAttempt.student.name}'s attempt for "${selectedAttempt.exam.title}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setResetting(true);
      await studentsAPI.resetStudentExam(selectedAttempt.student._id, selectedAttempt.exam._id);
      alert('Exam attempt reset successfully!');
      setShowViewModal(false);
      // Refresh data
      await fetchData();
    } catch (error) {
      console.error('Failed to reset exam:', error);
      alert(error.response?.data?.message || 'Failed to reset exam attempt');
    } finally {
      setResetting(false);
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      started: { variant: 'default', label: 'In Progress', color: 'text-blue-600 bg-blue-50' },
      submitted: { variant: 'success', label: 'Submitted', color: 'text-green-600 bg-green-50' },
      timeout: { variant: 'destructive', label: 'Timeout', color: 'text-red-600 bg-red-50' },
      auto_submitted: { variant: 'secondary', label: 'Auto-Submitted', color: 'text-yellow-600 bg-yellow-50' },
    };
    const config = variants[status] || variants.submitted;
    return <Badge className={config.color}>{config.label}</Badge>;
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  const formatDuration = (startedAt, submittedAt) => {
    if (!startedAt) return 'N/A';
    const start = new Date(startedAt);
    const end = submittedAt ? new Date(submittedAt) : new Date();
    const durationMs = end - start;
    const minutes = Math.floor(durationMs / (1000 * 60));
    return `${minutes} min`;
  };

  if (loading) {
    return (
      <div className="exam-attempts-page">
        <div className="loading-state">Loading exam attempts...</div>
      </div>
    );
  }

  return (
    <div className="exam-attempts-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Attempts Monitoring</h1>
          <p className="page-description">Monitor and track all exam attempts in real-time</p>
        </div>
        <div className="header-actions">
          <Button variant="outline" className="btn-outline">
            <Download size={18} />
            Export
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="border border-gray-200 shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Students</p>
              <div className="text-2xl font-bold text-gray-900 mt-1">{groupedStudents.length}</div>
              <p className="text-xs text-gray-400 mt-0.5">Unique students</p>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Completed</p>
              <div className="text-2xl font-bold text-gray-900 mt-1">{stats.completed}</div>
              <p className="text-xs text-gray-400 mt-0.5">Successfully submitted</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Attempts</p>
              <div className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</div>
              <p className="text-xs text-gray-400 mt-0.5">All time</p>
            </div>
            <div className="p-3 rounded-xl bg-purple-50 text-purple-600">
              <Users className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Avg. Time</p>
              <div className="text-2xl font-bold text-gray-900 mt-1">{stats.avgTime} min</div>
              <p className="text-xs text-gray-400 mt-0.5">Average completion time</p>
            </div>
            <div className="p-3 rounded-xl bg-orange-50 text-orange-600">
              <Calendar className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6 border border-gray-200 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
            <div className="relative flex-1">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by student or exam name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Status</option>
                <option value="started">In Progress</option>
                <option value="submitted">Submitted</option>
                <option value="timeout">Timeout</option>
                <option value="auto_submitted">Auto-Submitted</option>
              </select>
              <select
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Exams</option>
                {exams.map(exam => (
                  <option key={exam._id} value={exam._id}>{exam.title}</option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table: Step 1 = Students List, Step 2 = Selected Student's Exam Attempts */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-3">
            {selectedStudentGroup ? (
              <div className="flex items-center gap-3">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedStudentKey(null)}
                  className="flex items-center gap-1.5"
                >
                  <ArrowLeft size={16} />
                  Back to Students
                </Button>
                <div className="flex items-center gap-2.5">
                  <div className="user-avatar">
                    {selectedStudentGroup.student?.name?.charAt(0).toUpperCase() || 'S'}
                  </div>
                  <div>
                    <CardTitle className="text-lg">
                      {selectedStudentGroup.student?.name || 'Unknown'} — Exam Attempts ({selectedStudentGroup.attempts.length})
                    </CardTitle>
                    {selectedStudentGroup.student?.email && (
                      <p className="text-xs text-gray-500">{selectedStudentGroup.student.email}</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <CardTitle>Students ({groupedStudents.length})</CardTitle>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {!selectedStudentGroup ? (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Email</th>
                    <th>Total Attempts</th>
                    <th>Latest Exam</th>
                    <th>Last Attempted</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedStudents.length === 0 ? (
                    <tr className="empty-row">
                      <td colSpan="6">No students with exam attempts found</td>
                    </tr>
                  ) : (
                    paginatedStudents.map((group) => {
                      const latest = group.attempts[0];
                      return (
                        <tr
                          key={group.key}
                          onClick={() => setSelectedStudentKey(group.key)}
                          className="cursor-pointer hover:bg-indigo-50/50 transition-colors"
                        >
                          <td>
                            <div className="user-info">
                              <div className="user-avatar">
                                {group.student?.name?.charAt(0).toUpperCase() || 'S'}
                              </div>
                              <span className="font-semibold text-gray-900">
                                {group.student?.name || 'Unknown'}
                              </span>
                            </div>
                          </td>
                          <td className="text-sm text-gray-600">{group.student?.email || '—'}</td>
                          <td>
                            <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200">
                              {group.attempts.length} Exam{group.attempts.length !== 1 ? 's' : ''}
                            </Badge>
                          </td>
                          <td className="text-sm font-medium">{latest?.exam?.title || 'N/A'}</td>
                          <td className="text-sm text-gray-600">{formatDate(latest?.summary?.submittedAt)}</td>
                          <td>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedStudentKey(group.key);
                              }}
                              className="flex items-center gap-1 text-indigo-600 border-indigo-200 hover:bg-indigo-50"
                            >
                              <span>View Exams</span>
                              <ChevronRight size={14} />
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
              {groupedStudents.length > STUDENTS_PER_PAGE && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 mt-4 border-t border-gray-200">
                  <p className="text-sm text-gray-600">
                    Showing{' '}
                    <span className="font-semibold">
                      {(currentPage - 1) * STUDENTS_PER_PAGE + 1}
                    </span>
                    –
                    <span className="font-semibold">
                      {Math.min(currentPage * STUDENTS_PER_PAGE, groupedStudents.length)}
                    </span>{' '}
                    of <span className="font-semibold">{groupedStudents.length}</span> students
                  </p>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                      .map((p, idx, arr) => (
                        <span key={p} className="flex items-center gap-1.5">
                          {idx > 0 && arr[idx - 1] !== p - 1 && (
                            <span className="px-1 text-gray-400">...</span>
                          )}
                          <Button
                            size="sm"
                            variant={p === currentPage ? 'default' : 'outline'}
                            className={p === currentPage ? 'bg-indigo-600 text-white hover:bg-indigo-700' : ''}
                            onClick={() => setCurrentPage(p)}
                          >
                            {p}
                          </Button>
                        </span>
                      ))}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Exam</th>
                    <th>Submitted / Started</th>
                    <th>Duration</th>
                    <th>Score</th>
                    <th>Status</th>
                    <th>Warnings</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedStudentGroup.attempts.map((attempt) => (
                    <tr key={attempt.attemptId || attempt._id}>
                      <td className="font-medium">{attempt.exam?.title || 'N/A'}</td>
                      <td className="text-sm">
                        {formatDate(attempt.summary?.submittedAt)}
                      </td>
                      <td>
                        {(() => {
                          const totalSeconds = attempt.summary?.totalTimeTaken;
                          if (totalSeconds === undefined || totalSeconds === null) return 'N/A';
                          if (totalSeconds === 0) return '0s';

                          const minutes = Math.floor(totalSeconds / 60);
                          const seconds = totalSeconds % 60;

                          if (minutes > 0 && seconds > 0) {
                            return `${minutes}m ${seconds}s`;
                          } else if (minutes > 0) {
                            return `${minutes}m`;
                          } else {
                            return `${seconds}s`;
                          }
                        })()}
                      </td>
                      <td>
                        <div className="score-display">
                          {attempt.status === 'started' ? (
                            <span className="text-gray-500">In Progress</span>
                          ) : (
                            <span className="font-semibold">
                              {attempt.summary?.score || attempt.result?.score || 0} / {attempt.summary?.totalMarks || attempt.result?.totalMarks || 0}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>{getStatusBadge(attempt.status)}</td>
                      <td>
                        {(attempt.warnings > 0 || attempt.result?.tabSwitchCount > 0 || attempt.summary?.tabSwitchCount > 0) && (
                          <div className="flex items-center gap-1 text-red-600">
                            <AlertCircle size={14} />
                            <span className="text-sm">
                              {attempt.warnings || attempt.result?.tabSwitchCount || attempt.summary?.tabSwitchCount || 0}
                            </span>
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewDetails(attempt)}
                            className="flex items-center gap-1 text-indigo-600 border-indigo-200 hover:bg-indigo-50"
                          >
                            <Eye size={14} />
                            <span>View Details</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={(e) => handleDeleteAttempt(attempt, e)}
                            title="Delete Attempt"
                          >
                            <Trash2 size={14} />
                          </Button>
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

      {/* View Modal */}
      {showViewModal && selectedAttempt && (
        <div className="modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '900px' }}>
            <div className="modal-header">
              <h2 className="modal-title">Exam Attempt Details</h2>
              <button onClick={() => setShowViewModal(false)} className="modal-close">×</button>
            </div>
            <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
              {/* Exam & Student Info */}
              <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-4 rounded-lg mb-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Student</p>
                    <p className="text-lg font-semibold text-gray-900">{selectedAttempt.student?.name || 'Unknown'}</p>
                    <p className="text-sm text-gray-600">{selectedAttempt.student?.email || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Exam</p>
                    <p className="text-lg font-semibold text-gray-900">{selectedAttempt.exam?.title || 'N/A'}</p>
                    <p className="text-sm text-gray-600">{formatDate(selectedAttempt.exam?.startTime)}</p>
                  </div>
                </div>
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-4 gap-4 mb-6">
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <p className="text-sm text-gray-600 mb-1">Score</p>
                  <p className="text-2xl font-bold text-green-700">
                    {selectedAttempt.summary?.score || selectedAttempt.result?.score || 0} / {selectedAttempt.summary?.totalMarks || selectedAttempt.result?.totalMarks || 0}
                  </p>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <p className="text-sm text-gray-600 mb-1">Accuracy</p>
                  <p className="text-2xl font-bold text-blue-700">
                    {selectedAttempt.summary?.accuracy || selectedAttempt.result?.accuracy || 0}%
                  </p>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                  <p className="text-sm text-gray-600 mb-1">Rank</p>
                  <p className="text-2xl font-bold text-purple-700">
                    #{selectedAttempt.summary?.rank || selectedAttempt.result?.rank || 'N/A'}
                  </p>
                </div>
                <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                  <p className="text-sm text-gray-600 mb-1">Time Taken</p>
                  <p className="text-2xl font-bold text-orange-700">
                    {selectedAttempt.summary?.totalTimeTaken || selectedAttempt.result?.totalTimeTaken || 0}s
                  </p>
                </div>
              </div>

              {/* Question Stats */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">Total Questions</p>
                  <p className="text-xl font-semibold text-gray-900">
                    {selectedAttempt.summary?.totalQuestions || 0}
                  </p>
                </div>
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <p className="text-sm text-gray-600">Correct</p>
                  <p className="text-xl font-semibold text-green-700">
                    {selectedAttempt.summary?.correctCount || selectedAttempt.result?.correctCount || 0}
                  </p>
                </div>
                <div className="text-center p-3 bg-red-50 rounded-lg">
                  <p className="text-sm text-gray-600">Wrong</p>
                  <p className="text-xl font-semibold text-red-700">
                    {selectedAttempt.summary?.wrongCount || selectedAttempt.result?.wrongCount || 0}
                  </p>
                </div>
              </div>

              {/* Answers Section */}
              {selectedAttempt.answers && selectedAttempt.answers.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-gray-800 flex items-center gap-2">
                    <span className="w-1 h-6 bg-purple-600 rounded"></span>
                    Question-wise Analysis
                  </h3>
                  <div className="space-y-4">
                    {selectedAttempt.answers.map((answer, index) => (
                      <div
                        key={answer.questionId || index}
                        className={`p-4 rounded-lg border-2 ${answer.isCorrect
                            ? 'bg-green-50 border-green-300'
                            : 'bg-red-50 border-red-300'
                          }`}
                      >
                        <div className="flex items-start gap-3">
                          <span className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm ${answer.isCorrect ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
                            }`}>
                            {index + 1}
                          </span>
                          <div className="flex-1">
                            <div
                              className="font-medium text-gray-900 mb-3 prose prose-sm max-w-none"
                              dangerouslySetInnerHTML={{ __html: answer.questionText || '' }}
                            />

                            {/* Options Display */}
                            {answer.options && answer.options.length > 0 && (
                              <div className="grid grid-cols-2 gap-2 mb-3">
                                {answer.options.map((option, optIndex) => {
                                  const isStudentAnswer = option.text === answer.studentAnswer;
                                  const isCorrectAnswer = option.text === answer.correctAnswer;

                                  return (
                                    <div
                                      key={optIndex}
                                      className={`p-2 rounded border text-sm relative ${isCorrectAnswer
                                          ? 'bg-green-100 border-green-500 font-semibold border-2'
                                          : isStudentAnswer && !answer.isCorrect
                                            ? 'bg-red-100 border-red-400 font-semibold'
                                            : 'bg-white border-gray-200'
                                        }`}
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className={isCorrectAnswer ? 'text-green-800' : ''}>
                                          {option.text}
                                        </span>
                                        <div className="flex gap-1">
                                          {isStudentAnswer && !answer.isCorrect && (
                                            <span className="text-sm text-red-700 font-bold">✗</span>
                                          )}
                                          {isCorrectAnswer && (
                                            <span className="text-sm text-green-700 font-bold">✓</span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Show correct answer if student was wrong */}
                            {!answer.isCorrect && answer.correctAnswer && (
                              <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded text-sm">
                                <span className="font-medium text-green-800">Correct Answer: </span>
                                <span className="text-green-700 font-semibold">{answer.correctAnswer}</span>
                              </div>
                            )}

                            <div className="flex flex-wrap gap-2">
                              <Badge className={`text-xs ${answer.isCorrect ? 'bg-green-600' : 'bg-red-600'} text-white`}>
                                {answer.isCorrect ? '✓ Correct' : '✗ Wrong'}
                              </Badge>
                              <Badge className="text-xs bg-blue-100 text-blue-700">
                                {answer.marksObtained || 0} marks
                              </Badge>
                              <Badge className="text-xs bg-orange-100 text-orange-700">
                                ⏱️ {answer.timeTaken || 0}s
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  onClick={handleResetExam}
                  disabled={resetting}
                >
                  <RefreshCcw size={16} className="mr-1" />
                  {resetting ? 'Resetting...' : 'Reset Exam'}
                </Button>
                <Button variant="outline" onClick={() => setShowViewModal(false)}>Close</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
