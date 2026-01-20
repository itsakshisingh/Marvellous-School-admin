import { Star, MessageCircle, ThumbsUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import './Feedback.css';

export default function Feedback() {
  return (
    <div className="feedback-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Feedback Management</h1>
          <p className="page-description">View and manage user feedback</p>
        </div>
      </div>

      <div className="feedback-stats-grid">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Feedback</CardTitle>
            <MessageCircle className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">156</div>
            <p className="text-xs text-muted-foreground">+8% from last month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
            <Star className="w-4 h-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">4.5</div>
            <p className="text-xs text-muted-foreground">Out of 5.0</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Positive</CardTitle>
            <ThumbsUp className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">89%</div>
            <p className="text-xs text-muted-foreground">139 positive reviews</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Feedback</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="feedback-list">
            {[1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="feedback-item">
                <div className="feedback-header">
                  <div className="user-info">
                    <div className="user-avatar">JD</div>
                    <div>
                      <div className="user-name">John Doe</div>
                      <div className="feedback-date">Jan 20, 2026</div>
                    </div>
                  </div>
                  <div className="feedback-rating">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                </div>
                <p className="feedback-text">
                  Great platform! The exam interface is very user-friendly and the results are generated quickly. 
                  Would recommend to all students.
                </p>
                <div className="feedback-tags">
                  <Badge variant="secondary">UI/UX</Badge>
                  <Badge variant="secondary">Performance</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
