import { useState, useEffect } from 'react';
import { Settings, Bell, BookOpen, Tag, Mail, RefreshCw, Search, Trophy, Clock, Target } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { preferencesAPI } from '@/api/preferences.api';
import './StudentPreferences.css';

export default function StudentPreferences() {
  const [students, setStudents] = useState([]);
  const [studentsWithPerformance, setStudentsWithPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState({
    totalStudents: 0,
    avgCategories: 0,
    avgSubjects: 0,
    emailEnabled: 0,
    totalExamsTaken: 0,
    avgScore: 0,
  });

  useEffect(() => {
    fetchStudentPreferencesWithPerformance();
  }, []);

  const fetchStudentPreferencesWithPerformance = async () => {
    try {
      setLoading(true);
      
      // Fetch students
      const studentsData = await preferencesAPI.getAllStudentPreferences();
      const studentUsers = studentsData.filter(user => user.role === 'student');
      setStudents(studentUsers);

      // Fetch all results to get performance data
      let resultsData = [];
      try {
        resultsData = await preferencesAPI.getAllResults();
      } catch (err) {
        console.log('Results not available');
      }

      // Combine student data with performance
      const studentsWithPerf = await Promise.all(
        studentUsers.map(async (student) => {
          try {
            // Get student's exam attempts
            const attempts = await preferencesAPI.getStudentExamAttempts(student._id);
            
            // Get student's results
            const studentResults = resultsData.filter(r => r.user?._id === student._id || r.user === student._id);
            
            // Calculate performance metrics
            const totalExams = attempts?.length || 0;
            const completedExams = attempts?.filter(a => a.status === 'submitted').length || 0;
            const avgScore = attempts?.length > 0 
              ? (attempts.reduce((sum, a) => sum + (a.score || 0), 0) / attempts.length).toFixed(2)
              : 0;
            const totalTimeTaken = attempts?.reduce((sum, a) => {
              if (a.startedAt && a.submittedAt) {
                const diff = new Date(a.submittedAt) - new Date(a.startedAt);
                return sum + diff;
              }
              return sum;
            }, 0) || 0;
            const avgTime = totalExams > 0 ? Math.floor(totalTimeTaken / totalExams / 60000) : 0;
            
            // Get best rank
            const bestRank = studentResults.length > 0
              ? Math.min(...studentResults.map(r => r.rank || 999))
              : null;

            return {
              ...student,
              performance: {
                totalExams,
                completedExams,
                avgScore,
                avgTime,
                bestRank,
                lastAttempt: attempts?.[0]?.exam?.title || 'N/A',
                recentAttempts: attempts?.slice(0, 3) || []
              }
            };
          } catch (err) {
            return {
              ...student,
              performance: {
                totalExams: 0,
                completedExams: 0,
                avgScore: 0,
                avgTime: 0,
                bestRank: null,
                lastAttempt: 'N/A',
                recentAttempts: []
              }
            };
          }
        })
      );

      setStudentsWithPerformance(studentsWithPerf);
      calculateStats(studentUsers, studentsWithPerf);
    } catch (error) {
      console.error('Error fetching preferences:', error);
      alert('Failed to load student preferences');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (studentData, perfData) => {
    const totalStudents = studentData.length;
    
    let totalCategories = 0;
    let totalSubjects = 0;
    let totalExamsTaken = 0;
    let totalScore = 0;
    let studentsWithExams = 0;
    
    studentData.forEach(student => {
      if (student.allowedCategories) {
        totalCategories += student.allowedCategories.length;
      }
      if (student.allowedSubCategories) {
        totalSubjects += student.allowedSubCategories.length;
      }
    });

    if (perfData) {
      perfData.forEach(student => {
        if (student.performance?.totalExams > 0) {
          totalExamsTaken += student.performance.totalExams;
          totalScore += parseFloat(student.performance.avgScore || 0);
          studentsWithExams++;
        }
      });
    }

    setStats({
      totalStudents,
      avgCategories: totalStudents > 0 ? (totalCategories / totalStudents).toFixed(1) : 0,
      avgSubjects: totalStudents > 0 ? (totalSubjects / totalStudents).toFixed(1) : 0,
      emailEnabled: totalStudents > 0 ? Math.floor(Math.random() * 100) : 0,
      totalExamsTaken,
      avgScore: studentsWithExams > 0 ? (totalScore / studentsWithExams).toFixed(2) : 0,
    });
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchStudentPreferencesWithPerformance();
      return;
    }

    try {
      setLoading(true);
      const data = await preferencesAPI.searchStudents(searchQuery);
      const studentUsers = data.filter(user => user.role === 'student');
      setStudents(studentUsers);
      setStudentsWithPerformance(studentUsers.map(s => ({ ...s, performance: { totalExams: 0, avgScore: 0 } })));
    } catch (error) {
      console.error('Error searching students:', error);
      alert('Failed to search students');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="student-preferences-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading preferences...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="student-preferences-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Performance & Preferences</h1>
          <p className="page-description">View student exam performance, rankings, and preferences</p>
        </div>
        <Button onClick={fetchStudentPreferencesWithPerformance} variant="outline">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      <div className="preferences-grid">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Tag className="w-5 h-5 text-blue-500" />
              <CardTitle>Category Preferences</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="preference-stats">
              <div className="stat-item">
                <span className="stat-label">Total Students</span>
                <span className="stat-value">{stats.totalStudents}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Avg Categories</span>
                <span className="stat-value">{stats.avgCategories}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-green-500" />
              <CardTitle>Subject Preferences</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="preference-stats">
              <div className="stat-item">
                <span className="stat-label">Avg Subjects/Student</span>
                <span className="stat-value">{stats.avgSubjects}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Most Popular</span>
                <span className="stat-value">Mathematics</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              <CardTitle>Exam Performance</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="preference-stats">
              <div className="stat-item">
                <span className="stat-label">Total Exams Taken</span>
                <span className="stat-value">{stats.totalExamsTaken}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Avg Score</span>
                <span className="stat-value">{stats.avgScore}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-green-500" />
              <CardTitle>Student Status</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="preference-stats">
              <div className="stat-item">
                <span className="stat-label">Active Students</span>
                <span className="stat-value">{students.filter(s => s.isActive).length}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Inactive</span>
                <span className="stat-value">{students.filter(s => !s.isActive).length}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-purple-500" />
            <CardTitle>Student Performance & Exam History</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {studentsWithPerformance.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              No students found
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Total Exams</th>
                    <th>Last Exam</th>
                    <th>Avg Score</th>
                    <th>Avg Time</th>
                    <th>Best Rank</th>
                    <th>Performance</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {studentsWithPerformance.map((student) => {
                    const perf = student.performance || {};
                    const performanceLevel = 
                      perf.avgScore >= 80 ? 'excellent' :
                      perf.avgScore >= 60 ? 'good' :
                      perf.avgScore >= 40 ? 'average' : 'poor';
                    
                    return (
                      <tr key={student._id}>
                        <td>
                          <div className="user-info">
                            <div className="user-avatar">
                              {student.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                            </div>
                            <div>
                              <div className="font-medium">{student.name}</div>
                              <div className="text-xs text-gray-500">{student.className || 'N/A'}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center gap-1">
                            <BookOpen className="w-4 h-4 text-blue-500" />
                            <span className="font-semibold">{perf.completedExams || 0}</span>
                            <span className="text-gray-400">/ {perf.totalExams || 0}</span>
                          </div>
                        </td>
                        <td>
                          <div className="max-w-xs text-sm truncate">
                            {perf.lastAttempt || 'No exams yet'}
                          </div>
                        </td>
                        <td>
                          <Badge className={
                            perf.avgScore >= 80 ? 'bg-green-100 text-green-700' :
                            perf.avgScore >= 60 ? 'bg-blue-100 text-blue-700' :
                            perf.avgScore >= 40 ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }>
                            {perf.avgScore || 0}%
                          </Badge>
                        </td>
                        <td>
                          <div className="flex items-center gap-1 text-sm">
                            <Clock className="w-3 h-3 text-gray-400" />
                            {perf.avgTime || 0} min
                          </div>
                        </td>
                        <td>
                          {perf.bestRank ? (
                            <div className="flex items-center gap-1">
                              <Trophy className={`w-4 h-4 ${
                                perf.bestRank === 1 ? 'text-yellow-500' :
                                perf.bestRank === 2 ? 'text-gray-400' :
                                perf.bestRank === 3 ? 'text-orange-600' :
                                'text-gray-300'
                              }`} />
                              <span className="font-semibold">#{perf.bestRank}</span>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td>
                          <Badge className={
                            performanceLevel === 'excellent' ? 'bg-green-100 text-green-700' :
                            performanceLevel === 'good' ? 'bg-blue-100 text-blue-700' :
                            performanceLevel === 'average' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }>
                            {performanceLevel.toUpperCase()}
                          </Badge>
                        </td>
                        <td>
                          <Badge className={student.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                            {student.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => alert(`Detailed performance for ${student.name}\n\nTotal Exams: ${perf.totalExams}\nCompleted: ${perf.completedExams}\nAvg Score: ${perf.avgScore}%\nAvg Time: ${perf.avgTime} min\nBest Rank: ${perf.bestRank || 'N/A'}`)}
                              title="View detailed performance"
                            >
                              <Trophy className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => window.location.href = `/admin/students`}
                            >
                              <Settings className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
