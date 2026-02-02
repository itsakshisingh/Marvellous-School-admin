import { useState, useEffect } from 'react';
import { Eye, Calendar, Users, TrendingUp, Search, Filter, Download, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import * as examAttemptAPI from '@/api/examAttempt.api';
import * as examAPI from '@/api/exam.api';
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

      // Calculate stats
      const active = allAttemptsData.filter(a => a.status === 'started').length;
      const completed = allAttemptsData.filter(a =>
        a.status === 'submitted' ||
        a.status === 'auto_submitted' ||
        a.status === 'timeout'
      ).length;
      const total = allAttemptsData.length;

      // Calculate average time (in minutes)
      const completedAttempts = allAttemptsData.filter(a => a.timing?.submittedAt && a.timing?.startedAt);
      const avgTime = completedAttempts.length > 0
        ? Math.round(completedAttempts.reduce((sum, a) => {
          const duration = (new Date(a.timing.submittedAt) - new Date(a.timing.startedAt)) / (1000 * 60);
          return sum + duration;
        }, 0) / completedAttempts.length)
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
      <div className="stats-grid">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Attempts</CardTitle>
            <Eye className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.active}</div>
            <p className="text-xs text-muted-foreground">Students currently taking exams</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <TrendingUp className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completed}</div>
            <p className="text-xs text-muted-foreground">Successfully submitted</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Attempts</CardTitle>
            <Users className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg. Time</CardTitle>
            <Calendar className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgTime} min</div>
            <p className="text-xs text-muted-foreground">Average completion time</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="filters-container">
            <div className="search-box">
              <Search size={18} className="text-gray-400" />
              <input
                type="text"
                placeholder="Search by student or exam name..."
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
                <option value="started">In Progress</option>
                <option value="submitted">Submitted</option>
                <option value="timeout">Timeout</option>
                <option value="auto_submitted">Auto-Submitted</option>
              </select>
              <select
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value)}
                className="filter-select"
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

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Exam Attempts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Exam</th>
                  <th>Started</th>
                  <th>Duration</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Warnings</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttempts.length === 0 ? (
                  <tr className="empty-row">
                    <td colSpan="8">No exam attempts found</td>
                  </tr>
                ) : (
                  filteredAttempts.map(attempt => (
                    <tr key={attempt.attemptId || attempt._id}>
                      <td>
                        <div className="user-info">
                          <div className="user-avatar">
                            {attempt.student?.name?.charAt(0).toUpperCase() || 'S'}
                          </div>
                          <span>{attempt.student?.name || 'Unknown'}</span>
                        </div>
                      </td>
                      <td className="font-medium">{attempt.exam?.title || 'N/A'}</td>
                      <td className="text-sm">{formatDate(attempt.timing?.startedAt)}</td>
                      <td>{formatDuration(attempt.timing?.startedAt, attempt.timing?.submittedAt)}</td>
                      <td>
                        <div className="score-display">
                          {attempt.status === 'started' ? (
                            <span className="text-gray-500">In Progress</span>
                          ) : (
                            <span className="font-semibold">
                              {attempt.result?.score || 0} / {attempt.result?.totalMarks || 0}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>{getStatusBadge(attempt.status)}</td>
                      <td>
                        {(attempt.warnings > 0 || attempt.result?.tabSwitchCount > 0) && (
                          <div className="flex items-center gap-1 text-red-600">
                            <AlertCircle size={14} />
                            <span className="text-sm">{attempt.warnings || attempt.result?.tabSwitchCount}</span>
                          </div>
                        )}
                      </td>
                      <td>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleViewDetails(attempt)}
                        >
                          <Eye size={16} />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* View Modal */}
      {showViewModal && selectedAttempt && (
        <div className="modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Attempt Details</h2>
              <button onClick={() => setShowViewModal(false)} className="modal-close">×</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">Student:</span>
                  <span className="detail-value">{selectedAttempt.student?.name || 'Unknown'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Email:</span>
                  <span className="detail-value">{selectedAttempt.student?.email || 'N/A'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Exam:</span>
                  <span className="detail-value">{selectedAttempt.exam?.title || 'N/A'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Status:</span>
                  <span className="detail-value">{getStatusBadge(selectedAttempt.status)}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Started At:</span>
                  <span className="detail-value">{formatDate(selectedAttempt.timing?.startedAt)}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Submitted At:</span>
                  <span className="detail-value">{formatDate(selectedAttempt.timing?.submittedAt)}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Duration:</span>
                  <span className="detail-value">{formatDuration(selectedAttempt.timing?.startedAt, selectedAttempt.timing?.submittedAt)}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Time Taken:</span>
                  <span className="detail-value">{selectedAttempt.result?.totalTimeTaken || 0} seconds</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Rank:</span>
                  <span className="detail-value font-semibold text-purple-600">#{selectedAttempt.result?.rank || 'N/A'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Total Participants:</span>
                  <span className="detail-value">{selectedAttempt.result?.totalParticipants || 0}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Score:</span>
                  <span className="detail-value font-bold text-lg">
                    {selectedAttempt.result?.score || 0} / {selectedAttempt.result?.totalMarks || 0}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Accuracy:</span>
                  <span className="detail-value">{selectedAttempt.result?.accuracy || 0}%</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Correct Answers:</span>
                  <span className="detail-value text-green-600">{selectedAttempt.result?.correctCount || 0}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Wrong Answers:</span>
                  <span className="detail-value text-red-600">{selectedAttempt.result?.wrongCount || 0}</span>
                </div>
                {selectedAttempt.autoSubmittedReason && (
                  <div className="detail-item col-span-2">
                    <span className="detail-label">Auto-Submit Reason:</span>
                    <span className="detail-value text-red-600">{selectedAttempt.autoSubmittedReason}</span>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <Button onClick={() => setShowViewModal(false)}>Close</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
