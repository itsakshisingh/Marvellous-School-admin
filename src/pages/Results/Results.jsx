import { CheckCircle, Trophy } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import './Results.css';

export default function Results() {
  return (
    <div className="results-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Results Management</h1>
          <p className="page-description">View and manage exam results</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Exam Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Exam Name</th>
                  <th>Total Students</th>
                  <th>Passed</th>
                  <th>Average Score</th>
                  <th>Top Scorer</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4].map((item) => (
                  <tr key={item}>
                    <td className="font-medium">Mathematics Exam {item}</td>
                    <td>45</td>
                    <td>
                      <span className="text-green-600 font-medium">38 (84%)</span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="score-bar">
                          <div className="score-fill" style={{ width: '76%' }}></div>
                        </div>
                        <span className="font-medium">76%</span>
                      </div>
                    </td>
                    <td>
                      <div className="top-scorer">
                        <Trophy className="w-4 h-4 text-yellow-500" />
                        <span>John Doe (98%)</span>
                      </div>
                    </td>
                    <td>
                      <Badge className="bg-green-100 text-green-700">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Published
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
