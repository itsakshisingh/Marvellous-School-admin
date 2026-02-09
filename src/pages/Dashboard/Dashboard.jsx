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
  Award,
  Activity,
  Target
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
      title: 'Total Users',
      value: '0',
      change: '+0%',
      trend: 'up',
      icon: Users,
      color: 'purple',
    },
    {
      title: 'Active Students',
      value: '0',
      change: '+0%',
      trend: 'up',
      icon: GraduationCap,
      color: 'orange',
    },
    {
      title: 'Total Questions',
      value: '0',
      change: '+0%',
      trend: 'up',
      icon: FileText,
      color: 'teal',
    },
    {
      title: 'Total Exams',
      value: '0',
      change: '+0%',
      trend: 'up',
      icon: ClipboardList,
      color: 'blue',
    },
  ]);
  const [examTakenData, setExamTakenData] = useState([]);
  const [userDistribution, setUserDistribution] = useState([]);
  const [examAttempts, setExamAttempts] = useState(0);
  const [certificatesCount, setCertificatesCount] = useState(0);
  const [feedback, setFeedback] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      const [
        stats,
        examAnalytics,
        userDist,
        examAttemptsData,
        certificatesData,
        feedbackData
      ] = await Promise.all([
        dashboardAPI.getStats(),
        dashboardAPI.getExamAnalytics(),
        dashboardAPI.getUserDistribution(),
        dashboardAPI.getActiveAttempts(),
        dashboardAPI.getCertificatesCount(),
        dashboardAPI.getFeedbackSummary(),
      ]);

      // Update stats cards
      if (stats && stats.stats) {
        setStatsCards([
          {
            title: 'Need to Grade',
            value: `${stats.stats.needToGrade.value}`,
            change: stats.stats.needToGrade.change,
            trend: 'up',
            icon: BarChart3,
            color: 'purple',
            subtitle: `${stats.stats.needToGrade.percentage}% pending`,
          },
          {
            title: 'Active Students',
            value: `${stats.stats.activeStudents.value}`,
            change: stats.stats.activeStudents.change,
            trend: 'up',
            icon: GraduationCap,
            color: 'orange',
          },
          {
            title: 'Total Questions',
            value: `${stats.stats.questions.value}`,
            change: stats.stats.questions.change,
            trend: 'up',
            icon: FileText,
            color: 'teal',
            subtitle: `${stats.stats.questions.total} total`,
          },
        ]);
      }

      // Update exam analytics
      if (examAnalytics && examAnalytics.length > 0) {
        setExamTakenData(examAnalytics);
      } else {
        setExamTakenData([
          { month: 'Jan', value: 0 },
          { month: 'Feb', value: 0 },
          { month: 'Mar', value: 0 },
          { month: 'Apr', value: 0 },
          { month: 'May', value: 0 },
          { month: 'Jun', value: 0 },
        ]);
      }

      // Update user distribution
      if (userDist) {
        const distArray = [
          { role: 'Students', count: userDist.student, icon: GraduationCap, color: 'from-blue-500 to-indigo-500' },
          { role: 'Teachers', count: userDist.teacher, icon: UserCheck, color: 'from-green-500 to-emerald-500' },
          { role: 'Admins', count: userDist.admin, icon: Users, color: 'from-purple-500 to-pink-500' },
          { role: 'Parents', count: userDist.parent, icon: Users, color: 'from-orange-500 to-red-500' },
          { role: 'Super Admins', count: userDist.super_admin, icon: Award, color: 'from-red-500 to-rose-500' },
        ];
        setUserDistribution(distArray);
      }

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
      <div className="loading-container">
        <div className="text-center">
          <div className="loading-spinner mx-auto mb-4"></div>
          <p className="loading-text">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      {/* Stats Cards - Centered */}
      <div className="stats-grid max-w-6xl mx-auto">
        {statsCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <Card key={idx} className="stat-card">
              <div className={`stat-card-gradient ${stat.color}`}></div>
              <CardContent className="p-6 stat-content">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="stat-label">{stat.title}</p>
                    <h3 className="stat-value">{stat.value}</h3>
                    {stat.subtitle && (
                      <p className="text-xs text-gray-500 mt-1">{stat.subtitle}</p>
                    )}
                  </div>
                  <div className={`stat-icon-wrapper ${stat.color}`}>
                    <Icon className="w-7 h-7 stat-icon" />
                  </div>
                </div>
                <div className={`stat-change ${stat.trend === 'up' ? 'positive' : 'negative'}`}>
                  {stat.trend === 'up' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                  <span>{stat.change} from last month</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* User Distribution */}
      {userDistribution.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">User Distribution</h2>
          <div className="distribution-grid">
            {userDistribution.map((dist, idx) => {
              const Icon = dist.icon;
              return (
                <div key={idx} className="distribution-card">
                  <div className={`distribution-icon bg-gradient-to-br ${dist.color}`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <p className="distribution-count">{dist.count}</p>
                  <p className="distribution-label">{dist.role}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Charts Section */}
      {examTakenData.some(d => d.value > 0) && (
        <div className="charts-section">
          <Card className="chart-card">
            <div className="chart-header">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="chart-title">Exam Activity</h3>
                  <p className="chart-subtitle">Monthly exam attempts overview</p>
                </div>
                <Activity className="w-6 h-6 text-purple-600" />
              </div>
              <div className="chart-filters">
                <button className="filter-btn active">Monthly</button>
                <button className="filter-btn">Active Exams</button>
                <button className="filter-btn">Participants</button>
              </div>
            </div>
            <div className="chart-content">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={examTakenData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" stroke="#888" />
                  <YAxis stroke="#888" />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="url(#colorGradient)"
                    strokeWidth={3}
                    dot={{ fill: '#8b5cf6', r: 5 }}
                  />
                  <defs>
                    <linearGradient id="colorGradient" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="100%" stopColor="#ec4899" />
                    </linearGradient>
                  </defs>
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Recent Feedback */}
      {feedback.length > 0 && (
        <div className="feedback-section">
          <div className="feedback-header">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <MessageSquare className="w-6 h-6 text-blue-600" />
                  Recent Feedback
                </h3>
                <p className="text-sm text-gray-600 mt-1">{feedback.length} new feedback submissions</p>
              </div>
            </div>
          </div>
          <div className="feedback-list">
            {feedback.slice(0, 5).map((fb, idx) => (
              <div key={idx} className="feedback-item">
                <div className="feedback-avatar">
                  {fb.user?.name?.charAt(0) || fb.userName?.charAt(0) || 'U'}
                </div>
                <div className="feedback-content">
                  <div className="feedback-meta">
                    <span className="feedback-name">{fb.user?.name || fb.userName || 'Anonymous'}</span>
                    <span className="feedback-date">
                      {new Date(fb.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <p className="feedback-message">{fb.message || fb.feedback || 'No message'}</p>
                  {fb.rating && (
                    <div className="feedback-rating">
                      {Array.from({ length: fb.rating }).map((_, i) => (
                        <span key={i} className="text-yellow-400">⭐</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
