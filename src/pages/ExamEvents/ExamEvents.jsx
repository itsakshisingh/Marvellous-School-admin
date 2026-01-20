import { useState } from 'react';
import { Activity, Users, Clock, AlertCircle, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import './ExamEvents.css';

export default function ExamEvents() {
  const [filter, setFilter] = useState('all');

  return (
    <div className="exam-events-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Live Exam Events</h1>
          <p className="page-description">Real-time monitoring of exam activities</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="live-indicator">
            <span className="pulse"></span>
            <span>Live</span>
          </div>
          <Button variant="outline" size="sm">
            Refresh
          </Button>
        </div>
      </div>

      <div className="stats-grid">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Exams</CardTitle>
            <Activity className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-muted-foreground">Currently running</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Students</CardTitle>
            <Users className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">245</div>
            <p className="text-xs text-muted-foreground">Taking exams now</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Events Today</CardTitle>
            <Clock className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,234</div>
            <p className="text-xs text-muted-foreground">Total events logged</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Alerts</CardTitle>
            <AlertCircle className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12</div>
            <p className="text-xs text-muted-foreground">Requires attention</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Events</CardTitle>
            <div className="flex gap-2">
              <Button 
                size="sm" 
                variant={filter === 'all' ? 'default' : 'outline'}
                onClick={() => setFilter('all')}
              >
                All
              </Button>
              <Button 
                size="sm" 
                variant={filter === 'started' ? 'default' : 'outline'}
                onClick={() => setFilter('started')}
              >
                Started
              </Button>
              <Button 
                size="sm" 
                variant={filter === 'submitted' ? 'default' : 'outline'}
                onClick={() => setFilter('submitted')}
              >
                Submitted
              </Button>
              <Button 
                size="sm" 
                variant={filter === 'alerts' ? 'default' : 'outline'}
                onClick={() => setFilter('alerts')}
              >
                Alerts
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="events-timeline">
            {[
              { type: 'started', student: 'Rahul Sharma', exam: 'Mathematics Final', time: '2 mins ago', icon: Activity, color: 'blue' },
              { type: 'alert', student: 'Priya Singh', exam: 'Science Test', time: '5 mins ago', icon: AlertCircle, color: 'red', message: 'Tab switched 3 times' },
              { type: 'submitted', student: 'Amit Kumar', exam: 'English Exam', time: '8 mins ago', icon: CheckCircle, color: 'green' },
              { type: 'started', student: 'Sneha Patel', exam: 'History Quiz', time: '10 mins ago', icon: Activity, color: 'blue' },
              { type: 'alert', student: 'Vikram Mehta', exam: 'Physics Test', time: '12 mins ago', icon: AlertCircle, color: 'red', message: 'Camera turned off' },
              { type: 'submitted', student: 'Anjali Reddy', exam: 'Chemistry Exam', time: '15 mins ago', icon: CheckCircle, color: 'green' },
            ].map((event, idx) => {
              const Icon = event.icon;
              return (
                <div key={idx} className={`event-item event-${event.color}`}>
                  <div className="event-icon">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="event-content">
                    <div className="event-header">
                      <span className="event-student">{event.student}</span>
                      <Badge className={`event-badge event-badge-${event.color}`}>
                        {event.type}
                      </Badge>
                    </div>
                    <div className="event-details">
                      <span className="event-exam">{event.exam}</span>
                      {event.message && (
                        <span className="event-message">• {event.message}</span>
                      )}
                    </div>
                    <div className="event-time">{event.time}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
