import { useState, useEffect } from 'react';
import { Settings, Bell, BookOpen, Tag, Mail, RefreshCw, Search, Trophy, Clock, Target, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { preferencesAPI } from '@/api/preferences.api';
import { getExamHistory, getAllAttempts } from '@/api/examAttempt.api';
import './StudentPreferences.css';

export default function StudentPreferences() {
  const [students, setStudents] = useState([]);
  const [studentsWithPerformance, setStudentsWithPerformance] = useState([]);
  const [examHistory, setExamHistory] = useState([]);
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
    fetchExamHistoryData();
  }, []);

  const fetchExamHistoryData = async () => {
    try {
      setLoading(true);
      console.log('Fetching exam history data...');
      
      // Fetch all exam attempts history
      let allAttempts = [];
      try {
        allAttempts = await getAllAttempts();
        console.log('All exam attempts:', allAttempts);
      } catch (error) {
        console.error('Error fetching exam attempts:', error);
      }

      // Group attempts by student
      const studentPerformanceMap = {};
      
      allAttempts.forEach(attempt => {
        const studentId = attempt.user?._id || attempt.user;
        if (!studentPerformanceMap[studentId]) {
          studentPerformanceMap[studentId] = {
            user: attempt.user,
            attempts: [],
            totalExams: 0,
            avgScore: 0,
            avgTime: 0,
            bestRank: null,
            lastExam: 'N/A',
            performance: 'POOR',
            status: attempt.user?.isActive ? 'Active' : 'Inactive'
          };
        }
        studentPerformanceMap[studentId].attempts.push(attempt);
      });

      // Calculate performance metrics for each student
      const studentsWithPerf = Object.values(studentPerformanceMap).map(studentData => {
        const { attempts, user } = studentData;
        const completedAttempts = attempts.filter(a => a.status === 'submitted');
        
        const totalExams = completedAttempts.length;
        const avgScore = totalExams > 0 
          ? (completedAttempts.reduce((sum, a) => sum + (a.score || 0), 0) / totalExams).toFixed(0)
          : 0;
        
        // Calculate average time
        const totalTime = completedAttempts.reduce((sum, attempt) => {
          if (attempt.startedAt && attempt.submittedAt) {
            const diff = new Date(attempt.submittedAt) - new Date(attempt.startedAt);
            return sum + diff;
          }
          return sum;
        }, 0);
        
        const avgTime = totalExams > 0 ? Math.floor(totalTime / totalExams / 60000) : 0;
        
        // Get best rank (assuming rank 1 is best)
        const bestRank = completedAttempts.length > 0
          ? Math.min(...completedAttempts.map(a => a.rank || 999))
          : null;
        
        // Get last exam
        const lastExam = attempts.length > 0 
          ? attempts[attempts.length - 1]?.exam?.title || 'N/A'
          : 'N/A';
        
        // Determine performance level
        let performance = 'POOR';
        if (avgScore >= 80) performance = 'EXCELLENT';
        else if (avgScore >= 60) performance = 'GOOD';
        else if (avgScore >= 40) performance = 'AVERAGE';
        
        return {
          _id: user?._id,
          name: user?.name || 'Unknown Student',
          email: user?.email || '',
          role: user?.role || 'student',
          grade: user?.grade || '8th',
          isActive: user?.isActive !== false,
          totalExams,
          avgScore,
          avgTime,
          bestRank: bestRank === 999 ? null : bestRank,
          lastExam,
          performance,
          status: user?.isActive !== false ? 'Active' : 'Inactive',
          recentAttempts: attempts.slice(-3)
        };
      });

      console.log('Students with performance:', studentsWithPerf);
      setStudentsWithPerformance(studentsWithPerf);
      
      // Calculate overall stats
      const totalStudents = studentsWithPerf.length;
      const totalExamsTaken = studentsWithPerf.reduce((sum, s) => sum + s.totalExams, 0);
      const avgScore = studentsWithPerf.length > 0
        ? (studentsWithPerf.reduce((sum, s) => sum + parseFloat(s.avgScore || 0), 0) / studentsWithPerf.length).toFixed(1)
        : 0;
      
      setStats({
        totalStudents,
        avgCategories: 2.5, // Placeholder
        avgSubjects: 3.2, // Placeholder  
        emailEnabled: Math.floor(totalStudents * 0.8),
        totalExamsTaken,
        avgScore
      });
      
    } catch (error) {
      console.error('Error fetching exam history data:', error);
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
          <h1 className="page-title">Student Performance & Exam History</h1>
          <p className="page-description">View student exam performance, rankings, and exam history</p>
        </div>
        <Button onClick={fetchExamHistoryData} variant="outline">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      <div className="preferences-grid">
        {/* <Card>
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
        </Card> */}

        {/* <Card>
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
        </Card> */}

        {/* <Card>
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
        </Card> */}

        {/* <Card>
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
        </Card> */}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-500" />
            <CardTitle>Student Performance & Exam History</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {studentsWithPerformance.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              {loading ? 'Loading students...' : 'No students found'}
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>TOTAL EXAMS</th>
                    <th>LAST EXAM</th>
                    <th>AVG SCORE</th>
                    <th>AVG TIME</th>
                    <th>BEST RANK</th>
                    <th>PERFORMANCE</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {studentsWithPerformance.map((student) => {
                    const totalExams = student.totalExams || 0;
                    const avgScore = student.avgScore || 0;
                    const avgTime = student.avgTime || 0;
                    const bestRank = student.bestRank;
                    const lastExam = student.lastExam || 'N/A';
                    const performance = student.performance || 'POOR';
                    const status = student.status || 'Active';
                    
                    return (
                      <tr key={student._id}>
                        <td>
                          <div className="user-info">
                            <div className="user-avatar">
                              {student.name?.charAt(0)?.toUpperCase() || 'U'}
                            </div>
                            <div>
                              <div className="font-medium">{student.name || 'Unknown'}</div>
                              <div className="text-xs text-gray-500">{student.grade || 'N/A'}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center gap-1">
                            <BookOpen className="w-4 h-4 text-blue-500" />
                            <span className="font-semibold">{totalExams}</span>
                            <span className="text-gray-400">/ {totalExams}</span>
                          </div>
                        </td>
                        <td>
                          <div className="max-w-xs text-sm">
                            {lastExam}
                          </div>
                        </td>
                        <td>
                          <Badge className={
                            avgScore >= 80 ? 'bg-green-100 text-green-700' :
                            avgScore >= 60 ? 'bg-blue-100 text-blue-700' :
                            avgScore >= 40 ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }>
                            {avgScore}%
                          </Badge>
                        </td>
                        <td>
                          <div className="flex items-center gap-1 text-sm">
                            <Clock className="w-3 h-3 text-gray-400" />
                            {avgTime} min
                          </div>
                        </td>
                        <td>
                          {bestRank ? (
                            <div className="flex items-center gap-1">
                              <Trophy className={`w-4 h-4 ${
                                bestRank === 1 ? 'text-yellow-500' :
                                bestRank === 2 ? 'text-gray-400' :
                                bestRank === 3 ? 'text-orange-600' :
                                'text-gray-300'
                              }`} />
                              <span className="font-semibold">#{bestRank}</span>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td>
                          <Badge className={
                            performance === 'EXCELLENT' ? 'bg-green-100 text-green-700' :
                            performance === 'GOOD' ? 'bg-blue-100 text-blue-700' :
                            performance === 'AVERAGE' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }>
                            {performance}
                          </Badge>
                        </td>
                        <td>
                          <Badge className={status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                            {status}
                          </Badge>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => alert(`Detailed performance for ${student.name}\n\nTotal Exams: ${totalExams}\nAvg Score: ${avgScore}%\nAvg Time: ${avgTime} min\nBest Rank: ${bestRank || 'N/A'}\nLast Exam: ${lastExam}`)}
                              title="View detailed performance"
                            >
                              <Trophy className="w-4 h-4" />
                            </Button>
                            {/* <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => console.log('Settings clicked for', student.name)}
                            >
                              <Settings className="w-4 h-4" />
                            </Button> */}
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
