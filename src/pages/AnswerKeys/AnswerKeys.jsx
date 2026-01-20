import { Upload, FileText, Download, Eye } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import './AnswerKeys.css';

export default function AnswerKeys() {
  return (
    <div className="answer-keys-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Answer Keys Management</h1>
          <p className="page-description">Upload and manage exam answer keys</p>
        </div>
        <Button className="btn-primary">
          <Upload className="w-4 h-4" />
          Upload Answer Key
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Answer Keys</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Exam Name</th>
                  <th>Subject</th>
                  <th>Questions</th>
                  <th>Uploaded Date</th>
                  <th>Uploaded By</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5].map((item) => (
                  <tr key={item}>
                    <td>
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-purple-600" />
                        <span className="font-medium">Mathematics Exam {item}</span>
                      </div>
                    </td>
                    <td>Mathematics</td>
                    <td>{Math.floor(Math.random() * 30) + 20} Questions</td>
                    <td>Jan {10 + item}, 2026</td>
                    <td>Teacher Name</td>
                    <td>
                      <Badge className="bg-green-100 text-green-700">
                        Published
                      </Badge>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <Button variant="ghost" size="sm" title="View">
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" title="Download">
                          <Download className="w-4 h-4" />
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

      <div className="upload-section">
        <Card>
          <CardHeader>
            <CardTitle>Upload New Answer Key</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="upload-area">
              <Upload className="w-12 h-12 text-gray-400 mb-4" />
              <p className="text-lg font-medium text-gray-700 mb-2">
                Drop your answer key file here
              </p>
              <p className="text-sm text-gray-500 mb-4">
                Supported formats: PDF, XLSX, CSV
              </p>
              <Button variant="outline">
                Choose File
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
