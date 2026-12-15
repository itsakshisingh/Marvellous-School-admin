import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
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
  Check,
  CheckCheck,
  AlertCircle,
  ExternalLink,
  Users,
  Calendar,
  X,
  Copy,
  Info,
  Smartphone,
  ShieldCheck,
  Eye,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { whatsappAPI } from '@/api/whatsapp.api';
import './WhatsApp.css';

export default function WhatsAppPage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);

  // 1. Dashboard State
  const [dashboardStats, setDashboardStats] = useState({
    totalSent: 0,
    delivered: 0,
    read: 0,
    failed: 0,
    scheduled: 0,
    deliveryRate: 100,
    readRate: 0,
    templatesCount: 0,
  });
  const [roleStats, setRoleStats] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);

  // 2. Settings & Gateway State
  const [waConfig, setWaConfig] = useState({
    provider: 'wamitra',
    wamitraApiKey: '',
    phoneNumberId: '',
    wabaId: '',
    accessToken: '',
    apiVersion: 'v20.0',
    apiUrl: 'https://waba.wamitra.in/api/v1',
    webhookVerifyToken: 'marvellous_wa_secret_2026',
    businessName: 'Marvellous Academy',
    businessPhone: '',
    dailyLimit: 1000,
    isEnabled: true,
  });
  const [showToken, setShowToken] = useState(false);
  const [testPhoneNumber, setTestPhoneNumber] = useState('');
  const [testingConnection, setTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [configSaving, setConfigSaving] = useState(false);
  const [walletInfo, setWalletInfo] = useState(null);
  const [syncingTemplates, setSyncingTemplates] = useState(false);

  const isSuperAdmin = (() => {
    try {
      const u = JSON.parse(localStorage.getItem('user') || '{}');
      return (u.role || localStorage.getItem('userRole') || '').toLowerCase() === 'super_admin';
    } catch {
      return false;
    }
  })();

  // 3. Templates State
  const [templates, setTemplates] = useState([]);
  const [templateSearch, setTemplateSearch] = useState('');
  const [templateCategory, setTemplateCategory] = useState('all');
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [templateForm, setTemplateForm] = useState({
    name: '',
    displayName: '',
    category: 'UTILITY',
    language: 'en',
    headerType: 'NONE',
    headerContent: '',
    body: '',
    footer: 'Right Guide Academy',
    buttons: [],
  });

  // 4. History & Compose State
  const [historyList, setHistoryList] = useState([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatus, setHistoryStatus] = useState('all');
  const [historyRole, setHistoryRole] = useState('all');

  const [composeForm, setComposeForm] = useState({
    targetType: 'all_students',
    className: '',
    customNumbers: '',
    templateId: '',
    templateName: '',
    variables: [],
    customMessage: '',
    deliveryType: 'instant',
    scheduledAt: '',
  });
  const [selectedTemplateObj, setSelectedTemplateObj] = useState(null);
  const [variableInputs, setVariableInputs] = useState({});
  const [sendingMessage, setSendingMessage] = useState(false);

  // Initial Load
  useEffect(() => {
    loadDashboard();
    loadTemplates();
    loadWallet();
    if (isSuperAdmin) loadConfig();
  }, []);

  useEffect(() => {
    if (activeTab === 'dashboard') {
      loadDashboard();
      loadWallet();
    } else if (activeTab === 'templates') loadTemplates();
    else if (activeTab === 'history') loadHistory(1, historyStatus, historyRole, historySearch);
    else if (activeTab === 'settings' && isSuperAdmin) {
      loadConfig();
      loadWallet();
    }
  }, [activeTab]);

  const loadWallet = async () => {
    try {
      const res = await whatsappAPI.getWallet();
      if (res && res.success) {
        setWalletInfo(res.wallet);
      } else {
        setWalletInfo(null);
      }
    } catch (err) {
      setWalletInfo(null);
    }
  };

  // Data Fetchers
  const loadDashboard = async () => {
    setLoading(true);
    try {
      const data = await whatsappAPI.getDashboardStats();
      if (data.stats) setDashboardStats(data.stats);
      if (data.roleStats) setRoleStats(data.roleStats);
      if (data.recentActivity) setRecentActivity(data.recentActivity);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadTemplates = async (cat = templateCategory, search = templateSearch) => {
    try {
      const list = await whatsappAPI.getTemplates({ category: cat, search });
      setTemplates(list);
      if (list.length > 0 && !selectedTemplateObj) {
        setSelectedTemplateObj(list[0]);
        setComposeForm((prev) => ({
          ...prev,
          templateId: list[0]._id,
          templateName: list[0].name,
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadConfig = async () => {
    try {
      const cfg = await whatsappAPI.getConfig();
      if (cfg) setWaConfig(cfg);
    } catch (err) {
      console.error(err);
    }
  };

  const loadHistory = async (page = 1, status = historyStatus, role = historyRole, search = historySearch) => {
    setLoading(true);
    try {
      const data = await whatsappAPI.getHistory({
        page,
        limit: 15,
        status,
        recipientRole: role,
        search,
      });
      setHistoryList(data.logs || []);
      setHistoryTotal(data.total || 0);
      setHistoryPage(data.page || 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Config Handlers
  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setConfigSaving(true);
    try {
      const res = await whatsappAPI.saveConfig(waConfig);
      alert(res.message || 'WhatsApp API configuration saved successfully');
      loadConfig();
    } catch (err) {
      alert('Failed to save config: ' + (err.response?.data?.message || err.message));
    } finally {
      setConfigSaving(false);
    }
  };

  const handleTestConnection = async () => {
    if (waConfig.provider !== 'wamitra' && !testPhoneNumber) {
      alert('Please enter a valid 10-digit phone number for testing.');
      return;
    }
    setTestingConnection(true);
    setTestResult(null);
    try {
      const res = await whatsappAPI.testConnection({
        provider: waConfig.provider || 'wamitra',
        apiUrl: waConfig.apiUrl,
        wamitraApiKey: waConfig.wamitraApiKey,
        testPhone: testPhoneNumber,
        phoneNumberId: waConfig.phoneNumberId,
        accessToken: waConfig.accessToken,
        wabaId: waConfig.wabaId,
      });
      setTestResult({ success: true, message: res.message, details: res.details });
      loadWallet();
    } catch (err) {
      setTestResult({
        success: false,
        message: err.response?.data?.message || err.message,
        details: err.response?.data?.details || null,
      });
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSyncTemplates = async () => {
    setSyncingTemplates(true);
    try {
      const res = await whatsappAPI.syncTemplates();
      alert(res.message || 'Templates synced from Wamitra / Meta!');
      loadTemplates();
      loadDashboard();
    } catch (err) {
      alert('Sync failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setSyncingTemplates(false);
    }
  };

  // Template Handlers
  const handleOpenCreateTemplate = () => {
    setEditingTemplate(null);
    setTemplateForm({
      name: '',
      displayName: '',
      category: 'UTILITY',
      language: 'en',
      headerType: 'NONE',
      headerContent: '',
      body: 'Dear {{1}}, your notification regarding {{2}} is received.',
      footer: 'Right Guide Academy',
      buttons: [],
    });
    setShowTemplateModal(true);
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    try {
      if (editingTemplate) {
        await whatsappAPI.updateTemplate(editingTemplate._id, templateForm);
        alert('WhatsApp Template updated successfully');
      } else {
        await whatsappAPI.createTemplate(templateForm);
        alert('WhatsApp Template created successfully');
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
      await whatsappAPI.deleteTemplate(id);
      loadTemplates();
    } catch (err) {
      alert('Failed to delete template: ' + err.message);
    }
  };

  const handleSelectTemplateForCompose = (tmpl) => {
    setSelectedTemplateObj(tmpl);
    setComposeForm((prev) => ({
      ...prev,
      templateId: tmpl._id,
      templateName: tmpl.name,
    }));
    setVariableInputs({});
  };

  // Send WhatsApp Message Handler
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!composeForm.templateId && !composeForm.templateName) {
      alert('Please select a WhatsApp template.');
      return;
    }

    if (composeForm.targetType === 'custom' && !composeForm.customNumbers) {
      alert('Please enter at least one recipient phone number.');
      return;
    }

    // Convert variables object to ordered array
    const varsCount = (selectedTemplateObj?.variables || []).length;
    const varsArray = [];
    for (let i = 0; i < varsCount; i++) {
      varsArray.push(variableInputs[i] || `Sample_${i + 1}`);
    }

    setSendingMessage(true);
    try {
      const payload = {
        ...composeForm,
        variables: varsArray,
      };
      const res = await whatsappAPI.sendWhatsAppMessage(payload);
      alert(res.message || 'WhatsApp message dispatched successfully!');
      setActiveTab('history');
      loadHistory(1, 'all', 'all', '');
      loadDashboard();
    } catch (err) {
      alert('Failed to send WhatsApp message: ' + (err.response?.data?.message || err.message));
    } finally {
      setSendingMessage(false);
    }
  };

  const handleResend = async (logId) => {
    if (!window.confirm('Resend this WhatsApp message?')) return;
    try {
      const res = await whatsappAPI.resendMessage(logId);
      alert(res.message || 'Resent successfully');
      loadHistory(historyPage);
      loadDashboard();
    } catch (err) {
      alert('Resend failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteLog = async (logId) => {
    if (!window.confirm('Delete this message log?')) return;
    try {
      await whatsappAPI.deleteLog(logId);
      loadHistory(historyPage);
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  };

  // Live WhatsApp Preview Text Generator
  const getPreviewText = () => {
    if (!selectedTemplateObj) return 'Select a template to preview message...';
    let text = selectedTemplateObj.body || '';
    (selectedTemplateObj.variables || []).forEach((v, idx) => {
      const val = variableInputs[idx] || `[${v}]`;
      text = text.replace(new RegExp(`\\{\\{${idx + 1}\\}\\}`, 'g'), val);
    });
    return text;
  };

  return (
    <div className="whatsapp-page">
      {/* Header */}
      <div className="wa-header">
        <div className="wa-title-area">
          <div className="wa-badge-icon">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h1 className="wa-title">WhatsApp Business API</h1>
            <p className="wa-subtitle">
              Meta Cloud API messaging, official template broadcasts & real-time Blue Tick read receipts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {walletInfo && (
            <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>
                Wallet: ₹{walletInfo.balance ?? walletInfo.wallet_balance ?? walletInfo.data?.balance ?? '0.00'}
              </span>
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (activeTab === 'dashboard') {
                loadDashboard();
                loadWallet();
              } else if (activeTab === 'templates') loadTemplates();
              else if (activeTab === 'history') loadHistory(historyPage);
              else if (activeTab === 'settings') {
                loadConfig();
                loadWallet();
              }
            }}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button
            onClick={() => setActiveTab('compose')}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
          >
            <Send className="w-4 h-4 mr-2" />
            Send WhatsApp
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="wa-tab-bar">
        <button
          className={`wa-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <BarChart3 className="w-4 h-4" /> Dashboard
        </button>
        <button
          className={`wa-tab-btn ${activeTab === 'compose' ? 'active' : ''}`}
          onClick={() => setActiveTab('compose')}
        >
          <Send className="w-4 h-4" /> Send Message
        </button>
        <button
          className={`wa-tab-btn ${activeTab === 'templates' ? 'active' : ''}`}
          onClick={() => setActiveTab('templates')}
        >
          <FileText className="w-4 h-4" /> Manage Templates ({templates.length})
        </button>
        <button
          className={`wa-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <Clock className="w-4 h-4" /> Message History & Reports
        </button>
        {isSuperAdmin && (
          <button
            className={`wa-tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <Settings className="w-4 h-4" /> API Settings
          </button>
        )}
      </div>

      {/* TAB 1: DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Stats Grid */}
          <div className="wa-stats-grid">
            <div className="wa-stat-card">
              <div>
                <div className="wa-stat-label">Total Outgoing</div>
                <div className="wa-stat-val text-slate-800">{dashboardStats.totalSent.toLocaleString()}</div>
                <div className="text-xs text-slate-500 mt-1">Processed broadcasts</div>
              </div>
              <div className="wa-stat-icon bg-blue-50 text-blue-600">
                <Send className="w-6 h-6" />
              </div>
            </div>

            <div className="wa-stat-card">
              <div>
                <div className="wa-stat-label">Delivered</div>
                <div className="wa-stat-val text-emerald-600">{dashboardStats.delivered.toLocaleString()}</div>
                <div className="text-xs text-emerald-700 font-medium mt-1">
                  {dashboardStats.deliveryRate}% Delivery Rate
                </div>
              </div>
              <div className="wa-stat-icon bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>

            <div className="wa-stat-card">
              <div>
                <div className="wa-stat-label">Read Receipts (Blue Ticks)</div>
                <div className="wa-stat-val text-sky-600">{dashboardStats.read.toLocaleString()}</div>
                <div className="text-xs text-sky-700 font-medium mt-1">
                  {dashboardStats.readRate}% Read Rate
                </div>
              </div>
              <div className="wa-stat-icon bg-sky-50 text-sky-600">
                <CheckCheck className="w-6 h-6" />
              </div>
            </div>

            <div className="wa-stat-card">
              <div>
                <div className="wa-stat-label">Failed</div>
                <div className="wa-stat-val text-rose-600">{dashboardStats.failed.toLocaleString()}</div>
                <div className="text-xs text-slate-500 mt-1">Number not on WA / errors</div>
              </div>
              <div className="wa-stat-icon bg-rose-50 text-rose-600">
                <XCircle className="w-6 h-6" />
              </div>
            </div>

            <div className="wa-stat-card">
              <div>
                <div className="wa-stat-label">Meta Templates</div>
                <div className="wa-stat-val text-purple-600">{dashboardStats.templatesCount}</div>
                <div className="text-xs text-slate-500 mt-1">Approved & Active</div>
              </div>
              <div className="wa-stat-icon bg-purple-50 text-purple-600">
                <FileText className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Quick Actions & Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Outgoing Logs */}
            <Card className="lg:col-span-2 p-5 border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  Recent WhatsApp Activity
                </h3>
                <Button variant="ghost" size="sm" onClick={() => setActiveTab('history')}>
                  View All &rarr;
                </Button>
              </div>

              {recentActivity.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-40 text-slate-400" />
                  <p>No recent WhatsApp messages sent yet.</p>
                  <Button
                    size="sm"
                    className="mt-3 bg-emerald-600 text-white"
                    onClick={() => setActiveTab('compose')}
                  >
                    Send First WhatsApp
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentActivity.map((log) => (
                    <div key={log._id} className="py-3 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-semibold text-xs">
                          {log.recipientName?.charAt(0) || 'U'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">
                            {log.recipientName} ({log.recipientPhone})
                          </p>
                          <p className="text-xs text-slate-500 truncate max-w-md">{log.messageContent}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {log.status === 'read' ? (
                          <Badge className="bg-sky-50 text-sky-700 border-sky-200 flex items-center gap-1">
                            <CheckCheck className="w-3.5 h-3.5 text-sky-600" /> Read
                          </Badge>
                        ) : log.status === 'delivered' ? (
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 flex items-center gap-1">
                            <CheckCheck className="w-3.5 h-3.5 text-slate-400" /> Delivered
                          </Badge>
                        ) : log.status === 'failed' ? (
                          <Badge className="bg-rose-50 text-rose-700 border-rose-200 flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5" /> Failed
                          </Badge>
                        ) : (
                          <Badge className="bg-blue-50 text-blue-700 border-blue-200 flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Sent
                          </Badge>
                        )}
                        <span className="text-xs text-slate-400">
                          {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Audience Breakdown & Quick Guide */}
            <div className="space-y-6">
              <Card className="p-5 border-slate-200">
                <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-600" />
                  Audience Breakdown
                </h3>
                <div className="space-y-3">
                  {roleStats.length === 0 ? (
                    <p className="text-xs text-slate-400">Broadcasts will show here by audience category.</p>
                  ) : (
                    roleStats.map((r) => (
                      <div key={r._id} className="flex justify-between items-center text-xs">
                        <span className="capitalize font-medium text-slate-600">{r._id}</span>
                        <span className="font-semibold text-slate-800">{r.count} messages</span>
                      </div>
                    ))
                  )}
                </div>
              </Card>

              <Card className="p-5 border-emerald-100 bg-emerald-50/50">
                <h4 className="font-semibold text-emerald-900 text-sm flex items-center gap-1.5 mb-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  Meta Cloud API Verified
                </h4>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  WhatsApp Cloud API allows official school notifications with verified sender identity. All outbound
                  broadcasts use pre-approved Meta templates for 98% instant delivery.
                </p>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SEND WHATSAPP MESSAGE */}
      {activeTab === 'compose' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Form: 7 cols */}
          <Card className="lg:col-span-7 p-6 border-slate-200">
            <h3 className="text-lg font-bold text-slate-800 mb-1 flex items-center gap-2">
              <Send className="w-5 h-5 text-emerald-600" />
              Compose WhatsApp Broadcast
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Select audience and pre-approved Meta template to dispatch instant or scheduled WhatsApp alerts.
            </p>

            <form onSubmit={handleSendMessage} className="space-y-4">
              {/* Audience Type */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Audience *</label>
                <select
                  className="w-full p-2.5 text-sm rounded-lg border border-slate-300 bg-white"
                  value={composeForm.targetType}
                  onChange={(e) => setComposeForm({ ...composeForm, targetType: e.target.value })}
                >
                  <option value="all_students">All Students (Active registered)</option>
                  <option value="all_parents">All Parents</option>
                  <option value="all_teachers">All Teachers & Faculty</option>
                  <option value="all_management">School Management & Admins</option>
                  <option value="custom">Custom Phone Numbers (Direct comma-separated)</option>
                </select>
              </div>

              {composeForm.targetType === 'custom' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Enter Mobile Numbers (10-digit with/without +91, comma separated) *
                  </label>
                  <textarea
                    rows={2}
                    className="w-full p-2.5 text-sm rounded-lg border border-slate-300"
                    placeholder="e.g. 9876543210, 9123456789"
                    value={composeForm.customNumbers}
                    onChange={(e) => setComposeForm({ ...composeForm, customNumbers: e.target.value })}
                    required
                  />
                </div>
              )}

              {/* Template Picker */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Meta Approved Template *
                </label>
                <select
                  className="w-full p-2.5 text-sm rounded-lg border border-slate-300 bg-white"
                  value={composeForm.templateId}
                  onChange={(e) => {
                    const tmpl = templates.find((t) => t._id === e.target.value);
                    if (tmpl) handleSelectTemplateForCompose(tmpl);
                  }}
                  required
                >
                  {templates.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.displayName || t.name} [{t.category}] ({t.language})
                    </option>
                  ))}
                </select>
              </div>

              {/* Dynamic Variables */}
              {selectedTemplateObj && (selectedTemplateObj.variables || []).length > 0 && (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-emerald-600" />
                    Fill Dynamic Variables:
                  </h4>
                  {selectedTemplateObj.variables.map((varName, idx) => (
                    <div key={idx}>
                      <label className="block text-xs font-medium text-slate-600 mb-1 capitalize">
                        Variable {'{{' + (idx + 1) + '}}'} - {varName.replace(/_/g, ' ')}
                      </label>
                      <Input
                        type="text"
                        placeholder={`Enter ${varName.replace(/_/g, ' ')}`}
                        value={variableInputs[idx] || ''}
                        onChange={(e) => setVariableInputs({ ...variableInputs, [idx]: e.target.value })}
                        required
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Delivery Timing */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Schedule</label>
                <div className="flex gap-4 mb-2">
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="radio"
                      name="deliveryType"
                      checked={composeForm.deliveryType === 'instant'}
                      onChange={() => setComposeForm({ ...composeForm, deliveryType: 'instant' })}
                    />
                    <span>Instant Send (Immediate delivery)</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="radio"
                      name="deliveryType"
                      checked={composeForm.deliveryType === 'scheduled'}
                      onChange={() => setComposeForm({ ...composeForm, deliveryType: 'scheduled' })}
                    />
                    <span>Schedule for Later</span>
                  </label>
                </div>

                {composeForm.deliveryType === 'scheduled' && (
                  <Input
                    type="datetime-local"
                    value={composeForm.scheduledAt}
                    onChange={(e) => setComposeForm({ ...composeForm, scheduledAt: e.target.value })}
                    required
                  />
                )}
              </div>

              <div className="pt-3">
                <Button
                  type="submit"
                  disabled={sendingMessage}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5"
                >
                  {sendingMessage ? (
                    <span className="flex items-center justify-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin" /> Dispatching WhatsApp Broadcast...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <Send className="w-4 h-4" /> Send WhatsApp Broadcast Now
                    </span>
                  )}
                </Button>
              </div>
            </form>
          </Card>

          {/* Right Live Preview: 5 cols */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="p-5 border-slate-200">
              <h3 className="font-semibold text-slate-800 text-sm mb-3 flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-emerald-600" />
                Live WhatsApp Chat Preview
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                This is how the message bubble appears on recipient&apos;s WhatsApp screen.
              </p>

              {/* Preview Container with WhatsApp chat background texture */}
              <div className="p-4 bg-emerald-900/10 rounded-2xl flex flex-col items-start border border-emerald-200 min-h-[260px]">
                <div className="wa-preview-bubble">
                  {selectedTemplateObj?.headerContent && (
                    <div className="wa-preview-header">{selectedTemplateObj.headerContent}</div>
                  )}

                  <div className="whitespace-pre-line">{getPreviewText()}</div>

                  {selectedTemplateObj?.footer && (
                    <div className="wa-preview-footer">{selectedTemplateObj.footer}</div>
                  )}

                  {/* Buttons */}
                  {selectedTemplateObj?.buttons?.map((b, i) => (
                    <div key={i} className="wa-preview-btn">
                      <ExternalLink className="w-3.5 h-3.5 mr-1" />
                      {b.text}
                    </div>
                  ))}

                  <div className="text-[10px] text-slate-400 text-right mt-1.5 flex items-center justify-end gap-1">
                    <span>11:30 AM</span>
                    <CheckCheck className="w-3.5 h-3.5 text-sky-500" />
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-4 bg-slate-50 border-slate-200 text-xs text-slate-600 space-y-2">
              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-blue-600" />
                Meta Cloud API Guidelines:
              </div>
              <ul className="list-disc pl-4 space-y-1">
                <li>Outbound messages require pre-approved Meta Templates.</li>
                <li>Delivery reports update instantly via Webhook.</li>
                <li>Recipients can click interactive URL buttons directly.</li>
              </ul>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 3: MANAGE TEMPLATES */}
      {activeTab === 'templates' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3 flex-1 min-w-[280px]">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <Input
                  className="pl-9 text-sm"
                  placeholder="Search templates by name or content..."
                  value={templateSearch}
                  onChange={(e) => {
                    setTemplateSearch(e.target.value);
                    loadTemplates(templateCategory, e.target.value);
                  }}
                />
              </div>

              <select
                className="p-2 text-sm rounded-lg border border-slate-300 bg-white"
                value={templateCategory}
                onChange={(e) => {
                  setTemplateCategory(e.target.value);
                  loadTemplates(e.target.value, templateSearch);
                }}
              >
                <option value="all">All Categories</option>
                <option value="UTILITY">Utility</option>
                <option value="MARKETING">Marketing</option>
                <option value="AUTHENTICATION">Authentication</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleSyncTemplates}
                disabled={syncingTemplates}
                className="border-emerald-300 text-emerald-700 hover:bg-emerald-50"
              >
                <RefreshCw className={`w-4 h-4 mr-1.5 ${syncingTemplates ? 'animate-spin' : ''}`} />
                {syncingTemplates ? 'Syncing...' : 'Sync from Wamitra'}
              </Button>
              <Button onClick={handleOpenCreateTemplate} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                <Plus className="w-4 h-4 mr-1.5" />
                Add New Template
              </Button>
            </div>
          </div>

          {/* Templates Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {templates.map((tmpl) => (
              <Card key={tmpl._id} className="p-5 border-slate-200 flex flex-col justify-between hover:shadow-md transition">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4 className="font-bold text-slate-800 text-base">{tmpl.displayName || tmpl.name}</h4>
                      <p className="text-xs text-slate-400 font-mono">{tmpl.name}</p>
                    </div>
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px]">
                      {tmpl.status}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <Badge variant="outline" className="text-[10px]">
                      {tmpl.category}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] uppercase">
                      Lang: {tmpl.language}
                    </Badge>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg text-xs text-slate-700 leading-relaxed font-sans mb-3 line-clamp-4">
                    {tmpl.body}
                  </div>

                  {tmpl.footer && (
                    <p className="text-[11px] text-slate-400 mb-2 italic">Footer: {tmpl.footer}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {(tmpl.variables || []).length} dynamic variable(s)
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs text-emerald-700 hover:bg-emerald-50"
                      onClick={() => {
                        handleSelectTemplateForCompose(tmpl);
                        setActiveTab('compose');
                      }}
                    >
                      Use in Send
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-rose-600 hover:bg-rose-50 p-1.5"
                      onClick={() => handleDeleteTemplate(tmpl._id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: MESSAGE HISTORY & REPORTS */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3 flex-1 min-w-[280px]">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <Input
                  className="pl-9 text-sm"
                  placeholder="Search by recipient phone, name, or content..."
                  value={historySearch}
                  onChange={(e) => {
                    setHistorySearch(e.target.value);
                    loadHistory(1, historyStatus, historyRole, e.target.value);
                  }}
                />
              </div>

              <select
                className="p-2 text-sm rounded-lg border border-slate-300 bg-white"
                value={historyStatus}
                onChange={(e) => {
                  setHistoryStatus(e.target.value);
                  loadHistory(1, e.target.value, historyRole, historySearch);
                }}
              >
                <option value="all">All Statuses</option>
                <option value="read">Read (Blue Ticks)</option>
                <option value="delivered">Delivered</option>
                <option value="sent">Sent</option>
                <option value="failed">Failed</option>
                <option value="scheduled">Scheduled</option>
              </select>

              <select
                className="p-2 text-sm rounded-lg border border-slate-300 bg-white"
                value={historyRole}
                onChange={(e) => {
                  setHistoryRole(e.target.value);
                  loadHistory(1, historyStatus, e.target.value, historySearch);
                }}
              >
                <option value="all">All Roles</option>
                <option value="student">Student</option>
                <option value="parent">Parent</option>
                <option value="teacher">Teacher</option>
                <option value="custom">Custom</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="wa-table-container">
            <table className="wa-table">
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Role</th>
                  <th>Template / Message Content</th>
                  <th>Status</th>
                  <th>Sent Time</th>
                  <th>Read Time</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {historyList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-400">
                      No WhatsApp messages found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  historyList.map((log) => (
                    <tr key={log._id}>
                      <td>
                        <div className="font-semibold text-slate-800">{log.recipientName || 'Recipient'}</div>
                        <div className="text-xs text-slate-500 font-mono">{log.recipientPhone}</div>
                      </td>
                      <td>
                        <Badge variant="outline" className="capitalize text-xs">
                          {log.recipientRole || 'student'}
                        </Badge>
                      </td>
                      <td className="max-w-md">
                        <div className="text-xs font-semibold text-emerald-800 mb-0.5">{log.templateName}</div>
                        <div className="text-xs text-slate-600 line-clamp-2">{log.messageContent}</div>
                        {log.errorMessage && (
                          <div className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" /> {log.errorMessage}
                          </div>
                        )}
                      </td>
                      <td>
                        {log.status === 'read' ? (
                          <Badge className="bg-sky-50 text-sky-700 border-sky-200 flex items-center gap-1 w-max">
                            <CheckCheck className="w-3.5 h-3.5 text-sky-600" /> Read
                          </Badge>
                        ) : log.status === 'delivered' ? (
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 flex items-center gap-1 w-max">
                            <CheckCheck className="w-3.5 h-3.5 text-slate-400" /> Delivered
                          </Badge>
                        ) : log.status === 'failed' ? (
                          <Badge className="bg-rose-50 text-rose-700 border-rose-200 flex items-center gap-1 w-max">
                            <XCircle className="w-3.5 h-3.5" /> Failed
                          </Badge>
                        ) : (
                          <Badge className="bg-blue-50 text-blue-700 border-blue-200 flex items-center gap-1 w-max">
                            <Check className="w-3.5 h-3.5" /> Sent
                          </Badge>
                        )}
                      </td>
                      <td className="text-xs text-slate-500 whitespace-nowrap">
                        {log.sentAt ? new Date(log.sentAt).toLocaleString() : '-'}
                      </td>
                      <td className="text-xs text-sky-600 font-medium whitespace-nowrap">
                        {log.readAt ? new Date(log.readAt).toLocaleTimeString() : '-'}
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {log.status === 'failed' && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                              onClick={() => handleResend(log._id)}
                            >
                              Retry
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-rose-500 hover:bg-rose-50 p-1.5"
                            onClick={() => handleDeleteLog(log._id)}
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
        </div>
      )}

      {/* TAB 5: API SETTINGS (WAMITRA & META) */}
      {activeTab === 'settings' && isSuperAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 p-6 border-slate-200">
            <h3 className="font-bold text-slate-800 text-lg mb-1 flex items-center gap-2">
              <Settings className="w-5 h-5 text-emerald-600" />
              WhatsApp API Gateway Configuration
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Connect Wamitra WABA API (<code>https://waba.wamitra.in/api/v1</code>) or set <code>WAMITRA_API_KEY</code> in backend <code>.env</code>.
            </p>

            <form onSubmit={handleSaveConfig} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Provider</label>
                  <select
                    className="w-full p-2.5 text-sm rounded-lg border border-slate-300 bg-white"
                    value={waConfig.provider || 'wamitra'}
                    onChange={(e) => setWaConfig({ ...waConfig, provider: e.target.value })}
                  >
                    <option value="wamitra">Wamitra WABA API (Recommended)</option>
                    <option value="meta_cloud_api">Meta Cloud API (Direct)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">API Base URL</label>
                  <Input
                    type="text"
                    value={waConfig.apiUrl || ''}
                    onChange={(e) => setWaConfig({ ...waConfig, apiUrl: e.target.value })}
                    placeholder="https://waba.wamitra.in/api/v1"
                  />
                </div>
              </div>

              {(waConfig.provider || 'wamitra') === 'wamitra' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Wamitra X-API-Key <span className="text-slate-400 font-normal">(or set WAMITRA_API_KEY in backend .env)</span>
                  </label>
                  <div className="relative">
                    <Input
                      type={showToken ? 'text' : 'password'}
                      value={waConfig.wamitraApiKey || ''}
                      onChange={(e) => setWaConfig({ ...waConfig, wamitraApiKey: e.target.value })}
                      placeholder="Paste your Wamitra X-API-Key..."
                      className="pr-20 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken(!showToken)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 hover:text-slate-800"
                    >
                      {showToken ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number ID</label>
                    <Input
                      type="text"
                      value={waConfig.phoneNumberId || ''}
                      onChange={(e) => setWaConfig({ ...waConfig, phoneNumberId: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">WABA ID</label>
                    <Input
                      type="text"
                      value={waConfig.wabaId || ''}
                      onChange={(e) => setWaConfig({ ...waConfig, wabaId: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Access Token</label>
                    <Input
                      type={showToken ? 'text' : 'password'}
                      value={waConfig.accessToken || ''}
                      onChange={(e) => setWaConfig({ ...waConfig, accessToken: e.target.value })}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name</label>
                  <Input
                    type="text"
                    value={waConfig.businessName || ''}
                    onChange={(e) => setWaConfig({ ...waConfig, businessName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Daily Limit</label>
                  <Input
                    type="number"
                    value={waConfig.dailyLimit || 1000}
                    onChange={(e) => setWaConfig({ ...waConfig, dailyLimit: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <Button type="submit" disabled={configSaving} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  {configSaving ? 'Saving...' : 'Save Configuration'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleTestConnection}
                  disabled={testingConnection}
                  className="border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                >
                  {testingConnection ? 'Testing...' : 'Test Connection'}
                </Button>
              </div>
            </form>

            {testResult && (
              <div
                className={`mt-4 p-3 rounded-lg border text-xs ${
                  testResult.success
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <div className="font-semibold mb-1">{testResult.message}</div>
                {testResult.details && (
                  <pre className="text-[11px] overflow-x-auto opacity-80">
                    {JSON.stringify(testResult.details, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </Card>

          <Card className="p-5 border-slate-200 bg-slate-50/70 space-y-3 h-fit">
            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Info className="w-4 h-4 text-emerald-600" />
              Backend .env Variables
            </h4>
            <p className="text-xs text-slate-600">
              Aap credentials database ke alawa seedha backend <code>.env</code> file mein bhi rakh sakti hain:
            </p>
            <pre className="p-3 rounded-lg bg-slate-900 text-emerald-300 text-[11px] overflow-x-auto">
{`WAMITRA_API_URL=https://waba.wamitra.in/api/v1
WAMITRA_API_KEY=your_api_key_here`}
            </pre>
            <p className="text-[11px] text-slate-500">
              Webhook URL (Wamitra dashboard mein set karne ke liye):<br />
              <code className="text-slate-700 font-semibold">/api/whatsapp/webhook</code>
            </p>
          </Card>
        </div>
      )}

      {/* CREATE TEMPLATE MODAL */}
      {showTemplateModal && (
        <div className="wa-modal-overlay">
          <div className="wa-modal-box p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-bold text-slate-800 text-lg">Add New WhatsApp Template</h3>
              <button
                onClick={() => setShowTemplateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Template Name (lowercase, e.g. student_admit_card) *
                </label>
                <Input
                  type="text"
                  placeholder="e.g. exam_result_notice"
                  value={templateForm.name}
                  onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Display Title *</label>
                <Input
                  type="text"
                  placeholder="e.g. Examination Result Notice"
                  value={templateForm.displayName}
                  onChange={(e) => setTemplateForm({ ...templateForm, displayName: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    className="w-full p-2 text-sm rounded-lg border border-slate-300 bg-white"
                    value={templateForm.category}
                    onChange={(e) => setTemplateForm({ ...templateForm, category: e.target.value })}
                  >
                    <option value="UTILITY">Utility</option>
                    <option value="MARKETING">Marketing</option>
                    <option value="AUTHENTICATION">Authentication</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Language</label>
                  <Input
                    type="text"
                    value={templateForm.language}
                    onChange={(e) => setTemplateForm({ ...templateForm, language: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Message Body (Use {'{{1}}'}, {'{{2}}'} for dynamic variables) *
                </label>
                <textarea
                  rows={4}
                  className="w-full p-2.5 text-sm rounded-lg border border-slate-300"
                  placeholder="Dear {{1}}, your exam is on {{2}}. Best of luck!"
                  value={templateForm.body}
                  onChange={(e) => setTemplateForm({ ...templateForm, body: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Footer Text</label>
                <Input
                  type="text"
                  placeholder="Right Guide Academy"
                  value={templateForm.footer}
                  onChange={(e) => setTemplateForm({ ...templateForm, footer: e.target.value })}
                />
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => setShowTemplateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  Save Template
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

