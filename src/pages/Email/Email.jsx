import React, { useState, useEffect } from 'react';
import {
  Mail,
  Send,
  FileText,
  Server,
  Settings,
  BarChart3,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Search,
  Plus,
  RefreshCw,
  Trash2,
  Edit,
  Eye,
  Check,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  Shield,
  Layers,
  Users,
  Calendar,
  X,
  MailCheck,
  Paperclip,
  ArrowUpRight,
  Info,
  Copy,
  Reply,
  Forward,
  FilePlus2,
  Save
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { emailAPI } from '@/api/email.api';
import { getAllClasses } from '@/api/class.api';
import RichTextEditor from '@/components/RichTextEditor/RichTextEditor';
import './Email.css';

export default function EmailPage() {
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

  // 2. Configuration & Settings State
  const [emailConfig, setEmailConfig] = useState({
    // Account Settings (7 fields per client doc: From Email, Username, Password, mail driver, host, mail port TLS/SSL, encryption)
    mailDriver: 'smtp',
    fromEmail: 'notifications@marvellous.com',
    smtpUser: '',
    smtpPass: '',
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    smtpEncryption: 'tls',
    fromName: 'Marvellous Academy',
    replyTo: '',
    dailyLimit: 2000,
    hourlyLimit: 300,
    footerText: 'Marvellous Academy - All Rights Reserved. If you have questions, please contact school admin.',

    // API Configuration
    apiProvider: 'sendgrid',
    apiKey: '',
    apiSecret: '',
    webhookUrl: '',
    apiEndpoint: 'https://api.sendgrid.com/v3/mail/send',
    apiStatus: 'not_configured',
  });
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [testingConnection, setTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [testingApi, setTestingApi] = useState(false);
  const [apiTestResult, setApiTestResult] = useState(null);
  const [configSaving, setConfigSaving] = useState(false);

  // 3. Templates State
  const [templates, setTemplates] = useState([]);
  const [templateSearch, setTemplateSearch] = useState('');
  const [templateCategory, setTemplateCategory] = useState('all');
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [templateForm, setTemplateForm] = useState({
    name: '',
    subject: '',
    category: 'General Notice',
    body: '',
    variables: ['student_name', 'class_name', 'school_name'],
  });

  // 4. History & Compose State
  const [historyList, setHistoryList] = useState([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(10);
  const [historySearch, setHistorySearch] = useState('');
  const [historyCategory, setHistoryCategory] = useState('all');
  const [historyStatus, setHistoryStatus] = useState('all');
  const [historyRole, setHistoryRole] = useState('all');
  const [attachmentFiles, setAttachmentFiles] = useState([]);
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [composeModeLabel, setComposeModeLabel] = useState('Compose Email Campaign');
  const [availableClasses, setAvailableClasses] = useState([]);

  // Drafts State (persisted in localStorage)
  const [drafts, setDrafts] = useState(() => {
    try {
      const saved = localStorage.getItem('marvellous_email_drafts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [editingDraftId, setEditingDraftId] = useState(null);

  const [composeForm, setComposeForm] = useState({
    targetType: 'all_students',
    className: '',
    customEmails: '',
    category: 'General Notice',
    templateId: '',
    subject: '',
    body: '',
    deliveryType: 'instant',
    scheduledAt: '',
  });
  const [sendingEmail, setSendingEmail] = useState(false);

  // 5. Delivery Reports State
  const [reportsList, setReportsList] = useState([]);
  const [reportsTotal, setReportsTotal] = useState(0);
  const [reportsPage, setReportsPage] = useState(1);
  const [reportsPageSize, setReportsPageSize] = useState(10);
  const [reportsSearch, setReportsSearch] = useState('');
  const [reportsStatus, setReportsStatus] = useState('all');
  const [reportsRole, setReportsRole] = useState('all');

  // Preview Modal
  const [previewItem, setPreviewItem] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Edit Scheduled Email Modal State
  const [editingScheduledItem, setEditingScheduledItem] = useState(null);
  const [showEditScheduledModal, setShowEditScheduledModal] = useState(false);
  const [editScheduledForm, setEditScheduledForm] = useState({
    subject: '',
    body: '',
    category: 'General Notice',
    scheduledAt: '',
  });
  const [savingScheduledEdit, setSavingScheduledEdit] = useState(false);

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

  // Load Initial Data
  useEffect(() => {
    loadDashboard();
    if (isSuperAdmin) loadConfig();
    loadClasses();
    loadTemplates('all', '');
  }, []);

  // Fetch when tab changes
  useEffect(() => {
    if (activeTab === 'dashboard') loadDashboard();
    else if (activeTab === 'templates') loadTemplates();
    else if (activeTab === 'history') loadHistory();
    else if (activeTab === 'reports') loadReports();
  }, [activeTab]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const data = await emailAPI.getDashboardStats();
      if (data?.stats) setDashboardStats(data.stats);
      if (data?.categoryStats) setCategoryStats(data.categoryStats);
      if (data?.recentActivity) setRecentActivity(data.recentActivity);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadConfig = async () => {
    try {
      const cfg = await emailAPI.getConfig();
      if (cfg) setEmailConfig(cfg);
    } catch (e) {
      console.error(e);
    }
  };

  const loadClasses = async () => {
    try {
      const data = await getAllClasses();
      if (Array.isArray(data)) setAvailableClasses(data);
      else if (data?.classes) setAvailableClasses(data.classes);
    } catch (e) {
      console.warn('Error loading classes:', e);
    }
  };

  const loadTemplates = async (cat = templateCategory, search = templateSearch) => {
    try {
      setLoading(true);
      const list = await emailAPI.getTemplates({
        search,
        category: cat,
      });
      setTemplates(list);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async (
    page = historyPage,
    cat = historyCategory,
    stat = historyStatus,
    search = historySearch,
    limit = historyPageSize,
    role = historyRole
  ) => {
    try {
      setLoading(true);
      const data = await emailAPI.getHistory({
        page,
        limit,
        search,
        category: cat,
        status: stat,
        role,
      });
      setHistoryList(data?.logs || []);
      setHistoryTotal(data?.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadReports = async (
    page = reportsPage,
    role = reportsRole,
    stat = reportsStatus,
    search = reportsSearch,
    limit = reportsPageSize
  ) => {
    try {
      setLoading(true);
      const data = await emailAPI.getDeliveryReports({
        page,
        limit,
        search,
        status: stat,
        role,
      });
      setReportsList(data?.reports || []);
      setReportsTotal(data?.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Save Config Handlers
  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      setConfigSaving(true);
      await emailAPI.saveConfig(emailConfig);
      alert('Email configuration and settings updated successfully!');
      loadConfig();
    } catch (err) {
      alert('Failed to save configuration: ' + (err.response?.data?.message || err.message));
    } finally {
      setConfigSaving(false);
    }
  };

  const handleTestConnection = async () => {
    if (!testEmailAddress || !testEmailAddress.includes('@')) {
      alert('Please enter a valid recipient email address for testing.');
      return;
    }
    try {
      setTestingConnection(true);
      setTestResult(null);
      const res = await emailAPI.testConnection({
        testEmail: testEmailAddress,
        mailDriver: emailConfig.mailDriver,
        smtpHost: emailConfig.smtpHost,
        smtpPort: emailConfig.smtpPort,
        smtpUser: emailConfig.smtpUser,
        smtpPass: emailConfig.smtpPass,
        smtpEncryption: emailConfig.smtpEncryption,
      });
      setTestResult({ success: true, message: res.message });
    } catch (err) {
      setTestResult({
        success: false,
        message: err.response?.data?.message || err.message || 'SMTP Test Connection Failed',
      });
    } finally {
      setTestingConnection(false);
    }
  };

  const handleTestApiConnection = async () => {
    if (!emailConfig.apiKey || emailConfig.apiKey.trim() === '') {
      alert('Please enter an API Key / Access Token to test connection.');
      return;
    }
    try {
      setTestingApi(true);
      setApiTestResult(null);
      const res = await emailAPI.testApiConnection({
        apiProvider: emailConfig.apiProvider,
        apiKey: emailConfig.apiKey,
        apiSecret: emailConfig.apiSecret,
        webhookUrl: emailConfig.webhookUrl,
        apiEndpoint: emailConfig.apiEndpoint,
      });
      setApiTestResult({ success: true, message: res.message, details: res.details });
      setEmailConfig((prev) => ({ ...prev, apiStatus: 'connected' }));
    } catch (err) {
      setApiTestResult({
        success: false,
        message: err.response?.data?.message || err.message || 'API connection test failed.',
      });
      setEmailConfig((prev) => ({ ...prev, apiStatus: 'error' }));
    } finally {
      setTestingApi(false);
    }
  };

  // Template Handlers
  const handleOpenCreateTemplate = () => {
    setEditingTemplate(null);
    setTemplateForm({
      name: '',
      subject: '',
      category: 'General Notice',
      body: '',
      variables: ['student_name', 'class_name', 'school_name'],
    });
    setShowTemplateModal(true);
  };

  const handleOpenEditTemplate = (tmpl) => {
    setEditingTemplate(tmpl);
    setTemplateForm({
      name: tmpl.name,
      subject: tmpl.subject,
      category: tmpl.category,
      body: tmpl.body,
      variables: tmpl.variables || [],
    });
    setShowTemplateModal(true);
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    if (!templateForm.name.trim() || !templateForm.subject.trim() || !templateForm.body.trim()) {
      alert('Please fill in Name, Subject and Email Body.');
      return;
    }

    try {
      if (editingTemplate) {
        await emailAPI.updateTemplate(editingTemplate._id, templateForm);
        alert('Template updated successfully!');
      } else {
        await emailAPI.createTemplate(templateForm);
        alert('Template created successfully!');
      }
      setShowTemplateModal(false);
      loadTemplates();
      loadDashboard();
    } catch (err) {
      alert('Error saving template: ' + err.message);
    }
  };

  const handleDeleteTemplate = async (id) => {
    if (!window.confirm('Are you sure you want to delete this template?')) return;
    try {
      await emailAPI.deleteTemplate(id);
      loadTemplates();
      loadDashboard();
    } catch (err) {
      alert('Failed to delete template: ' + err.message);
    }
  };

  const handleInsertVariable = (variableKey) => {
    setTemplateForm((prev) => ({
      ...prev,
      body: prev.body + ` {{${variableKey}}}`,
    }));
  };

  // Compose Email Handlers
  const handleOpenCompose = () => {
    loadTemplates('all', '');
    setEditingDraftId(null);
    setComposeModeLabel('New Email Campaign');
    setComposeForm({
      targetType: 'all_students',
      className: '',
      customEmails: '',
      category: 'General Notice',
      templateId: '',
      subject: '',
      body: '',
      deliveryType: 'instant',
      scheduledAt: '',
    });
    setShowComposeModal(true);
  };

  // Reply / Reply with Template / Forward / Edit as New Handlers
  const handleReplyEmail = (item) => {
    loadTemplates('all', '');
    setEditingDraftId(null);
    setComposeModeLabel('Reply to Email');
    const subj = item.subject || '';
    setComposeForm({
      targetType: 'custom',
      className: '',
      customEmails: item.recipientEmail || '',
      category: item.category || 'General Notice',
      templateId: '',
      subject: subj.toLowerCase().startsWith('re:') ? subj : `Re: ${subj}`,
      body: `<br/><hr/><p style="color:#64748b;font-size:12px;"><strong>--- Original Email (${item.recipientEmail || ''}) ---</strong></p>${item.body || ''}`,
      deliveryType: 'instant',
      scheduledAt: '',
    });
    setShowPreviewModal(false);
    setShowComposeModal(true);
  };

  const handleReplyWithTemplate = (item) => {
    loadTemplates('all', '');
    setEditingDraftId(null);
    setComposeModeLabel('Reply with Template');
    const firstTpl = templates[0];
    const subj = item.subject || '';
    setComposeForm({
      targetType: 'custom',
      className: '',
      customEmails: item.recipientEmail || '',
      category: firstTpl?.category || item.category || 'General Notice',
      templateId: firstTpl?._id || '',
      subject: firstTpl?.subject || (subj.toLowerCase().startsWith('re:') ? subj : `Re: ${subj}`),
      body: firstTpl?.body || '',
      deliveryType: 'instant',
      scheduledAt: '',
    });
    setShowPreviewModal(false);
    setShowComposeModal(true);
  };

  const handleForwardEmail = (item) => {
    loadTemplates('all', '');
    setEditingDraftId(null);
    setComposeModeLabel('Forward Email');
    const subj = item.subject || '';
    setComposeForm({
      targetType: 'custom',
      className: '',
      customEmails: '',
      category: item.category || 'General Notice',
      templateId: '',
      subject: subj.toLowerCase().startsWith('fwd:') ? subj : `Fwd: ${subj}`,
      body: `<br/><hr/><p style="color:#64748b;font-size:12px;"><strong>---------- Forwarded message ----------</strong><br/>To: ${item.recipientEmail || 'N/A'}</p>${item.body || ''}`,
      deliveryType: 'instant',
      scheduledAt: '',
    });
    setShowPreviewModal(false);
    setShowComposeModal(true);
  };

  const handleEditAsNew = (item) => {
    loadTemplates('all', '');
    setEditingDraftId(null);
    setComposeModeLabel('Edit Email as New');
    setComposeForm({
      targetType: item.recipientEmail ? 'custom' : 'all_students',
      className: '',
      customEmails: item.recipientEmail || '',
      category: item.category || 'General Notice',
      templateId: '',
      subject: item.subject || '',
      body: item.body || '',
      deliveryType: 'instant',
      scheduledAt: '',
    });
    setShowPreviewModal(false);
    setShowComposeModal(true);
  };

  // Draft Handlers
  const persistDrafts = (nextDrafts) => {
    setDrafts(nextDrafts);
    try {
      localStorage.setItem('marvellous_email_drafts', JSON.stringify(nextDrafts));
    } catch (_) {}
  };

  const handleSaveAsDraft = () => {
    if (!composeForm.subject.trim() && !composeForm.body.trim()) {
      alert('Please enter a Subject or Email Content before saving as draft.');
      return;
    }
    const now = new Date().toISOString();
    if (editingDraftId) {
      const updated = drafts.map((d) =>
        d.id === editingDraftId ? { ...d, ...composeForm, updatedAt: now } : d
      );
      persistDrafts(updated);
    } else {
      const newDraft = {
        id: `email-draft-${Date.now()}`,
        ...composeForm,
        createdAt: now,
        updatedAt: now,
      };
      persistDrafts([newDraft, ...drafts]);
    }
    setShowComposeModal(false);
    setEditingDraftId(null);
    setActiveTab('drafts');
    alert('Email saved to Drafts!');
  };

  const handleResumeDraft = (draft) => {
    loadTemplates('all', '');
    setEditingDraftId(draft.id);
    setComposeModeLabel('Resume Draft Email');
    setComposeForm({
      targetType: draft.targetType || 'all_students',
      className: draft.className || '',
      customEmails: draft.customEmails || '',
      category: draft.category || 'General Notice',
      templateId: draft.templateId || '',
      subject: draft.subject || '',
      body: draft.body || '',
      deliveryType: draft.deliveryType || 'instant',
      scheduledAt: draft.scheduledAt || '',
    });
    setShowComposeModal(true);
  };

  const handleDeleteDraft = (draftId) => {
    if (!window.confirm('Delete this email draft permanently?')) return;
    persistDrafts(drafts.filter((d) => d.id !== draftId));
  };

  const handleSelectTemplateInCompose = (templateId) => {
    const selected = templates.find((t) => t._id === templateId);
    if (selected) {
      setComposeForm((prev) => ({
        ...prev,
        templateId: selected._id,
        category: selected.category || prev.category,
        subject: selected.subject,
        body: selected.body,
      }));
    } else {
      setComposeForm((prev) => ({ ...prev, templateId: '' }));
    }
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    if (!composeForm.subject.trim() || !composeForm.body.trim()) {
      alert('Please enter Subject and Email Content.');
      return;
    }

    if (composeForm.deliveryType === 'scheduled' && !composeForm.scheduledAt) {
      alert('Please select a Schedule Date & Time.');
      return;
    }

    try {
      setSendingEmail(true);
      let payload = composeForm;
      if (attachmentFiles.length > 0) {
        const fd = new FormData();
        Object.entries(composeForm).forEach(([k, v]) => {
          if (v !== null && v !== undefined) fd.append(k, v);
        });
        attachmentFiles.forEach((file) => fd.append('attachments', file));
        payload = fd;
      }
      const res = await emailAPI.sendEmail(payload);
      alert(res.message || 'Email sent successfully!');
      setShowComposeModal(false);
      setAttachmentFiles([]);
      if (editingDraftId) {
        persistDrafts(drafts.filter((d) => d.id !== editingDraftId));
        setEditingDraftId(null);
      }
      setComposeForm({
        targetType: 'all_students',
        className: '',
        customEmails: '',
        category: 'General Notice',
        templateId: '',
        subject: '',
        body: '',
        deliveryType: 'instant',
        scheduledAt: '',
      });
      setHistoryCategory('all');
      setHistoryStatus('all');
      setHistorySearch('');
      setHistoryPage(1);
      setActiveTab('history');
      loadHistory(1, 'all', 'all', '');
      loadDashboard();
      loadReports(1, 'all', 'all', '');
    } catch (err) {
      alert('Failed to send email: ' + (err.response?.data?.message || err.message));
    } finally {
      setSendingEmail(false);
    }
  };

  const handleResend = async (id, recipientEmail) => {
    if (!window.confirm(`Resend this email to ${recipientEmail || 'recipient'} now?`)) return;
    try {
      const res = await emailAPI.resendEmail(id);
      alert(res.message || 'Email resent successfully');
      loadHistory(historyPage, historyCategory, historyStatus, historySearch);
      loadDashboard();
      loadReports(reportsPage, reportsStatus, reportsRole, reportsSearch);
    } catch (err) {
      alert('Resend failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteLog = async (id) => {
    if (!window.confirm('Delete this email record from history?')) return;
    try {
      await emailAPI.deleteEmailLog(id);
      loadHistory();
      loadReports();
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  };

  const handleOpenEditScheduled = (log) => {
    setEditingScheduledItem(log);
    setEditScheduledForm({
      subject: log.subject || '',
      body: log.body || '',
      category: log.category || 'General Notice',
      scheduledAt: log.scheduledAt ? new Date(log.scheduledAt).toISOString().slice(0, 16) : '',
    });
    setShowEditScheduledModal(true);
  };

  const handleSaveEditScheduled = async (e) => {
    e.preventDefault();
    if (!editScheduledForm.subject.trim() || !editScheduledForm.body.trim()) {
      alert('Please enter Subject and Email Content.');
      return;
    }
    if (!editScheduledForm.scheduledAt) {
      alert('Please enter a future Scheduled Date & Time.');
      return;
    }
    try {
      setSavingScheduledEdit(true);
      const res = await emailAPI.updateScheduledEmail(editingScheduledItem._id, editScheduledForm);
      alert(res.message || 'Scheduled email updated successfully!');
      setShowEditScheduledModal(false);
      setEditingScheduledItem(null);
      loadHistory(historyPage, historyCategory, historyStatus, historySearch);
      loadDashboard();
    } catch (err) {
      alert('Failed to update scheduled email: ' + (err.response?.data?.message || err.message));
    } finally {
      setSavingScheduledEdit(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'delivered':
        return (
          <span className="email-status-badge status-delivered flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Delivered
          </span>
        );
      case 'scheduled':
        return (
          <span className="email-status-badge status-scheduled flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Scheduled
          </span>
        );
      case 'failed':
      case 'bounced':
        return (
          <span className="email-status-badge status-failed flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5" /> Failed
          </span>
        );
      default:
        return (
          <span className="email-status-badge status-sent flex items-center gap-1">
            <Send className="w-3.5 h-3.5" /> Sent
          </span>
        );
    }
  };

  return (
    <div className="email-page">
      {/* Page Header */}
      <div className="email-header">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="email-title flex items-center gap-2">
              <MailCheck className="w-7 h-7 text-indigo-600" /> E-Mail Management
            </h1>
            <Badge
              className={
                isSuperAdmin
                  ? 'bg-purple-100 text-purple-700 hover:bg-purple-100 font-semibold text-xs border border-purple-200'
                  : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-100 font-semibold text-xs border border-indigo-200'
              }
            >
              {isSuperAdmin ? 'Super Admin Master Access' : 'Admin Staff View'}
            </Badge>
          </div>
          <p className="email-subtitle">
            {isSuperAdmin
              ? 'Configure mail gateway, monitor school-wide delivery, manage templates, and review all outgoing emails.'
              : 'Design templates, send notices, and track deliverability for your assigned classes, students & faculty.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={handleOpenCompose}
            style={{ backgroundColor: '#4f46e5', color: '#fff' }}
            className="flex items-center gap-2 shadow-sm font-semibold"
          >
            <Send className="w-4 h-4" /> Compose Email
          </Button>
        </div>
      </div>

      {/* Top Tabs */}
      <div className="email-tab-bar">
        <button
          className={`email-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <BarChart3 className="w-4 h-4" /> Dashboard
        </button>
        <button
          className={`email-tab-btn ${activeTab === 'templates' ? 'active' : ''}`}
          onClick={() => setActiveTab('templates')}
        >
          <FileText className="w-4 h-4" /> Templates
        </button>
        <button
          className={`email-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <Mail className="w-4 h-4" /> All Sent E-Mails
        </button>
        <button
          className={`email-tab-btn ${activeTab === 'drafts' ? 'active' : ''}`}
          onClick={() => setActiveTab('drafts')}
        >
          <FilePlus2 className="w-4 h-4" /> Drafts ({drafts.length})
        </button>
        <button
          className={`email-tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveTab('reports')}
        >
          <CheckCircle2 className="w-4 h-4" /> Delivery Reports
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          1. DASHBOARD VIEW
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'dashboard' && (
        <div className="email-content-view">
          {/* KPI Stat Cards */}
          <div className="email-stats-grid">
            <Card className="email-stat-card">
              <div className="flex items-center justify-between">
                <div>
                  <div className="email-stat-label">Total Processed</div>
                  <div className="email-stat-value">{dashboardStats.totalSent + dashboardStats.failed}</div>
                </div>
                <div className="email-stat-icon bg-indigo-100 text-indigo-600">
                  <Mail className="w-6 h-6" />
                </div>
              </div>
              <div className="email-stat-sub text-slate-500 mt-2">
                {isSuperAdmin ? 'All school outgoing mail campaigns' : 'My outgoing mail campaigns'}
              </div>
            </Card>

            <Card className="email-stat-card">
              <div className="flex items-center justify-between">
                <div>
                  <div className="email-stat-label">Delivered Rate</div>
                  <div className="email-stat-value text-emerald-600">{dashboardStats.deliveryRate}%</div>
                </div>
                <div className="email-stat-icon bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              </div>
              <div className="email-stat-sub text-emerald-600 mt-2 font-medium">
                {dashboardStats.delivered} emails delivered
              </div>
            </Card>

            <Card className="email-stat-card">
              <div className="flex items-center justify-between">
                <div>
                  <div className="email-stat-label">Bounced / Failed</div>
                  <div className="email-stat-value text-rose-600">{dashboardStats.failed}</div>
                </div>
                <div className="email-stat-icon bg-rose-100 text-rose-600">
                  <XCircle className="w-6 h-6" />
                </div>
              </div>
              <div className="email-stat-sub text-slate-500 mt-2">Requires address review</div>
            </Card>

            <Card className="email-stat-card">
              <div className="flex items-center justify-between">
                <div>
                  <div className="email-stat-label">Scheduled Queued</div>
                  <div className="email-stat-value text-blue-600">{dashboardStats.scheduled}</div>
                </div>
                <div className="email-stat-icon bg-blue-100 text-blue-600">
                  <Clock className="w-6 h-6" />
                </div>
              </div>
              <div className="email-stat-sub text-slate-500 mt-2">Pending automated release</div>
            </Card>
          </div>

          {/* Quick Actions & Category Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
            <Card className="p-5 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-800 text-base">Recent Email Activity</h3>
                <Button variant="ghost" size="sm" onClick={() => setActiveTab('history')}>
                  View All <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>

              {recentActivity.length === 0 ? (
                <div className="text-center py-10 text-slate-400">
                  <Mail className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  No emails sent yet. Click "Compose Email" to get started.
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {recentActivity.map((log) => (
                    <div key={log._id} className="py-3 flex items-center justify-between">
                      <div className="min-w-0 pr-4">
                        <div className="font-medium text-slate-800 text-sm truncate">{log.subject}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                          <span>To: {log.recipientEmail}</span>
                          <span>•</span>
                          <span className="capitalize">{log.recipientRole}</span>
                          <span>•</span>
                          <span>{log.category}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {getStatusBadge(log.status)}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setPreviewItem(log);
                            setShowPreviewModal(true);
                          }}
                        >
                          <Eye className="w-4 h-4 text-slate-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h3 className="font-semibold text-gray-800 text-base mb-4">
                {isSuperAdmin ? 'Email Gateway & Limits' : 'Sender Summary'}
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Active Templates</span>
                  <span className="font-semibold text-slate-800">{dashboardStats.templatesCount}</span>
                </div>
                {isSuperAdmin ? (
                  <>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">Daily Quota Limit</span>
                      <span className="font-semibold text-slate-800">{emailConfig.dailyLimit || 2000} / day</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">SMTP Host</span>
                      <span className="font-semibold text-indigo-600 text-xs">{emailConfig.smtpHost || 'Gmail SMTP'}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">Default Sender</span>
                      <span className="font-semibold text-slate-800 text-xs truncate max-w-[150px]">{emailConfig.fromEmail || 'System Default'}</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">My Sent Campaigns</span>
                      <span className="font-semibold text-slate-800">{dashboardStats.totalSent + dashboardStats.failed}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">My Success Rate</span>
                      <span className="font-semibold text-emerald-600">{dashboardStats.deliveryRate}%</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">Account Access</span>
                      <span className="font-semibold text-indigo-600 text-xs uppercase">{userRole}</span>
                    </div>
                  </>
                )}
              </div>

              <hr className="my-4 border-gray-100" />

              <div className="space-y-2">
                <Button
                  className="w-full justify-start text-xs font-semibold"
                  variant="outline"
                  onClick={() => setActiveTab('templates')}
                >
                  <Plus className="w-3.5 h-3.5 mr-2" /> Design New Template
                </Button>
                <Button
                  className="w-full justify-start text-xs font-semibold"
                  variant="outline"
                  onClick={() => setActiveTab('history')}
                >
                  <Mail className="w-3.5 h-3.5 mr-2" /> View Sent History
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          2. EMAIL HISTORY (With Search, Filter, Resend)
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'history' && (
        <div className="email-content-view">
          <div className="email-table-header">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <Input
                  placeholder="Search by recipient or subject..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadHistory(1, historyCategory, historyStatus, historySearch)}
                  className="pl-9 h-10 text-sm"
                />
              </div>

              <select
                className="email-select"
                value={historyCategory}
                onChange={(e) => {
                  const val = e.target.value;
                  setHistoryCategory(val);
                  setHistoryPage(1);
                  loadHistory(1, val, historyStatus, historySearch);
                }}
              >
                <option value="all">All Categories</option>
                <option value="Academic">Academic</option>
                <option value="Examination">Examination</option>
                <option value="Fee Reminder">Fee Reminder</option>
                <option value="General Notice">General Notice</option>
                <option value="PTM">PTM</option>
              </select>

              <select
                className="email-select"
                value={historyStatus}
                onChange={(e) => {
                  const val = e.target.value;
                  setHistoryStatus(val);
                  setHistoryPage(1);
                  loadHistory(1, historyCategory, val, historySearch);
                }}
              >
                <option value="all">All Statuses</option>
                <option value="delivered">Delivered</option>
                <option value="scheduled">Scheduled</option>
                <option value="failed">Failed / Bounced</option>
              </select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => loadHistory(historyPage, historyCategory, historyStatus, historySearch)}
                className="h-10"
                title="Refresh Email History"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>

            <Button
              onClick={handleOpenCompose}
              style={{ backgroundColor: '#4f46e5', color: '#fff' }}
              className="flex items-center gap-2 font-medium"
            >
              <Send className="w-4 h-4" /> Compose Email
            </Button>
          </div>

          {/* Role-Wise Quick Filter Buttons (Doc Line 328) */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            {[
              { key: 'all', label: 'All Roles' },
              { key: 'admin', label: 'Admin' },
              { key: 'teacher', label: 'Teacher' },
              { key: 'parent', label: 'Parent' },
              { key: 'student', label: 'Student' },
              { key: 'custom', label: 'Custom' },
            ].map((rf) => (
              <button
                key={rf.key}
                type="button"
                onClick={() => {
                  setHistoryRole(rf.key);
                  setHistoryPage(1);
                  loadHistory(1, historyCategory, historyStatus, historySearch, historyPageSize, rf.key);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  historyRole === rf.key
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {rf.label}
              </button>
            ))}
          </div>

          <Card className="email-table-card mt-4">
            <div className="overflow-x-auto">
              <table className="email-table">
                <thead>
                  <tr>
                    <th>Recipient</th>
                    <th>Role</th>
                    <th>Subject</th>
                    <th>Category</th>
                    <th>Delivery Type</th>
                    <th>Status</th>
                    {isSuperAdmin && <th>Sender</th>}
                    <th>Date / Time</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={isSuperAdmin ? 9 : 8} className="text-center py-10 text-slate-500">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                        Loading email records...
                      </td>
                    </tr>
                  ) : historyList.length === 0 ? (
                    <tr>
                      <td colSpan={isSuperAdmin ? 9 : 8} className="text-center py-10 text-slate-400">
                        No email history found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    historyList.map((log) => (
                      <tr key={log._id}>
                        <td>
                          <div className="font-medium text-slate-800">{log.recipientEmail}</div>
                          {log.recipientName && (
                            <div className="text-xs text-slate-400">{log.recipientName}</div>
                          )}
                        </td>
                        <td>
                          <span className="email-role-chip capitalize">{log.recipientRole || 'student'}</span>
                        </td>
                        <td className="max-w-[200px] truncate font-medium text-slate-800">
                          {log.subject}
                        </td>
                        <td>
                          <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                            {log.category}
                          </span>
                        </td>
                        <td>
                          <span className="text-xs text-slate-600 capitalize">
                            {log.deliveryType || 'instant'}
                          </span>
                        </td>
                        <td>
                          <div className="flex items-center gap-1.5">
                            {getStatusBadge(log.status)}
                            {log.resendCount > 0 && (
                              <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded-full font-medium">
                                Resent x{log.resendCount}
                              </span>
                            )}
                          </div>
                        </td>
                        {isSuperAdmin && (
                          <td className="text-xs">
                            <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-semibold border border-purple-100">
                              {log.createdBy?.name || 'Super Admin'}
                            </span>
                          </td>
                        )}
                        <td className="text-xs text-slate-500">
                          {log.deliveryType === 'scheduled' && log.scheduledAt
                            ? `Scheduled: ${new Date(log.scheduledAt).toLocaleString()}`
                            : new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setPreviewItem(log);
                                setShowPreviewModal(true);
                              }}
                              title="Preview Content"
                            >
                              <Eye className="w-4 h-4 text-slate-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleReplyEmail(log)}
                              title="Reply"
                              className="hover:bg-indigo-50"
                            >
                              <Reply className="w-4 h-4 text-indigo-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleForwardEmail(log)}
                              title="Forward"
                              className="hover:bg-sky-50"
                            >
                              <Forward className="w-4 h-4 text-sky-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditAsNew(log)}
                              title="Edit as New"
                              className="hover:bg-emerald-50"
                            >
                              <FilePlus2 className="w-4 h-4 text-emerald-600" />
                            </Button>
                            {log.status === 'scheduled' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenEditScheduled(log)}
                                title="Edit Scheduled Email"
                                className="hover:bg-indigo-50"
                              >
                                <Edit className="w-4 h-4 text-indigo-600" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleResend(log._id, log.recipientEmail)}
                              title="Resend email to this recipient"
                              className="hover:bg-amber-50"
                            >
                              <RefreshCw className="w-4 h-4 text-amber-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteLog(log._id)}
                              title="Delete Record"
                            >
                              <Trash2 className="w-4 h-4 text-rose-500" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* History Pagination Bar */}
            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex items-center gap-3">
                <div>
                  Showing{' '}
                  <span className="font-semibold text-slate-800">
                    {historyTotal === 0 ? 0 : (historyPage - 1) * historyPageSize + 1}
                  </span>{' '}
                  to{' '}
                  <span className="font-semibold text-slate-800">
                    {Math.min(historyPage * historyPageSize, historyTotal)}
                  </span>{' '}
                  of <span className="font-semibold text-slate-800">{historyTotal}</span> entries
                </div>
                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
                  <span>Show:</span>
                  <select
                    value={historyPageSize}
                    onChange={(e) => {
                      const nextSize = Number(e.target.value);
                      setHistoryPageSize(nextSize);
                      setHistoryPage(1);
                      loadHistory(1, historyCategory, historyStatus, historySearch, nextSize);
                    }}
                    className="h-7 px-2 border border-slate-200 rounded text-xs bg-white text-slate-700 font-medium cursor-pointer"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                    <option value={200}>200</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const prev = Math.max(1, historyPage - 1);
                    setHistoryPage(prev);
                    loadHistory(prev, historyCategory, historyStatus, historySearch, historyPageSize);
                  }}
                  disabled={historyPage <= 1}
                  className="h-8 text-xs font-semibold"
                >
                  <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Previous
                </Button>
                <span className="px-2 font-medium">
                  Page {historyPage} of {Math.max(1, Math.ceil(historyTotal / historyPageSize))}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const maxP = Math.max(1, Math.ceil(historyTotal / historyPageSize));
                    const next = Math.min(maxP, historyPage + 1);
                    setHistoryPage(next);
                    loadHistory(next, historyCategory, historyStatus, historySearch, historyPageSize);
                  }}
                  disabled={historyPage >= Math.max(1, Math.ceil(historyTotal / historyPageSize))}
                  className="h-8 text-xs font-semibold"
                >
                  Next <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          2B. DRAFTS VIEW
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'drafts' && (
        <div className="email-content-view space-y-4">
          <div className="flex items-center justify-between bg-slate-50 border border-slate-200 p-4 rounded-xl">
            <div>
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                Saved Email Drafts
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                  {drafts.length} Draft{drafts.length !== 1 ? 's' : ''}
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Resume, edit, or send your saved email drafts anytime.
              </p>
            </div>
            <Button
              onClick={handleOpenCompose}
              style={{ backgroundColor: '#4f46e5', color: '#fff' }}
              className="flex items-center gap-2 text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> New Email
            </Button>
          </div>

          {drafts.length === 0 ? (
            <Card className="p-10 text-center text-slate-400">
              <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="font-semibold text-slate-600">No Email Drafts Saved</p>
              <p className="text-xs mt-1">Click "New Email" and use "Save as Draft" to store incomplete emails here.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {drafts.map((draft) => (
                <Card key={draft.id} className="p-4 flex flex-col justify-between gap-3 border border-slate-200 hover:border-indigo-300 transition-all">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px]">
                        {draft.category || 'General Notice'}
                      </Badge>
                      <span className="text-[11px] text-slate-400">
                        {draft.updatedAt ? new Date(draft.updatedAt).toLocaleDateString() : 'Recent'}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm truncate mb-1">
                      {draft.subject || '(No Subject)'}
                    </h4>
                    <p className="text-xs text-slate-500 line-clamp-2 mb-2">
                      {String(draft.body || '').replace(/<[^>]*>/g, ' ').trim() || 'No email content yet.'}
                    </p>
                    <div className="text-[11px] text-slate-500 bg-slate-50 px-2 py-1 rounded border border-slate-100 truncate">
                      Target: <span className="font-semibold text-slate-700">{draft.customEmails || draft.targetType}</span>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleResumeDraft(draft)}
                      style={{ backgroundColor: '#4f46e5', color: '#fff' }}
                      className="flex-1 text-xs font-semibold h-9"
                    >
                      <Edit className="w-3.5 h-3.5 mr-1.5" /> Resume Draft
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteDraft(draft.id)}
                      className="h-9 px-2.5 text-rose-600 border-slate-200 hover:bg-rose-50"
                      title="Delete Draft"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          3. TEMPLATES VIEW
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'templates' && (
        <div className="email-content-view">
          <div className="email-table-header">
            <div className="flex items-center gap-3 flex-1">
              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <Input
                  placeholder="Search templates by title or subject..."
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadTemplates()}
                  className="pl-9 h-10 text-sm"
                />
              </div>

              <select
                className="email-select"
                value={templateCategory}
                onChange={(e) => {
                  setTemplateCategory(e.target.value);
                  setTimeout(loadTemplates, 0);
                }}
              >
                <option value="all">All Categories</option>
                <option value="Academic">Academic</option>
                <option value="Examination">Examination</option>
                <option value="Fee Reminder">Fee Reminder</option>
                <option value="General Notice">General Notice</option>
                <option value="PTM">PTM</option>
                <option value="Events">Events</option>
              </select>
            </div>

            <Button
              onClick={handleOpenCreateTemplate}
              style={{ backgroundColor: '#4f46e5', color: '#fff' }}
              className="flex items-center gap-2 font-medium"
            >
              <Plus className="w-4 h-4" /> Create New Template
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
            {templates.map((tmpl) => (
              <Card key={tmpl._id} className="email-template-card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {tmpl.category}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditTemplate(tmpl)}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 transition"
                        title="Edit Template"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteTemplate(tmpl._id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 transition"
                        title="Delete Template"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-bold text-slate-800 text-base mb-1">{tmpl.name}</h3>
                  <p className="text-xs text-slate-500 mb-3 truncate font-medium">Subject: {tmpl.subject}</p>

                  <div
                    className="email-template-body-preview text-xs text-slate-600 line-clamp-4 bg-slate-50 p-3 rounded border border-slate-100"
                    dangerouslySetInnerHTML={{ __html: tmpl.body }}
                  />
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-indigo-600 hover:bg-indigo-50"
                    onClick={() => {
                      setComposeForm((prev) => ({
                        ...prev,
                        templateId: tmpl._id,
                        category: tmpl.category,
                        subject: tmpl.subject,
                        body: tmpl.body,
                      }));
                      setShowComposeModal(true);
                    }}
                  >
                    <Send className="w-3.5 h-3.5 mr-1.5" /> Use This Template
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          4. DELIVERY REPORTS VIEW
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'reports' && (
        <div className="email-content-view">
          <div className="email-table-header">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <Input
                  placeholder="Search by recipient email or subject..."
                  value={reportsSearch}
                  onChange={(e) => setReportsSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadReports()}
                  className="pl-9 h-10 text-sm"
                />
              </div>

              <select
                className="email-select"
                value={reportsRole}
                onChange={(e) => {
                  const val = e.target.value;
                  setReportsRole(val);
                  setReportsPage(1);
                  loadReports(1, val, reportsStatus, reportsSearch);
                }}
              >
                <option value="all">All Roles</option>
                <option value="student">Student</option>
                <option value="parent">Parent</option>
                <option value="teacher">Teacher</option>
                <option value="school_management">School Management</option>
                <option value="custom">Custom Recipient</option>
              </select>

              <select
                className="email-select"
                value={reportsStatus}
                onChange={(e) => {
                  const val = e.target.value;
                  setReportsStatus(val);
                  setReportsPage(1);
                  loadReports(1, reportsRole, val, reportsSearch);
                }}
              >
                <option value="all">All Statuses</option>
                <option value="delivered">Delivered</option>
                <option value="failed">Failed / Bounced</option>
                <option value="scheduled">Scheduled</option>
              </select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => loadReports(reportsPage, reportsRole, reportsStatus, reportsSearch)}
                className="h-10"
                title="Refresh Delivery Reports"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          <Card className="email-table-card mt-4">
            <div className="overflow-x-auto">
              <table className="email-table">
                <thead>
                  <tr>
                    <th>Recipient Email</th>
                    <th>Target Role</th>
                    <th>Email Subject</th>
                    <th>Status</th>
                    {isSuperAdmin && <th>Dispatched By</th>}
                    <th>Delivery Timestamp</th>
                    <th>Error / Notes</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={isSuperAdmin ? 8 : 7} className="text-center py-10 text-slate-500">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                        Loading delivery reports...
                      </td>
                    </tr>
                  ) : reportsList.length === 0 ? (
                    <tr>
                      <td colSpan={isSuperAdmin ? 8 : 7} className="text-center py-10 text-slate-400">
                        No delivery logs found.
                      </td>
                    </tr>
                  ) : (
                    reportsList.map((rep) => (
                      <tr key={rep._id}>
                        <td className="font-medium text-slate-800">{rep.recipientEmail}</td>
                        <td>
                          <span className="email-role-chip capitalize">{rep.recipientRole || 'student'}</span>
                        </td>
                        <td className="max-w-[220px] truncate">{rep.subject}</td>
                        <td>{getStatusBadge(rep.status)}</td>
                        {isSuperAdmin && (
                          <td className="text-xs">
                            <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-semibold border border-purple-100">
                              {rep.createdBy?.name || 'Super Admin'}
                            </span>
                          </td>
                        )}
                        <td className="text-xs text-slate-500">
                          {rep.deliveredAt
                            ? new Date(rep.deliveredAt).toLocaleString()
                            : rep.sentAt
                            ? new Date(rep.sentAt).toLocaleString()
                            : new Date(rep.createdAt).toLocaleString()}
                        </td>
                        <td className="text-xs max-w-[180px] truncate text-rose-600">
                          {rep.errorMessage || '—'}
                        </td>
                        <td className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setPreviewItem(rep);
                              setShowPreviewModal(true);
                            }}
                          >
                            <Eye className="w-4 h-4 text-slate-500" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Delivery Reports Pagination Bar */}
            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex items-center gap-3">
                <div>
                  Showing{' '}
                  <span className="font-semibold text-slate-800">
                    {reportsTotal === 0 ? 0 : (reportsPage - 1) * reportsPageSize + 1}
                  </span>{' '}
                  to{' '}
                  <span className="font-semibold text-slate-800">
                    {Math.min(reportsPage * reportsPageSize, reportsTotal)}
                  </span>{' '}
                  of <span className="font-semibold text-slate-800">{reportsTotal}</span> entries
                </div>
                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
                  <span>Show:</span>
                  <select
                    value={reportsPageSize}
                    onChange={(e) => {
                      const nextSize = Number(e.target.value);
                      setReportsPageSize(nextSize);
                      setReportsPage(1);
                      loadReports(1, reportsRole, reportsStatus, reportsSearch, nextSize);
                    }}
                    className="h-7 px-2 border border-slate-200 rounded text-xs bg-white text-slate-700 font-medium cursor-pointer"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                    <option value={200}>200</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const prev = Math.max(1, reportsPage - 1);
                    setReportsPage(prev);
                    loadReports(prev, reportsRole, reportsStatus, reportsSearch, reportsPageSize);
                  }}
                  disabled={reportsPage <= 1}
                  className="h-8 text-xs font-semibold"
                >
                  <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Previous
                </Button>
                <span className="px-2 font-medium">
                  Page {reportsPage} of {Math.max(1, Math.ceil(reportsTotal / reportsPageSize))}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const maxP = Math.max(1, Math.ceil(reportsTotal / reportsPageSize));
                    const next = Math.min(maxP, reportsPage + 1);
                    setReportsPage(next);
                    loadReports(next, reportsRole, reportsStatus, reportsSearch, reportsPageSize);
                  }}
                  disabled={reportsPage >= Math.max(1, Math.ceil(reportsTotal / reportsPageSize))}
                  className="h-8 text-xs font-semibold"
                >
                  Next <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}



      {/* ─────────────────────────────────────────────────────────────
          MODAL: COMPOSE EMAIL
         ───────────────────────────────────────────────────────────── */}
      {showComposeModal && (
        <div className="email-modal-overlay">
          <div className="email-modal-container max-w-2xl">
            <div className="email-modal-header">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Send className="w-5 h-5 text-indigo-600" /> {composeModeLabel}
              </h2>
              <button onClick={() => setShowComposeModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendEmail} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="email-field-label">Recipient Audience Target *</label>
                  <select
                    className="email-select w-full"
                    value={composeForm.targetType}
                    onChange={(e) => setComposeForm({ ...composeForm, targetType: e.target.value })}
                  >
                    <option value="all_students">All Students</option>
                    <option value="all_teachers">All Teachers & Faculty</option>
                    <option value="all_parents">All Parents</option>
                    <option value="all_management">School Management & Staff</option>
                    <option value="class">Class / Batch Wise</option>
                    <option value="custom">Custom Recipient List</option>
                  </select>
                </div>

                <div>
                  <label className="email-field-label">Category</label>
                  <select
                    className="email-select w-full"
                    value={composeForm.category}
                    onChange={(e) => setComposeForm({ ...composeForm, category: e.target.value })}
                  >
                    <option value="General Notice">General Notice</option>
                    <option value="Academic">Academic Notice</option>
                    <option value="Examination">Examination Alert</option>
                    <option value="Fee Reminder">Fee Reminder</option>
                    <option value="PTM">PTM Schedule</option>
                    <option value="Events">School Events</option>
                  </select>
                </div>
              </div>

              {composeForm.targetType === 'class' && (
                <div>
                  <label className="email-field-label">Select Class *</label>
                  <select
                    className="email-select w-full"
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
                  <label className="email-field-label">Custom Email Addresses (comma separated) *</label>
                  <Input
                    placeholder="user1@example.com, user2@example.com"
                    value={composeForm.customEmails}
                    onChange={(e) => setComposeForm({ ...composeForm, customEmails: e.target.value })}
                    required
                  />
                </div>
              )}

              <div>
                <label className="email-field-label">Load From Template (Optional)</label>
                <select
                  className="email-select w-full"
                  value={composeForm.templateId}
                  onChange={(e) => handleSelectTemplateInCompose(e.target.value)}
                >
                  <option value="">-- Choose an existing template or compose blank --</option>
                  {templates.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name} ({t.category})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="email-field-label">Subject Line *</label>
                <Input
                  placeholder="e.g. Important Update regarding Upcoming Examinations"
                  value={composeForm.subject}
                  onChange={(e) => setComposeForm({ ...composeForm, subject: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="email-field-label mb-1.5">Email Content *</label>
                <RichTextEditor
                  value={composeForm.body}
                  onChange={(content) => setComposeForm((prev) => ({ ...prev, body: content }))}
                  placeholder="Type your email content here..."
                  minHeight="220px"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="email-field-label">Delivery Schedule</label>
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
                      Schedule for Later
                    </label>
                  </div>
                </div>

                {composeForm.deliveryType === 'scheduled' && (
                  <div>
                    <label className="email-field-label">Schedule Date & Time *</label>
                    <Input
                      type="datetime-local"
                      value={composeForm.scheduledAt}
                      onChange={(e) => setComposeForm({ ...composeForm, scheduledAt: e.target.value })}
                      required
                    />
                  </div>
                )}

                <div>
                  <label className="email-field-label flex items-center gap-1.5 mb-1">
                    <Paperclip className="w-3.5 h-3.5 text-indigo-600" /> Attachments (Optional, up to 5 files)
                  </label>
                  <Input
                    type="file"
                    multiple
                    onChange={(e) => setAttachmentFiles(Array.from(e.target.files || []))}
                    className="text-xs cursor-pointer"
                  />
                  {attachmentFiles.length > 0 && (
                    <p className="text-[11px] text-indigo-600 font-medium mt-1">
                      {attachmentFiles.length} file(s) attached: {attachmentFiles.map((f) => f.name).join(', ')}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSaveAsDraft}
                  className="border-amber-300 text-amber-700 hover:bg-amber-50 font-semibold flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Save as Draft
                </Button>
                <div className="flex items-center gap-3">
                  <Button type="button" variant="outline" onClick={() => setShowComposeModal(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={sendingEmail}
                    style={{ backgroundColor: '#4f46e5', color: '#fff' }}
                    className="font-semibold"
                  >
                    {sendingEmail
                      ? 'Processing...'
                      : composeForm.deliveryType === 'scheduled'
                      ? 'Schedule Campaign'
                      : 'Send Emails Now'}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: CREATE / EDIT TEMPLATE
         ───────────────────────────────────────────────────────────── */}
      {showTemplateModal && (
        <div className="email-modal-overlay">
          <div className="email-modal-container max-w-xl">
            <div className="email-modal-header">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                {editingTemplate ? 'Edit Template' : 'Create Email Template'}
              </h2>
              <button onClick={() => setShowTemplateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="p-6 space-y-4">
              <div>
                <label className="email-field-label">Template Name *</label>
                <Input
                  placeholder="e.g. Term Exam Instructions Template"
                  value={templateForm.name}
                  onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="email-field-label">Category</label>
                  <select
                    className="email-select w-full"
                    value={templateForm.category}
                    onChange={(e) => setTemplateForm({ ...templateForm, category: e.target.value })}
                  >
                    <option value="General Notice">General Notice</option>
                    <option value="Academic">Academic</option>
                    <option value="Examination">Examination</option>
                    <option value="Fee Reminder">Fee Reminder</option>
                    <option value="PTM">PTM</option>
                    <option value="Events">Events</option>
                  </select>
                </div>

                <div>
                  <label className="email-field-label">Subject Line *</label>
                  <Input
                    placeholder="e.g. Examination Schedule - Action Required"
                    value={templateForm.subject}
                    onChange={(e) => setTemplateForm({ ...templateForm, subject: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="email-field-label mb-1.5">Template Content *</label>
                <RichTextEditor
                  value={templateForm.body}
                  onChange={(content) => setTemplateForm((prev) => ({ ...prev, body: content }))}
                  placeholder="Design your email template here..."
                  minHeight="240px"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowTemplateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" style={{ backgroundColor: '#4f46e5', color: '#fff' }} className="font-semibold">
                  {editingTemplate ? 'Update Template' : 'Save Template'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: PREVIEW EMAIL
         ───────────────────────────────────────────────────────────── */}
      {showPreviewModal && previewItem && (
        <div className="email-modal-overlay">
          <div className="email-modal-container max-w-lg">
            <div className="email-modal-header">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Eye className="w-5 h-5 text-indigo-600" /> Email Preview
              </h2>
              <button onClick={() => setShowPreviewModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-1.5 text-xs text-slate-600">
                <div>
                  <strong className="text-slate-800">To:</strong> {previewItem.recipientEmail} ({previewItem.recipientRole})
                </div>
                <div>
                  <strong className="text-slate-800">Subject:</strong> {previewItem.subject}
                </div>
                <div>
                  <strong className="text-slate-800">Status:</strong> {previewItem.status}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Email Body</div>
                <div
                  className="p-4 rounded-lg border border-slate-200 bg-white min-h-[160px] text-sm text-slate-800 overflow-y-auto max-h-[300px]"
                  dangerouslySetInnerHTML={{ __html: previewItem.body }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleReplyEmail(previewItem)}
                    className="text-xs font-semibold text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                  >
                    <Reply className="w-3.5 h-3.5 mr-1" /> Reply
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleReplyWithTemplate(previewItem)}
                    className="text-xs font-semibold text-purple-700 border-purple-200 hover:bg-purple-50"
                  >
                    <FileText className="w-3.5 h-3.5 mr-1" /> Reply with Template
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleForwardEmail(previewItem)}
                    className="text-xs font-semibold text-sky-700 border-sky-200 hover:bg-sky-50"
                  >
                    <Forward className="w-3.5 h-3.5 mr-1" /> Forward
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleEditAsNew(previewItem)}
                    className="text-xs font-semibold text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                  >
                    <FilePlus2 className="w-3.5 h-3.5 mr-1" /> Edit as New
                  </Button>
                </div>
                <Button variant="outline" size="sm" onClick={() => setShowPreviewModal(false)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: EDIT SCHEDULED EMAIL (Hidden once delivered)
         ───────────────────────────────────────────────────────────── */}
      {showEditScheduledModal && editingScheduledItem && (
        <div className="email-modal-overlay">
          <div className="email-modal-container max-w-2xl">
            <div className="email-modal-header">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Edit className="w-5 h-5 text-indigo-600" /> Edit Scheduled Email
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
              <div className="bg-indigo-50/60 p-3 rounded-lg border border-indigo-100 text-xs text-indigo-900 flex items-center justify-between">
                <div>
                  <span className="font-semibold">Recipient:</span> {editingScheduledItem.recipientEmail} ({editingScheduledItem.recipientRole})
                </div>
                <Badge className="bg-amber-100 text-amber-800 border-amber-200">Pending Schedule</Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="email-field-label">Category</label>
                  <select
                    className="email-select w-full"
                    value={editScheduledForm.category}
                    onChange={(e) => setEditScheduledForm({ ...editScheduledForm, category: e.target.value })}
                  >
                    <option value="General Notice">General Notice</option>
                    <option value="Academic">Academic Notice</option>
                    <option value="Examination">Examination Alert</option>
                    <option value="Fee Reminder">Fee Reminder</option>
                    <option value="PTM">PTM Schedule</option>
                    <option value="Events">School Events</option>
                  </select>
                </div>

                <div>
                  <label className="email-field-label">Reschedule Date & Time *</label>
                  <Input
                    type="datetime-local"
                    value={editScheduledForm.scheduledAt}
                    onChange={(e) => setEditScheduledForm({ ...editScheduledForm, scheduledAt: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="email-field-label">Subject Line *</label>
                <Input
                  value={editScheduledForm.subject}
                  onChange={(e) => setEditScheduledForm({ ...editScheduledForm, subject: e.target.value })}
                  placeholder="e.g. Updated Exam Timings"
                  required
                />
              </div>

              <div>
                <label className="email-field-label mb-1.5">Email Content *</label>
                <RichTextEditor
                  value={editScheduledForm.body}
                  onChange={(content) => setEditScheduledForm((prev) => ({ ...prev, body: content }))}
                  placeholder="Type your email content here..."
                  minHeight="220px"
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
                  style={{ backgroundColor: '#4f46e5', color: '#fff' }}
                  className="font-semibold"
                >
                  {savingScheduledEdit ? 'Saving Changes...' : 'Update Scheduled Email'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
