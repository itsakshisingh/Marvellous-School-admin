import { useState, useEffect, useCallback } from 'react';
import { Bell, BellOff, Trash2, X, Check, Info, AlertCircle, CheckCircle, AlertTriangle, Users, User, GraduationCap, Heart, Award, Calendar } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { notificationsAPI } from '@/api/notifications.api';
import './Notifications.css';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [myNotifications, setMyNotifications] = useState([]);
  const [filteredNotifications, setFilteredNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState('created'); // Changed to 'created' to show all notifications for admin
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingNotification, setEditingNotification] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    category: 'academic',
    audienceType: 'all',
    parent: '',
    student: '',
    className: '',
    individualType: 'parent', // For individual audience type
    metadata: {}
  });
  const [audienceTypes, setAudienceTypes] = useState([]);
  const [notificationCategories, setNotificationCategories] = useState([]);
  const [currentUserRole, setCurrentUserRole] = useState('admin'); // Changed to admin for testing - should come from auth context

  console.log('Notifications component rendered', { 
    loading, 
    notificationsCount: notifications.length,
    myNotificationsCount: myNotifications.length,
    filteredCount: filteredNotifications.length,
    view,
    currentUserRole
  });

  const filterNotifications = useCallback(() => {
    let filtered = view === 'received' ? [...notifications] : [...myNotifications];

    if (filter === 'unread') {
      filtered = filtered.filter(n => !n.isRead);
    } else if (filter === 'read') {
      filtered = filtered.filter(n => n.isRead);
    }

    setFilteredNotifications(filtered);
  }, [notifications, myNotifications, filter, view]);

  useEffect(() => {
    fetchNotifications();
    loadOptions();
  }, []);

  useEffect(() => {
    filterNotifications();
  }, [filterNotifications]);

  const loadOptions = async () => {
    try {
      const [audienceData, categoriesData] = await Promise.all([
        notificationsAPI.getAudienceTypes(),
        notificationsAPI.getNotificationCategories()
      ]);
      setAudienceTypes(audienceData);
      setNotificationCategories(categoriesData);
    } catch (error) {
      console.error('Error loading options:', error);
    }
  };

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      
      if (view === 'received') {
        // For students/parents - get received message notifications
        const data = await notificationsAPI.getReceivedNotifications();
        console.log('Fetched received notifications:', data);
        setNotifications(data || []);
        setFilteredNotifications(data || []);
      } else if (view === 'my') {
        // For students/parents - get their targeted structured notifications
        const data = await notificationsAPI.getMyNotifications();
        console.log('Fetched my notifications:', data);
        setMyNotifications(data || []);
      } else if (view === 'created') {
        // For admin/teachers - get all created notifications for management
        const data = await notificationsAPI.getAllNotifications();
        console.log('Fetched created notifications:', data);
        setMyNotifications(data || []);
        setFilteredNotifications(data || []); // Also set filtered for immediate display
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      if (view === 'received') {
        setNotifications([]);
        setFilteredNotifications([]);
      } else {
        setMyNotifications([]);
        setFilteredNotifications([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleViewChange = (newView) => {
    setView(newView);
    setFilter('all');
    fetchNotifications();
  };

  const handleEdit = (notification) => {
    setEditingNotification(notification);
    setFormData({
      title: notification.title || notification.subject || '',
      message: notification.message || '',
      category: notification.category || 'academic',
      audienceType: notification.audienceType || 'all',
      parent: notification.parent || '',
      student: notification.student || '',
      className: notification.className || '',
      individualType: notification.parent ? 'parent' : 'student',
      metadata: notification.metadata || {}
    });
    setShowEditModal(true);
  };

  const handleBulkDelete = async (title, message) => {
    if (!window.confirm('Are you sure you want to delete all instances of this notification?')) return;
    
    try {
      // This functionality might need to be implemented in backend
      alert('Bulk delete functionality needs to be implemented');
      fetchNotifications();
    } catch (error) {
      console.error('Error bulk deleting notifications:', error);
      alert('Failed to delete notifications');
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await notificationsAPI.markAsRead(notificationId);
      fetchNotifications();
    } catch (error) {
      console.error('Error marking notification as read:', error);
      alert('Failed to mark notification as read');
    }
  };

  const handleDelete = async (notificationId, isStructured = false) => {
    if (!window.confirm('Are you sure you want to delete this notification?')) return;
    
    try {
      if (isStructured) {
        await notificationsAPI.deleteStructuredNotification(notificationId);
      } else {
        await notificationsAPI.deleteNotification(notificationId);
      }
      fetchNotifications();
    } catch (error) {
      console.error('Error deleting notification:', error);
      alert('Failed to delete notification');
    }
  };

  const handleCreateNotification = async (e) => {
    e.preventDefault();
    
    try {
      await notificationsAPI.createNotification(formData);
      setShowCreateModal(false);
      setFormData({
        title: '',
        message: '',
        category: 'academic',
        audienceType: 'all',
        parent: '',
        student: '',
        className: '',
        individualType: 'parent',
        metadata: {}
      });
      fetchNotifications();
    } catch (error) {
      console.error('Error creating notification:', error);
      alert('Failed to create notification');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const loadExampleNotification = (exampleType) => {
    const examples = {
      school_holiday: {
        title: 'School Holiday',
        message: 'School will remain closed tomorrow due to maintenance work.',
        category: 'events',
        audienceType: 'all'
      },
      ptm_schedule: {
        title: 'PTM Scheduled',
        message: 'Parent-Teacher Meeting on Friday at 10 AM.',
        category: 'academic',
        audienceType: 'parent'
      },
      exam_reminder: {
        title: 'Exam Reminder',
        message: 'Math exam starts tomorrow at 9 AM.',
        category: 'academic',
        audienceType: 'student'
      },
      meeting_request: {
        title: 'Meeting Request',
        message: 'Please visit the school office tomorrow.',
        category: 'behavior',
        audienceType: 'individual',
        individualType: 'parent'
      },
      attendance_alert: {
        title: 'Attendance Alert',
        message: 'Your child was marked absent today.',
        category: 'attendance',
        audienceType: 'individual',
        individualType: 'parent'
      }
    };

    if (examples[exampleType]) {
      setFormData(prev => ({
        ...prev,
        ...examples[exampleType],
        parent: examples[exampleType].individualType === 'parent' ? '' : prev.parent,
        student: examples[exampleType].individualType === 'student' ? '' : prev.student
      }));
    }
  };

  const handleTestWebhook = async () => {
    try {
      await notificationsAPI.testWebhookNotification();
      alert('Test webhook notification sent successfully!');
      fetchNotifications(); // Refresh to show new notifications
    } catch (error) {
      console.error('Error sending test webhook:', error);
      alert('Failed to send test webhook notification');
    }
  };

  const getNotificationIcon = (category) => {
    switch (category) {
      case 'attendance':
        return <Users className="w-5 h-5" />;
      case 'academic':
        return <GraduationCap className="w-5 h-5" />;
      case 'behavior':
        return <User className="w-5 h-5" />;
      case 'events':
        return <Calendar className="w-5 h-5" />;
      case 'health':
        return <Heart className="w-5 h-5" />;
      case 'achievement':
        return <Award className="w-5 h-5" />;
      default:
        return <Bell className="w-5 h-5" />;
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'attendance':
        return 'bg-blue-100 text-blue-700';
      case 'academic':
        return 'bg-green-100 text-green-700';
      case 'behavior':
        return 'bg-yellow-100 text-yellow-700';
      case 'events':
        return 'bg-purple-100 text-purple-700';
      case 'health':
        return 'bg-red-100 text-red-700';
      case 'achievement':
        return 'bg-orange-100 text-orange-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getTimeAgo = (date) => {
    if (!date) return 'Just now';
    const now = new Date();
    const past = new Date(date);
    const diffMs = now - past;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  if (loading) {
    return (
      <div className="notifications-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading notifications...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="notifications-page">
      <style jsx>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }
        .modal-content {
          background: white;
          border-radius: 8px;
          max-width: 600px;
          width: 90%;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
        }
        .modal-header {
          padding: 20px 24px 16px;
          border-bottom: 1px solid #e5e7eb;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        .modal-title {
          font-size: 18px;
          font-weight: 600;
          margin: 0;
        }
        .modal-body {
          padding: 24px;
        }
        .modal-footer {
          padding: 16px 24px;
          border-top: 1px solid #e5e7eb;
          display: flex;
          justify-content: flex-end;
          gap: 12px;
        }
        .form-group {
          margin-bottom: 16px;
        }
        .form-group label {
          display: block;
          font-weight: 500;
          margin-bottom: 6px;
          color: #374151;
        }
        .form-group input, .form-group select, .form-group textarea {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 14px;
        }
        .form-group textarea {
          min-height: 80px;
          resize: vertical;
        }
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 24px;
          padding-bottom: 16px;
          border-bottom: 1px solid #e5e7eb;
        }
        .page-title {
          font-size: 24px;
          font-weight: 700;
          margin: 0 0 4px 0;
          color: #111827;
        }
        .page-description {
          color: #6b7280;
          margin: 0;
        }
        .view-tabs {
          display: flex;
          gap: 8px;
          margin-bottom: 16px;
        }
        .filter-tabs {
          display: flex;
          gap: 8px;
          margin-bottom: 24px;
        }
      `}</style>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-description">
            {view === 'received' ? 'View and manage received notifications' : 'Manage notifications you created'}
          </p>
        </div>
        <div className="flex gap-2">
          {/* Always show create button for testing - remove role check temporarily */}
          <Button onClick={() => setShowCreateModal(true)} style={{backgroundColor: '#8b5cf6', color: 'white', padding: '8px 16px'}}>
            <Bell className="w-4 h-4 mr-2" />
            Create Notification
          </Button>
          <Button onClick={handleTestWebhook} variant="outline" style={{border: '1px solid #8b5cf6', color: '#8b5cf6', padding: '8px 16px'}}>
            <AlertCircle className="w-4 h-4 mr-2" />
            Test Webhook
          </Button>
        </div>
      </div>

      <div className="mb-4 view-tabs">
        <Button 
          size="sm" 
          variant={view === 'received' ? 'default' : 'outline'}
          onClick={() => handleViewChange('received')}
        >
          Messages
        </Button>
        <Button 
          size="sm" 
          variant={view === 'my' ? 'default' : 'outline'}
          onClick={() => handleViewChange('my')}
        >
          My Notifications
        </Button>
        <Button 
          size="sm" 
          variant={view === 'created' ? 'default' : 'outline'}
          onClick={() => handleViewChange('created')}
        >
          Created Notifications
        </Button>
      </div>

      <div className="filter-tabs">
        <Button 
          size="sm" 
          variant={filter === 'all' ? 'default' : 'outline'}
          onClick={() => setFilter('all')}
        >
          All ({view === 'received' ? notifications.length : myNotifications.length})
        </Button>
        {view === 'received' && (
          <>
            <Button 
              size="sm" 
              variant={filter === 'unread' ? 'default' : 'outline'}
              onClick={() => setFilter('unread')}
            >
              Unread ({notifications.filter(n => !n.isRead).length})
            </Button>
            <Button 
              size="sm" 
              variant={filter === 'read' ? 'default' : 'outline'}
              onClick={() => setFilter('read')}
            >
              Read ({notifications.filter(n => n.isRead).length})
            </Button>
          </>
        )}
      </div>

      {/* Quick Action Panel */}
      <div style={{backgroundColor: '#f3f4f6', padding: '16px', borderRadius: '8px', marginBottom: '16px'}}>
        <h3 style={{margin: '0 0 12px 0', fontSize: '16px', fontWeight: '600'}}>Quick Examples</h3>
        <div style={{display: 'flex', gap: '8px', flexWrap: 'wrap'}}>
          <button 
            onClick={() => {setShowCreateModal(true); loadExampleNotification('school_holiday');}}
            style={{padding: '6px 12px', backgroundColor: '#8b5cf6', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer'}}
          >
            School Holiday
          </button>
          <button 
            onClick={() => {setShowCreateModal(true); loadExampleNotification('exam_reminder');}}
            style={{padding: '6px 12px', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer'}}
          >
            Exam Reminder
          </button>
          <button 
            onClick={() => {setShowCreateModal(true); loadExampleNotification('ptm_schedule');}}
            style={{padding: '6px 12px', backgroundColor: '#f59e0b', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer'}}
          >
            PTM Schedule
          </button>
          <button 
            onClick={() => {setShowCreateModal(true); loadExampleNotification('attendance_alert');}}
            style={{padding: '6px 12px', backgroundColor: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer'}}
          >
            Attendance Alert
          </button>
          <button 
            onClick={() => {setShowCreateModal(true); loadExampleNotification('meeting_request');}}
            style={{padding: '6px 12px', backgroundColor: '#6366f1', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer'}}
          >
            Meeting Request
          </button>
        </div>
      </div>

      <div className="notifications-list">
        {filteredNotifications.length === 0 ? (
          <div className="empty-state">
            <BellOff className="empty-state-icon" />
            <h3 className="empty-state-title">No notifications</h3>
            <p className="empty-state-description">
              {filter === 'all' 
                ? "You don't have any notifications yet" 
                : `No ${filter} notifications`}
            </p>
          </div>
        ) : (
          filteredNotifications.map((notification) => (
            <div 
              key={notification._id} 
              className={`notification-card ${!notification.isRead ? 'unread' : ''}`}
            >
              <div className="notification-header">
                <div className="notification-title-section">
                  <div className={`notification-icon ${notification.category || 'info'}`}>
                    {getNotificationIcon(notification.category)}
                  </div>
                  <div className="notification-content">
                    <div className="flex items-center gap-2">
                      <h3 className="notification-title">{notification.title || notification.subject || 'No Subject'}</h3>
                      {notification.category && (
                        <Badge className={getCategoryColor(notification.category)}>
                          {notification.category}
                        </Badge>
                      )}
                      {notification.audienceType && notification.audienceType !== 'all' && (
                        <Badge variant="outline">
                          {notification.audienceType}
                        </Badge>
                      )}
                    </div>
                    <p className="notification-message">{notification.message}</p>
                    {(notification.sender || notification.createdBy) && (
                      <p className="text-sm text-gray-500 notification-sender">
                        From: {notification.sender?.name || notification.createdBy?.name || notification.sender?.email || 'System'}
                      </p>
                    )}
                    {notification.className && (
                      <p className="text-sm text-gray-500">Class: {notification.className}</p>
                    )}
                    {notification.metadata && Object.keys(notification.metadata).length > 0 && (
                      <div className="text-sm text-gray-500">
                        {notification.metadata.score && <span>Score: {notification.metadata.score}</span>}
                        {notification.metadata.subject && <span>Subject: {notification.metadata.subject}</span>}
                        {notification.metadata.actionRequired && (
                          <Badge variant="destructive" className="ml-2">Action Required</Badge>
                        )}
                      </div>
                    )}
                    <div className="notification-meta">
                      <span>{getTimeAgo(notification.createdAt)}</span>
                      {!notification.isRead && view === 'received' && (
                        <Badge className="text-blue-700 bg-blue-100">New</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="notification-actions">
                  {!notification.isRead && view === 'received' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleMarkAsRead(notification._id)}
                      title="Mark as read"
                    >
                      <Check className="w-4 h-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(notification._id, !!notification.category)}
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Notification Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Notification</h2>
              <div className="flex items-center gap-2">
                <div className="text-sm text-gray-500">Examples:</div>
                <Button 
                  type="button"
                  variant="ghost" 
                  size="sm" 
                  onClick={() => loadExampleNotification('school_holiday')}
                  className="text-xs"
                >
                  Holiday
                </Button>
                <Button 
                  type="button"
                  variant="ghost" 
                  size="sm" 
                  onClick={() => loadExampleNotification('exam_reminder')}
                  className="text-xs"
                >
                  Exam
                </Button>
                <Button 
                  type="button"
                  variant="ghost" 
                  size="sm" 
                  onClick={() => loadExampleNotification('attendance_alert')}
                  className="text-xs"
                >
                  Attendance
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowCreateModal(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <form onSubmit={handleCreateNotification}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Title *</label>
                  <Input
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter notification title"
                  />
                </div>

                <div className="form-group">
                  <label>Message *</label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter notification message"
                  />
                </div>

                <div className="form-group">
                  <label>Category *</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    required
                  >
                    {notificationCategories.map(category => (
                      <option key={category.value} value={category.value}>
                        {category.label} - {category.description}
                      </option>
                    ))}
                  </select>
                  <small className="mt-1 text-gray-500">
                    {formData.category === 'events' && 'Use for school holidays, celebrations, etc.'}
                    {formData.category === 'academic' && 'Use for PTM schedules, exam reminders, etc.'}
                    {formData.category === 'attendance' && 'Use for attendance alerts, absentee notifications'}
                    {formData.category === 'behavior' && 'Use for disciplinary meetings, counseling requests'}
                    {formData.category === 'health' && 'Use for health checkups, medical alerts'}
                    {formData.category === 'achievement' && 'Use for awards, recognitions, achievements'}
                  </small>
                </div>

                <div className="form-group">
                  <label>Audience Type *</label>
                  <select
                    name="audienceType"
                    value={formData.audienceType}
                    onChange={handleInputChange}
                    required
                  >
                    {audienceTypes.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.label} - {type.description}
                      </option>
                    ))}
                  </select>
                  <small className="mt-1 text-gray-500">
                    {formData.audienceType === 'all' && 'Example: School holidays, general announcements'}
                    {formData.audienceType === 'parent' && 'Example: PTM schedules, fee reminders'}
                    {formData.audienceType === 'student' && 'Example: Exam reminders, event notifications'}
                    {formData.audienceType === 'individual' && 'Example: Behavior meetings, attendance alerts for specific person'}
                    {formData.audienceType === 'class' && 'Example: Class-specific events, assignments'}
                  </small>
                </div>

                {formData.audienceType === 'individual' && (
                  <>
                    <div className="form-group">
                      <label>Individual Target *</label>
                      <select
                        name="individualType"
                        value={formData.individualType}
                        onChange={handleInputChange}
                        required
                      >
                        <option value="parent">Parent</option>
                        <option value="student">Student</option>
                      </select>
                    </div>
                    
                    {formData.individualType === 'parent' && (
                      <div className="form-group">
                        <label>Parent ID *</label>
                        <Input
                          name="parent"
                          value={formData.parent}
                          onChange={handleInputChange}
                          required
                          placeholder="Enter parent user ID"
                        />
                      </div>
                    )}

                    {formData.individualType === 'student' && (
                      <div className="form-group">
                        <label>Student ID *</label>
                        <Input
                          name="student"
                          value={formData.student}
                          onChange={handleInputChange}
                          required
                          placeholder="Enter student user ID"
                        />
                      </div>
                    )}
                  </>
                )}

                {formData.audienceType === 'class' && (
                  <div className="form-group">
                    <label>Class Name *</label>
                    <Input
                      name="className"
                      value={formData.className}
                      onChange={handleInputChange}
                      required
                      placeholder="Enter class name (e.g., Grade 10-A)"
                    />
                  </div>
                )}

                <div className="form-group">
                  <label>Additional Information</label>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      name="score"
                      value={formData.metadata.score || ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        metadata: { ...prev.metadata, score: e.target.value }
                      }))}
                      placeholder="Score (optional)"
                      type="number"
                    />
                    <Input
                      name="subject"
                      value={formData.metadata.subject || ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        metadata: { ...prev.metadata, subject: e.target.value }
                      }))}
                      placeholder="Subject (optional)"
                    />
                  </div>
                  <div className="mt-2">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.metadata.actionRequired || false}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          metadata: { ...prev.metadata, actionRequired: e.target.checked }
                        }))}
                      />
                      Action Required
                    </label>
                  </div>
                </div>

                {/* API Preview */}
                {/* <div className="form-group">
                  <label>API Preview</label>
                  <div className="p-3 text-sm rounded bg-gray-50">
                    <div className="font-mono text-xs">
                      POST /api/notification
                    </div>
                    <pre className="mt-2 overflow-x-auto text-xs">
{JSON.stringify({
  audienceType: formData.audienceType,
  category: formData.category,
  title: formData.title || "Your notification title",
  message: formData.message || "Your notification message",
  ...(formData.audienceType === 'individual' && formData.individualType === 'parent' && { parent: formData.parent || "PARENT_USER_ID" }),
  ...(formData.audienceType === 'individual' && formData.individualType === 'student' && { student: formData.student || "STUDENT_USER_ID" }),
  ...(formData.audienceType === 'class' && { className: formData.className || "CLASS_NAME" }),
}, null, 2)}
                    </pre>
                  </div>
                </div> */}
              </div>

              <div className="modal-footer">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" className="btn-primary">
                  Send Notification
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
