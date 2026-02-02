import { useState, useEffect } from 'react';
import {
  Users,
  FileText,
  ClipboardList,
  TrendingUp,
  ArrowUp,
  ArrowDown,
  BarChart3,
  BookOpen,
  FolderTree,
  GraduationCap,
  FileCheck,
  MessageSquare,
  UserCheck,
  Award
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { dashboardAPI } from '@/api/dashboard.api';
import './Dashboard.css';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [statsCards, setStatsCards] = useState([
    {
      title: 'Need to grade',
      value: '0',
      change: '+0%',
      trend: 'up',
      icon: BarChart3,
      color: 'purple',
      subtitle: 'Questions pending review',
    },
    {
      title: 'New Active student',
      value: '0',
      change: '+0%',
      trend: 'up',
      icon: Users,
      color: 'orange',
    },
    {
      title: 'Questions',
      value: '0',
      change: '+0%',
      trend: 'up',
      icon: FileText,
      color: 'teal',
      subtitle: 'Total approved questions',
    },
  ]);
  const [examTakenData, setExamTakenData] = useState([]);
  const [subjectResults, setSubjectResults] = useState([]);
  const [recentTests, setRecentTests] = useState([]);
  const [userDistribution, setUserDistribution] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [examAttempts, setExamAttempts] = useState(0);
  const [certificatesCount, setCertificatesCount] = useState(0);
  const [feedback, setFeedback] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch all dashboard data
      const [
        stats,
        examAnalytics,
        subjectData,
        recentResults,
        userDist,
        categoriesData,
        subjectsData,
        examAttemptsData,
        certificatesData,
        feedbackData
      ] = await Promise.all([
        dashboardAPI.getStats(),
        dashboardAPI.getExamAnalytics(),
        dashboardAPI.getSubjectResults(),
        dashboardAPI.getRecentResults(5),
        dashboardAPI.getUserDistribution(),
        dashboardAPI.getCategories(),
        dashboardAPI.getSubjects(),
        dashboardAPI.getActiveAttempts(),
        dashboardAPI.getCertificatesCount(),
        dashboardAPI.getFeedbackSummary(),
      ]);

      // Update stats cards
      if (stats && stats.stats) {
        setStatsCards([
          {
            title: 'Need to grade',
            value: `${stats.stats.needToGrade.value}`,
            change: stats.stats.needToGrade.change,
            trend: 'up',
            icon: BarChart3,
            color: 'purple',
            subtitle: `${stats.stats.needToGrade.percentage}% pending review`,
          },
          {
            title: 'New Active student',
            value: `${stats.stats.activeStudents.value}`,
            change: stats.stats.activeStudents.change,
            trend: 'up',
            icon: Users,
            color: 'orange',
          },
          {
            title: 'Questions',
            value: `${stats.stats.questions.value}`,
            change: stats.stats.questions.change,
            trend: 'up',
            icon: FileText,
            color: 'teal',
            subtitle: `Total ${stats.stats.questions.total} questions`,
          },
        ]);
      }

      // Update exam analytics (with fallback)
      if (examAnalytics && examAnalytics.length > 0) {
        setExamTakenData(examAnalytics);
      } else {
        // Use default structure if no data
        setExamTakenData([
          { month: 'Jan', value: 0 },
          { month: 'Feb', value: 0 },
          { month: 'Mar', value: 0 },
          { month: 'Apr', value: 0 },
          { month: 'May', value: 0 },
          { month: 'Jun', value: 0 },
          { month: 'Jul', value: 0 },
          { month: 'Aug', value: 0 },
          { month: 'Sep', value: 0 },
          { month: 'Oct', value: 0 },
          { month: 'Nov', value: 0 },
          { month: 'Dec', value: 0 },
        ]);
      }

      // Update subject results (with fallback)
      if (subjectData && subjectData.length > 0) {
        setSubjectResults(subjectData);
      } else {
        setSubjectResults([
          { name: 'No Data', easy: 0, medium: 0, difficult: 0, hard: 0 },
        ]);
      }

      // Update recent test results
      if (recentResults && recentResults.length > 0) {
        const formattedResults = recentResults.map(result => ({
          name: result.student?.name || 'Unknown',
          totalScore: `${result.totalScore?.toFixed(1) || 0}%`,
          scoreReasoning: `${result.scoreReasoning || 0}% (${result.correctAnswers || 0}/${result.totalQuestions || 0})`,
          time: result.timeTaken || '00:00',
          scoreAnalysis: `${result.scoreAnalysis || 0}%`,
          startDate: new Date(result.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          }),
          scoreGeneric: `${result.scoreGeneric || 0}% (0/2)`,
        }));
        setRecentTests(formattedResults);
      }

      // Update user distribution
      if (userDist) {
        const distArray = [
          { role: 'Students', count: userDist.student, icon: GraduationCap, color: 'bg-blue-500' },
          { role: 'Teachers', count: userDist.teacher, icon: UserCheck, color: 'bg-green-500' },
          { role: 'Admins', count: userDist.admin, icon: Users, color: 'bg-purple-500' },
          { role: 'Parents', count: userDist.parent, icon: Users, color: 'bg-orange-500' },
          { role: 'Super Admins', count: userDist.super_admin, icon: Award, color: 'bg-red-500' },
        ];
        setUserDistribution(distArray);
      }

      // Update categories, subjects, exam attempts, certificates
      setCategories(categoriesData || []);
      setSubjects(subjectsData || []);

      // Debug logs for exam attempts and certificates
      console.log('📊 Exam Attempts Data:', examAttemptsData);
      console.log('🎓 Certificates Data:', certificatesData);

      setExamAttempts(Array.isArray(examAttemptsData) ? examAttemptsData.length : 0);
      setCertificatesCount(certificatesData || 0);
      setFeedback(feedbackData || []);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      {/* Stats Cards */}
      <div className="stats-grid">
        {statsCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <Card key={idx} className="stat-card">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  {stat.title}
                </CardTitle>
                <div className={`stat-icon stat-icon-${stat.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="stat-value">{stat.value}</div>
                    {stat.subtitle && (
                      <p className="stat-subtitle">{stat.subtitle}</p>
                    )}
                  </div>
                  <div className="stat-chart">
                    {Array.from({ length: 10 }).map((_, i) => (
                      <div
                        key={i}
                        className={`chart-bar ${stat.color}`}
                        style={{ height: `${Math.random() * 100}%` }}
                      />
                    ))}
                  </div>
                </div>
                <div className={`stat-change ${stat.trend === 'up' ? 'positive' : 'negative'}`}>
                  {stat.trend === 'up' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                  {stat.change}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Section - Only show if data exists */}
      {(examTakenData.some(d => d.value > 0) || subjectResults.some(s => s.easy > 0 || s.medium > 0 || s.difficult > 0 || s.hard > 0)) && (
        <div className="charts-grid">
          {/* Exam Taken Times - Only show if has data */}
          {examTakenData.some(d => d.value > 0) && (
            <Card className="chart-card">
              <CardHeader>
                <CardTitle>Exam Taken Times</CardTitle>
                <CardDescription>
                  <div className="chart-filters">
                    <button className="filter-btn active">Monthly</button>
                    <button className="filter-btn">Active Exams</button>
                    <button className="filter-btn">Active Exam Takers</button>
                  </div>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={examTakenData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" stroke="#888" />
                    <YAxis stroke="#888" />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      dot={{ fill: '#8b5cf6', r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* User Distribution Section */}
      {userDistribution.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mt-6">
          {userDistribution.map((dist, idx) => {
            const Icon = dist.icon;
            return (
              <Card key={idx} className="hover:shadow-lg transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">{dist.role}</p>
                      <p className="text-2xl font-bold">{dist.count}</p>
                    </div>
                    <div className={`w-12 h-12 rounded-full ${dist.color} flex items-center justify-center`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Categories, Subjects, Exam Types Grid */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
        {/* Categories */}
        {/* {categories.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FolderTree className="h-5 w-5 text-purple-600" />
                Categories ({categories.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {categories.slice(0, 5).map((cat, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <span className="text-sm font-medium">{cat.name || cat.title}</span>
                    <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded">
                      {cat.subCategoryCount || cat.examCount || 0} items
                    </span>
                  </div>
                ))}
                {categories.length > 5 && (
                  <p className="text-xs text-center text-gray-500 pt-2">
                    +{categories.length - 5} more categories
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )} */}

        {/* Subjects */}
        {/* {subjects.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-teal-600" />
                Subjects ({subjects.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {subjects.slice(0, 5).map((subject, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <span className="text-sm font-medium">{subject.name || subject.title}</span>
                    <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded">
                      {subject.questionCount || 0} Q's
                    </span>
                  </div>
                ))}
                {subjects.length > 5 && (
                  <p className="text-xs text-center text-gray-500 pt-2">
                    +{subjects.length - 5} more subjects
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )} */}

        {/* Exam Attempts */}
        {/* <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-blue-600" />
              Exam Attempts ({examAttempts})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center p-6">
              <p className="text-4xl font-bold text-blue-600">{examAttempts}</p>
              <p className="text-sm text-gray-500 mt-2">Total Attempts</p>
            </div>
          </CardContent>
        </Card> */}

        {/* Certificates Issued */}
        {/* <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-green-600" />
              Certificates ({certificatesCount})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center p-6">
              <p className="text-4xl font-bold text-green-600">{certificatesCount}</p>
              <p className="text-sm text-gray-500 mt-2">Total Issued</p>
            </div>
          </CardContent>
        </Card> */}
      </div>

      {/* Recent Feedback */}
      {feedback.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-blue-600" />
              Recent Feedback ({feedback.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {feedback.slice(0, 5).map((fb, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                    {fb.user?.name?.charAt(0) || fb.userName?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm">{fb.user?.name || fb.userName || 'Anonymous'}</span>
                      <span className="text-xs text-gray-500">
                        {new Date(fb.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">{fb.message || fb.feedback || 'No message'}</p>
                    {fb.rating && (
                      <div className="flex items-center gap-1 mt-1">
                        {Array.from({ length: fb.rating }).map((_, i) => (
                          <span key={i} className="text-yellow-400">⭐</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
