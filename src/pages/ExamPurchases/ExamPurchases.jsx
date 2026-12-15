import { useState, useEffect } from 'react';
import { ShoppingCart, DollarSign, Users, Calendar, Search, RefreshCw, Eye, Download, Filter, Receipt, X, CheckCircle, AlertCircle, Copy, Check } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { examPurchaseAPI } from '@/api/examPurchase.api';
import './ExamPurchases.css';

export default function ExamPurchases() {
  const [purchases, setPurchases] = useState([]);
  const [filteredPurchases, setFilteredPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // all, completed, pending, failed
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [stats, setStats] = useState({
    totalPurchases: 0,
    totalRevenue: 0,
    activeStudents: 0,
    avgPurchaseValue: 0
  });

  useEffect(() => {
    fetchPurchases();
  }, []);

  useEffect(() => {
    filterPurchases();
  }, [purchases, searchQuery, filterStatus]);

  const fetchPurchases = async () => {
    try {
      setLoading(true);
      console.log('Fetching exam purchases...');
      const data = await examPurchaseAPI.getAllPurchases();
      console.log('Purchases data:', data);

      setPurchases(data);
      calculateStats(data);
    } catch (error) {
      console.error('Error fetching purchases:', error);
      // Don't show alert, just log error
      setPurchases([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (purchasesData) => {
    if (!purchasesData || purchasesData.length === 0) {
      setStats({
        totalPurchases: 0,
        totalRevenue: 0,
        activeStudents: 0,
        avgPurchaseValue: 0
      });
      return;
    }

    const totalPurchases = purchasesData.length;
    const totalRevenue = purchasesData.reduce((sum, p) => sum + (p.amount || 0), 0);
    const uniqueStudents = new Set(purchasesData.map(p => p.student?._id || p.studentId)).size;
    const avgPurchaseValue = totalPurchases > 0 ? (totalRevenue / totalPurchases).toFixed(2) : 0;

    setStats({
      totalPurchases,
      totalRevenue,
      activeStudents: uniqueStudents,
      avgPurchaseValue
    });
  };

  const filterPurchases = () => {
    let filtered = [...purchases];

    // Filter by search query
    if (searchQuery.trim()) {
      filtered = filtered.filter(purchase =>
        purchase.student?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        purchase.exam?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        purchase.paymentId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        purchase.orderId?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by status
    if (filterStatus !== 'all') {
      filtered = filtered.filter(purchase => purchase.paymentStatus === filterStatus);
    }

    setFilteredPurchases(filtered);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount || 0);
  };

  const getStatusBadge = (transaction) => {
    const status = transaction.paymentStatus?.toLowerCase() || 'pending';
    const isPaid = transaction.isPaid;

    const statusConfig = {
      success: { class: 'bg-green-100 text-green-700', text: 'Success' },
      completed: { class: 'bg-green-100 text-green-700', text: 'Completed' },
      pending: { class: 'bg-yellow-100 text-yellow-700', text: 'Pending' },
      failed: { class: 'bg-red-100 text-red-700', text: 'Failed' },
      cancelled: { class: 'bg-gray-100 text-gray-700', text: 'Cancelled' }
    };

    // If amount is 0, show as Free
    if (transaction.amount === 0) {
      return (
        <Badge className="text-blue-700 bg-blue-100">
          Free
        </Badge>
      );
    }

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <Badge className={config.class}>
        {config.text}
      </Badge>
    );
  };

  //   const handleDownloadReceipt = (purchase) => {
  //     const studentName = purchase.student?.name || 'Unknown';
  //     const studentEmail = purchase.student?.email || 'N/A';
  //     const examTitle = purchase.exam?.title || 'Unknown';
  //     const examFee = formatCurrency(purchase.exam?.fee || 0);
  //     const amountPaid = purchase.amount === 0 ? 'FREE' : formatCurrency(purchase.amount);
  //     const receiptDate = formatDate(purchase.createdAt);

  //     // Generate professional receipt
  //     const receiptText = `
  // ╔════════════════════════════════════════════════════════════════╗
  // ║                    EXAM PURCHASE RECEIPT                       ║
  // ╚════════════════════════════════════════════════════════════════╝

  //   Receipt ID: ${purchase._id}
  //   Date: ${receiptDate}

  // ┌────────────────────────────────────────────────────────────────┐
  // │ STUDENT INFORMATION                                            │
  // └────────────────────────────────────────────────────────────────┘

  //   Name:          ${studentName}
  //   Email:         ${studentEmail}

  // ┌────────────────────────────────────────────────────────────────┐
  // │ EXAM DETAILS                                                   │
  // └────────────────────────────────────────────────────────────────┘

  //   Exam Name:     ${examTitle}
  //   Exam Fee:      ${examFee}

  // ┌────────────────────────────────────────────────────────────────┐
  // │ PAYMENT INFORMATION                                            │
  // └────────────────────────────────────────────────────────────────┘

  //   Amount Paid:   ${amountPaid}
  //   Payment ID:    ${purchase.paymentId || 'N/A'}
  //   Order ID:      ${purchase.orderId || 'N/A'}
  //   Status:        ${purchase.paymentStatus?.toUpperCase() || 'N/A'}
  //   Payment Made:  ${purchase.isPaid ? 'Yes ✓' : 'No ✗'}

  // ────────────────────────────────────────────────────────────────────

  //   Thank you for your purchase!

  //   For any queries, please contact support.

  // ════════════════════════════════════════════════════════════════════
  // `;

  //     // Create blob and download
  //     const blob = new Blob([receiptText], { type: 'text/plain;charset=utf-8' });
  //     const url = window.URL.createObjectURL(blob);
  //     const a = document.createElement('a');
  //     a.href = url;
  //     a.download = `Receipt_${studentName.replace(/\s+/g, '_')}_${purchase._id.slice(-8)}.txt`;
  //     document.body.appendChild(a);
  //     a.click();
  //     document.body.removeChild(a);
  //     window.URL.revokeObjectURL(url);
  //   };


  const handleDownloadReceipt = (purchase) => {
    // Debug: Log the purchase object to see what data we have
    console.log('Purchase object:', purchase);
    console.log('Student data:', purchase.student);
    console.log('Student name:', purchase.student?.name);
    console.log('Student email:', purchase.student?.email);

    const studentName = purchase.student?.name || 'Unknown';
    const studentEmail = purchase.student?.email || 'N/A';
    const examTitle = purchase.exam?.title || 'Unknown';
    const examFee = formatCurrency(purchase.exam?.fee || 0);
    const amountPaid =
      purchase.amount === 0 ? 'FREE' : formatCurrency(purchase.amount);
    const receiptDate = formatDate(purchase.createdAt);

    const receiptText = `
============================================================
                  VEER BAHADUR SINGH
             PURVANCHAL UNIVERSITY, JAUNPUR
============================================================
                       EXAM PAYMENT SLIP
============================================================

Address          : University Campus, Jaunpur (UP)
Phone            : +91-XXXXXXXXXX
Website          : www.vbspu.ac.in
Email            : support@vbspu.ac.in

------------------------------------------------------------
                  STUDENT INFORMATION
------------------------------------------------------------
Name             : ${studentName}
Email            : ${studentEmail}
Receipt ID       : ${purchase._id}
Payment Date     : ${receiptDate}

------------------------------------------------------------
                  EXAM PAYMENT DETAILS
------------------------------------------------------------
Exam Name        : ${examTitle}
Exam Fee         : ${examFee}
Payment Mode     : Online
Payment Status   : ${purchase.paymentStatus?.toUpperCase() || 'N/A'}

------------------------------------------------------------
                  CALCULATION SUMMARY
------------------------------------------------------------
Exam Fee         : ${examFee}
Discount         : ₹0.00
Tax / GST        : ₹0.00
------------------------------------------------------------
TOTAL PAID       : ${amountPaid}

------------------------------------------------------------
Declaration:
This is a system-generated payment slip.
No signature is required.
------------------------------------------------------------

Prepared By      : Exam System
Received By      : Student

============================================================
`;

    const blob = new Blob([receiptText], {
      type: 'text/plain;charset=utf-8',
    });

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Exam_Payment_Slip_${studentName.replace(/\s+/g, '_')}_${purchase._id.slice(-8)}.txt`;

    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };



  if (loading) {
    return (
      <div className="exam-purchases-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading exam purchases...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="exam-purchases-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Purchase Management</h1>
          <p className="page-description">View and manage student exam purchases and transactions</p>
        </div>
        <div className="page-actions">
          {/* <Button onClick={fetchPurchases} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button> */}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="purchase-stats-grid">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Purchases</CardTitle>
            <ShoppingCart className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalPurchases}</div>
            <p className="text-xs text-muted-foreground">Total exam purchases</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalRevenue)}</div>
            <p className="text-xs text-muted-foreground">Total earnings</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Students</CardTitle>
            <Users className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeStudents}</div>
            <p className="text-xs text-muted-foreground">Students who purchased</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg Purchase</CardTitle>
            <DollarSign className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.avgPurchaseValue)}</div>
            <p className="text-xs text-muted-foreground">Average purchase value</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Purchase History ({filteredPurchases.length})</CardTitle>
            <div className="flex items-center gap-2">
              {/* Status Filter */}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 text-sm border rounded-md"
              >
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="success">Success</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>

              {/* Search */}
              <div className="relative">
                <Search className="absolute w-4 h-4 text-gray-400 transform -translate-y-1/2 left-3 top-1/2" />
                <Input
                  placeholder="Search student, exam, or transaction..."
                  className="pl-10 w-80"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredPurchases.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-gray-400" />
              <p>No purchases found</p>
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSearchQuery('')}
                  className="mt-2"
                >
                  Clear search
                </Button>
              )}
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>EXAM</th>
                    <th>AMOUNT</th>
                    <th>PURCHASE DATE</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPurchases.map((purchase) => (
                    <tr key={purchase._id}>
                      <td>
                        <div className="user-info">
                          <div className="user-avatar">
                            {purchase.student?.name?.charAt(0)?.toUpperCase() || 'U'}
                          </div>
                          <div>
                            <div className="font-medium">{purchase.student?.name || 'Unknown Student'}</div>
                            <div className="text-xs text-gray-500">{purchase.student?.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>
                          <div className="text-sm font-medium">{purchase.exam?.title || 'Unknown Exam'}</div>
                          <div className="text-xs text-gray-500">
                            Fee: {formatCurrency(purchase.exam?.fee || 0)}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="text-lg font-semibold">
                          {purchase.amount === 0 ? (
                            <span className="text-blue-600">FREE</span>
                          ) : (
                            formatCurrency(purchase.amount)
                          )}
                        </div>
                      </td>

                      <td>
                        <div className="flex items-center gap-1 text-sm">
                          <Calendar className="w-3 h-3 text-gray-400" />
                          {formatDate(purchase.createdAt)}
                        </div>
                      </td>
                      <td>
                        {getStatusBadge(purchase)}
                      </td>
                      <td>
                        <div className="action-buttons">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedPurchase(purchase);
                              setShowDetailsModal(true);
                            }}
                            title="View purchase details"
                            className="text-purple-600 hover:text-purple-800 hover:bg-purple-50"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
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

      {/* ─────────────────────────────────────────────────────────────
          PURCHASE DETAILS INVOICE MODAL (Client Spec Point 9)
         ───────────────────────────────────────────────────────────── */}
      {showDetailsModal && selectedPurchase && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowDetailsModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-800 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center border border-white/20">
                  <Receipt className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-tight">Purchase Details</h3>
                  <p className="text-xs text-purple-200 font-mono mt-0.5">
                    Order ID: {selectedPurchase.orderId || selectedPurchase._id?.slice(-8) || 'N/A'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDetailsModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Payment Summary Banner */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-slate-500 block">Total Amount Paid</span>
                  <span className="text-2xl font-bold text-slate-900 block mt-0.5">
                    {formatCurrency(selectedPurchase.amount || 0)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-medium text-slate-500 block">Payment Status</span>
                  <div className="mt-1">
                    {getStatusBadge(selectedPurchase)}
                  </div>
                </div>
              </div>

              {/* Student Details Card */}
              <div className="p-3.5 rounded-xl border border-slate-200/70 space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-purple-600" /> Student Information
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500 block">Student Name</span>
                    <strong className="text-slate-800">{selectedPurchase.student?.name || 'N/A'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Email Address</span>
                    <strong className="text-slate-800 font-mono truncate block" title={selectedPurchase.student?.email}>
                      {selectedPurchase.student?.email || 'N/A'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Phone</span>
                    <strong className="text-slate-800">{selectedPurchase.student?.phone || 'N/A'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Roll No / ID</span>
                    <strong className="text-slate-800 font-mono">
                      {selectedPurchase.student?.rollNumber || selectedPurchase.student?._id?.slice(-6) || 'N/A'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Exam Details Card */}
              <div className="p-3.5 rounded-xl border border-slate-200/70 space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ShoppingCart className="w-3.5 h-3.5 text-indigo-600" /> Exam Information
                </span>
                <div className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Exam Title:</span>
                    <strong className="text-slate-900 text-sm">{selectedPurchase.exam?.title || 'Unknown Exam'}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Standard Exam Fee:</span>
                    <span className="text-slate-700 font-semibold">{formatCurrency(selectedPurchase.exam?.fee || 0)}</span>
                  </div>
                </div>
              </div>

              {/* Transaction & Gateway IDs */}
              <div className="p-3.5 rounded-xl border border-slate-200/70 space-y-2.5">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600" /> Transaction & Payment IDs
                </span>
                <div className="space-y-2 text-xs">
                  {/* Payment ID */}
                  <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                    <div>
                      <span className="text-[11px] text-slate-500 block">Payment ID</span>
                      <code className="text-slate-800 font-bold">{selectedPurchase.paymentId || 'N/A'}</code>
                    </div>
                    {selectedPurchase.paymentId && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(selectedPurchase.paymentId);
                          setCopiedKey('paymentId');
                          setTimeout(() => setCopiedKey(null), 2000);
                        }}
                        className="p-1 text-slate-400 hover:text-purple-600 rounded"
                        title="Copy Payment ID"
                      >
                        {copiedKey === 'paymentId' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>

                  {/* Order ID */}
                  <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                    <div>
                      <span className="text-[11px] text-slate-500 block">Order ID</span>
                      <code className="text-slate-800 font-bold">{selectedPurchase.orderId || 'N/A'}</code>
                    </div>
                    {selectedPurchase.orderId && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(selectedPurchase.orderId);
                          setCopiedKey('orderId');
                          setTimeout(() => setCopiedKey(null), 2000);
                        }}
                        className="p-1 text-slate-400 hover:text-purple-600 rounded"
                        title="Copy Order ID"
                      >
                        {copiedKey === 'orderId' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>

                  {/* Date & Time */}
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-500">Transaction Date & Time:</span>
                    <span className="text-slate-700 font-semibold">{formatDate(selectedPurchase.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowDetailsModal(false)}
                className="text-xs font-semibold"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}