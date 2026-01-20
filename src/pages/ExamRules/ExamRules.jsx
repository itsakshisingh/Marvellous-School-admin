import { Plus, Shield, Edit, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import './ExamRules.css';

export default function ExamRules() {
  return (
    <div className="exam-rules-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Rules Management</h1>
          <p className="page-description">Create and manage exam rules and guidelines</p>
        </div>
        <Button className="btn-primary">
          <Plus className="w-4 h-4" />
          Create Rule
        </Button>
      </div>

      <div className="rules-grid">
        {[
          { title: 'Time Limit Rules', icon: '⏱️', count: 12 },
          { title: 'Negative Marking', icon: '➖', count: 8 },
          { title: 'Question Shuffling', icon: '🔀', count: 5 },
          { title: 'Calculator Usage', icon: '🧮', count: 4 },
          { title: 'Browser Restrictions', icon: '🔒', count: 6 },
          { title: 'Attempt Limits', icon: '🔁', count: 10 },
        ].map((rule, idx) => (
          <Card key={idx} className="rule-card">
            <CardHeader>
              <div className="rule-header">
                <div className="rule-icon-wrapper">
                  <span className="rule-icon">{rule.icon}</span>
                </div>
                <Badge className="bg-purple-100 text-purple-700">
                  {rule.count} Rules
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <h3 className="rule-title">{rule.title}</h3>
              <p className="rule-desc">Manage {rule.title.toLowerCase()} for exams</p>
              <div className="rule-actions">
                <Button variant="outline" size="sm" className="flex-1">
                  View Rules
                </Button>
                <Button variant="ghost" size="sm">
                  <Edit className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Recently Created Rules</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rule Name</th>
                  <th>Category</th>
                  <th>Applied To</th>
                  <th>Created By</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4].map((item) => (
                  <tr key={item}>
                    <td className="font-medium">
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-purple-600" />
                        Rule {item} - Time Limit
                      </div>
                    </td>
                    <td>Time Management</td>
                    <td>{Math.floor(Math.random() * 20) + 5} Exams</td>
                    <td>Admin User</td>
                    <td>
                      <Badge className="bg-green-100 text-green-700">Active</Badge>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <Button variant="ghost" size="sm">Edit</Button>
                        <Button variant="ghost" size="sm">
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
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
