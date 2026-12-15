// Results Management Page - Student-centric view
import { useEffect, useState, useMemo } from 'react';
import {
  Trophy, CheckCircle, Clock, Users, BarChart3, RefreshCw,
  Eye, ChevronLeft, ChevronRight, Search, X, Award, Target,
  TrendingUp, BookOpen, Star, AlertCircle
} from 'lucide-react';
import {
  getAllResults,
  publishResults,
  evaluateResults,
} from '@/api/result.api';
import { hasPermission } from '@/config/permissions';
import './Results.css';

const STUDENTS_PER_PAGE = 10;

export default function Results() {
  const userRole = (() => {
    try { return JSON.parse(localStorage.getItem('user'))?.role || 'admin'; } catch { return 'admin'; }
  })();
  const canPublish = hasPermission(userRole, 'PUBLISH_RESULTS');
  const canEvaluate = hasPermission(userRole, 'EVALUATE_RESULTS');

  // Data state
  const [allResults, setAllResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingAction, setLoadingAction] = useState(false);

  // Navigation state
  const [selectedStudentKey, setSelectedStudentKey] = useState(null);
  const [selectedResult, setSelectedResult] = useState(null);

  // Filter / search / pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  // ─── Fetch ────────────────────────────────────────────────────
  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await getAllResults().catch(() => []);
      setAllResults(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('fetchData error:', err);
    } finally {
      setLoading(false);
    }
  };

  // ─── Stats ────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total = allResults.length;
    const published = allResults.filter(r => r.status === 'published').length;
    const pending = total - published;
    const uniqueStudents = new Set(allResults.map(r => r.user?._id || r.user?.email)).size;
    return { total, published, pending, uniqueStudents };
  }, [allResults]);

  // ─── Group by student ─────────────────────────────────────────
  const groupedStudents = useMemo(() => {
    const map = new Map();
    for (const result of allResults) {
      const key = result.user?._id || result.user?.email || 'unknown';
      if (!map.has(key)) {
        map.set(key, { key, student: result.user, results: [] });
      }
      map.get(key).results.push(result);
    }
    return Array.from(map.values());
  }, [allResults]);

  // ─── Filter students ──────────────────────────────────────────
  const filteredStudents = useMemo(() => {
    return groupedStudents.filter(({ student, results }) => {
      const name = student?.name?.toLowerCase() || '';
      const email = student?.email?.toLowerCase() || '';
      const search = searchTerm.toLowerCase();
      const matchesSearch = !search || name.includes(search) || email.includes(search);

      const matchesStatus = statusFilter === 'all'
        || (statusFilter === 'published' && results.some(r => r.status === 'published'))
        || (statusFilter === 'pending' && results.some(r => r.status === 'pending'));

      return matchesSearch && matchesStatus;
    });
  }, [groupedStudents, searchTerm, statusFilter]);

  // ─── Pagination ───────────────────────────────────────────────
  const totalPages = Math.ceil(filteredStudents.length / STUDENTS_PER_PAGE);
  const paginatedStudents = filteredStudents.slice(
    (currentPage - 1) * STUDENTS_PER_PAGE,
    currentPage * STUDENTS_PER_PAGE
  );

  const handleSearchChange = (val) => {
    setSearchTerm(val);
    setCurrentPage(1);
  };

  const handleStatusFilter = (val) => {
    setStatusFilter(val);
    setCurrentPage(1);
  };

  // ─── Selected student's results ───────────────────────────────
  const selectedStudentData = useMemo(() => {
    if (!selectedStudentKey) return null;
    return groupedStudents.find(g => g.key === selectedStudentKey) || null;
  }, [selectedStudentKey, groupedStudents]);

  // ─── Actions ──────────────────────────────────────────────────
  const handlePublish = async (examId) => {
    if (!canPublish) return alert('Access Denied: You cannot publish results.');
    if (!confirm('Publish results for this exam? This cannot be undone.')) return;
    try {
      setLoadingAction(true);
      await publishResults(examId);
      alert('Results published successfully!');
      fetchData();
    } catch (err) {
      alert('Failed to publish results');
    } finally {
      setLoadingAction(false);
    }
  };

  // ─── Helpers ──────────────────────────────────────────────────
  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  };

  const getAvatarColor = (name) => {
    const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#3b82f6', '#10b981'];
    if (!name) return colors[0];
    const idx = name.charCodeAt(0) % colors.length;
    return colors[idx];
  };

  const calcPercentage = (score, totalMarks) => {
    if (!totalMarks || totalMarks === 0) return 0;
    return Math.round((score / totalMarks) * 100);
  };

  const getPassFail = (percentage, passMark = 40) => percentage >= passMark ? 'Pass' : 'Fail';

  const formatTime = (seconds) => {
    if (!seconds) return '—';
    if (seconds < 60) return `${seconds}s`;
    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  };

  // ─── Loading ──────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="results-loading">
        <div className="spinner" />
        <p>Loading Results...</p>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────
  return (
    <div className="results-page">
      {/* Header */}
      <div className="results-header">
        <div>
          <h1 className="results-title">
            <Trophy size={28} style={{ color: '#8b5cf6', marginRight: 10, verticalAlign: 'middle' }} />
            Results Management
          </h1>
          <p className="results-subtitle">View and manage exam results by student</p>
        </div>
        <button className="btn-refresh" onClick={fetchData} disabled={loadingAction}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="results-stats">
        <div className="stat-card stat-blue">
          <div className="stat-icon"><Users size={22} /></div>
          <div>
            <div className="stat-value">{stats.uniqueStudents}</div>
            <div className="stat-label">Total Students</div>
          </div>
        </div>
        <div className="stat-card stat-purple">
          <div className="stat-icon"><BarChart3 size={22} /></div>
          <div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Results</div>
          </div>
        </div>
        <div className="stat-card stat-green">
          <div className="stat-icon"><CheckCircle size={22} /></div>
          <div>
            <div className="stat-value">{stats.published}</div>
            <div className="stat-label">Published</div>
          </div>
        </div>
        <div className="stat-card stat-orange">
          <div className="stat-icon"><Clock size={22} /></div>
          <div>
            <div className="stat-value">{stats.pending}</div>
            <div className="stat-label">Pending</div>
          </div>
        </div>
      </div>

      {/* ── DETAIL MODAL ────────────────────────────────────────── */}
      {selectedResult && (
        <div className="modal-overlay" onClick={() => setSelectedResult(null)}>
          <div className="detail-modal" onClick={e => e.stopPropagation()}>
            <div className="detail-modal-header">
              <div>
                <h2 className="detail-modal-title">Result Details</h2>
                <p className="detail-modal-exam">{selectedResult.exam?.title || 'Exam'}</p>
              </div>
              <button className="modal-close" onClick={() => setSelectedResult(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="detail-modal-body">
              {/* Student Info */}
              <div className="detail-student-row">
                <div
                  className="detail-avatar"
                  style={{ background: getAvatarColor(selectedResult.user?.name) }}
                >
                  {getInitials(selectedResult.user?.name)}
                </div>
                <div>
                  <div className="detail-student-name">{selectedResult.user?.name || 'Unknown'}</div>
                  <div className="detail-student-email">{selectedResult.user?.email || '—'}</div>
                </div>
                <span className={`badge badge-${selectedResult.status === 'published' ? 'green' : 'orange'}`}>
                  {selectedResult.status === 'published' ? 'Published' : 'Pending'}
                </span>
              </div>

              {/* Score Cards */}
              <div className="detail-score-grid">
                <div className="detail-score-card score-purple">
                  <Target size={20} />
                  <div className="detail-score-val">
                    {selectedResult.score ?? '—'} / {selectedResult.totalMarks ?? '—'}
                  </div>
                  <div className="detail-score-lbl">Score / Total</div>
                </div>
                <div className="detail-score-card score-blue">
                  <TrendingUp size={20} />
                  <div className="detail-score-val">
                    {calcPercentage(selectedResult.score, selectedResult.totalMarks)}%
                  </div>
                  <div className="detail-score-lbl">Percentage</div>
                </div>
                <div className="detail-score-card score-teal">
                  <Award size={20} />
                  <div className="detail-score-val">
                    {selectedResult.rank ? `#${selectedResult.rank}` : '—'}
                  </div>
                  <div className="detail-score-lbl">Rank</div>
                </div>
                <div className={`detail-score-card ${
                  getPassFail(calcPercentage(selectedResult.score, selectedResult.totalMarks)) === 'Pass'
                    ? 'score-green' : 'score-red'
                }`}>
                  <Star size={20} />
                  <div className="detail-score-val">
                    {getPassFail(calcPercentage(selectedResult.score, selectedResult.totalMarks))}
                  </div>
                  <div className="detail-score-lbl">Result</div>
                </div>
              </div>

              {/* Extra Stats */}
              <div className="detail-extra-grid">
                {selectedResult.correctCount !== undefined && (
                  <div className="detail-extra-item">
                    <span className="dot dot-green" />
                    <span>Correct Answers</span>
                    <strong>{selectedResult.correctCount}</strong>
                  </div>
                )}
                {selectedResult.wrongCount !== undefined && (
                  <div className="detail-extra-item">
                    <span className="dot dot-red" />
                    <span>Wrong Answers</span>
                    <strong>{selectedResult.wrongCount}</strong>
                  </div>
                )}
                {selectedResult.accuracy !== undefined && (
                  <div className="detail-extra-item">
                    <span className="dot dot-blue" />
                    <span>Accuracy</span>
                    <strong>{selectedResult.accuracy}%</strong>
                  </div>
                )}
                {selectedResult.timeTaken !== undefined && (
                  <div className="detail-extra-item">
                    <span className="dot dot-purple" />
                    <span>Time Taken</span>
                    <strong>{formatTime(selectedResult.timeTaken)}</strong>
                  </div>
                )}
              </div>
            </div>

            <div className="detail-modal-footer">
              {selectedResult.status !== 'published' && canPublish && (
                <button
                  className="btn-publish"
                  onClick={() => { handlePublish(selectedResult.exam?._id); setSelectedResult(null); }}
                  disabled={loadingAction}
                >
                  Publish Results
                </button>
              )}
              <button className="btn-cancel" onClick={() => setSelectedResult(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ── STUDENT LIST or STUDENT RESULTS ─────────────────────── */}
      {!selectedStudentKey ? (
        /* ── STEP 1: Students List ──────────────────────────────── */
        <div className="results-section">
          <div className="section-header-row">
            <h2 className="section-title">
              <Users size={18} style={{ marginRight: 6 }} />
              Students ({filteredStudents.length})
            </h2>
          </div>

          {/* Search & Filter */}
          <div className="filter-bar">
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Search by student name or email..."
                value={searchTerm}
                onChange={e => handleSearchChange(e.target.value)}
                className="search-input"
              />
              {searchTerm && (
                <button className="search-clear" onClick={() => handleSearchChange('')}>
                  <X size={14} />
                </button>
              )}
            </div>
            <div className="filter-buttons">
              {['all', 'published', 'pending'].map(s => (
                <button
                  key={s}
                  className={`filter-btn ${statusFilter === s ? 'active' : ''}`}
                  onClick={() => handleStatusFilter(s)}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Students Table */}
          {paginatedStudents.length === 0 ? (
            <div className="empty-state">
              <BarChart3 size={40} />
              <h3>No Results Found</h3>
              <p>No students match your search/filter criteria.</p>
            </div>
          ) : (
            <div className="results-table-wrapper">
              <table className="results-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Student</th>
                    <th>Email</th>
                    <th>Total Results</th>
                    <th>Latest Exam</th>
                    <th>Best Score</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedStudents.map(({ key, student, results }, idx) => {
                    const sortedByDate = [...results].sort((a, b) =>
                      new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
                    );
                    const latest = sortedByDate[0];
                    const bestScore = Math.max(...results.map(r => r.score || 0));
                    const bestTotal = results.find(r => r.score === bestScore)?.totalMarks || 0;
                    const pct = calcPercentage(bestScore, bestTotal);
                    const hasPublished = results.some(r => r.status === 'published');
                    const hasPending = results.some(r => r.status === 'pending');

                    return (
                      <tr key={key} className="results-table-row">
                        <td className="td-num">
                          {(currentPage - 1) * STUDENTS_PER_PAGE + idx + 1}
                        </td>
                        <td>
                          <div className="student-cell">
                            <div
                              className="student-avatar-sm"
                              style={{ background: getAvatarColor(student?.name) }}
                            >
                              {getInitials(student?.name)}
                            </div>
                            <span className="student-name-text">{student?.name || 'Unknown'}</span>
                          </div>
                        </td>
                        <td className="td-email">{student?.email || '—'}</td>
                        <td className="td-center">
                          <span className="count-badge">{results.length}</span>
                        </td>
                        <td className="td-exam">{latest?.exam?.title || '—'}</td>
                        <td>
                          <span className={`pct-badge ${pct >= 40 ? 'pct-pass' : 'pct-fail'}`}>
                            {pct}%
                          </span>
                        </td>
                        <td>
                          {hasPublished && hasPending
                            ? <><span className="badge badge-green">Published</span> <span className="badge badge-orange">Pending</span></>
                            : hasPublished
                            ? <span className="badge badge-green">Published</span>
                            : <span className="badge badge-orange">Pending</span>
                          }
                        </td>
                        <td>
                          <button
                            className="btn-view-results"
                            onClick={() => setSelectedStudentKey(key)}
                          >
                            <Eye size={14} /> View Results
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="page-btn"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => p - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  className={`page-btn ${currentPage === page ? 'active' : ''}`}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}
              <button
                className="page-btn"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
              >
                <ChevronRight size={16} />
              </button>
              <span className="page-info">
                {currentPage} / {totalPages} ({filteredStudents.length} students)
              </span>
            </div>
          )}
        </div>
      ) : (
        /* ── STEP 2: Student's Results List ─────────────────────── */
        <div className="results-section">
          {/* Back Button */}
          <div className="section-header-row">
            <button className="btn-back" onClick={() => setSelectedStudentKey(null)}>
              <ChevronLeft size={16} /> Back to Students
            </button>
          </div>

          {selectedStudentData && (
            <>
              {/* Student Card */}
              <div className="student-card">
                <div
                  className="student-avatar-lg"
                  style={{ background: getAvatarColor(selectedStudentData.student?.name) }}
                >
                  {getInitials(selectedStudentData.student?.name)}
                </div>
                <div className="student-card-info">
                  <h2 className="student-card-name">
                    {selectedStudentData.student?.name || 'Unknown Student'}
                  </h2>
                  <p className="student-card-email">{selectedStudentData.student?.email || '—'}</p>
                  <div className="student-card-badges">
                    <span className="badge badge-blue">{selectedStudentData.results.length} Results</span>
                    <span className="badge badge-green">
                      {selectedStudentData.results.filter(r => r.status === 'published').length} Published
                    </span>
                    <span className="badge badge-orange">
                      {selectedStudentData.results.filter(r => r.status === 'pending').length} Pending
                    </span>
                  </div>
                </div>
              </div>

              {/* Results Table */}
              {selectedStudentData.results.length === 0 ? (
                <div className="empty-state">
                  <BookOpen size={40} />
                  <h3>No Results</h3>
                  <p>This student has no recorded results yet.</p>
                </div>
              ) : (
                <div className="results-table-wrapper">
                  <table className="results-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Exam</th>
                        <th>Score</th>
                        <th>Total Marks</th>
                        <th>Percentage</th>
                        <th>Rank</th>
                        <th>Result</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedStudentData.results.map((result, idx) => {
                        const pct = calcPercentage(result.score, result.totalMarks);
                        const passFail = getPassFail(pct);
                        return (
                          <tr key={result._id} className="results-table-row">
                            <td className="td-num">{idx + 1}</td>
                            <td className="td-exam-name">{result.exam?.title || '—'}</td>
                            <td className="td-center">
                              <strong>{result.score ?? '—'}</strong>
                            </td>
                            <td className="td-center">{result.totalMarks ?? '—'}</td>
                            <td>
                              <span className={`pct-badge ${pct >= 40 ? 'pct-pass' : 'pct-fail'}`}>
                                {pct}%
                              </span>
                            </td>
                            <td className="td-center">
                              {result.rank ? `#${result.rank}` : '—'}
                            </td>
                            <td>
                              <span className={`badge ${passFail === 'Pass' ? 'badge-green' : 'badge-red'}`}>
                                {passFail}
                              </span>
                            </td>
                            <td>
                              <span className={`badge badge-${result.status === 'published' ? 'green' : 'orange'}`}>
                                {result.status === 'published' ? 'Published' : 'Pending'}
                              </span>
                            </td>
                            <td>
                              <div className="action-row">
                                <button
                                  className="btn-icon btn-view"
                                  onClick={() => setSelectedResult(result)}
                                  title="View Details"
                                >
                                  <Eye size={15} />
                                </button>
                                {result.status !== 'published' && canPublish && (
                                  <button
                                    className="btn-icon btn-publish-sm"
                                    onClick={() => handlePublish(result.exam?._id)}
                                    disabled={loadingAction}
                                    title="Publish"
                                  >
                                    <CheckCircle size={15} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
