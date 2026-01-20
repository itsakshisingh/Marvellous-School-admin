import { Calculator, Plus, Edit, Trash2, Settings } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import './CalculatorSettings.css';

export default function CalculatorSettings() {
  return (
    <div className="calculator-settings-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Calculator Settings</h1>
          <p className="page-description">Manage calculator availability for exams</p>
        </div>
        <Button className="btn-primary">
          <Plus className="w-4 h-4" />
          Add Configuration
        </Button>
      </div>

      <div className="settings-grid">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-blue-500" />
              <CardTitle>Global Settings</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="setting-item">
              <div>
                <div className="setting-label">Default Calculator Type</div>
                <div className="setting-description">Standard scientific calculator</div>
              </div>
              <Badge className="bg-blue-100 text-blue-700">Scientific</Badge>
            </div>
            <div className="setting-item">
              <div>
                <div className="setting-label">Allow in Mock Tests</div>
                <div className="setting-description">Calculator enabled by default</div>
              </div>
              <Badge className="bg-green-100 text-green-700">Enabled</Badge>
            </div>
            <div className="setting-item">
              <div>
                <div className="setting-label">Memory Functions</div>
                <div className="setting-description">M+, M-, MR, MC buttons</div>
              </div>
              <Badge className="bg-green-100 text-green-700">Allowed</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-purple-500" />
              <CardTitle>Advanced Features</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="setting-item">
              <div>
                <div className="setting-label">Trigonometric Functions</div>
                <div className="setting-description">sin, cos, tan, etc.</div>
              </div>
              <Badge className="bg-green-100 text-green-700">Enabled</Badge>
            </div>
            <div className="setting-item">
              <div>
                <div className="setting-label">Logarithmic Functions</div>
                <div className="setting-description">log, ln, exp</div>
              </div>
              <Badge className="bg-green-100 text-green-700">Enabled</Badge>
            </div>
            <div className="setting-item">
              <div>
                <div className="setting-label">Statistical Functions</div>
                <div className="setting-description">mean, std dev, etc.</div>
              </div>
              <Badge className="bg-yellow-100 text-yellow-700">Limited</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Exam-wise Calculator Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Exam Name</th>
                  <th>Category</th>
                  <th>Calculator Type</th>
                  <th>Status</th>
                  <th>Restrictions</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { 
                    name: 'Mathematics Final', 
                    category: 'Class 10', 
                    type: 'Scientific', 
                    status: 'enabled', 
                    restrictions: 'No memory functions' 
                  },
                  { 
                    name: 'Physics Test', 
                    category: 'Class 11', 
                    type: 'Scientific', 
                    status: 'enabled', 
                    restrictions: 'Full access' 
                  },
                  { 
                    name: 'Chemistry Quiz', 
                    category: 'Class 10', 
                    type: 'Basic', 
                    status: 'enabled', 
                    restrictions: 'Basic operations only' 
                  },
                  { 
                    name: 'Mental Math Challenge', 
                    category: 'Class 9', 
                    type: 'None', 
                    status: 'disabled', 
                    restrictions: 'Calculator not allowed' 
                  },
                  { 
                    name: 'Engineering Entrance', 
                    category: 'Class 12', 
                    type: 'Advanced Scientific', 
                    status: 'enabled', 
                    restrictions: 'All features enabled' 
                  },
                ].map((config, idx) => (
                  <tr key={idx}>
                    <td className="font-medium">{config.name}</td>
                    <td>{config.category}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Calculator className="w-4 h-4 text-gray-400" />
                        {config.type}
                      </div>
                    </td>
                    <td>
                      <Badge className={
                        config.status === 'enabled' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-red-100 text-red-700'
                      }>
                        {config.status}
                      </Badge>
                    </td>
                    <td className="text-sm text-gray-600">{config.restrictions}</td>
                    <td>
                      <div className="action-buttons">
                        <Button variant="ghost" size="sm">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Trash2 className="w-4 h-4" />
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
