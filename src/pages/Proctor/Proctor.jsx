import { useState, useEffect } from 'react';
import { 
  Eye, 
  Monitor, 
  Users, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  Flag,
  Activity,
  Camera,
  Maximize2
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { proctorAPI } from '@/api/proctor.api';
import './Proctor.css';

export default function Proctor() {
  const [liveSessions, setLiveSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    activeStudents: 0,
    flaggedActivities: 0,
    completedExams: 0,
    totalWarnings: 0,
  });

  useEffect(() => {
    fetchLiveSessions();
    // Auto-refresh every 10 seconds
    const interval = setInterval(fetchLiveSessions, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchLiveSessions = async () => {
    try {
      setLoading(true);
      const data = await proctorAPI.getLiveSessions();
      setLiveSessions(data || []);
      calculateStats(data || []);
    } catch (error) {
      console.error('Error fetching live sessions:', error);
      setLiveSessions([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (sessions) => {
    let activeStudents = 0;
    let flaggedActivities = 0;
    let completedExams = 0;
    let totalWarnings = 0;

    sessions.forEach(session => {
      if (session.students) {
        activeStudents += session.students.filter(s => s.status === 'active').length;
        completedExams += session.students.filter(s => s.status === 'completed').length;
        session.students.forEach(student => {
          if (student.flags) flaggedActivities += student.flags.length;
          if (student.warnings) totalWarnings += student.warnings;
        });
      }
    });

    setStats({ activeStudents, flaggedActivities, completedExams, totalWarnings });
  };

  const handleFlagActivity = async (studentId, examId, reason) => {
    try {
      await proctorAPI.flagActivity({ studentId, examId, reason });
      fetchLiveSessions();
    } catch (error) {
      console.error('Error flagging activity:', error);
      alert('Failed to flag activity');
    }
  };

  const getInitials = (name) => {
    if (!name) return 'S';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'active';
      case 'idle':
        return 'idle';
      case 'flagged':
        return 'flagged';
      default:
        return 'idle';
    }
  };

  if (loading) {
    return (
      <div className="proctor-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading proctor dashboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="proctor-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Live Proctor Monitoring</h1>
          <p className="page-description">Real-time exam monitoring and surveillance</p>
        </div>
        <div className="live-indicator">
          <span className="live-dot"></span>
          LIVE
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon active">
            <Users className="w-6 h-6" />
          </div>
          <div className="stat-content">
            <div className="stat-label">Active Students</div>
            <div className="stat-value">{stats.activeStudents}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon flagged">
            <Flag className="w-6 h-6" />
          </div>
          <div className="stat-content">
            <div className="stat-label">Flagged Activities</div>
            <div className="stat-value">{stats.flaggedActivities}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon completed">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div className="stat-content">
            <div className="stat-label">Completed</div>
            <div className="stat-value">{stats.completedExams}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon warnings">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="stat-content">
            <div className="stat-label">Total Warnings</div>
            <div className="stat-value">{stats.totalWarnings}</div>
          </div>
        </div>
      </div>

      {/* Live Sessions */}
      <div className="sessions-grid">
        {liveSessions.length === 0 ? (
          <div className="empty-state">
            <Monitor className="empty-state-icon" />
            <h3 className="empty-state-title">No active sessions</h3>
            <p className="empty-state-description">
              No exams are currently being proctored
            </p>
          </div>
        ) : (
          liveSessions.map((session) => (
            <Card key={session._id} className="session-card">
              <div className="session-header">
                <div>
                  <h3 className="session-title">{session.examTitle || 'Exam Session'}</h3>
                  <div className="session-meta">
                    <div className="session-meta-item">
                      <Users className="w-4 h-4" />
                      {session.students?.length || 0} Students
                    </div>
                    <div className="session-meta-item">
                      <Clock className="w-4 h-4" />
                      {session.duration || 0} mins
                    </div>
                    <div className="session-meta-item">
                      <Activity className="w-4 h-4" />
                      {session.students?.filter(s => s.status === 'active').length || 0} Active
                    </div>
                  </div>
                </div>
                <div className="session-actions">
                  <Button size="sm" variant="outline">
                    <Eye className="w-4 h-4 mr-1" />
                    View Details
                  </Button>
                </div>
              </div>

              <div className="session-body">
                <div className="table-container">
                  <table className="students-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Status</th>
                        <th>Progress</th>
                        <th>Time Remaining</th>
                        <th>Activities</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {session.students && session.students.length > 0 ? (
                        session.students.map((student) => (
                          <tr key={student._id}>
                            <td>
                              <div className="student-info">
                                <div className="student-avatar">
                                  {getInitials(student.name)}
                                </div>
                                <span className="student-name">{student.name || 'Unknown'}</span>
                              </div>
                            </td>
                            <td>
                              <span className={`status-indicator ${getStatusColor(student.status)}`}>
                                {student.status === 'active' && <Activity className="w-3 h-3" />}
                                {student.status === 'flagged' && <Flag className="w-3 h-3" />}
                                {student.status || 'Active'}
                              </span>
                            </td>
                            <td>
                              <div style={{ minWidth: '120px' }}>
                                <div className="progress-bar">
                                  <div 
                                    className="progress-fill" 
                                    style={{ width: `${student.progress || 0}%` }}
                                  />
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                  {student.progress || 0}% Complete
                                </div>
                              </div>
                            </td>
                            <td>
                              <Badge variant="outline">
                                <Clock className="w-3 h-3 mr-1" />
                                {student.timeRemaining || '00:00'}
                              </Badge>
                            </td>
                            <td>
                              <div className="activity-badges">
                                {student.tabSwitches > 0 && (
                                  <span className="activity-badge warning">
                                    <Monitor className="w-3 h-3" />
                                    {student.tabSwitches} Tab switches
                                  </span>
                                )}
                                {student.warnings > 0 && (
                                  <span className="activity-badge warning">
                                    <AlertTriangle className="w-3 h-3" />
                                    {student.warnings} Warnings
                                  </span>
                                )}
                                {(!student.tabSwitches && !student.warnings) && (
                                  <span className="activity-badge">
                                    <CheckCircle className="w-3 h-3" />
                                    Clean
                                  </span>
                                )}
                              </div>
                            </td>
                            <td>
                              <div className="flex gap-1">
                                <Button 
                                  size="sm" 
                                  variant="ghost"
                                  title="View camera feed"
                                >
                                  <Camera className="w-4 h-4" />
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="ghost"
                                  title="View screen"
                                >
                                  <Maximize2 className="w-4 h-4" />
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="ghost"
                                  onClick={() => handleFlagActivity(student._id, session._id, 'Manual flag')}
                                  title="Flag activity"
                                >
                                  <Flag className="w-4 h-4 text-red-500" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="6" className="text-center py-8 text-gray-500">
                            No students in this session
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
