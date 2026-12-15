import React, { useState, useEffect } from 'react';
import {
  HelpCircle,
  MessageSquare,
  Search,
  CheckCircle,
  Clock,
  Send,
  User,
  Trash2,
  Check,
  RefreshCw
} from 'lucide-react';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { queryAPI } from '@/api/query.api';
import './StudentQueries.css';

export default function StudentQueries() {
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'pending', 'replied'
  const [replyText, setReplyText] = useState({});
  const [submittingReply, setSubmittingReply] = useState({});

  useEffect(() => {
    fetchQueries();
  }, []);

  const fetchQueries = async () => {
    try {
      setLoading(true);
      const res = await queryAPI.getAdminQueries();
      const raw = Array.isArray(res) ? res : (res?.data || res?.queries || []);
      setQueries(Array.isArray(raw) ? raw : []);
    } catch (err) {
      console.error('Error fetching queries:', err);
      setQueries([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSendReply = async (queryId) => {
    const text = replyText[queryId]?.trim();
    if (!text) {
      alert('Please enter a reply message.');
      return;
    }

    try {
      setSubmittingReply(prev => ({ ...prev, [queryId]: true }));
      await queryAPI.replyToQuery(queryId, text);
      alert('Reply sent successfully!');
      setReplyText(prev => ({ ...prev, [queryId]: '' }));
      fetchQueries();
    } catch (err) {
      console.error('Error sending reply:', err);
      alert('Failed to send reply: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingReply(prev => ({ ...prev, [queryId]: false }));
    }
  };

  const handleMarkRead = async (queryId) => {
    try {
      await queryAPI.markAsRead(queryId);
      setQueries(prev => prev.map(q => q._id === queryId ? { ...q, isRead: true } : q));
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  const handleDelete = async (queryId) => {
    if (!window.confirm('Are you sure you want to delete this query?')) return;
    try {
      await queryAPI.deleteQuery(queryId);
      setQueries(prev => prev.filter(q => q._id !== queryId));
    } catch (err) {
      console.error('Error deleting query:', err);
      alert('Failed to delete query');
    }
  };

  // Stats
  const total = queries.length;
  const pending = queries.filter(q => !q.replies || q.replies.length === 0).length;
  const replied = queries.filter(q => q.replies && q.replies.length > 0).length;

  // Filtered queries
  const filteredQueries = queries.filter(q => {
    const hasReplies = q.replies && q.replies.length > 0;
    if (statusFilter === 'pending' && hasReplies) return false;
    if (statusFilter === 'replied' && !hasReplies) return false;

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const studentName = q.student?.name || q.sender?.name || '';
      const email = q.student?.email || q.sender?.email || '';
      const subject = q.subject || q.title || '';
      const message = q.message || q.content || '';
      return (
        studentName.toLowerCase().includes(term) ||
        email.toLowerCase().includes(term) ||
        subject.toLowerCase().includes(term) ||
        message.toLowerCase().includes(term)
      );
    }
    return true;
  });

  return (
    <div className="student-queries-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="w-7 h-7 text-purple-600" />
            Student Queries & Support Desk
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review and respond to questions and support queries raised by students
          </p>
        </div>
        <Button
          onClick={fetchQueries}
          variant="outline"
          className="flex items-center gap-2 border-slate-300 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Queries
        </Button>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Card
          className={`cursor-pointer transition-all hover:shadow-md ${statusFilter === 'all' ? 'ring-2 ring-purple-500 bg-purple-50/20' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Total Queries</CardTitle>
            <MessageSquare className="w-4 h-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{total}</div>
            <p className="text-xs text-slate-400 mt-0.5">All student inquiries</p>
          </CardContent>
        </Card>

        <Card
          className={`cursor-pointer transition-all hover:shadow-md ${statusFilter === 'pending' ? 'ring-2 ring-amber-500 bg-amber-50/20' : ''}`}
          onClick={() => setStatusFilter('pending')}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-amber-700">Awaiting Reply</CardTitle>
            <Clock className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{pending}</div>
            <p className="text-xs text-amber-600/70 mt-0.5">Need teacher / admin response</p>
          </CardContent>
        </Card>

        <Card
          className={`cursor-pointer transition-all hover:shadow-md ${statusFilter === 'replied' ? 'ring-2 ring-emerald-500 bg-emerald-50/20' : ''}`}
          onClick={() => setStatusFilter('replied')}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-emerald-700">Answered</CardTitle>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{replied}</div>
            <p className="text-xs text-emerald-600/70 mt-0.5">Resolved with replies</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <Card className="mb-6">
        <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative flex-1 w-full sm:max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <Input
              placeholder="Search by student name, email, subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-10 text-sm bg-white"
            />
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              size="sm"
              variant={statusFilter === 'all' ? 'default' : 'outline'}
              onClick={() => setStatusFilter('all')}
              className={statusFilter === 'all' ? 'bg-purple-600 text-white' : ''}
            >
              All ({total})
            </Button>
            <Button
              size="sm"
              variant={statusFilter === 'pending' ? 'default' : 'outline'}
              onClick={() => setStatusFilter('pending')}
              className={statusFilter === 'pending' ? 'bg-amber-600 text-white' : ''}
            >
              Pending ({pending})
            </Button>
            <Button
              size="sm"
              variant={statusFilter === 'replied' ? 'default' : 'outline'}
              onClick={() => setStatusFilter('replied')}
              className={statusFilter === 'replied' ? 'bg-emerald-600 text-white' : ''}
            >
              Replied ({replied})
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Queries List */}
      {loading ? (
        <div className="text-center py-16 text-slate-400">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-purple-600 mb-2" />
          <p className="text-sm">Loading student queries...</p>
        </div>
      ) : filteredQueries.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <HelpCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-700">No Queries Found</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              {searchTerm || statusFilter !== 'all'
                ? 'No student queries match your current search or filter criteria.'
                : 'There are currently no queries submitted by students.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredQueries.map((query) => {
            const hasReplies = query.replies && query.replies.length > 0;
            const studentName = query.student?.name || query.sender?.name || 'Student';
            const studentEmail = query.student?.email || query.sender?.email || '';
            const initials = studentName.slice(0, 2).toUpperCase();

            return (
              <Card key={query._id} className="query-card overflow-hidden border-slate-200">
                {/* Query Top Strip */}
                <div className="bg-slate-50/80 px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-purple-100 text-purple-700 font-bold text-xs flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-sm text-slate-900">{studentName}</strong>
                        <Badge variant="outline" className="text-[10px] bg-white text-purple-700 border-purple-200">
                          STUDENT
                        </Badge>
                      </div>
                      {studentEmail && (
                        <span className="text-xs text-slate-500 font-mono">{studentEmail}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {hasReplies ? (
                      <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-xs flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Replied ({query.replies.length})
                      </Badge>
                    ) : (
                      <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-xs flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Awaiting Response
                      </Badge>
                    )}
                    <span className="text-xs text-slate-400">
                      {query.createdAt ? new Date(query.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                </div>

                {/* Query Body */}
                <CardContent className="p-5 space-y-4">
                  {/* Subject & Query Content */}
                  <div>
                    {query.subject && (
                      <h4 className="text-base font-bold text-slate-900 mb-1">
                        {query.subject}
                      </h4>
                    )}
                    <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      {query.message || query.content || 'No message content'}
                    </p>
                  </div>

                  {/* Previous Replies Thread */}
                  {hasReplies && (
                    <div className="pl-4 border-l-2 border-purple-200 space-y-3 mt-3">
                      <span className="text-xs font-bold text-purple-900 uppercase tracking-wider block">
                        Responses ({query.replies.length})
                      </span>
                      {query.replies.map((reply, idx) => (
                        <div key={idx} className="bg-purple-50/50 p-3 rounded-lg border border-purple-100 text-xs space-y-1">
                          <div className="flex items-center justify-between text-slate-500">
                            <span className="font-semibold text-purple-800">
                              {reply.responder?.name || reply.sender?.name || 'Admin / Teacher'}
                            </span>
                            <span>
                              {reply.createdAt ? new Date(reply.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                            </span>
                          </div>
                          <p className="text-slate-800 leading-normal">{reply.message || reply.content}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline Reply Form */}
                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex gap-2">
                      <Input
                        placeholder={`Reply to ${studentName}...`}
                        value={replyText[query._id] || ''}
                        onChange={(e) => setReplyText(prev => ({ ...prev, [query._id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendReply(query._id);
                          }
                        }}
                        className="text-xs h-9 bg-white"
                      />
                      <Button
                        size="sm"
                        onClick={() => handleSendReply(query._id)}
                        disabled={submittingReply[query._id]}
                        className="bg-purple-600 hover:bg-purple-700 text-white shrink-0 text-xs h-9 px-4 flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {submittingReply[query._id] ? 'Sending...' : 'Reply'}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

