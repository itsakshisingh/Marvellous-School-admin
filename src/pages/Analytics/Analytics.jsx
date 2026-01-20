import { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Users, 
  BookOpen, 
  Award, 
  Target,
  Calendar
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { analyticsAPI } from '@/api/analytics.api';
import './Analytics.css';

const COLORS = ['#667eea', '#4facfe', '#43e97b', '#fa709a', '#ffd700'];

export default function Analytics() {
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('week');
  const [stats, setStats] = useState({
    totalStudents: 1250,
    activeExams: 45,
    averageScore: 78,
    totalRevenue: 125000,
  });

  const [performanceData] = useState([
    { month: 'Jan', students: 400, exams: 24, avgScore: 75 },
    { month: 'Feb', students: 450, exams: 28, avgScore: 76 },
    { month: 'Mar', students: 520, exams: 32, avgScore: 78 },
    { month: 'Apr', students: 580, exams: 35, avgScore: 80 },
    { month: 'May', students: 650, exams: 40, avgScore: 82 },
    { month: 'Jun', students: 720, exams: 45, avgScore: 85 },
  ]);

  const [categoryData] = useState([
    { name: 'Mathematics', value: 400 },
    { name: 'Science', value: 300 },
    { name: 'English', value: 200 },
    { name: 'Social Studies', value: 150 },
    { name: 'Others', value: 100 },
  ]);

  const [topPerformers] = useState([
    { rank: 1, name: 'Rahul Sharma', score: 98, exams: 15, avgTime: '45 min' },
    { rank: 2, name: 'Priya Singh', score: 96, exams: 14, avgTime: '42 min' },
    { rank: 3, name: 'Amit Kumar', score: 95, exams: 16, avgTime: '48 min' },
    { rank: 4, name: 'Sneha Patel', score: 94, exams: 13, avgTime: '40 min' },
    { rank: 5, name: 'Vikram Mehta', score: 92, exams: 15, avgTime: '46 min' },
  ]);

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      // const data = await analyticsAPI.getAdminAnalytics();
      // setStats(data);
      setTimeout(() => setLoading(false), 500);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      setLoading(false);
    }
  };

  const getRankBadgeClass = (rank) => {
    if (rank === 1) return 'gold';
    if (rank === 2) return 'silver';
    if (rank === 3) return 'bronze';
    return 'default';
  };

  if (loading) {
    return (
      <div className="analytics-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading analytics...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics Dashboard</h1>
          <p className="page-description">Comprehensive performance and activity insights</p>
        </div>
        <div className="date-range-selector">
          <Button 
            size="sm" 
            variant={timeRange === 'week' ? 'default' : 'outline'}
            onClick={() => setTimeRange('week')}
          >
            Week
          </Button>
          <Button 
            size="sm" 
            variant={timeRange === 'month' ? 'default' : 'outline'}
            onClick={() => setTimeRange('month')}
          >
            Month
          </Button>
          <Button 
            size="sm" 
            variant={timeRange === 'year' ? 'default' : 'outline'}
            onClick={() => setTimeRange('year')}
          >
            Year
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card purple">
          <div className="stat-header">
            <div className="stat-icon">
              <Users className="w-6 h-6" />
            </div>
          </div>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.totalStudents.toLocaleString()}</div>
          <div className="stat-change positive">
            <TrendingUp className="w-4 h-4" />
            +12% from last month
          </div>
        </div>

        <div className="stat-card blue">
          <div className="stat-header">
            <div className="stat-icon">
              <BookOpen className="w-6 h-6" />
            </div>
          </div>
          <div className="stat-label">Active Exams</div>
          <div className="stat-value">{stats.activeExams}</div>
          <div className="stat-change positive">
            <TrendingUp className="w-4 h-4" />
            +8% from last month
          </div>
        </div>

        <div className="stat-card green">
          <div className="stat-header">
            <div className="stat-icon">
              <Award className="w-6 h-6" />
            </div>
          </div>
          <div className="stat-label">Average Score</div>
          <div className="stat-value">{stats.averageScore}%</div>
          <div className="stat-change positive">
            <TrendingUp className="w-4 h-4" />
            +5% improvement
          </div>
        </div>

        <div className="stat-card orange">
          <div className="stat-header">
            <div className="stat-icon">
              <Target className="w-6 h-6" />
            </div>
          </div>
          <div className="stat-label">Total Revenue</div>
          <div className="stat-value">₹{(stats.totalRevenue / 1000).toFixed(0)}K</div>
          <div className="stat-change positive">
            <TrendingUp className="w-4 h-4" />
            +18% from last month
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-grid">
        {/* Performance Trend */}
        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Performance Trend</h3>
            <p className="chart-subtitle">Student enrollment and exam participation over time</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="students" 
                  stroke="#667eea" 
                  strokeWidth={2}
                  name="Students"
                />
                <Line 
                  type="monotone" 
                  dataKey="exams" 
                  stroke="#4facfe" 
                  strokeWidth={2}
                  name="Exams"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Average Scores */}
        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Average Score Trend</h3>
            <p className="chart-subtitle">Monthly average exam scores</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip />
                <Legend />
                <Bar dataKey="avgScore" fill="#43e97b" name="Average Score %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Distribution */}
        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Exam Category Distribution</h3>
            <p className="chart-subtitle">Distribution of exams by category</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Performers Table */}
      <div className="performance-table">
        <div className="table-header">
          <h3 className="table-title">Top Performers</h3>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Student Name</th>
              <th>Average Score</th>
              <th>Exams Taken</th>
              <th>Avg. Time</th>
              <th>Performance</th>
            </tr>
          </thead>
          <tbody>
            {topPerformers.map((student) => (
              <tr key={student.rank}>
                <td>
                  <div className={`rank-badge ${getRankBadgeClass(student.rank)}`}>
                    {student.rank}
                  </div>
                </td>
                <td>
                  <div className="font-medium">{student.name}</div>
                </td>
                <td>
                  <Badge className="bg-green-100 text-green-700">
                    {student.score}%
                  </Badge>
                </td>
                <td>{student.exams}</td>
                <td>{student.avgTime}</td>
                <td>
                  <div className="score-bar">
                    <div 
                      className="score-fill" 
                      style={{ width: `${student.score}%` }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
