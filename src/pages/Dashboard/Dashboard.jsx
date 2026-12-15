import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  FileText,
  ClipboardList,
  ArrowUp,
  ArrowDown,
  BarChart3,
  GraduationCap,
  MessageSquare,
  UserCheck,
  Award,
  Activity,
  RefreshCw,
  Building2,
  Trophy,
  Plus
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { dashboardAPI } from '@/api/dashboard.api';
import './Dashboard.css';

export default function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statsCards, setStatsCards] = useState([]);
  const [examTakenData, setExamTakenData] = useState([]);
  const [userDistribution, setUserDistribution] = useState([]);
  const [examAttempts, setExamAttempts] = useState(0);
  const [certificatesCount, setCertificatesCount] = useState(0);
  const [feedback, setFeedback] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const [
        stats,
        examAnalytics,
        userDist,
        examAttemptsData,
        certificatesData,
        feedbackData
      ] = await Promise.all([
        dashboardAPI.getStats().catch(() => null),
        dashboardAPI.getExamAnalytics().catch(() => []),
        dashboardAPI.getUserDistribution().catch(() => null),
        dashboardAPI.getActiveAttempts().catch(() => []),
        dashboardAPI.getCertificatesCount().catch(() => 0),
        dashboardAPI.getFeedbackSummary().catch(() => []),
      ]);

      const attemptsCount = Array.isArray(examAttemptsData) ? examAttemptsData.length : 0;
      const certsCount = typeof certificatesData === 'number' ? certificatesData : (certificatesData?.count || 0);
      setExamAttempts(attemptsCount);
      setCertificatesCount(certsCount);

      if (stats && stats.stats) {
        setStatsCards([
          {
            title: 'Need to Grade',
            value: `${stats.stats.needToGrade?.value ?? 0}`,
            change: stats.stats.needToGrade?.change || '+0%',
            trend: 'up',
            icon: BarChart3,
            color: 'purple',
            subtitle: `${stats.stats.needToGrade?.percentage ?? 0}% pending`,
            path: '/admin/results'
          },
          {
            title: 'Active Students',
            value: `${stats.stats.activeStudents?.value ?? 0}`,
            change: stats.stats.activeStudents?.change || '+0%',
            trend: 'up',
            icon: GraduationCap,
            color: 'orange',
            subtitle: 'Enrolled learners',
            path: '/admin/students'
          },
          {
            title: 'Total Questions',
            value: `${stats.stats.questions?.value ?? 0}`,
            change: stats.stats.questions?.change || '+0%',
            trend: 'up',
            icon: FileText,
            color: 'teal',
            subtitle: `${stats.stats.questions?.total ?? 0} total in bank`,
            path: '/admin/questions'
          },
          {
            title: 'Exam Attempts',
            value: `${attemptsCount}`,
            change: `${certsCount} certificates`,
            trend: 'up',
            icon: ClipboardList,
            color: 'blue',
            subtitle: 'Active / recent attempts',
            path: '/admin/exam-attempts'
          },
        ]);
      }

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

      if (userDist) {
        setUserDistribution([
          { role: 'Students', count: userDist.student || 0, icon: GraduationCap, color: 'from-blue-500 to-indigo-500', path: '/admin/students' },
          { role: 'Teachers', count: userDist.teacher || 0, icon: UserCheck, color: 'from-emerald-500 to-teal-500', path: '/admin/teachers' },
          { role: 'Admins', count: userDist.admin || 0, icon: Users, color: 'from-purple-500 to-pink-500', path: '/admin/users?role=admin' },
          { role: 'Parents', count: userDist.parent || 0, icon: Users, color: 'from-orange-500 to-amber-500', path: '/admin/parents' },
          { role: 'Super Admins', count: userDist.super_admin || 0, icon: Award, color: 'from-rose-500 to-red-500', path: '/admin/users?role=super_admin' },
        ]);
      }

      setFeedback(Array.isArray(feedbackData) ? feedbackData : []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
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
      {/* Top Welcome Banner */}
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 rounded-2xl p-6 text-white shadow-lg flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs font-semibold uppercase tracking-wide mb-2">
            Admin Control Center
          </span>
          <h1 className="text-2xl md:text-3xl font-bold">Dashboard Overview</h1>
          <p className="text-white/85 text-sm mt-1">
            Monitor students, teachers, institutions, exams, and results in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => navigate('/admin/exams')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-purple-700 text-xs font-bold hover:bg-white/90 transition shadow-sm"
          >
            <Plus className="w-4 h-4" /> Manage Exams
          </button>
          <button
            onClick={() => navigate('/admin/institutions')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold transition"
          >
            <Building2 className="w-4 h-4" /> Institutions
          </button>
          <button
            onClick={() => navigate('/admin/results')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold transition"
          >
            <Trophy className="w-4 h-4" /> Results
          </button>
          <button
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold transition disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Stats Cards (Full Width 4-Column) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {statsCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <Card
              key={idx}
              onClick={() => stat.path && navigate(stat.path)}
              className="stat-card cursor-pointer"
            >
              <div className={`stat-card-gradient ${stat.color}`}></div>
              <CardContent className="p-5 stat-content">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="stat-label">{stat.title}</p>
                    <h3 className="stat-value">{stat.value}</h3>
                    {stat.subtitle && (
                      <p className="text-xs text-gray-500 mt-0.5">{stat.subtitle}</p>
                    )}
                  </div>
                  <div className={`stat-icon-wrapper ${stat.color}`}>
                    <Icon className="w-6 h-6 stat-icon" />
                  </div>
                </div>
                <div className={`stat-change ${stat.trend === 'up' ? 'positive' : 'negative'}`}>
                  {stat.trend === 'up' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                  <span>{stat.change}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* User Distribution */}
      {userDistribution.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">User Distribution</h2>
            <span className="text-xs text-gray-500">Click any role to manage</span>
          </div>
          <div className="distribution-grid">
            {userDistribution.map((dist, idx) => {
              const Icon = dist.icon;
              return (
                <div
                  key={idx}
                  onClick={() => dist.path && navigate(dist.path)}
                  className="distribution-card cursor-pointer hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className={`distribution-icon bg-gradient-to-br ${dist.color} mb-0`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-2xl font-bold text-gray-900">{dist.count}</span>
                  </div>
                  <p className="text-sm font-semibold text-gray-700">{dist.role}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Analytics + Recent Feedback */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Exam Activity Chart */}
        <Card className="chart-card lg:col-span-2">
          <div className="chart-header">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="chart-title">Exam Activity</h3>
                <p className="chart-subtitle">Monthly exam attempts &amp; exams created</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3 text-xs font-medium">
                  <span className="inline-flex items-center gap-1.5 text-purple-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />
                    Attempts
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    Exams Created
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
                  <Activity className="w-5 h-5" />
                </div>
              </div>
            </div>
          </div>
          <div className="chart-content">
            <ResponsiveContainer width="100%" height={290}>
              <AreaChart data={examTakenData} margin={{ top: 10, right: 12, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="attemptsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="examsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 25px rgba(15, 23, 42, 0.08)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  name="Attempts"
                  dataKey="value"
                  stroke="#8b5cf6"
                  strokeWidth={3}
                  fill="url(#attemptsGradient)"
                  dot={{ r: 3.5, fill: '#8b5cf6', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 6 }}
                />
                <Area
                  type="monotone"
                  name="Exams Created"
                  dataKey="exams"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#examsGradient)"
                  dot={{ r: 3, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Recent Feedback */}
        <div className="feedback-section">
          <div className="feedback-header">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-blue-600" />
                  Recent Feedback
                </h3>
                <p className="text-xs text-gray-500 mt-1">{feedback.length} submissions</p>
              </div>
              <button
                onClick={() => navigate('/admin/feedback')}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View All
              </button>
            </div>
          </div>
          <div className="feedback-list">
            {feedback.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-10">No feedback submissions yet.</p>
            ) : (
              feedback.slice(0, 5).map((fb, idx) => (
                <div key={idx} className="feedback-item">
                  <div className="feedback-avatar">
                    {fb.user?.name?.charAt(0) || fb.userName?.charAt(0) || 'U'}
                  </div>
                  <div className="feedback-content">
                    <div className="feedback-meta">
                      <span className="feedback-name">{fb.user?.name || fb.userName || 'Anonymous'}</span>
                      <span className="feedback-date">
                        {fb.createdAt
                          ? new Date(fb.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                          : ''}
                      </span>
                    </div>
                    <p className="feedback-message line-clamp-2">{fb.message || fb.feedback || 'No message'}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
