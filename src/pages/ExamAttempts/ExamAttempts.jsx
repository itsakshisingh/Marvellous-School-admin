import { Eye, Calendar, Users, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import './ExamAttempts.css';

export default function ExamAttempts() {
  return (
    <div className="exam-attempts-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Attempts Monitoring</h1>
          <p className="page-description">Monitor and track all exam attempts in real-time</p>
        </div>
      </div>

      <div className="stats-grid">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Attempts</CardTitle>
            <Eye className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">24</div>
            <p className="text-xs text-muted-foreground">Students currently taking exams</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Completed Today</CardTitle>
            <TrendingUp className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">156</div>
            <p className="text-xs text-muted-foreground">+23% from yesterday</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Attempts</CardTitle>
            <Users className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3,420</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg. Completion</CardTitle>
            <Calendar className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">45 min</div>
            <p className="text-xs text-muted-foreground">Average time taken</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Exam Attempts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Exam Name</th>
                  <th>Start Time</th>
                  <th>Duration</th>
                  <th>Progress</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { status: 'in-progress', progress: 65, duration: '32 min' },
                  { status: 'in-progress', progress: 45, duration: '25 min' },
                  { status: 'completed', progress: 100, duration: '48 min' },
                  { status: 'completed', progress: 100, duration: '52 min' },
                  { status: 'abandoned', progress: 30, duration: '15 min' },
                ].map((attempt, idx) => (
                  <tr key={idx}>
                    <td>
                      <div className="user-info">
                        <div className="user-avatar">ST</div>
                        <span>Student {idx + 1}</span>
                      </div>
                    </td>
                    <td className="font-medium">Mathematics Exam</td>
                    <td>{new Date().toLocaleTimeString()}</td>
                    <td>{attempt.duration}</td>
                    <td>
                      <div className="progress-bar-container">
                        <div className="progress-bar">
                          <div 
                            className="progress-fill" 
                            style={{ width: `${attempt.progress}%` }}
                          />
                        </div>
                        <span className="progress-text">{attempt.progress}%</span>
                      </div>
                    </td>
                    <td>
                      <Badge className={
                        attempt.status === 'in-progress' 
                          ? 'bg-blue-100 text-blue-700'
                          : attempt.status === 'completed'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }>
                        {attempt.status === 'in-progress' ? '🔴 Live' : attempt.status === 'completed' ? 'Completed' : 'Abandoned'}
                      </Badge>
                    </td>
                    <td>
                      <button className="text-purple-600 hover:text-purple-700 text-sm font-medium">
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
