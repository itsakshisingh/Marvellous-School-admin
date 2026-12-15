import { useState, useEffect } from 'react';
import { Search, RefreshCw, CheckCircle, XCircle, Eye, Clock, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import * as reattemptRequestsAPI from '@/api/reattemptRequests.api';
import './ReattemptRequests.css';

export default function ReattemptRequests() {
  const [requests, setRequests] = useState([]);
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [processing, setProcessing] = useState(false);

  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  });

  useEffect(() => {
    fetchRequests();
  }, []);

  useEffect(() => {
    let filtered = [...requests];

    if (searchTerm) {
      filtered = filtered.filter(request =>
        request.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.exam?.title?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter) {
      filtered = filtered.filter(request => request.status === statusFilter);
    }

    setFilteredRequests(filtered);
  }, [requests, searchTerm, statusFilter]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const data = await reattemptRequestsAPI.getAllReattemptRequests();
      const requestsData = data.requests || data || [];

      setRequests(requestsData);
      setFilteredRequests(requestsData);

      // Calculate stats
      const pending = requestsData.filter(r => r.status === 'pending').length;
      const approved = requestsData.filter(r => r.status === 'approved').length;
      const rejected = requestsData.filter(r => r.status === 'rejected').length;
      const total = requestsData.length;

      setStats({ pending, approved, rejected, total });
    } catch (error) {
      console.error('Failed to fetch reattempt requests:', error);
      alert('Failed to load reattempt requests');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveReject = async (requestId, status) => {
    const action = status === 'approved' ? 'approve' : 'reject';
    if (!confirm(`Are you sure you want to ${action} this request?`)) {
      return;
    }

    try {
      setProcessing(true);
      await reattemptRequestsAPI.approveRejectRequest(requestId, status);
      alert(`Request ${status} successfully`);
      setShowViewModal(false);
      fetchRequests(); // Refresh the list
    } catch (error) {
      console.error(`Failed to ${action} request:`, error);
      alert(error.response?.data?.message || `Failed to ${action} request`);
    } finally {
      setProcessing(false);
    }
  };

  const handleViewDetails = (request) => {
    setSelectedRequest(request);
    setShowViewModal(true);
  };

  const getStatusBadge = (status) => {
    const variants = {
      pending: { color: 'text-yellow-600 bg-yellow-50', label: 'Pending' },
      approved: { color: 'text-green-600 bg-green-50', label: 'Approved' },
      rejected: { color: 'text-red-600 bg-red-50', label: 'Rejected' },
    };
    const config = variants[status] || variants.pending;
    return <Badge className={config.color}>{config.label}</Badge>;
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  if (loading) {
    return (
      <div className="reattempt-requests-page">
        <div className="loading-state">Loading reattempt requests...</div>
      </div>
    );
  }

  return (
    <div className="reattempt-requests-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Reattempt Requests</h1>
          <p className="page-description">Manage student exam reattempt requests</p>
        </div>
        <Button variant="outline" onClick={fetchRequests}>
          <RefreshCw size={18} />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="w-4 h-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pending}</div>
            <p className="text-xs text-muted-foreground">Awaiting review</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
            <CheckCircle className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.approved}</div>
            <p className="text-xs text-muted-foreground">Requests approved</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Rejected</CardTitle>
            <XCircle className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.rejected}</div>
            <p className="text-xs text-muted-foreground">Requests rejected</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
            <AlertCircle className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="filters-container">
            <div className="relative flex-1 min-w-[240px]">
              <Search size={18} className="text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <input
                type="text"
                placeholder="Search by student or exam name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
              />
            </div>
            <div className="filter-selects">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="filter-select"
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Reattempt Requests</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Exam</th>
                  <th>Reason</th>
                  <th>Requested On</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.length === 0 ? (
                  <tr className="empty-row">
                    <td colSpan="6">No reattempt requests found</td>
                  </tr>
                ) : (
                  filteredRequests.map(request => (
                    <tr key={request._id}>
                      <td>
                        <div className="user-info">
                          <div className="user-avatar">
                            {request.user?.name?.charAt(0).toUpperCase() || 'U'}
                          </div>
                          <div>
                            <div className="font-medium">{request.user?.name || 'Unknown'}</div>
                            <div className="text-xs text-gray-500">{request.user?.email || 'N/A'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="font-medium">{request.exam?.title || 'N/A'}</td>
                      <td>
                        <div className="max-w-xs truncate" title={request.reason}>
                          {request.reason || 'No reason provided'}
                        </div>
                      </td>
                      <td className="text-sm">{formatDate(request.createdAt)}</td>
                      <td>{getStatusBadge(request.status)}</td>
                      <td>
                        <div className="action-buttons">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleViewDetails(request)}
                          >
                            <Eye size={16} />
                          </Button>
                          {request.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-green-600 hover:text-green-700"
                                onClick={() => handleApproveReject(request._id, 'approved')}
                                disabled={processing}
                              >
                                <CheckCircle size={16} />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-red-600 hover:text-red-700"
                                onClick={() => handleApproveReject(request._id, 'rejected')}
                                disabled={processing}
                              >
                                <XCircle size={16} />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* View Modal */}
      {showViewModal && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reattempt Request Details</h2>
              <button onClick={() => setShowViewModal(false)} className="modal-close">×</button>
            </div>
            <div className="modal-body">
              <div className="space-y-4">
                {/* Student Info */}
                <div className="bg-purple-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">Student Information</h3>
                  <div className="space-y-2">
                    <div className="info-row">
                      <span className="info-label">Name</span>
                      <span className="info-value">{selectedRequest.user?.name || 'N/A'}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Email</span>
                      <span className="info-value">{selectedRequest.user?.email || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                {/* Exam Info */}
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">Exam Information</h3>
                  <div className="space-y-2">
                    <div className="info-row">
                      <span className="info-label">Exam Title</span>
                      <span className="info-value">{selectedRequest.exam?.title || 'N/A'}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Exam ID</span>
                      <span className="info-value font-mono text-xs">{selectedRequest.exam?._id || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                {/* Request Info */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">Request Details</h3>
                  <div className="space-y-2">
                    <div className="info-row">
                      <span className="info-label">Status</span>
                      <span className="info-value">{getStatusBadge(selectedRequest.status)}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Requested On</span>
                      <span className="info-value">{formatDate(selectedRequest.createdAt)}</span>
                    </div>
                    {selectedRequest.processedAt && (
                      <div className="info-row">
                        <span className="info-label">Processed On</span>
                        <span className="info-value">{formatDate(selectedRequest.processedAt)}</span>
                      </div>
                    )}
                    {selectedRequest.processedBy && (
                      <div className="info-row">
                        <span className="info-label">Processed By</span>
                        <span className="info-value">{selectedRequest.processedBy?.name || 'N/A'}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Reason */}
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">Reason for Reattempt</h3>
                  <p className="text-sm text-gray-700">
                    {selectedRequest.reason || 'No reason provided'}
                  </p>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              {selectedRequest.status === 'pending' && (
                <>
                  <Button
                    variant="outline"
                    className="text-red-600 border-red-300 hover:bg-red-50"
                    onClick={() => handleApproveReject(selectedRequest._id, 'rejected')}
                    disabled={processing}
                  >
                    <XCircle size={16} className="mr-2" />
                    Reject
                  </Button>
                  <Button
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => handleApproveReject(selectedRequest._id, 'approved')}
                    disabled={processing}
                  >
                    <CheckCircle size={16} className="mr-2" />
                    Approve
                  </Button>
                </>
              )}
              {selectedRequest.status !== 'pending' && (
                <Button onClick={() => setShowViewModal(false)}>Close</Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
