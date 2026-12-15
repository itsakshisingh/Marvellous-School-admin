import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  Download,
  RotateCcw,
  Eye,
  X,
  Shield,
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Laptop,
  Smartphone,
  Globe,
  Filter,
  Trash2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  UserCheck,
  UserX,
  FileText,
  KeyRound,
  RefreshCw,
  Lock,
  Layers,
  Sparkles
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { activityLogsAPI } from '@/api/activityLogs.api';
import { getPhotoUrl } from '@/lib/utils';
import './UserActivityLogs.css';

// Helper to derive initials safely
const getInitials = (name) => {
  if (!name || typeof name !== 'string') return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  return parts.map((n) => (n && n[0] ? n[0].toUpperCase() : '')).slice(0, 3).join('') || 'U';
};

// Resilient User Avatar with automatic fallback to colorful initials on image 404
function UserAvatar({ user, initials, size = "w-7 h-7" }) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [user?.photo]);

  const displayInitials = initials || getInitials(user?.name || user?.username);
  const photoUrl = user?.photo && !hasError ? getPhotoUrl(user.photo) : null;

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={user?.name || ''}
        onError={() => setHasError(true)}
        className={`${size} rounded-full object-cover border border-slate-200 shrink-0`}
      />
    );
  }

  return (
    <div className={`${size} rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 text-white font-bold text-[10px] flex items-center justify-center shadow-xs shrink-0`}>
      {displayInitials}
    </div>
  );
}

export default function UserActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalEvents: 0,
    todayEvents: 0,
    failedEvents: 0,
    adminActions: 0,
    activeUsersCount: 0
  });

  // Filters state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [dateRange, setDateRange] = useState('all');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 15;

  // Selected Log for Inspector Modal
  const [selectedLog, setSelectedLog] = useState(null);
  const [copiedPayload, setCopiedPayload] = useState(false);

  // Auto-refresh state
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Purge modal state (Super Admin)
  const [showPurgeModal, setShowPurgeModal] = useState(false);
  const [purgeDays, setPurgeDays] = useState('30');
  const [purging, setPurging] = useState(false);

  const currentLoggedInRole = useMemo(() => {
    try {
      const uStr = localStorage.getItem('user');
      if (uStr) return (JSON.parse(uStr).role || '').toLowerCase();
    } catch (_) {}
    return '';
  }, []);

  const isSuperAdmin = currentLoggedInRole === 'super_admin';

  // Smart Category Resolver
  const resolveCategory = useCallback((log) => {
    if (log?.category && log.category !== 'General') return log.category;
    const action = String(log?.action || '').toLowerCase();
    if (action.includes('login') || action.includes('logout') || action.includes('session') || action.includes('auth') || action.includes('signed')) {
      return 'Authentication';
    }
    if (action.includes('exam') || action.includes('test') || action.includes('attempt') || action.includes('score') || action.includes('result') || action.includes('answer')) {
      return 'Academic & Exams';
    }
    if (action.includes('user') || action.includes('student') || action.includes('parent') || action.includes('teacher') || action.includes('manager') || action.includes('profile')) {
      return 'User Management';
    }
    if (action.includes('wallet') || action.includes('purchase') || action.includes('invoice') || action.includes('payment') || action.includes('credit') || action.includes('debit')) {
      return 'Finance & Invoices';
    }
    if (action.includes('reset') || action.includes('password') || action.includes('failed') || action.includes('purge') || action.includes('block') || action.includes('security')) {
      return 'Security & System';
    }
    return 'Authentication';
  }, []);

  // Fetch Activity Logs
  const fetchLogs = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      setRefreshing(true);
      const res = await activityLogsAPI.getActivityLogs({
        search: searchTerm,
        role: selectedRole,
        category: selectedCategory,
        status: selectedStatus,
        dateRange: dateRange,
        page: currentPage,
        limit: pageSize
      });

      if (res && res.success) {
        setLogs(res.data || []);
        if (res.pagination) {
          setTotalPages(res.pagination.totalPages || 1);
          setTotalCount(res.pagination.total || 0);
        }
        if (res.stats) {
          setStats(res.stats);
        }
      }
    } catch (err) {
      console.error('Failed to load activity logs:', err);
    } finally {
      if (!isSilent) setLoading(false);
      setRefreshing(false);
    }
  }, [searchTerm, selectedRole, selectedCategory, selectedStatus, dateRange, currentPage]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Live Auto-Refresh (Every 20 seconds when toggle is on)
  useEffect(() => {
    if (!isLiveActive) return;
    const interval = setInterval(() => {
      fetchLogs(true);
    }, 20000);
    return () => clearInterval(interval);
  }, [isLiveActive, fetchLogs]);

  // Export to Excel / CSV
  const handleExportCSV = () => {
    if (logs.length === 0) {
      alert('No activity logs available to export.');
      return;
    }

    const headers = [
      'Timestamp',
      'User Name',
      'Email',
      'Role',
      'Action Performed',
      'Category',
      'IP Address',
      'Location',
      'Device & OS',
      'Status'
    ];

    const rows = logs.map((log) => [
      `"${new Date(log.createdAt).toLocaleString('en-GB')}"`,
      `"${log.user?.name || 'System'}"`,
      `"${log.user?.email || 'N/A'}"`,
      `"${log.user?.role || 'N/A'}"`,
      `"${log.action || ''}"`,
      `"${resolveCategory(log)}"`,
      `"${log.ip || 'Unknown'}"`,
      `"${log.location || 'Unknown'}"`,
      `"${log.device || 'Unknown'}"`,
      `"${log.status || 'Success'}"`
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Audit_Activity_Logs_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Purge Old Logs (Super Admin)
  const handlePurgeLogs = async () => {
    try {
      setPurging(true);
      const res = await activityLogsAPI.clearActivityLogs(parseInt(purgeDays));
      alert(res.message || 'Old activity logs purged successfully.');
      setShowPurgeModal(false);
      fetchLogs();
    } catch (err) {
      alert('Failed to purge logs: ' + (err.response?.data?.message || err.message));
    } finally {
      setPurging(false);
    }
  };

  // Helpers
  const getRelativeTime = (dateStr) => {
    try {
      const now = new Date();
      const past = new Date(dateStr);
      const diffMs = now - past;
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHour = Math.floor(diffMin / 60);
      const diffDays = Math.floor(diffHour / 24);

      if (diffSec < 60) return 'Just now';
      if (diffMin < 60) return `${diffMin}m ago`;
      if (diffHour < 24) return `${diffHour}h ago`;
      if (diffDays === 1) return 'Yesterday';
      return `${diffDays}d ago`;
    } catch (_) {
      return '';
    }
  };

  const getStatusBadge = (status) => {
    const s = String(status || 'Success').toLowerCase();
    if (s === 'failed') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
          <XCircle className="w-3 h-3 text-rose-600 shrink-0" />
          Failed
        </span>
      );
    }
    if (s === 'warning') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
          Warning
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
        Success
      </span>
    );
  };

  const getRoleBadge = (role) => {
    const r = String(role || '').toLowerCase();
    switch (r) {
      case 'super_admin':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'admin':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'teacher':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'student':
        return 'bg-sky-100 text-sky-800 border-sky-200';
      case 'parent':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'manager':
        return 'bg-cyan-100 text-cyan-800 border-cyan-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const renderCategoryBadge = (category) => {
    switch (category) {
      case 'Authentication':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
            <KeyRound className="w-3 h-3 text-blue-600 shrink-0" />
            Authentication
          </span>
        );
      case 'Academic & Exams':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 whitespace-nowrap">
            <FileText className="w-3 h-3 text-purple-600 shrink-0" />
            Academic & Exams
          </span>
        );
      case 'User Management':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 whitespace-nowrap">
            <UserCheck className="w-3 h-3 text-indigo-600 shrink-0" />
            User Management
          </span>
        );
      case 'Finance & Invoices':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
            <Shield className="w-3 h-3 text-emerald-600 shrink-0" />
            Finance & Invoices
          </span>
        );
      case 'Security & System':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
            <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
            Security & System
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 text-slate-700 border border-slate-200 whitespace-nowrap">
            {category || 'General'}
          </span>
        );
    }
  };

  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'U';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'U';
    return parts.map((n) => (n && n[0] ? n[0].toUpperCase() : '')).slice(0, 3).join('') || 'U';
  };

  return (
    <div className="activity-logs-page space-y-4">
      {/* ─────────────────────────────────────────────────────────────
          1. PAGE HEADER & QUICK ACTIONS (100% RESPONSIVE)
         ───────────────────────────────────────────────────────────── */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-purple-600 shrink-0" />
            User Activity Logs
            <Badge className="bg-purple-100 text-purple-700 border-purple-200 text-xs font-semibold">
              Enterprise Audit Trail
            </Badge>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Real-time monitoring of user logins, academic actions, financial events, and administrative security logs.
          </p>
        </div>

        {/* Action Toolbar (Responsive Grid on Mobile, Flex on Desktop) */}
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full md:w-auto shrink-0">
          {/* Live Stream Auto-Refresh Toggle */}
          <button
            type="button"
            onClick={() => setIsLiveActive(!isLiveActive)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all border shrink-0 ${
              isLiveActive
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-xs'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
            title="Auto-refresh activity logs in real-time"
          >
            <span className={`w-2 h-2 rounded-full ${isLiveActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
            {isLiveActive ? 'Live: ON' : 'Live: OFF'}
          </button>

          {/* Refresh Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchLogs()}
            disabled={refreshing}
            className="text-xs font-semibold border-slate-300 h-9 shrink-0 flex items-center justify-center"
            title="Reload logs"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1 text-slate-600 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {/* Export to CSV/Excel */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="text-xs font-semibold border-emerald-300 text-emerald-700 hover:bg-emerald-50 h-9 shrink-0 flex items-center justify-center"
          >
            <Download className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            Export
          </Button>

          {/* Super Admin Purge Button */}
          {isSuperAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPurgeModal(true)}
              className="text-xs font-semibold border-rose-300 text-rose-700 hover:bg-rose-50 h-9 shrink-0 flex items-center justify-center"
              title="Purge logs older than X days"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1 text-rose-600" />
              Purge
            </Button>
          )}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. INDUSTRY KPI METRICS CARDS
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Activities</div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">{stats.totalEvents.toLocaleString()}</div>
            <div className="text-[10px] text-slate-400 mt-0.5 hidden sm:block">Across all actors</div>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold shrink-0">
            <Activity className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400">Today's Events</div>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-0.5">{stats.todayEvents.toLocaleString()}</div>
            <div className="text-[10px] text-emerald-700 font-medium mt-0.5 hidden sm:block">Since midnight</div>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shrink-0">
            <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400">Active Users</div>
            <div className="text-xl sm:text-2xl font-black text-sky-600 mt-0.5">{stats.activeUsersCount.toLocaleString()}</div>
            <div className="text-[10px] text-sky-700 font-medium mt-0.5 hidden sm:block">In past 24 hours</div>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold shrink-0">
            <UserCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400">Security Events</div>
            <div className="text-xl sm:text-2xl font-black text-rose-600 mt-0.5">{stats.failedEvents.toLocaleString()}</div>
            <div className="text-[10px] text-rose-700 font-medium mt-0.5 hidden sm:block">Failed / alerts</div>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold shrink-0">
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. MULTI-FILTER CONTROLS BAR & QUICK PILLS (RESPONSIVE)
         ───────────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="p-3.5 sm:p-4 border-b border-slate-100 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 w-full lg:max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <Input
                placeholder="Search user, email, IP, action, device..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-9 h-9 text-xs bg-white rounded-lg border-slate-200 shadow-xs w-full"
              />
            </div>

            {/* Filter Dropdowns (Grid on Mobile, Flex on Desktop) */}
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full lg:w-auto">
              {/* Role Filter */}
              <select
                value={selectedRole}
                onChange={(e) => {
                  setSelectedRole(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9 px-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-purple-500 shadow-xs cursor-pointer w-full"
              >
                <option value="all">All Roles</option>
                <option value="super_admin">Super Admin</option>
                <option value="admin">Admin</option>
                <option value="teacher">Teacher</option>
                <option value="student">Student</option>
                <option value="parent">Parent</option>
                <option value="manager">Manager</option>
              </select>

              {/* Event Category Filter */}
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9 px-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-purple-500 shadow-xs cursor-pointer w-full"
              >
                <option value="all">All Categories</option>
                <option value="Authentication">🔑 Authentication</option>
                <option value="Academic & Exams">🎓 Academic & Exams</option>
                <option value="User Management">👤 User Management</option>
                <option value="Finance & Invoices">💳 Finance & Invoices</option>
                <option value="Security & System">⚠️ Security & System</option>
              </select>

              {/* Status Filter */}
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9 px-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-purple-500 shadow-xs cursor-pointer w-full"
              >
                <option value="all">All Statuses</option>
                <option value="Success">✓ Success Only</option>
                <option value="Warning">⚠️ Warning Only</option>
                <option value="Failed">✕ Failed Only</option>
              </select>

              {/* Date Range Filter */}
              <select
                value={dateRange}
                onChange={(e) => {
                  setDateRange(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9 px-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-purple-500 shadow-xs cursor-pointer w-full"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="7days">Last 7 Days</option>
                <option value="30days">Last 30 Days</option>
              </select>
            </div>
          </div>

          {/* Quick-Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto quick-pills-container pt-1 pb-0.5 text-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 shrink-0">Quick:</span>
            {[
              { key: 'all', label: 'All Events' },
              { key: 'Authentication', label: '🔑 Authentication' },
              { key: 'Academic & Exams', label: '🎓 Exams' },
              { key: 'User Management', label: '👤 User Changes' },
              { key: 'Finance & Invoices', label: '💳 Finance' },
              { key: 'Security & System', label: '⚠️ Security' }
            ].map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.key);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-md font-semibold text-[11px] transition-all whitespace-nowrap border shrink-0 ${
                  selectedCategory === cat.key
                    ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </CardHeader>

        {/* ─────────────────────────────────────────────────────────────
            4. RESPONSIVE DATA DISPLAY (TABLE ON DESKTOP, CARDS ON MOBILE)
           ───────────────────────────────────────────────────────────── */}
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-slate-400">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-purple-600 mb-2" />
              <div className="text-xs font-semibold">Loading enterprise activity logs...</div>
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <Activity className="w-12 h-12 mx-auto text-slate-300 mb-2" />
              <div className="text-sm font-bold text-slate-700">No activity logs found</div>
              <div className="text-xs text-slate-400 mt-1">Try resetting the filters or searching for another term.</div>
            </div>
          ) : (
            <>
              {/* DESKTOP & TABLET TABLE */}
              <div className="activity-table-wrapper">
                <table className="w-full text-left border-collapse text-xs" style={{ minWidth: '1000px' }}>
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                      <th className="py-2.5 px-3" style={{ width: '135px' }}>Timestamp</th>
                      <th className="py-2.5 px-3" style={{ minWidth: '160px' }}>User (Actor)</th>
                      <th className="py-2.5 px-3 text-center" style={{ width: '95px' }}>Role</th>
                      <th className="py-2.5 px-3" style={{ minWidth: '170px' }}>Event / Action</th>
                      <th className="py-2.5 px-3" style={{ width: '135px' }}>Category</th>
                      <th className="py-2.5 px-3" style={{ width: '145px' }}>IP & Location</th>
                      <th className="py-2.5 px-3" style={{ width: '150px' }}>Device & Browser</th>
                      <th className="py-2.5 px-3 text-center" style={{ width: '85px' }}>Status</th>
                      <th className="py-2.5 px-3 text-center" style={{ width: '55px' }}>Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((log) => {
                      const initials = getInitials(log.user?.name);
                      const relativeTime = getRelativeTime(log.createdAt);
                      const resolvedCat = resolveCategory(log);
                      const exactDate = new Date(log.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      });
                      const exactTime = new Date(log.createdAt).toLocaleTimeString('en-GB', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                      });

                      return (
                        <tr key={String(log._id || Math.random())} className="hover:bg-slate-50/70 transition-colors">
                          {/* 1. Timestamp */}
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="font-bold text-slate-800 text-[11px]">{exactDate}</div>
                            <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                              <span>{exactTime}</span>
                              <span className="text-[9px] font-semibold text-purple-700 bg-purple-50 px-1 py-0.2 rounded border border-purple-200">
                                {relativeTime}
                              </span>
                            </div>
                          </td>

                          {/* 2. User (Actor) */}
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2">
                              <UserAvatar user={log.user} initials={initials} size="w-7 h-7" />
                              <div className="min-w-0 max-w-[150px]">
                                <div className="font-bold text-slate-900 truncate text-[11px]" title={log.user?.name}>
                                  {log.user?.name || log.user?.username || 'System / Guest'}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono truncate" title={log.user?.email}>
                                  {log.user?.email || 'N/A'}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* 3. Role */}
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase border ${getRoleBadge(
                                log.user?.role
                              )}`}
                            >
                              {String(log.user?.role || 'SYSTEM').replace('_', ' ')}
                            </span>
                          </td>

                          {/* 4. Event / Action Performed */}
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-800 flex items-center gap-1.5 text-[11px]">
                              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 shrink-0" />
                              <span className="truncate">{log.action}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 lg:hidden">
                              <span>{resolvedCat}</span> • <span>{log.ip || 'Local'}</span>
                            </div>
                            {log.details && (
                              <div className="text-[10px] text-slate-500 truncate max-w-xs mt-0.5 font-mono hidden lg:block">
                                {typeof log.details === 'object'
                                  ? Object.entries(log.details)
                                      .slice(0, 2)
                                      .map(([k, v]) => `${k}: ${v}`)
                                      .join(' | ')
                                  : String(log.details)}
                              </div>
                            )}
                          </td>

                          {/* 5. Category */}
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {renderCategoryBadge(resolvedCat)}
                          </td>

                          {/* 6. IP & Location */}
                          <td className="py-2.5 px-3">
                            <div className="font-mono text-[10px] font-semibold text-slate-800 flex items-center gap-1 truncate">
                              <Globe className="w-3 h-3 text-slate-400 shrink-0" />
                              {log.ip || '127.0.0.1'}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5 truncate" title={log.location}>
                              {log.location || 'Localhost, India'}
                            </div>
                          </td>

                          {/* 7. Device & Browser */}
                          <td className="py-2.5 px-3">
                            <div className="text-[11px] font-medium text-slate-800 flex items-center gap-1.5 truncate">
                              {String(log.device || '').toLowerCase().includes('mobile') || String(log.device || '').toLowerCase().includes('android') || String(log.device || '').toLowerCase().includes('iphone') ? (
                                <Smartphone className="w-3 h-3 text-slate-500 shrink-0" />
                              ) : (
                                <Laptop className="w-3 h-3 text-slate-500 shrink-0" />
                              )}
                              <span className="truncate" title={log.device}>{log.device || 'Chrome on Windows'}</span>
                            </div>
                          </td>

                          {/* 8. Status */}
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            {getStatusBadge(log.status)}
                          </td>

                          {/* 9. Inspect Details Button */}
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedLog({ ...log, category: resolvedCat })}
                              className="h-7 w-7 p-0 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg inline-flex items-center justify-center"
                              title="Inspect full event details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE CARDS VIEW */}
              <div className="activity-mobile-cards divide-y divide-slate-100">
                {logs.map((log) => {
                  const initials = getInitials(log.user?.name);
                  const relativeTime = getRelativeTime(log.createdAt);
                  const resolvedCat = resolveCategory(log);
                  const exactTime = new Date(log.createdAt).toLocaleTimeString('en-GB', {
                    hour: '2-digit',
                    minute: '2-digit'
                  });

                  return (
                    <div key={String(log._id || Math.random())} className="p-3.5 hover:bg-slate-50 transition-colors space-y-2.5">
                      {/* Mobile Row 1: Actor & Time */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <UserAvatar user={log.user} initials={initials} size="w-7 h-7" />
                          <div>
                            <div className="font-bold text-slate-900 text-xs">{log.user?.name || log.user?.username || 'System'}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{log.user?.email || 'N/A'}</div>
                          </div>
                        </div>

                        <div className="text-right">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase border ${getRoleBadge(
                              log.user?.role
                            )}`}
                          >
                            {String(log.user?.role || 'SYSTEM').replace('_', ' ')}
                          </span>
                          <div className="text-[9px] text-slate-400 font-mono mt-0.5">{relativeTime}</div>
                        </div>
                      </div>

                      {/* Mobile Row 2: Action & Status */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-purple-600 shrink-0" />
                            <span className="truncate">{log.action}</span>
                          </div>
                          <div className="mt-1">{renderCategoryBadge(resolvedCat)}</div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {getStatusBadge(log.status)}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedLog({ ...log, category: resolvedCat })}
                            className="h-7 px-2 text-[10px] font-semibold border-slate-200"
                          >
                            <Eye className="w-3 h-3 mr-1" /> View
                          </Button>
                        </div>
                      </div>

                      {/* Mobile Row 3: IP & Device info */}
                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5 font-mono">
                        <span>{log.ip || '127.0.0.1'} ({log.location || 'Local'})</span>
                        <span className="truncate max-w-[130px]">{log.device || 'Chrome'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Pagination Footer (Responsive Stack on Mobile) */}
          <div className="p-3.5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="text-center sm:text-left">
              Showing <span className="font-semibold text-slate-800">{logs.length}</span> of{' '}
              <span className="font-semibold text-slate-800">{totalCount}</span> total audit records
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1 || loading}
                className="h-8 text-xs font-semibold"
              >
                <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Previous
              </Button>
              <span className="px-2 font-medium">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages || loading}
                className="h-8 text-xs font-semibold"
              >
                Next <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ─────────────────────────────────────────────────────────────
          5. INSPECT EVENT DETAILS MODAL (ENTERPRISE AUDIT INSPECTOR)
         ───────────────────────────────────────────────────────────── */}
      {selectedLog && (
        <div className="modal-overlay" onClick={() => setSelectedLog(null)}>
          <div className="modal-content max-w-2xl w-full mx-2 sm:mx-auto" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header bg-gradient-to-r from-purple-50 via-slate-50 to-white">
              <h2 className="modal-title font-bold text-slate-900 flex items-center gap-2 text-base">
                <Shield className="w-5 h-5 text-purple-600" />
                Audit Event Inspector
              </h2>
              <button onClick={() => setSelectedLog(null)} className="modal-close">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="modal-body space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Event Summary Banner */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Action Name</div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">{selectedLog.action}</div>
                  <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                    Category: {renderCategoryBadge(resolveCategory(selectedLog))}
                  </div>
                </div>
                <div>{getStatusBadge(selectedLog.status)}</div>
              </div>

              {/* Actor Details */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Actor Identity</h4>
                <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg mb-2.5">
                  <UserAvatar user={selectedLog.user} size="w-10 h-10" />
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 text-sm truncate">{selectedLog.user?.name || selectedLog.user?.username || 'System'}</div>
                    <div className="text-xs text-slate-500 font-mono truncate">{selectedLog.user?.email || 'N/A'}</div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Name</span>
                    <span className="text-xs font-bold text-slate-800 block truncate">{selectedLog.user?.name || selectedLog.user?.username || 'System'}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Email</span>
                    <span className="text-xs font-medium text-slate-800 block truncate font-mono">{selectedLog.user?.email || 'N/A'}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Role Level</span>
                    <span className="text-xs font-bold text-slate-800 block uppercase">{selectedLog.user?.role || 'SYSTEM'}</span>
                  </div>
                </div>
              </div>

              {/* Network & Device Fingerprint */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Network & Client Fingerprint</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">IP Address</span>
                    <span className="text-xs font-bold font-mono text-purple-700 block">{selectedLog.ip || 'Unknown'}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Location / City</span>
                    <span className="text-xs font-bold text-slate-800 block">{selectedLog.location || 'Unknown'}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Device & Platform</span>
                    <span className="text-xs font-bold text-slate-800 block">{selectedLog.device || 'Unknown'}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Timestamp (UTC / Local)</span>
                    <span className="text-xs font-bold text-slate-800 block">{new Date(selectedLog.createdAt).toLocaleString('en-GB')}</span>
                  </div>
                </div>
              </div>

              {/* Event Payload / Metadata JSON Viewer */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Technical Details Payload</h4>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(JSON.stringify(selectedLog, null, 2));
                      setCopiedPayload(true);
                      setTimeout(() => setCopiedPayload(false), 2000);
                    }}
                    className="text-[11px] font-semibold text-purple-700 hover:text-purple-900 flex items-center gap-1"
                  >
                    {copiedPayload ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedPayload ? 'Copied JSON' : 'Copy JSON'}
                  </button>
                </div>
                <div className="bg-slate-900 text-slate-100 p-3.5 rounded-xl font-mono text-xs overflow-x-auto max-h-48">
                  <pre>{JSON.stringify(selectedLog.details || { action: selectedLog.action, ip: selectedLog.ip, category: resolveCategory(selectedLog) }, null, 2)}</pre>
                </div>
              </div>
            </div>

            <div className="modal-footer pt-3 border-t border-slate-100 flex justify-end">
              <Button onClick={() => setSelectedLog(null)} className="bg-purple-600 hover:bg-purple-700 text-white font-semibold">
                Close Inspector
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          6. PURGE LOGS MODAL (SUPER ADMIN ONLY)
         ───────────────────────────────────────────────────────────── */}
      {showPurgeModal && (
        <div className="modal-overlay" onClick={() => setShowPurgeModal(false)}>
          <div className="modal-content max-w-md w-full mx-2 sm:mx-auto" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header bg-rose-50 border-rose-100">
              <h2 className="modal-title font-bold text-rose-800 flex items-center gap-2 text-base">
                <Trash2 className="w-5 h-5 text-rose-600" />
                Purge Old Activity Logs
              </h2>
              <button onClick={() => setShowPurgeModal(false)} className="modal-close">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="modal-body space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                Clean up storage by permanently deleting old audit logs. Logs newer than the selected cutoff will be retained.
              </p>

              <div>
                <label className="text-xs font-bold text-slate-800 mb-1 block">Delete logs older than:</label>
                <select
                  value={purgeDays}
                  onChange={(e) => setPurgeDays(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="7">Older than 7 days</option>
                  <option value="15">Older than 15 days</option>
                  <option value="30">Older than 30 days (Recommended)</option>
                  <option value="60">Older than 60 days</option>
                  <option value="90">Older than 90 days</option>
                </select>
              </div>

              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-[11px] text-rose-800">
                <strong>Warning:</strong> This operation is permanent and cannot be undone. Make sure to export audit logs before purging if needed for compliance.
              </div>
            </div>

            <div className="modal-footer pt-3 border-t border-slate-100 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowPurgeModal(false)}>
                Cancel
              </Button>
              <Button
                onClick={handlePurgeLogs}
                disabled={purging}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                {purging ? 'Purging...' : 'Confirm Purge'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
