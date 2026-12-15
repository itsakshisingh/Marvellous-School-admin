import { useState, useEffect } from 'react';
import { Clock, CheckCircle, XCircle, Eye, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import profileEditAPI from '@/api/profileEditRequests.api';
import './ProfileEditRequests.css';

export default function ProfileEditRequests() {
  const [requests, setRequests] = useState([]);
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [stats, setStats] = useState({
    pending: 0,
    totalApproved: 0,
    approvedToday: 0,
    totalRejected: 0,
    rejectedToday: 0,
    total: 0
  });

  useEffect(() => {
    fetchProfileEditRequests();
  }, []);

  useEffect(() => {
    filterRequests();
  }, [statusFilter, requests]);

  const fetchProfileEditRequests = async () => {
    try {
      setLoading(true);
      const data = await profileEditAPI.getAllProfileEditRequests();
      setRequests(data);
      calculateStats(data);
    } catch (error) {
      console.error('Error fetching profile edit requests:', error);
      alert('Failed to load profile edit requests');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data) => {
    const today = new Date().toDateString();

    const pending = data.filter(r => r.status === 'pending').length;
    const totalApproved = data.filter(r => r.status === 'approved').length;
    const approvedToday = data.filter(r =>
      r.status === 'approved' &&
      r.reviewedAt &&
      new Date(r.reviewedAt).toDateString() === today
    ).length;
    const totalRejected = data.filter(r => r.status === 'rejected').length;
    const rejectedToday = data.filter(r =>
      r.status === 'rejected' &&
      r.reviewedAt &&
      new Date(r.reviewedAt).toDateString() === today
    ).length;
    const total = data.length;

    setStats({ pending, totalApproved, approvedToday, totalRejected, rejectedToday, total });
  };

  const filterRequests = () => {
    if (statusFilter === 'all') {
      setFilteredRequests(requests);
    } else {
      setFilteredRequests(requests.filter(r => r.status === statusFilter));
    }
  };

  const handleApprove = async (requestId) => {
    const durationInput = prompt('Enter duration in hours for profile editing (default: 48):', '48');

    if (durationInput === null) {
      // User cancelled
      return;
    }

    const durationInHours = parseInt(durationInput) || 48;

    if (durationInHours < 1 || durationInHours > 168) {
      alert('Duration must be between 1 and 168 hours (1 week)');
      return;
    }

    if (!confirm(`Approve this profile edit request?\nThe student will have ${durationInHours} hours to edit their profile.`)) {
      return;
    }

    try {
      await profileEditAPI.approveProfileEditRequest(requestId, durationInHours);
      alert(`Profile edit request approved! Student has ${durationInHours} hours to edit.`);
      fetchProfileEditRequests();
    } catch (error) {
      console.error('Error approving request:', error);
      alert('Failed to approve request');
    }
  };

  const handleReject = async (requestId) => {
    const reason = prompt('Please provide a reason for rejection (optional):');

    try {
      await profileEditAPI.rejectProfileEditRequest(requestId, reason || '');
      alert('Profile edit request rejected');
      fetchProfileEditRequests();
    } catch (error) {
      console.error('Error rejecting request:', error);
      alert('Failed to reject request');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="profile-edit-requests-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading requests...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-edit-requests-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile Edit Requests</h1>
          <p className="page-description">Approve or reject student profile edit requests</p>
        </div>
        <Button onClick={fetchProfileEditRequests} variant="outline">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      <div className="stats-grid">
        <Card
          className={`cursor-pointer transition-all hover:shadow-md ${statusFilter === 'pending' ? 'ring-2 ring-yellow-400 bg-yellow-50/20' : ''}`}
          onClick={() => setStatusFilter('pending')}
          title="Click to filter Pending Requests"
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
            <Clock className="w-4 h-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
            <p className="text-xs text-muted-foreground">Awaiting review • Click to view</p>
          </CardContent>
        </Card>

        <Card
          className={`cursor-pointer transition-all hover:shadow-md ${statusFilter === 'approved' ? 'ring-2 ring-green-500 bg-green-50/20' : ''}`}
          onClick={() => setStatusFilter('approved')}
          title="Click to filter Approved Requests"
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Approved Requests</CardTitle>
            <CheckCircle className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.totalApproved}</div>
            <p className="text-xs text-muted-foreground">
              {stats.approvedToday > 0 ? `${stats.approvedToday} approved today` : 'Click to view approved'}
            </p>
          </CardContent>
        </Card>

        <Card
          className={`cursor-pointer transition-all hover:shadow-md ${statusFilter === 'rejected' ? 'ring-2 ring-red-500 bg-red-50/20' : ''}`}
          onClick={() => setStatusFilter('rejected')}
          title="Click to filter Rejected Requests"
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Rejected Requests</CardTitle>
            <XCircle className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.totalRejected}</div>
            <p className="text-xs text-muted-foreground">
              {stats.rejectedToday > 0 ? `${stats.rejectedToday} rejected today` : 'Click to view rejected'}
            </p>
          </CardContent>
        </Card>

        <Card
          className={`cursor-pointer transition-all hover:shadow-md ${statusFilter === 'all' ? 'ring-2 ring-blue-500 bg-blue-50/20' : ''}`}
          onClick={() => setStatusFilter('all')}
          title="Click to view All Requests"
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
            <Eye className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
            <p className="text-xs text-muted-foreground">All requests • Click to view</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Edit Requests</CardTitle>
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
                variant={statusFilter === 'pending' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('pending')}
              >
                Pending
              </Button>
              <Button
                size="sm"
                variant={statusFilter === 'approved' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('approved')}
              >
                Approved
              </Button>
              <Button
                size="sm"
                variant={statusFilter === 'rejected' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('rejected')}
              >
                Rejected
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredRequests.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No {statusFilter !== 'all' ? statusFilter : ''} requests found
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Request Date</th>
                    <th>Fields to Edit</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((request) => (
                    <tr key={request._id}>
                      <td>
                        <div className="user-info">
                          <div className="user-avatar">
                            {request.user?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U'}
                          </div>
                          <div>
                            <div className="font-medium">{request.user?.name || 'N/A'}</div>
                            <div className="text-xs text-gray-500">{request.user?.email || 'N/A'}</div>
                          </div>
                        </div>
                      </td>
                      <td>{formatDate(request.createdAt)}</td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {request.fieldsRequested && request.fieldsRequested.length > 0 ? (
                            request.fieldsRequested.map((field, i) => (
                              <Badge key={i} variant="outline" className="text-xs">
                                {field}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-gray-400">No fields specified</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="max-w-xs truncate" title={request.reason}>
                          {request.reason || 'No reason provided'}
                        </div>
                      </td>
                      <td>
                        <Badge className={
                          request.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                            request.status === 'approved' ? 'bg-green-100 text-green-700' :
                              'bg-red-100 text-red-700'
                        }>
                          {request.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td>
                        <div className="action-buttons">
                          {request.status === 'pending' ? (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-green-600"
                                onClick={() => handleApprove(request._id)}
                                title="Approve request"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-600"
                                onClick={() => handleReject(request._id)}
                                title="Reject request"
                              >
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => alert(`Request ${request.status} on ${formatDate(request.reviewedAt || request.createdAt)}`)}
                              title="View details"
                            >
                              <Eye className="w-4 h-4" />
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
    </div>
  );
}
