import React, { useState, useEffect } from 'react';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Users,
  MessageSquare,
  BookOpen,
  Award,
  Wallet,
  Check,
  RotateCcw,
  Save,
  CheckCircle2,
  Lock,
  Unlock,
  Info,
  Layers,
  Sparkles,
  HelpCircle,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { rolePermissionAPI } from '@/api/rolePermission.api';
import './RolesPermissions.css';

export default function RolesPermissionsPage() {
  const [rolesList, setRolesList] = useState([]);
  const [selectedRoleKey, setSelectedRoleKey] = useState('admin');
  const [currentRoleData, setCurrentRoleData] = useState(null);
  const [permissionsState, setPermissionsState] = useState({});
  const [loading, setLoading] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const [lastSavedMsg, setLastSavedMsg] = useState('');

  useEffect(() => {
    loadAllRoles();
  }, []);

  useEffect(() => {
    if (selectedRoleKey && rolesList.length > 0) {
      const match = rolesList.find((r) => r.role === selectedRoleKey);
      if (match) {
        setCurrentRoleData(match);
        setPermissionsState(JSON.parse(JSON.stringify(match.permissions || {})));
        setAutoSaveStatus('idle');
      }
    }
  }, [selectedRoleKey, rolesList]);

  const loadAllRoles = async () => {
    setLoading(true);
    try {
      const data = await rolePermissionAPI.getAllRolePermissions();
      // Only show roles that belong to the Admin Panel and need granular permission controls
      const manageableRoles = Array.isArray(data)
        ? data.filter((r) => ['admin', 'teacher'].includes(r.role))
        : [];
      setRolesList(manageableRoles);
      if (manageableRoles.length > 0) {
        setSelectedRoleKey((prev) =>
          manageableRoles.some((r) => r.role === prev) ? prev : manageableRoles[0].role
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // INSTANT PERSIST TO BACKEND
  const persistPermissionsToBackend = async (roleToSave, nextPermissions) => {
    setAutoSaveStatus('saving');
    try {
      await rolePermissionAPI.updateRolePermissions(roleToSave, {
        permissions: nextPermissions,
      });

      // Update cached role in rolesList so tab switching retains updated data
      setRolesList((prev) =>
        prev.map((r) => (r.role === roleToSave ? { ...r, permissions: nextPermissions } : r))
      );

      setAutoSaveStatus('saved');
      setLastSavedMsg('Auto-saved to database just now');
      setTimeout(() => {
        setAutoSaveStatus((current) => (current === 'saved' ? 'idle' : current));
      }, 3000);
    } catch (err) {
      console.error('Auto-save error:', err);
      setAutoSaveStatus('error');
      setLastSavedMsg(err.response?.data?.message || err.message || 'Auto-save failed');
    }
  };

  const handleToggle = (moduleKey, permKey) => {
    if (currentRoleData?.isSystemLocked) return;

    const nextPermissions = {
      ...permissionsState,
      [moduleKey]: {
        ...(permissionsState[moduleKey] || {}),
        [permKey]: !permissionsState[moduleKey]?.[permKey],
      },
    };

    setPermissionsState(nextPermissions);
    persistPermissionsToBackend(selectedRoleKey, nextPermissions);
  };

  const handleToggleModuleAll = (moduleKey, targetValue) => {
    if (currentRoleData?.isSystemLocked) return;

    const currentModule = permissionsState[moduleKey] || {};
    const newModule = {};
    Object.keys(currentModule).forEach((k) => {
      newModule[k] = targetValue;
    });

    const nextPermissions = {
      ...permissionsState,
      [moduleKey]: newModule,
    };

    setPermissionsState(nextPermissions);
    persistPermissionsToBackend(selectedRoleKey, nextPermissions);
  };

  const handleManualSave = async () => {
    if (currentRoleData?.isSystemLocked) return;
    setAutoSaveStatus('saving');
    try {
      const res = await rolePermissionAPI.updateRolePermissions(selectedRoleKey, {
        permissions: permissionsState,
      });
      alert(res.message || 'Permissions saved successfully!');
      setAutoSaveStatus('saved');
      setLastSavedMsg('Saved to database');
      loadAllRoles();
    } catch (err) {
      alert('Failed to save permissions: ' + (err.response?.data?.message || err.message));
      setAutoSaveStatus('error');
    }
  };

  const handleResetToDefault = async () => {
    if (
      !window.confirm(
        `Are you sure you want to reset all permissions for ${currentRoleData?.displayName} to factory defaults?`
      )
    )
      return;
    setAutoSaveStatus('saving');
    try {
      const res = await rolePermissionAPI.resetRolePermissions(selectedRoleKey);
      alert(res.message || 'Permissions reset to defaults');
      setAutoSaveStatus('saved');
      loadAllRoles();
    } catch (err) {
      alert('Reset failed: ' + (err.response?.data?.message || err.message));
      setAutoSaveStatus('error');
    }
  };

  // Modules metadata
  const MODULES = [
    {
      id: 'communication',
      title: 'Communication Hub',
      icon: MessageSquare,
      description: 'Permissions for broadcasts, notifications, WhatsApp, Email, and SMS',
      items: [
        { key: 'manageAnnouncements', title: 'Manage Announcements', desc: 'Create, edit, publish and schedule school-wide announcements' },
        { key: 'manageNotifications', title: 'Manage Push Notifications', desc: 'Send real-time alerts and notices to users' },
        { key: 'manageMessages', title: 'In-App Direct Messages', desc: 'Send and reply to 1-on-1 messages with parents and students' },
        { key: 'manageEmail', title: 'Email Broadcasts', desc: 'Compose, send and view outgoing HTML email newsletters' },
        { key: 'manageSMS', title: 'DLT SMS Broadcasts', desc: 'Send transactional and promotional SMS alerts' },
        { key: 'manageWhatsApp', title: 'WhatsApp Business API', desc: 'Send Meta-approved WhatsApp notifications with live Blue Tick tracking' },
        { key: 'manageFeedback', title: 'View & Respond to Feedback', desc: 'Review user ratings and parent feedback responses' },
        { key: 'manageQueries', title: 'Student Support Desk', desc: 'Manage and resolve student inquiry tickets and queries' },
      ],
    },
    {
      id: 'userManagement',
      title: 'User & Account Management',
      icon: Users,
      description: 'Privileges to view, create, edit, block, or delete user accounts',
      items: [
        { key: 'viewUsers', title: 'View All User Records', desc: 'Browse user directory, parent linkages and student lists' },
        { key: 'createUsers', title: 'Register New Users', desc: 'Add new students, parents, teachers, and administrators' },
        { key: 'editUsers', title: 'Edit User Profiles', desc: 'Modify contact numbers, addresses, and details' },
        { key: 'blockUsers', title: 'Block / Unblock Users', desc: 'Temporarily freeze or restore account access' },
        { key: 'deleteUsers', title: 'Permanently Delete Users', desc: 'Hard remove user accounts and associated records' },
        { key: 'manageRoles', title: 'Role Assignment Control', desc: 'Upgrade or alter role levels (Super Admin privilege)' },
        { key: 'resetPasswords', title: 'Password Management', desc: 'Trigger manual password reset links or update passwords' },
        { key: 'approveEditRequests', title: 'Approve Profile Edit Requests', desc: 'Review and approve student profile update submissions' },
      ],
    },
    {
      id: 'examManagement',
      title: 'Exams & Academic Content',
      icon: BookOpen,
      description: 'Creation and scheduling of mock tests, main competitions, and question banks',
      items: [
        { key: 'viewExams', title: 'View Exams Catalog', desc: 'View published, ongoing, and draft exam listings' },
        { key: 'createExams', title: 'Create & Edit Exams', desc: 'Draft exams, set rules, timers, and marking schemes' },
        { key: 'publishExams', title: 'Publish & Unpublish Exams', desc: 'Make exams live for candidate attempt or take offline' },
        { key: 'deleteExams', title: 'Delete Exams', desc: 'Remove examination papers from the academy database' },
        { key: 'manageQuestions', title: 'Question Bank & MCQs', desc: 'Add, upload, and format multiple-choice questions' },
        { key: 'manageCategories', title: 'Categories & Subcategories', desc: 'Manage curriculum domains, subjects, and topics' },
        { key: 'manageLevels', title: 'Exam Levels & Progression', desc: 'Configure difficulty stages, pass criteria, and level cards' },
        { key: 'liveMonitoring', title: 'Live Exam Proctoring', desc: 'Monitor active student screen streams and violation alerts' },
      ],
    },
    {
      id: 'resultsAndEvaluation',
      title: 'Evaluation, Results & Certificates',
      icon: Award,
      description: 'Scoring, answer keys, performance cards, and certificate issuance',
      items: [
        { key: 'viewResults', title: 'View Candidate Results', desc: 'Review individual and batch performance scorecards' },
        { key: 'evaluateCopies', title: 'Score & Evaluate Attempts', desc: 'Grade subjective and auto-scored test papers' },
        { key: 'publishResults', title: 'Publish Final Results', desc: 'Make scorecards and rank lists visible to students and parents' },
        { key: 'generateCertificates', title: 'Generate & Issue Certificates', desc: 'Create downloadable merit and completion e-certificates' },
        { key: 'viewAnswerKeys', title: 'Manage Answer Keys', desc: 'View, edit, and publish official test solutions and answer keys' },
      ],
    },
    {
      id: 'financeAndReports',
      title: 'Finance, Billing & Reports',
      icon: Wallet,
      description: 'Wallet balances, purchase invoices, enrollment packages, and analytics',
      items: [
        { key: 'viewWallet', title: 'View Digital Wallets', desc: 'Inspect user balances, transaction history, and credit logs' },
        { key: 'creditDebitWallet', title: 'Credit / Debit Balance', desc: 'Perform manual balance adjustments and reward credits' },
        { key: 'viewInvoicesPurchases', title: 'Invoices & Exam Purchases', desc: 'Inspect payment transaction records and invoice orders' },
        { key: 'viewAnalyticsReports', title: 'Analytics & Activity Logs', desc: 'Generate institutional metrics, registration and exam trends' },
        { key: 'manageEnrollmentPlans', title: 'Manage Enrollment Plans', desc: 'Configure pricing, subscription tiers, and package benefits' },
      ],
    },
  ];

  return (
    <div className="roles-page">
      {/* Header */}
      <div className="roles-header">
        <div className="roles-title-area">
          <div className="roles-badge-icon">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="roles-title">Roles & Permissions Control</h1>
            <p className="roles-subtitle">
              Super-Admin access control, role-based privileges & granular module permissions management
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetToDefault}
            disabled={autoSaveStatus === 'saving' || currentRoleData?.isSystemLocked}
            className="border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="w-4 h-4 mr-1.5" /> Reset to Defaults
          </Button>

          <Button
            onClick={handleManualSave}
            disabled={autoSaveStatus === 'saving' || currentRoleData?.isSystemLocked}
            className="bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-sm"
          >
            <Save className="w-4 h-4 mr-1.5" />
            {autoSaveStatus === 'saving' ? 'Saving...' : 'Save Permissions'}
          </Button>
        </div>
      </div>

      {/* Role Selection Tabs */}
      <div className="role-tabs-bar">
        {rolesList.map((r) => {
          const isActive = selectedRoleKey === r.role;
          return (
            <button
              key={r.role}
              type="button"
              className={`role-tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => setSelectedRoleKey(r.role)}
            >
              <Shield className={`w-4 h-4 ${isActive ? 'text-purple-600' : 'text-slate-400'}`} />
              <span>{r.displayName}</span>
              <Badge
                variant="secondary"
                className={`text-[10px] ml-1 px-1.5 py-0.2 ${
                  isActive ? 'bg-purple-200 text-purple-900 font-bold' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {r.userCount || 0} users
              </Badge>
            </button>
          );
        })}
      </div>

      {/* Role Banner / Summary Card with Live Auto-Save Status */}
      {currentRoleData && (
        <Card className="p-5 mb-6 border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-xl font-bold text-slate-800">{currentRoleData.displayName}</h2>
                <Badge
                  className={
                    currentRoleData.isSystemLocked
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : 'bg-purple-100 text-purple-800 border-purple-200'
                  }
                >
                  {currentRoleData.isSystemLocked ? (
                    <span className="flex items-center gap-1">
                      <Lock className="w-3 h-3" /> System Locked (Super Admin)
                    </span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <Unlock className="w-3 h-3" /> Customizable Role
                    </span>
                  )}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 max-w-2xl">{currentRoleData.description}</p>
            </div>

            {/* Live Auto-Save Feedback Badge */}
            <div className="flex items-center gap-2">
              {autoSaveStatus === 'saving' ? (
                <div className="flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1.5 rounded-lg text-xs font-semibold">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Saving changes to database...
                </div>
              ) : autoSaveStatus === 'saved' ? (
                <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {lastSavedMsg || 'Saved to database!'}
                </div>
              ) : autoSaveStatus === 'error' ? (
                <div className="flex items-center gap-1.5 bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-lg text-xs font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                  {lastSavedMsg || 'Save error'}
                </div>
              ) : (
                <div className="text-[11px] text-slate-400 font-medium">
                  Changes auto-save instantly on toggle
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Permission Modules */}
      <div className="space-y-6">
        {MODULES.map((mod) => {
          const ModIcon = mod.icon;
          const currentModulePerms = permissionsState[mod.id] || {};
          const totalItems = mod.items.length;
          const activeItems = mod.items.filter((item) => !!currentModulePerms[item.key]).length;
          const isAllActive = activeItems === totalItems;

          return (
            <div key={mod.id} className="perm-module-card">
              <div className="perm-module-header">
                <div className="perm-module-title">
                  <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                    <ModIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">{mod.title}</h3>
                    <p className="text-[11px] text-slate-500 font-normal">{mod.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="text-xs font-semibold">
                    {activeItems} of {totalItems} Enabled
                  </Badge>

                  {!currentRoleData?.isSystemLocked && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs text-purple-700 hover:bg-purple-50 h-7 font-semibold"
                      onClick={() => handleToggleModuleAll(mod.id, !isAllActive)}
                    >
                      {isAllActive ? 'Disable All' : 'Enable All'}
                    </Button>
                  )}
                </div>
              </div>

              {/* Grid of Permission Toggles */}
              <div className="perm-grid">
                {mod.items.map((item) => {
                  const isChecked = !!currentModulePerms[item.key];
                  return (
                    <div
                      key={item.key}
                      className={`perm-item-box ${isChecked ? 'active' : ''}`}
                      onClick={() => handleToggle(mod.id, item.key)}
                    >
                      <div className="perm-item-text">
                        <div className="perm-item-title">{item.title}</div>
                        <div className="perm-item-desc">{item.desc}</div>
                      </div>

                      <label className="perm-switch" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={currentRoleData?.isSystemLocked}
                          onChange={() => handleToggle(mod.id, item.key)}
                        />
                        <span className="perm-slider"></span>
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
