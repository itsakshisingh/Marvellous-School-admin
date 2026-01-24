import { useState, useEffect } from 'react';
import { Activity, Users, Clock, Calendar, Plus, Eye } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import examEventAPI from '@/api/examEvent.api';
import './ExamEvents.css';

export default function ExamEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [stats, setStats] = useState({
    active: 0,
    draft: 0,
    completed: 0,
    totalStudents: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const eventsData = await examEventAPI.getAllEvents();

      // Filter events to show only those with live exams
      const now = new Date();
      const liveEvents = eventsData.filter(event => {
        if (!event.exam) return false;
        
        const examStartTime = event.exam.startTime ? new Date(event.exam.startTime) : null;
        const examEndTime = event.exam.endTime ? new Date(event.exam.endTime) : null;
        
        // Check if exam is currently live (between startTime and endTime)
        if (examStartTime && examEndTime) {
          return now >= examStartTime && now <= examEndTime;
        }
        
        return false;
      });

      setEvents(liveEvents || []);

      // Calculate stats
      const active = liveEvents.filter(e => e.status === 'active').length;
      const draft = liveEvents.filter(e => e.status === 'draft').length;
      const completed = liveEvents.filter(e => e.status === 'completed').length;
      const totalStudents = liveEvents.reduce((sum, e) => sum + (e.students?.length || 0), 0);

      setStats({ active, draft, completed, totalStudents });
    } catch (error) {
      console.error('Failed to fetch data:', error);
      alert('Failed to load exam events');
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (eventId) => {
    if (!confirm('Are you sure you want to activate this event?')) return;

    try {
      await examEventAPI.activateEvent(eventId);
      alert('Event activated successfully');
      fetchData();
    } catch (error) {
      console.error('Failed to activate event:', error);
      alert('Failed to activate event');
    }
  };

  const handleViewDetails = async (event) => {
    try {
      const details = await examEventAPI.getEventDetails(event._id);
      setSelectedEvent(details);
      setShowDetailsModal(true);
    } catch (error) {
      console.error('Failed to fetch event details:', error);
      alert('Failed to load event details');
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      active: { variant: 'success', label: 'Active' },
      draft: { variant: 'secondary', label: 'Draft' },
      completed: { variant: 'default', label: 'Completed' },
    };
    return statusConfig[status] || statusConfig.draft;
  };

  const filteredEvents = events.filter(event => {
    const matchesStatus = statusFilter === 'all' || event.status === statusFilter;
    const matchesSearch = event.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.exam?.title?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  if (loading) {
    return (
      <div className="exam-events-page">
        <div className="loading-state">Loading exam events...</div>
      </div>
    );
  }

  return (
    <div className="exam-events-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Events</h1>
          <p className="page-description">Manage and schedule exam events</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Create Event
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Events</CardTitle>
            <Activity className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.active}</div>
            <p className="text-xs text-muted-foreground">Currently running</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Draft Events</CardTitle>
            <Clock className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.draft}</div>
            <p className="text-xs text-muted-foreground">Pending activation</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <Calendar className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completed}</div>
            <p className="text-xs text-muted-foreground">Total completed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalStudents}</div>
            <p className="text-xs text-muted-foreground">Across all events</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={statusFilter === 'all' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('all')}
              >
                All
              </Button>
              <Button
                size="sm"
                variant={statusFilter === 'active' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('active')}
              >
                Active
              </Button>
              <Button
                size="sm"
                variant={statusFilter === 'draft' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('draft')}
              >
                Draft
              </Button>
              <Button
                size="sm"
                variant={statusFilter === 'completed' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('completed')}
              >
                Completed
              </Button>
            </div>
            <Input
              placeholder="Search events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-xs"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filteredEvents.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No exam events found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Event Title</th>
                    <th>Exam</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Students</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEvents.map((event) => (
                    <tr key={event._id}>
                      <td className="font-medium">{event.title}</td>
                      <td>{event.exam?.title || 'N/A'}</td>
                      <td>{new Date(event.startDate).toLocaleDateString()}</td>
                      <td>{new Date(event.endDate).toLocaleDateString()}</td>
                      <td>{event.students?.length || 0}</td>
                      <td>
                        <Badge variant={getStatusBadge(event.status).variant}>
                          {getStatusBadge(event.status).label}
                        </Badge>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewDetails(event)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          {event.status === 'draft' && (
                            <Button
                              size="sm"
                              onClick={() => handleActivate(event._id)}
                            >
                              Activate
                            </Button>
                          )}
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

      {/* Details Modal */}
      {showDetailsModal && selectedEvent && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Event Details</h2>
              <button onClick={() => setShowDetailsModal(false)} className="modal-close">×</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <label>Event Title</label>
                  <p>{selectedEvent.title}</p>
                </div>
                <div className="detail-item">
                  <label>Exam</label>
                  <p>{selectedEvent.exam?.title}</p>
                </div>
                <div className="detail-item">
                  <label>Start Date</label>
                  <p>{new Date(selectedEvent.startDate).toLocaleString()}</p>
                </div>
                <div className="detail-item">
                  <label>End Date</label>
                  <p>{new Date(selectedEvent.endDate).toLocaleString()}</p>
                </div>
                <div className="detail-item">
                  <label>Status</label>
                  <Badge variant={getStatusBadge(selectedEvent.status).variant}>
                    {getStatusBadge(selectedEvent.status).label}
                  </Badge>
                </div>
                <div className="detail-item">
                  <label>Total Students</label>
                  <p>{selectedEvent.students?.length || 0}</p>
                </div>
                {selectedEvent.rules && (
                  <div className="detail-item col-span-2">
                    <label>Rules</label>
                    <p>Exam rules configured</p>
                  </div>
                )}
                {selectedEvent.rewards && (
                  <div className="detail-item col-span-2">
                    <label>Rewards</label>
                    <p>Rewards configured</p>
                  </div>
                )}
              </div>
              {selectedEvent.students && selectedEvent.students.length > 0 && (
                <div className="mt-4">
                  <label className="font-medium">Assigned Students</label>
                  <div className="mt-2 space-y-1">
                    {selectedEvent.students.map((student) => (
                      <div key={student._id} className="text-sm">
                        {student.name} ({student.email})
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Event Modal - Placeholder */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create Exam Event</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <div className="modal-body">
              <p className="text-muted-foreground">Event creation form will be implemented here</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
