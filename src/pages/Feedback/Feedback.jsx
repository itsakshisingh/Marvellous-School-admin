import { useState, useEffect } from 'react';
import { Star, MessageCircle, ThumbsUp, Send, Plus, User, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { feedbackAPI } from '@/api/feedback.api';
import './Feedback.css';

export default function Feedback() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    averageRating: 0,
    positivePercentage: 0
  });

  // Get user info from localStorage or context
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(true); // Temporarily set to true for debugging

  const [feedbackForm, setFeedbackForm] = useState({
    message: '',
    rating: 0
  });

  useEffect(() => {
    // For debugging - always fetch feedback
    console.log('Component mounted - fetching feedback...');
    fetchFeedbackList();
  }, []);

  const fetchFeedbackList = async () => {
    try {
      setLoading(true);
      console.log('Starting to fetch feedback list...');
      const data = await feedbackAPI.listFeedback();
      console.log('Raw feedback API response:', data);
      console.log('Type of data:', typeof data);
      console.log('Is array:', Array.isArray(data));

      setFeedbacks(data);

      // Calculate stats
      if (data && data.length > 0) {
        const total = data.length;
        const totalRating = data.reduce((sum, f) => sum + (f.rating || 0), 0);
        const averageRating = totalRating / total;
        const positiveCount = data.filter(f => f.rating >= 4).length;
        const positivePercentage = (positiveCount / total) * 100;

        setStats({
          total,
          averageRating: averageRating.toFixed(1),
          positivePercentage: Math.round(positivePercentage)
        });

        console.log('Calculated stats:', {
          total,
          averageRating: averageRating.toFixed(1),
          positivePercentage: Math.round(positivePercentage)
        });
      } else {
        console.log('No feedback data found or empty array');
        setStats({
          total: 0,
          averageRating: '0.0',
          positivePercentage: 0
        });
      }
    } catch (error) {
      console.error('Error fetching feedback:', error);
      console.error('Error details:', error.message);
      // Don't show alert, just log the error
      setFeedbacks([]);
      setStats({
        total: 0,
        averageRating: '0.0',
        positivePercentage: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();

    if (!feedbackForm.message.trim()) {
      alert('Please enter your feedback message');
      return;
    }

    if (feedbackForm.rating === 0) {
      alert('Please select a rating');
      return;
    }

    try {
      setSubmitting(true);
      await feedbackAPI.submitFeedback(feedbackForm);
      alert('Feedback submitted successfully! Thank you for your feedback.');

      // Reset form
      setFeedbackForm({ message: '', rating: 0 });
      setShowSubmitForm(false);

      // Refresh feedback list if admin
      if (isAdmin) {
        fetchFeedbackList();
      }
    } catch (error) {
      console.error('Error submitting feedback:', error);
      alert('Failed to submit feedback: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFeedbackForm(prev => ({ ...prev, [name]: value }));
  };

  const handleStarClick = (rating) => {
    setFeedbackForm(prev => ({ ...prev, rating }));
  };

  const handleDeleteFeedback = async (feedbackId) => {
    if (!window.confirm('Are you sure you want to delete this feedback?')) {
      return;
    }

    try {
      await feedbackAPI.deleteFeedback(feedbackId);
      alert('Feedback deleted successfully!');
      fetchFeedbackList();
    } catch (error) {
      console.error('Error deleting feedback:', error);
      alert('Failed to delete feedback');
    }
  };

  const renderStars = (rating, interactive = false) => {
    return [1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        className={`w-4 h-4 ${star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} ${interactive ? 'cursor-pointer hover:text-yellow-400' : ''}`}
        onClick={interactive ? () => handleStarClick(star) : undefined}
      />
    ));
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="feedback-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading feedback...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="feedback-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Feedback Management</h1>
          <p className="page-description">
            {isAdmin ? 'View and manage user feedback' : 'Share your feedback with us'}
          </p>
        </div>
        <div className="page-actions">
          {/* <Button
            onClick={() => setShowSubmitForm(!showSubmitForm)}
            className="btn-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            {showSubmitForm ? 'Cancel' : 'Submit Feedback'}
          </Button> */}
        </div>
      </div>

      {/* Feedback Submission Form */}
      {showSubmitForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Submit Your Feedback</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitFeedback} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Rating *</label>
                <div className="flex gap-1 mb-2">
                  {renderStars(feedbackForm.rating, true)}
                </div>
                <small className="text-gray-500">Click on a star to rate your experience</small>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Message *</label>
                <textarea
                  name="message"
                  value={feedbackForm.message}
                  onChange={handleInputChange}
                  placeholder="Please share your feedback, suggestions, or any issues you encountered..."
                  rows={6}
                  className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div className="flex gap-3">
                <Button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {submitting ? 'Submitting...' : 'Submit Feedback'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowSubmitForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Stats Cards - Always show for debugging */}
      <div className="feedback-stats-grid">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Feedback</CardTitle>
            <MessageCircle className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">Total feedback received</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
            <Star className="w-4 h-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.averageRating}</div>
            <p className="text-xs text-muted-foreground">Out of 5.0</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Positive</CardTitle>
            <ThumbsUp className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.positivePercentage}%</div>
            <p className="text-xs text-muted-foreground">4+ star ratings</p>
          </CardContent>
        </Card>
      </div>

      {/* Feedback List - Always show for debugging */}
      <Card>
        <CardHeader>
          <CardTitle>All Feedback ({feedbacks.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="feedback-list">
            {feedbacks.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <MessageCircle className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p>No feedback received yet</p>
                <p className="text-xs mt-2">Debug: Loading = {loading.toString()}</p>
              </div>
            ) : (
              feedbacks.map((feedback) => (
                <div key={feedback._id} className="feedback-item">
                  <div className="feedback-header">
                    <div className="user-info">
                      <div className="user-avatar">
                        {feedback.user?.name?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                      <div>
                        <div className="user-name">{feedback.user?.name || 'Unknown User'}</div>
                        <div className="user-email">{feedback.user?.email}</div>
                        <div className="feedback-date">{formatDate(feedback.createdAt)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="feedback-rating">
                        {renderStars(feedback.rating)}
                        <span className="ml-2 text-sm text-gray-600">({feedback.rating}/5)</span>
                      </div>
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteFeedback(feedback._id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          title="Delete feedback"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <p className="feedback-text">{feedback.message}</p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
