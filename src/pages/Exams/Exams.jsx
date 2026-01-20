import { Plus, Calendar, Eye, EyeOff } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import './Exams.css';

export default function Exams() {
  return (
    <div className="exams-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exams Management</h1>
          <p className="page-description">Create and manage exams</p>
        </div>
        <Button className="btn-primary">
          <Plus className="w-4 h-4" />
          Create Exam
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex gap-2">
            <Button size="sm" variant="outline">All</Button>
            <Button size="sm" variant="outline">Upcoming</Button>
            <Button size="sm" variant="outline">Active</Button>
            <Button size="sm" variant="outline">Completed</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Exam Name</th>
                  <th>Category</th>
                  <th>Duration</th>
                  <th>Questions</th>
                  <th>Schedule</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4].map((item) => (
                  <tr key={item}>
                    <td className="font-medium">Mathematics Final Exam {item}</td>
                    <td>Mathematics</td>
                    <td>120 mins</td>
                    <td>50</td>
                    <td>
                      <div className="flex items-center gap-1 text-xs">
                        <Calendar className="w-3 h-3" />
                        Jan 25, 2026
                      </div>
                    </td>
                    <td>
                      <Badge className="bg-green-100 text-green-700">
                        <Eye className="w-3 h-3 mr-1" />
                        Published
                      </Badge>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <Button variant="ghost" size="sm">View</Button>
                        <Button variant="ghost" size="sm">Edit</Button>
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
