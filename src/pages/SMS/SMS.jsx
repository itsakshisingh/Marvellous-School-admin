import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Send,
  FileText,
  Settings,
  BarChart3,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Plus,
  RefreshCw,
  Trash2,
  Edit,
  Eye,
  Check,
  Shield,
  Users,
  Calendar,
  X,
  Copy,
  Info,
  PhoneCall,
  UserCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { smsAPI } from '@/api/sms.api';
import { getAllClasses } from '@/api/class.api';
import './SMS.css';

export default function SMSPage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);

  // 1. Dashboard State
  const [dashboardStats, setDashboardStats] = useState({
    totalSent: 0,
    delivered: 0,
    failed: 0,
    scheduled: 0,
    deliveryRate: 100,
    templatesCount: 0,
  });
  const [categoryStats, setCategoryStats] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);

  // 2. Settings & Gateway State
  const [smsConfig, setSmsConfig] = useState({
    provider: 'bulksmsind',
    apiKey: '',
    username: '',
    senderId: 'MRVLUS',
    entityId: '',
    route: 'TRANS',
    apiUrl: 'https://sms.bulksmsind.in/sendSMS',
    dailyLimit: 2000,
  });
  const [testPhoneNumber, setTestPhoneNumber] = useState('');
  const [testingConnection, setTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [configSaving, setConfigSaving] = useState(false);

  // 3. Templates State
  const [templates, setTemplates] = useState([]);
  const [templateSearch, setTemplateSearch] = useState('');
  const [templateCategory, setTemplateCategory] = useState('all');
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [templateForm, setTemplateForm] = useState({
    name: '',
    category: 'General Notice',
    message: '',
    dltTemplateId: '',
    variables: ['student_name', 'exam_date'],
  });

  // 4. History & Compose State
  const [historyList, setHistoryList] = useState([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [historySearch, setHistorySearch] = useState('');
  const [historyCategory, setHistoryCategory] = useState('all');
  const [historyStatus, setHistoryStatus] = useState('all');
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [availableClasses, setAvailableClasses] = useState([]);

  const [composeForm, setComposeForm] = useState({
    targetType: 'all_students',
    className: '',
    customNumbers: '',
    category: 'General Notice',
    templateId: '',
    dltTemplateId: '',
    message: '',
    deliveryType: 'instant',
    scheduledAt: '',
  });
  const [sendingSms, setSendingSms] = useState(false);

  // 5. Edit Scheduled SMS State
  const [editingScheduledItem, setEditingScheduledItem] = useState(null);
  const [showEditScheduledModal, setShowEditScheduledModal] = useState(false);
  const [editScheduledForm, setEditScheduledForm] = useState({
    message: '',
    category: 'General Notice',
    scheduledAt: '',
    dltTemplateId: '',
  });
  const [savingScheduledEdit, setSavingScheduledEdit] = useState(false);

  // 6. Delivery Reports State
  const [reportsList, setReportsList] = useState([]);
  const [reportsTotal, setReportsTotal] = useState(0);
  const [reportsPage, setReportsPage] = useState(1);
  const [reportsSearch, setReportsSearch] = useState('');
  const [reportsStatus, setReportsStatus] = useState('all');

  // 7. Contact Management State
  const [contactsList, setContactsList] = useState([]);
  const [contactsSearch, setContactsSearch] = useState('');
  const [contactsRole, setContactsRole] = useState('all');

  // Preview Modal
  const [previewItem, setPreviewItem] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Current logged in user info for role scoping
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();
  const userRole = (currentUser.role || localStorage.getItem('userRole') || '').toLowerCase();
  const isSuperAdmin = userRole === 'super_admin';

  // BulkSMS India Credits / Balance
  const [smsBalance, setSmsBalance] = useState(null);
  const [balanceLoading, setBalanceLoading] = useState(false);

  const loadBalance = async () => {
    try {
      setBalanceLoading(true);
      const res = await smsAPI.checkBalance();
      if (res && res.success) {
        setSmsBalance(res.credit);
      }
    } catch (e) {
      console.warn('Could not load SMS balance:', e.message);
    } finally {
      setBalanceLoading(false);
    }
  };

  const handleCheckDlr = async (reportId) => {
    try {
      const res = await smsAPI.checkDlr(reportId);
      if (res && res.success) {
        alert(`BulkSMS Live DLR: ${res.dlrStatus || res.status}`);
        loadReports(reportsPage, reportsStatus, reportsSearch);
      }
    } catch (e) {
      alert('Failed to check DLR: ' + (e.response?.data?.message || e.message));
    }
  };

  // Load Initial Data
  useEffect(() => {
    loadDashboard();
    loadBalance();
    if (isSuperAdmin) loadConfig();
    loadClasses();
    loadTemplates();
  }, []);

  const loadClasses = async () => {
    try {
      const res = await getAllClasses();
      if (res && res.data) setAvailableClasses(res.data);
      else if (Array.isArray(res)) setAvailableClasses(res);
    } catch (e) {
      console.warn('Could not load classes:', e.message);
    }
  };

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const res = await smsAPI.getDashboardStats();
      if (res.success) {
        setDashboardStats(res.stats);
        setCategoryStats(res.categoryStats || []);
        setRecentActivity(res.recentActivity || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadConfig = async () => {
    try {
      const config = await smsAPI.getConfig();
      if (config) setSmsConfig(config);
    } catch (err) {
      console.error(err);
    }
  };

  const loadTemplates = async (cat = templateCategory, search = templateSearch) => {
    try {
      setLoading(true);
      const list = await smsAPI.getTemplates({ category: cat, search });
      setTemplates(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async (
    page = historyPage,
    cat = historyCategory,
    status = historyStatus,
    search = historySearch
  ) => {
    try {
      setLoading(true);
      const res = await smsAPI.getHistory({ page, limit: 12, category: cat, status, search });
      if (res.success) {
        setHistoryList(res.logs || []);
        setHistoryTotal(res.total || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadReports = async (page = reportsPage, status = reportsStatus, search = reportsSearch) => {
    try {
      setLoading(true);
      const res = await smsAPI.getDeliveryReports({ page, limit: 15, status, search });
      if (res.success) {
        setReportsList(res.reports || []);
        setReportsTotal(res.total || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadContacts = async (role = contactsRole, search = contactsSearch) => {
    try {
      setLoading(true);
      const list = await smsAPI.getContacts({ role, search });
      setContactsList(list || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Tab switch effect
  useEffect(() => {
    if (activeTab === 'dashboard') loadDashboard();
    else if (activeTab === 'templates') loadTemplates();
    else if (activeTab === 'history') loadHistory(1);
    else if (activeTab === 'reports') loadReports(1);
    else if (activeTab === 'scheduled') loadHistory(1, 'all', 'scheduled', '');
    else if (activeTab === 'contacts') loadContacts();
  }, [activeTab]);

  // Config Handlers
  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      setConfigSaving(true);
      await smsAPI.saveConfig(smsConfig);
      alert('SMS Settings updated successfully!');
      loadConfig();
    } catch (err) {
      alert('Failed to save settings: ' + (err.response?.data?.message || err.message));
    } finally {
      setConfigSaving(false);
    }
  };

  const handleTestConnection = async () => {
    if (!testPhoneNumber || testPhoneNumber.replace(/[^0-9]/g, '').length < 10) {
      alert('Please enter a valid 10-digit mobile number for test delivery.');
      return;
    }
    try {
      setTestingConnection(true);
      setTestResult(null);
      const res = await smsAPI.testConnection({
        testPhone: testPhoneNumber,
        apiKey: smsConfig.apiKey,
        username: smsConfig.username,
        senderId: smsConfig.senderId,
        entityId: smsConfig.entityId,
        route: smsConfig.route,
      });
      setTestResult({ success: true, message: res.message });
    } catch (err) {
      setTestResult({
        success: false,
        message: err.response?.data?.message || err.message || 'SMS Gateway Test Failed',
      });
    } finally {
      setTestingConnection(false);
    }
  };

  // Template Handlers
  const handleOpenCreateTemplate = () => {
    setEditingTemplate(null);
    setTemplateForm({
      name: '',
      category: 'General Notice',
      message: '',
      dltTemplateId: '',
      variables: ['student_name', 'exam_date'],
    });
    setShowTemplateModal(true);
  };

  const handleOpenEditTemplate = (tmpl) => {
    setEditingTemplate(tmpl);
    setTemplateForm({
      name: tmpl.name,
      category: tmpl.category,
      message: tmpl.message,
      dltTemplateId: tmpl.dltTemplateId || '',
      variables: tmpl.variables || [],
    });
    setShowTemplateModal(true);
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    try {
      if (editingTemplate) {
        await smsAPI.updateTemplate(editingTemplate._id, templateForm);
        alert('SMS Template updated successfully');
      } else {
        await smsAPI.createTemplate(templateForm);
        alert('SMS Template created successfully');
      }
      setShowTemplateModal(false);
      loadTemplates();
    } catch (err) {
      alert('Error saving template: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteTemplate = async (id) => {
    if (!window.confirm('Are you sure you want to delete this template?')) return;
    try {
      await smsAPI.deleteTemplate(id);
      loadTemplates();
    } catch (err) {
      alert('Failed to delete template: ' + err.message);
    }
  };

  // Send SMS Handlers
  const handleOpenCompose = (prefillPhone = '') => {
    if (templates.length === 0) loadTemplates();
    setComposeForm({
      targetType: prefillPhone ? 'custom' : 'all_students',
      className: '',
      customNumbers: prefillPhone || '',
      category: 'General Notice',
      templateId: '',
      dltTemplateId: '',
      message: '',
      deliveryType: 'instant',
      scheduledAt: '',
    });
    setShowComposeModal(true);
  };

  const handleUseTemplate = (tmpl) => {
    setComposeForm({
      targetType: 'custom',
      className: '',
      customNumbers: '',
      category: tmpl.category || 'General Notice',
      templateId: tmpl._id,
      dltTemplateId: tmpl.dltTemplateId || '',
      message: tmpl.message,
      deliveryType: 'instant',
      scheduledAt: '',
    });
    setShowComposeModal(true);
  };

  const handleSelectTemplateInCompose = (templateId) => {
    const selected = templates.find((t) => t._id === templateId);
    if (selected) {
      setComposeForm((prev) => ({
        ...prev,
        templateId: selected._id,
        dltTemplateId: selected.dltTemplateId || '',
        category: selected.category || prev.category,
        message: selected.message,
      }));
    } else {
      setComposeForm((prev) => ({ ...prev, templateId: '', dltTemplateId: '' }));
    }
  };

  const handleSendSMS = async (e) => {
    e.preventDefault();
    if (!composeForm.message.trim()) {
      alert('Please enter SMS message content.');
      return;
    }

    if (composeForm.deliveryType === 'scheduled' && !composeForm.scheduledAt) {
      alert('Please select a future Schedule Date & Time.');
      return;
    }

    try {
      setSendingSms(true);
      const res = await smsAPI.sendSMS(composeForm);
      alert(res.message || 'SMS processed successfully!');
      setShowComposeModal(false);
      setActiveTab('history');
      loadHistory(1, 'all', 'all', '');
      loadDashboard();
    } catch (err) {
      alert('Failed to send SMS: ' + (err.response?.data?.message || err.message));
    } finally {
      setSendingSms(false);
    }
  };

  // Edit Scheduled Handlers
  const handleOpenEditScheduled = (log) => {
    setEditingScheduledItem(log);
    setEditScheduledForm({
      message: log.message || '',
      category: log.category || 'General Notice',
      dltTemplateId: log.dltTemplateId || '',
      scheduledAt: log.scheduledAt ? new Date(log.scheduledAt).toISOString().slice(0, 16) : '',
    });
    setShowEditScheduledModal(true);
  };

  const handleSaveEditScheduled = async (e) => {
    e.preventDefault();
    if (!editScheduledForm.message.trim()) {
      alert('Please enter SMS message text.');
      return;
    }
    if (!editScheduledForm.scheduledAt) {
      alert('Please select a future date and time.');
      return;
    }
    try {
      setSavingScheduledEdit(true);
      const res = await smsAPI.updateScheduledSMS(editingScheduledItem._id, editScheduledForm);
      alert(res.message || 'Scheduled SMS updated successfully!');
      setShowEditScheduledModal(false);
      setEditingScheduledItem(null);
      loadHistory();
      loadDashboard();
    } catch (err) {
      alert('Failed to update scheduled SMS: ' + (err.response?.data?.message || err.message));
    } finally {
      setSavingScheduledEdit(false);
    }
  };

  // Resend & Delete Handlers
  const handleResend = async (id, phone) => {
    if (!window.confirm(`Resend this SMS to ${phone || 'recipient'} now?`)) return;
    try {
      const res = await smsAPI.resendSMS(id);
      alert(res.message || 'SMS resent successfully!');
      loadHistory();
      loadDashboard();
    } catch (err) {
      alert('Resend failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteLog = async (id) => {
    if (!window.confirm('Delete this SMS record from history?')) return;
    try {
      await smsAPI.deleteSmsLog(id);
      loadHistory();
      loadDashboard();
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'delivered':
        return (
          <span className="sms-status-badge status-delivered flex items-center gap-1 whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5" /> Delivered
          </span>
        );
      case 'scheduled':
        return (
          <span className="sms-status-badge status-scheduled flex items-center gap-1 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5" /> Scheduled
          </span>
        );
      case 'failed':
        return (
          <span className="sms-status-badge status-failed flex items-center gap-1 whitespace-nowrap">
            <XCircle className="w-3.5 h-3.5" /> Failed
          </span>
        );
      default:
        return (
          <span className="sms-status-badge status-pending flex items-center gap-1 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5" /> Pending
          </span>
        );
    }
  };

  return (
    <div className="sms-page">
      {/* Page Header */}
      <div className="sms-header">
        <div>
          <h1 className="sms-title flex items-center gap-2">
            <Smartphone className="w-6 h-6 text-sky-600" /> SMS Communications & Gateway
          </h1>
          <p className="sms-subtitle">
            Manage bulk transactional broadcasts, DLT templates, recipient contact lists, and live delivery reports via BulkSMS India.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant="outline" className="text-xs px-2.5 py-1 bg-white border-sky-200 text-sky-800">
            {isSuperAdmin ? 'Super Admin Gateway' : 'Staff SMS Access'}
          </Badge>
          <Button
            onClick={() => handleOpenCompose()}
            style={{ backgroundColor: '#0284c7', color: '#fff' }}
            className="flex items-center gap-2 shadow-sm font-semibold"
          >
            <Send className="w-4 h-4" /> Send SMS
          </Button>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="sms-tab-bar">
        <button
          className={`sms-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <BarChart3 className="w-4 h-4" /> Dashboard
        </button>
        <button
          className={`sms-tab-btn ${activeTab === 'templates' ? 'active' : ''}`}
          onClick={() => setActiveTab('templates')}
        >
          <FileText className="w-4 h-4" /> SMS Templates
        </button>
        <button
          className={`sms-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <Smartphone className="w-4 h-4" /> SMS History
        </button>
        <button
          className={`sms-tab-btn ${activeTab === 'scheduled' ? 'active' : ''}`}
          onClick={() => setActiveTab('scheduled')}
        >
          <Clock className="w-4 h-4" /> Scheduled SMS
        </button>
        <button
          className={`sms-tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveTab('reports')}
        >
          <CheckCircle2 className="w-4 h-4" /> Delivery Reports
        </button>
        <button
          className={`sms-tab-btn ${activeTab === 'contacts' ? 'active' : ''}`}
          onClick={() => setActiveTab('contacts')}
        >
          <Users className="w-4 h-4" /> Contact Management
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          1. DASHBOARD VIEW
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'dashboard' && (
        <div className="sms-content-view space-y-6">
          {/* KPI Cards */}
          <div className="sms-stats-grid">
            <Card className="sms-stat-card">
              <div className="flex items-center justify-between">
                <div>
                  <div className="sms-stat-label">Total SMS Processed</div>
                  <div className="sms-stat-value">{dashboardStats.totalSent.toLocaleString()}</div>
                  <div className="text-xs text-slate-500">All-time dispatched messages</div>
                </div>
                <div className="sms-stat-icon-wrap bg-sky-50 text-sky-600">
                  <Smartphone className="w-5 h-5" />
                </div>
              </div>
            </Card>

            <Card className="sms-stat-card">
              <div className="flex items-center justify-between">
                <div>
                  <div className="sms-stat-label">Delivery Success Rate</div>
                  <div className="sms-stat-value text-emerald-600">{dashboardStats.deliveryRate}%</div>
                  <div className="text-xs text-slate-500">{dashboardStats.delivered} delivered successfully</div>
                </div>
                <div className="sms-stat-icon-wrap bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
            </Card>

            <Card className="sms-stat-card">
              <div className="flex items-center justify-between">
                <div>
                  <div className="sms-stat-label">Failed / Bounced</div>
                  <div className="sms-stat-value text-rose-600">{dashboardStats.failed}</div>
                  <div className="text-xs text-slate-500">Invalid numbers or DLT rejection</div>
                </div>
                <div className="sms-stat-icon-wrap bg-rose-50 text-rose-600">
                  <XCircle className="w-5 h-5" />
                </div>
              </div>
            </Card>

            <Card className="sms-stat-card">
              <div className="flex items-center justify-between">
                <div>
                  <div className="sms-stat-label">Scheduled Campaigns</div>
                  <div className="sms-stat-value text-blue-600">{dashboardStats.scheduled}</div>
                  <div className="text-xs text-slate-500">Pending future broadcast</div>
                </div>
                <div className="sms-stat-icon-wrap bg-blue-50 text-blue-600">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
            </Card>

            <Card className="sms-stat-card border-l-4 border-l-sky-500">
              <div className="flex items-center justify-between">
                <div>
                  <div className="sms-stat-label">BulkSMS Available Balance</div>
                  <div className="sms-stat-value text-sky-700 flex items-center gap-2 text-xl font-bold">
                    {balanceLoading ? (
                      <RefreshCw className="w-5 h-5 animate-spin text-slate-400" />
                    ) : smsBalance !== null ? (
                      typeof smsBalance === 'number' ? `${smsBalance.toLocaleString()} SMS` : smsBalance
                    ) : (
                      '—'
                    )}
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                    <span>bulksmsind.in</span>
                    <button
                      type="button"
                      onClick={loadBalance}
                      className="text-sky-600 hover:text-sky-800 underline font-semibold ml-1"
                    >
                      Check Balance
                    </button>
                  </div>
                </div>
                <div className="sms-stat-icon-wrap bg-sky-50 text-sky-600">
                  <Shield className="w-5 h-5" />
                </div>
              </div>
            </Card>
          </div>

          {/* Quick Actions & Recent SMS */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="p-6 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                  <Clock className="w-4 h-4 text-sky-600" /> Recent SMS Broadcasts
                </h3>
                <Button variant="ghost" size="sm" onClick={() => setActiveTab('history')} className="text-xs text-sky-600">
                  View Full History
                </Button>
              </div>

              {recentActivity.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-sm">
                  <Smartphone className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  No SMS campaigns sent yet. Click "Send SMS" to compose your first broadcast.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentActivity.map((item) => (
                    <div key={item._id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                          <span>+91 {item.recipientPhone}</span>
                          <span className="sms-role-chip">{item.recipientRole}</span>
                        </div>
                        <p className="text-xs text-slate-500 truncate max-w-md">{item.message}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {getStatusBadge(item.status)}
                        <span className="text-xs text-slate-400">
                          {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Gateway Provider Status Card */}
            <Card className="p-6 space-y-4">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600" /> BulkSMS Gateway Status
              </h3>
              <p className="text-xs text-slate-500">
                Connected with official BulkSMS India transactional gateway.
              </p>

              <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-2 border border-slate-200">
                <div className="flex justify-between">
                  <span className="text-slate-500">Provider:</span>
                  <span className="font-semibold text-slate-800">BulkSMS India</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Sender ID:</span>
                  <span className="font-bold text-sky-700">{smsConfig.senderId || 'MRVLUS'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Route Type:</span>
                  <span className="font-semibold text-slate-700">{smsConfig.route || 'TRANS (Transactional)'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Daily Limit:</span>
                  <span className="font-semibold text-slate-700">{smsConfig.dailyLimit || 2000} SMS/day</span>
                </div>
              </div>

              <Button
                variant="outline"
                className="w-full text-xs font-semibold"
                onClick={() => handleOpenCompose()}
              >
                <Send className="w-3.5 h-3.5 mr-1.5" /> Compose New SMS
              </Button>
            </Card>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          2. SMS TEMPLATES VIEW
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'templates' && (
        <div className="sms-content-view space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-[280px]">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <Input
                  placeholder="Search templates..."
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadTemplates(templateCategory, templateSearch)}
                  className="pl-9 h-10 text-sm"
                />
              </div>
              <select
                className="sms-select"
                value={templateCategory}
                onChange={(e) => {
                  setTemplateCategory(e.target.value);
                  loadTemplates(e.target.value, templateSearch);
                }}
              >
                <option value="all">All Categories</option>
                <option value="Examination">Examination</option>
                <option value="Fee Reminder">Fee Reminder</option>
                <option value="Attendance">Attendance</option>
                <option value="PTM">PTM</option>
                <option value="General Notice">General Notice</option>
              </select>
            </div>

            <Button
              onClick={handleOpenCreateTemplate}
              style={{ backgroundColor: '#0284c7', color: '#fff' }}
              className="flex items-center gap-2 font-medium"
            >
              <Plus className="w-4 h-4" /> Create SMS Template
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-2">
            {templates.map((tmpl) => (
              <Card key={tmpl._id} className="p-5 flex flex-col justify-between hover:shadow-md transition">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-bold text-slate-800 text-sm">{tmpl.name}</h3>
                    <Badge variant="outline" className="text-[10px] uppercase font-semibold text-sky-700 bg-sky-50 border-sky-200">
                      {tmpl.category}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500 mb-2">
                    {tmpl.dltTemplateId && (
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                        DLT: <strong>{tmpl.dltTemplateId}</strong>
                      </span>
                    )}
                    {tmpl.senderId && (
                      <span className="bg-emerald-50 px-2 py-0.5 rounded text-emerald-800 border border-emerald-200">
                        Header: <strong>{tmpl.senderId}</strong>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100 font-mono leading-relaxed select-all">
                    {tmpl.message}
                  </p>
                </div>

                <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {tmpl.message.length} chars (~{Math.ceil(tmpl.message.length / 160)} SMS)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-2.5 py-1 h-7"
                      onClick={() => handleUseTemplate(tmpl)}
                    >
                      <Send className="w-3.5 h-3.5 mr-1" /> Use
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenEditTemplate(tmpl)}
                      title="Edit Template"
                    >
                      <Edit className="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteTemplate(tmpl._id)}
                      title="Delete Template"
                    >
                      <Trash2 className="w-4 h-4 text-rose-500" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          3. SMS HISTORY & SCHEDULED VIEW
         ───────────────────────────────────────────────────────────── */}
      {(activeTab === 'history' || activeTab === 'scheduled') && (
        <div className="sms-content-view">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <Input
                  placeholder="Search by phone, name, or text..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadHistory(1, historyCategory, historyStatus, historySearch)}
                  className="pl-9 h-10 text-sm"
                />
              </div>

              <select
                className="sms-select"
                value={historyCategory}
                onChange={(e) => {
                  setHistoryCategory(e.target.value);
                  loadHistory(1, e.target.value, historyStatus, historySearch);
                }}
              >
                <option value="all">All Categories</option>
                <option value="Examination">Examination</option>
                <option value="Fee Reminder">Fee Reminder</option>
                <option value="Attendance">Attendance</option>
                <option value="PTM">PTM</option>
                <option value="General Notice">General Notice</option>
              </select>

              {activeTab === 'history' && (
                <select
                  className="sms-select"
                  value={historyStatus}
                  onChange={(e) => {
                    setHistoryStatus(e.target.value);
                    loadHistory(1, historyCategory, e.target.value, historySearch);
                  }}
                >
                  <option value="all">All Statuses</option>
                  <option value="delivered">Delivered</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="failed">Failed</option>
                </select>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={() => loadHistory(historyPage, historyCategory, historyStatus, historySearch)}
                className="h-10"
                title="Refresh SMS Records"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>

            <Button
              onClick={() => handleOpenCompose()}
              style={{ backgroundColor: '#0284c7', color: '#fff' }}
              className="flex items-center gap-2 font-medium"
            >
              <Send className="w-4 h-4" /> Send SMS
            </Button>
          </div>

          <Card className="sms-table-card shadow-sm border border-slate-200">
            <div className="overflow-x-auto">
              <table className="sms-table">
                <thead>
                  <tr>
                    <th className="whitespace-nowrap">Recipient</th>
                    <th className="text-center whitespace-nowrap">Role</th>
                    <th className="min-w-[280px]">Message Content</th>
                    <th className="text-center whitespace-nowrap">Category</th>
                    <th className="text-center whitespace-nowrap">Count</th>
                    <th className="whitespace-nowrap">Status</th>
                    {isSuperAdmin && <th className="whitespace-nowrap">Dispatched By</th>}
                    <th className="whitespace-nowrap">Date & Time</th>
                    <th className="text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={isSuperAdmin ? 9 : 8} className="text-center py-10 text-slate-500">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-sky-600" />
                        Loading SMS logs...
                      </td>
                    </tr>
                  ) : historyList.length === 0 ? (
                    <tr>
                      <td colSpan={isSuperAdmin ? 9 : 8} className="text-center py-10 text-slate-400">
                        No SMS logs found matching the filter criteria.
                      </td>
                    </tr>
                  ) : (
                    historyList.map((log) => (
                      <tr key={log._id}>
                        <td className="whitespace-nowrap">
                          <div className="font-semibold text-slate-900 font-mono text-xs">+91 {log.recipientPhone}</div>
                          {log.recipientName && (
                            <div className="text-[11px] text-slate-500 font-medium">{log.recipientName}</div>
                          )}
                        </td>
                        <td className="text-center whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 capitalize">
                            {log.recipientRole || 'student'}
                          </span>
                        </td>
                        <td className="min-w-[280px] max-w-[420px]">
                          <div
                            className="text-xs text-slate-800 font-mono leading-relaxed line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100 hover:border-slate-300 transition select-all"
                            title={log.message}
                          >
                            {log.message}
                          </div>
                        </td>
                        <td className="text-center whitespace-nowrap">
                          <Badge variant="outline" className="text-xs font-semibold px-2 py-0.5 bg-sky-50 text-sky-700 border-sky-200 whitespace-nowrap">
                            {log.category}
                          </Badge>
                        </td>
                        <td className="text-center whitespace-nowrap text-xs font-semibold text-slate-600 font-mono">
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {log.smsCount || 1} SMS
                          </span>
                        </td>
                        <td className="whitespace-nowrap">
                          <div className="flex items-center gap-2 flex-nowrap shrink-0">
                            {getStatusBadge(log.status)}
                            {log.resendCount > 0 && (
                              <span 
                                className="sms-resent-badge" 
                                title={`Resent ${log.resendCount} times`}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  whiteSpace: 'nowrap',
                                  flexShrink: 0,
                                  minWidth: 'max-content'
                                }}
                              >
                                Resent&nbsp;×{log.resendCount}
                              </span>
                            )}
                          </div>
                        </td>
                        {isSuperAdmin && (
                          <td className="whitespace-nowrap">
                            <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 font-semibold text-xs border border-indigo-100 whitespace-nowrap inline-block">
                              {log.createdBy?.name || 'Super Admin'}
                            </span>
                          </td>
                        )}
                        <td className="whitespace-nowrap text-xs">
                          {log.deliveryType === 'scheduled' && log.scheduledAt ? (
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 block w-fit mb-0.5">
                                ⏰ Scheduled
                              </span>
                              <span className="font-mono text-slate-600">{new Date(log.scheduledAt).toLocaleString()}</span>
                            </div>
                          ) : (
                            <div className="font-mono text-slate-600">
                              {new Date(log.createdAt).toLocaleString()}
                            </div>
                          )}
                        </td>
                        <td className="text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                              onClick={() => {
                                setPreviewItem(log);
                                setShowPreviewModal(true);
                              }}
                              title="Preview Full SMS"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>

                            {/* Edit Button only visible if status is scheduled! */}
                            {log.status === 'scheduled' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-sky-600 hover:text-sky-700 hover:bg-sky-50"
                                onClick={() => handleOpenEditScheduled(log)}
                                title="Edit Scheduled SMS"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                            )}

                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                              onClick={() => handleResend(log._id, log.recipientPhone)}
                              title="Resend SMS"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                              onClick={() => handleDeleteLog(log._id)}
                              title="Delete Record"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          4. DELIVERY REPORTS VIEW
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'reports' && (
        <div className="sms-content-view space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-[280px]">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <Input
                  placeholder="Search by phone, name, or gateway response..."
                  value={reportsSearch}
                  onChange={(e) => setReportsSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadReports(1, reportsStatus, reportsSearch)}
                  className="pl-9 h-10 text-sm"
                />
              </div>
              <select
                className="sms-select"
                value={reportsStatus}
                onChange={(e) => {
                  setReportsStatus(e.target.value);
                  loadReports(1, e.target.value, reportsSearch);
                }}
              >
                <option value="all">All Delivery Statuses</option>
                <option value="delivered">Delivered Only</option>
                <option value="failed">Failed / Bounced Only</option>
              </select>
            </div>
          </div>

          <Card className="sms-table-card">
            <div className="overflow-x-auto">
              <table className="sms-table">
                <thead>
                  <tr>
                    <th>Recipient</th>
                    <th>Message Text</th>
                    <th>Delivery Status</th>
                    <th>Failure Reason / Gateway Response</th>
                    <th>Delivered Date & Time</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {reportsList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-slate-400">
                        No delivery reports found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    reportsList.map((rep) => (
                      <tr key={rep._id}>
                        <td>
                          <div className="font-semibold text-slate-800">+91 {rep.recipientPhone}</div>
                          <div className="text-xs text-slate-500">{rep.recipientName || rep.recipientRole}</div>
                        </td>
                        <td className="max-w-[240px] truncate text-xs font-mono text-slate-700">
                          {rep.message}
                        </td>
                        <td>{getStatusBadge(rep.status)}</td>
                        <td className="text-xs font-mono">
                          {rep.dlrStatus ? (
                            <span className="text-sky-700 font-semibold bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                              {rep.dlrStatus}
                            </span>
                          ) : rep.errorMessage ? (
                            <span className="text-rose-600 font-semibold">{rep.errorMessage}</span>
                          ) : (
                            <span className="text-slate-500">{rep.gatewayResponse || 'Dispatched'}</span>
                          )}
                        </td>
                        <td className="text-xs text-slate-500">
                          {rep.deliveredAt
                            ? new Date(rep.deliveredAt).toLocaleString()
                            : new Date(rep.createdAt).toLocaleString()}
                        </td>
                        <td className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCheckDlr(rep._id)}
                            className="text-sky-600 hover:text-sky-800 hover:bg-sky-50 text-xs inline-flex items-center gap-1"
                            title="Query BulkSMS Gateway for Live Delivery Status"
                          >
                            <RefreshCw className="w-3.5 h-3.5" /> DLR
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          5. CONTACT MANAGEMENT VIEW
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'contacts' && (
        <div className="sms-content-view space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-[280px]">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <Input
                  placeholder="Search contacts by name, mobile, or email..."
                  value={contactsSearch}
                  onChange={(e) => setContactsSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadContacts(contactsRole, contactsSearch)}
                  className="pl-9 h-10 text-sm"
                />
              </div>
              <select
                className="sms-select"
                value={contactsRole}
                onChange={(e) => {
                  setContactsRole(e.target.value);
                  loadContacts(e.target.value, contactsSearch);
                }}
              >
                <option value="all">All Roles</option>
                <option value="student">Students</option>
                <option value="parent">Parents</option>
                <option value="teacher">Teachers & Faculty</option>
                <option value="admin">Admin Staff</option>
              </select>
            </div>
          </div>

          <Card className="sms-table-card">
            <div className="overflow-x-auto">
              <table className="sms-table">
                <thead>
                  <tr>
                    <th>Contact Name</th>
                    <th>Role</th>
                    <th>Class / Batch</th>
                    <th>Mobile Number</th>
                    <th>Email</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {contactsList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-slate-400">
                        No registered contacts found.
                      </td>
                    </tr>
                  ) : (
                    contactsList.map((contact) => (
                      <tr key={contact.id}>
                        <td className="font-semibold text-slate-800">{contact.name}</td>
                        <td>
                          <span className="sms-role-chip capitalize">{contact.role}</span>
                        </td>
                        <td className="text-xs text-slate-600">{contact.className}</td>
                        <td className="font-mono text-xs font-semibold text-sky-700">
                          {contact.phone ? `+91 ${contact.phone}` : <span className="text-slate-400">No phone</span>}
                        </td>
                        <td className="text-xs text-slate-500">{contact.email || '—'}</td>
                        <td className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs"
                            disabled={!contact.phone}
                            onClick={() => handleOpenCompose(contact.phone)}
                          >
                            <Send className="w-3.5 h-3.5 mr-1" /> SMS
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: COMPOSE SMS
         ───────────────────────────────────────────────────────────── */}
      {showComposeModal && (
        <div className="sms-modal-overlay">
          <div className="sms-modal-container max-w-xl">
            <div className="sms-modal-header">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Send className="w-5 h-5 text-sky-600" /> Compose SMS Campaign
              </h2>
              <button onClick={() => setShowComposeModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendSMS} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="sms-field-label">Recipient Target Audience *</label>
                  <select
                    className="sms-select w-full"
                    value={composeForm.targetType}
                    onChange={(e) => setComposeForm({ ...composeForm, targetType: e.target.value })}
                  >
                    <option value="all_students">All Students</option>
                    <option value="all_parents">All Parents</option>
                    <option value="all_teachers">All Teachers & Faculty</option>
                    <option value="all_management">School Management</option>
                    <option value="class">Class / Batch Wise</option>
                    <option value="custom">Custom Mobile Numbers</option>
                  </select>
                </div>

                <div>
                  <label className="sms-field-label">Category</label>
                  <select
                    className="sms-select w-full"
                    value={composeForm.category}
                    onChange={(e) => setComposeForm({ ...composeForm, category: e.target.value })}
                  >
                    <option value="General Notice">General Notice</option>
                    <option value="Examination">Examination Alert</option>
                    <option value="Fee Reminder">Fee Reminder</option>
                    <option value="Attendance">Attendance Alert</option>
                    <option value="PTM">PTM Schedule</option>
                    <option value="Events">School Events</option>
                  </select>
                </div>
              </div>

              {composeForm.targetType === 'class' && (
                <div>
                  <label className="sms-field-label">Select Class *</label>
                  <select
                    className="sms-select w-full"
                    value={composeForm.className}
                    onChange={(e) => setComposeForm({ ...composeForm, className: e.target.value })}
                    required
                  >
                    <option value="">Select a class...</option>
                    {availableClasses.map((c) => (
                      <option key={c._id || c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {composeForm.targetType === 'custom' && (
                <div>
                  <label className="sms-field-label">Custom Mobile Numbers (comma-separated 10 digits) *</label>
                  <Input
                    placeholder="9876543210, 9123456789"
                    value={composeForm.customNumbers}
                    onChange={(e) => setComposeForm({ ...composeForm, customNumbers: e.target.value })}
                    required
                  />
                  <span className="text-[11px] text-slate-400">Multiple numbers separated by comma</span>
                </div>
              )}

              <div>
                <label className="sms-field-label">Load From Pre-approved Template</label>
                <select
                  className="sms-select w-full"
                  value={composeForm.templateId}
                  onChange={(e) => handleSelectTemplateInCompose(e.target.value)}
                >
                  <option value="">-- Choose an existing template or type custom --</option>
                  {templates.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name} [{t.senderId || 'RGUIDE'}] ({t.category})
                    </option>
                  ))}
                </select>
                {composeForm.dltTemplateId && (
                  <div className="mt-1 text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 inline-block">
                    ✓ Verified DLT Template ID: <strong>{composeForm.dltTemplateId}</strong>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="sms-field-label m-0">SMS Message Content *</label>
                  <span className="text-[11px] font-mono text-slate-500">
                    {composeForm.message.length} chars (<strong>{Math.ceil(composeForm.message.length / 160) || 1} SMS</strong>)
                  </span>
                </div>
                <textarea
                  className="sms-textarea font-mono text-xs leading-relaxed"
                  rows={4}
                  value={composeForm.message}
                  onChange={(e) => setComposeForm({ ...composeForm, message: e.target.value })}
                  placeholder="Type your message text here..."
                  required
                />
                {composeForm.message.includes('{#var#}') && (
                  <div className="mt-2 p-2.5 bg-amber-50 border border-amber-300 rounded-md text-xs text-amber-900 leading-normal flex items-start gap-2">
                    <span className="text-base">⚠️</span>
                    <div>
                      <strong>DLT Variable Alert:</strong> Is message me <code className="bg-amber-200 px-1 rounded text-amber-950 font-bold">{'{#var#}'}</code> hai. Send karne se pehle har ek <code className="bg-amber-200 px-1 rounded text-amber-950 font-bold">{'{#var#}'}</code> ko real value (jaise Student Name, Code, Number) se replace karein taaki Telecom Operator message reject na kare.
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="sms-field-label">Delivery Schedule</label>
                  <div className="flex items-center gap-4 mt-1">
                    <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="deliveryType"
                        checked={composeForm.deliveryType === 'instant'}
                        onChange={() => setComposeForm({ ...composeForm, deliveryType: 'instant' })}
                      />
                      Send Immediately
                    </label>
                    <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="deliveryType"
                        checked={composeForm.deliveryType === 'scheduled'}
                        onChange={() => setComposeForm({ ...composeForm, deliveryType: 'scheduled' })}
                      />
                      Schedule Later
                    </label>
                  </div>
                </div>

                {composeForm.deliveryType === 'scheduled' && (
                  <div>
                    <label className="sms-field-label">Schedule Date & Time *</label>
                    <Input
                      type="datetime-local"
                      value={composeForm.scheduledAt}
                      onChange={(e) => setComposeForm({ ...composeForm, scheduledAt: e.target.value })}
                      required
                    />
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowComposeModal(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={sendingSms}
                  style={{ backgroundColor: '#0284c7', color: '#fff' }}
                  className="font-semibold"
                >
                  {sendingSms ? 'Processing SMS...' : 'Send SMS Broadcast'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: EDIT SCHEDULED SMS (Only visible if pending)
         ───────────────────────────────────────────────────────────── */}
      {showEditScheduledModal && editingScheduledItem && (
        <div className="sms-modal-overlay">
          <div className="sms-modal-container max-w-lg">
            <div className="sms-modal-header">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Edit className="w-5 h-5 text-sky-600" /> Edit Scheduled SMS
              </h2>
              <button
                onClick={() => {
                  setShowEditScheduledModal(false);
                  setEditingScheduledItem(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditScheduled} className="p-6 space-y-4">
              <div className="bg-sky-50 p-3 rounded-lg border border-sky-100 text-xs text-sky-900 flex items-center justify-between">
                <div>
                  <span className="font-semibold">Recipient:</span> +91 {editingScheduledItem.recipientPhone}
                </div>
                <Badge className="bg-blue-100 text-blue-800 border-blue-200">Pending Schedule</Badge>
              </div>

              <div>
                <label className="sms-field-label">Reschedule Date & Time *</label>
                <Input
                  type="datetime-local"
                  value={editScheduledForm.scheduledAt}
                  onChange={(e) => setEditScheduledForm({ ...editScheduledForm, scheduledAt: e.target.value })}
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="sms-field-label m-0">SMS Message Content *</label>
                  <span className="text-[11px] font-mono text-slate-500">
                    {editScheduledForm.message.length} chars (<strong>{Math.ceil(editScheduledForm.message.length / 160) || 1} SMS</strong>)
                  </span>
                </div>
                <textarea
                  className="sms-textarea"
                  rows={4}
                  value={editScheduledForm.message}
                  onChange={(e) => setEditScheduledForm({ ...editScheduledForm, message: e.target.value })}
                  required
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowEditScheduledModal(false);
                    setEditingScheduledItem(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={savingScheduledEdit}
                  style={{ backgroundColor: '#0284c7', color: '#fff' }}
                  className="font-semibold"
                >
                  {savingScheduledEdit ? 'Saving...' : 'Update Scheduled SMS'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: CREATE / EDIT TEMPLATE
         ───────────────────────────────────────────────────────────── */}
      {showTemplateModal && (
        <div className="sms-modal-overlay">
          <div className="sms-modal-container max-w-lg">
            <div className="sms-modal-header">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <FileText className="w-5 h-5 text-sky-600" />
                {editingTemplate ? 'Edit SMS Template' : 'Create New SMS Template'}
              </h2>
              <button onClick={() => setShowTemplateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="p-6 space-y-4">
              <div>
                <label className="sms-field-label">Template Name *</label>
                <Input
                  placeholder="e.g. Fee Reminder Notice"
                  value={templateForm.name}
                  onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="sms-field-label">Category</label>
                  <select
                    className="sms-select w-full"
                    value={templateForm.category}
                    onChange={(e) => setTemplateForm({ ...templateForm, category: e.target.value })}
                  >
                    <option value="General Notice">General Notice</option>
                    <option value="Examination">Examination</option>
                    <option value="Fee Reminder">Fee Reminder</option>
                    <option value="Attendance">Attendance</option>
                    <option value="PTM">PTM</option>
                    <option value="Academic">Academic</option>
                    <option value="Events">Events</option>
                  </select>
                </div>

                <div>
                  <label className="sms-field-label">DLT Content Template ID</label>
                  <Input
                    placeholder="e.g. 120716000000001"
                    value={templateForm.dltTemplateId}
                    onChange={(e) => setTemplateForm({ ...templateForm, dltTemplateId: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="sms-field-label m-0">Template Text *</label>
                  <span className="text-[11px] font-mono text-slate-500">
                    {templateForm.message.length} chars (<strong>{Math.ceil(templateForm.message.length / 160) || 1} SMS</strong>)
                  </span>
                </div>
                <textarea
                  className="sms-textarea"
                  rows={4}
                  value={templateForm.message}
                  onChange={(e) => setTemplateForm({ ...templateForm, message: e.target.value })}
                  placeholder="Use variables like {student_name}, {exam_date}, {amount}..."
                  required
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Variables will be replaced dynamically when composing.
                </span>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowTemplateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" style={{ backgroundColor: '#0284c7', color: '#fff' }} className="font-semibold">
                  {editingTemplate ? 'Update Template' : 'Save Template'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: PREVIEW SMS
         ───────────────────────────────────────────────────────────── */}
      {showPreviewModal && previewItem && (
        <div className="sms-modal-overlay">
          <div className="sms-modal-container max-w-md">
            <div className="sms-modal-header">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Eye className="w-5 h-5 text-sky-600" /> SMS Preview
              </h2>
              <button onClick={() => setShowPreviewModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-1.5 text-xs text-slate-600">
                <div>
                  <strong className="text-slate-800">Recipient:</strong> +91 {previewItem.recipientPhone} ({previewItem.recipientRole})
                </div>
                <div>
                  <strong className="text-slate-800">Status:</strong> {previewItem.status}
                </div>
                <div>
                  <strong className="text-slate-800">Segments:</strong> {previewItem.smsCount || 1} SMS ({previewItem.message.length} chars)
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">SMS Body</div>
                <div className="p-4 rounded-lg border border-slate-200 bg-white font-mono text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {previewItem.message}
                </div>
              </div>

              <div className="flex justify-end pt-3">
                <Button variant="outline" onClick={() => setShowPreviewModal(false)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

