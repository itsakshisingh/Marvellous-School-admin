import { useState, useEffect } from 'react';
import { Bookmark, BookmarkX, Clock, Calendar, Award, Users, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { bookmarksAPI } from '@/api/bookmarks.api';
import './Bookmarks.css';

export default function Bookmarks() {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookmarks();
  }, []);

  const fetchBookmarks = async () => {
    try {
      setLoading(true);
      const data = await bookmarksAPI.getBookmarks();
      setBookmarks(data || []);
    } catch (error) {
      console.error('Error fetching bookmarks:', error);
      setBookmarks([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveBookmark = async (bookmarkId, e) => {
    e.stopPropagation();
    
    if (!window.confirm('Are you sure you want to remove this bookmark?')) return;
    
    try {
      await bookmarksAPI.removeBookmark(bookmarkId);
      fetchBookmarks();
    } catch (error) {
      console.error('Error removing bookmark:', error);
      alert('Failed to remove bookmark');
    }
  };

  const handleViewExam = (examId) => {
    // Navigate to exam details
    console.log('View exam:', examId);
  };

  const getCardGradient = (index) => {
    const gradients = [
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
      'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
    ];
    return gradients[index % gradients.length];
  };

  if (loading) {
    return (
      <div className="bookmarks-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading bookmarks...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bookmarks-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Bookmarks</h1>
          <p className="page-description">Exams you've saved for later</p>
        </div>
        <Badge className="bg-blue-100 text-blue-700">
          <Bookmark className="w-4 h-4 mr-1" />
          {bookmarks.length} Saved
        </Badge>
      </div>

      {bookmarks.length === 0 ? (
        <div className="empty-state">
          <BookmarkX className="empty-state-icon" />
          <h3 className="empty-state-title">No bookmarks yet</h3>
          <p className="empty-state-description">
            Start bookmarking exams to access them quickly later
          </p>
          <Button className="btn-primary mt-4">
            Browse Exams
          </Button>
        </div>
      ) : (
        <div className="bookmarks-grid">
          {bookmarks.map((bookmark, index) => {
            const exam = bookmark.exam || {};
            return (
              <div 
                key={bookmark._id} 
                className="bookmark-card"
                onClick={() => handleViewExam(exam._id)}
              >
                <div 
                  className="bookmark-header"
                  style={{ background: getCardGradient(index) }}
                >
                  <button
                    className="bookmark-remove"
                    onClick={(e) => handleRemoveBookmark(bookmark._id, e)}
                    title="Remove bookmark"
                  >
                    <Trash2 className="w-4 h-4 text-white" />
                  </button>
                  
                  <div className="bookmark-category">
                    {exam.category?.name || 'General'}
                  </div>
                  <h3 className="bookmark-title">
                    {exam.title || 'Untitled Exam'}
                  </h3>
                  <div className="bookmark-meta">
                    <div className="bookmark-meta-item">
                      <Clock className="w-4 h-4" />
                      {exam.duration || 0} mins
                    </div>
                    <div className="bookmark-meta-item">
                      <Award className="w-4 h-4" />
                      {exam.totalMarks || 0} marks
                    </div>
                  </div>
                </div>

                <div className="bookmark-body">
                  <p className="bookmark-description">
                    {exam.description || 'No description available for this exam.'}
                  </p>

                  <div className="bookmark-details">
                    <div className="detail-item">
                      <span className="detail-label">Subject</span>
                      <span className="detail-value">
                        {exam.subject?.name || 'N/A'}
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Questions</span>
                      <span className="detail-value">
                        {exam.questions?.length || 0}
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Fee</span>
                      <span className="detail-value">
                        ₹{exam.fee || 0}
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Status</span>
                      <span className="detail-value">
                        <Badge className={exam.isPublished ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}>
                          {exam.isPublished ? 'Published' : 'Draft'}
                        </Badge>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bookmark-footer">
                  <div className="bookmark-date">
                    <Calendar className="w-3 h-3" />
                    Saved {bookmark.createdAt 
                      ? new Date(bookmark.createdAt).toLocaleDateString() 
                      : 'Recently'}
                  </div>
                  <Button size="sm" variant="outline">
                    View Details
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
