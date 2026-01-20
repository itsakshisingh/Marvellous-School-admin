import { Send, Inbox, User, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import './Messages.css';

export default function Messages() {
  return (
    <div className="messages-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Messages</h1>
          <p className="page-description">Send and manage messages</p>
        </div>
        <Button className="btn-primary">
          <Send className="w-4 h-4" />
          Compose Message
        </Button>
      </div>

      <div className="messages-container">
        <Card className="messages-sidebar">
          <CardHeader>
            <div className="search-box">
              <Search className="search-icon" />
              <Input
                placeholder="Search messages..."
                className="search-input"
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="message-list">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div key={item} className="message-item">
                  <div className="message-avatar">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="message-preview">
                    <div className="message-header">
                      <span className="sender-name">John Doe {item}</span>
                      <span className="message-time">2h ago</span>
                    </div>
                    <div className="message-subject">Exam Query {item}</div>
                    <div className="message-excerpt">
                      Lorem ipsum dolor sit amet, consectetur...
                    </div>
                  </div>
                  {item <= 2 && <Badge className="unread-badge">New</Badge>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="message-content">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="sender-avatar">JD</div>
                <div>
                  <div className="sender-name-large">John Doe</div>
                  <div className="sender-email">john@example.com</div>
                </div>
              </div>
              <Button variant="outline" size="sm">
                <Send className="w-4 h-4 mr-2" />
                Reply
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="message-body">
              <div className="message-subject-large">
                Question about upcoming Mathematics exam
              </div>
              <div className="message-date">January 14, 2026 at 2:30 PM</div>
              
              <div className="message-text">
                <p>Dear Admin,</p>
                <p>
                  I hope this message finds you well. I wanted to inquire about the upcoming 
                  Mathematics examination scheduled for next week.
                </p>
                <p>
                  Could you please clarify the syllabus that will be covered? Additionally, 
                  I would appreciate information about the exam duration and the number of questions.
                </p>
                <p>Thank you for your time and assistance.</p>
                <p>Best regards,<br />John Doe</p>
              </div>

              <div className="reply-section">
                <h4 className="reply-title">Reply to this message</h4>
                <textarea 
                  className="reply-textarea"
                  placeholder="Type your reply..."
                  rows={6}
                />
                <div className="reply-actions">
                  <Button className="btn-primary">
                    <Send className="w-4 h-4 mr-2" />
                    Send Reply
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
