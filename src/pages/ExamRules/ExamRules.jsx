import { useEffect, useState } from 'react';
import { Plus, Shield, Edit, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { listExamRules } from '@/api/examrule';
import './ExamRules.css';

export default function ExamRules() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    try {
      const res = await listExamRules();
      setRules(res.data);
    } catch (err) {
      console.error('Failed to load exam rules', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="exam-rules-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Rules Management</h1>
          <p className="page-description">
            Create and manage exam rules and guidelines
          </p>
        </div>
        <Button className="btn-primary">
          <Plus className="w-4 h-4" />
          Create Rule
        </Button>
      </div>

      {/* RECENT RULES TABLE */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Recently Created Rules</CardTitle>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p>Loading...</p>
          ) : rules.length === 0 ? (
            <p>No exam rules found</p>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Rule Name</th>
                    <th>Description</th>
                    <th>Result Type</th>
                    <th>Created By</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {rules.map((rule) => (
                    <tr key={rule._id}>
                      <td className="font-medium">
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4 text-purple-600" />
                          {rule.title}
                        </div>
                      </td>

                      <td>{rule.description || '-'}</td>

                      <td>
                        {rule.showResultInstant ? (
                          <Badge className="text-blue-700 bg-blue-100">
                            Instant
                          </Badge>
                        ) : (
                          <Badge className="text-orange-700 bg-orange-100">
                            Scheduled
                          </Badge>
                        )}
                      </td>

                      <td>{rule.createdBy?.name}</td>

                      <td>
                        <Badge className="text-green-700 bg-green-100">
                          Active
                        </Badge>
                      </td>

                      <td>
                        <div className="action-buttons">
                          <Button variant="ghost" size="sm">
                            <Edit className="w-4 h-4" />
                          </Button>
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
