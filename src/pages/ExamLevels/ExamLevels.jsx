import { Plus, Layers, Edit, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import './ExamLevels.css';

export default function ExamLevels() {
  return (
    <div className="exam-levels-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Levels Management</h1>
          <p className="page-description">Manage multi-level exam system</p>
        </div>
        <Button className="btn-primary">
          <Plus className="w-4 h-4" />
          Create Level
        </Button>
      </div>

      <div className="levels-grid">
        {[
          { level: 'Level 1', exams: 12, students: 450, difficulty: 'Easy', color: 'green' },
          { level: 'Level 2', exams: 8, students: 280, difficulty: 'Medium', color: 'yellow' },
          { level: 'Level 3', exams: 5, students: 120, difficulty: 'Hard', color: 'red' },
        ].map((item, idx) => (
          <Card key={idx} className="level-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className={`w-5 h-5 text-${item.color}-500`} />
                  <CardTitle>{item.level}</CardTitle>
                </div>
                <Badge className={`bg-${item.color}-100 text-${item.color}-700`}>
                  {item.difficulty}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="level-stats">
                <div className="stat-item">
                  <span className="stat-label">Total Exams</span>
                  <span className="stat-value">{item.exams}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Students</span>
                  <span className="stat-value">{item.students}</span>
                </div>
              </div>
              <div className="level-actions">
                <Button variant="outline" size="sm">
                  <Edit className="w-4 h-4" />
                  Edit
                </Button>
                <Button variant="outline" size="sm">
                  <Trash2 className="w-4 h-4" />
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Level Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Level</th>
                  <th>Description</th>
                  <th>Min Score Required</th>
                  <th>Questions Count</th>
                  <th>Time Limit</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { level: 'Level 1', desc: 'Beginner level', minScore: 0, questions: 20, time: '30 mins', status: 'active' },
                  { level: 'Level 2', desc: 'Intermediate level', minScore: 60, questions: 30, time: '45 mins', status: 'active' },
                  { level: 'Level 3', desc: 'Advanced level', minScore: 75, questions: 40, time: '60 mins', status: 'active' },
                ].map((level, idx) => (
                  <tr key={idx}>
                    <td className="font-medium">{level.level}</td>
                    <td>{level.desc}</td>
                    <td>{level.minScore}%</td>
                    <td>{level.questions}</td>
                    <td>{level.time}</td>
                    <td>
                      <Badge className="bg-green-100 text-green-700">
                        {level.status}
                      </Badge>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <Button variant="ghost" size="sm">Edit</Button>
                        <Button variant="ghost" size="sm">View</Button>
                      </div>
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
