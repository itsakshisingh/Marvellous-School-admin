import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Send, Inbox, User, Search, X, Plus, Reply, ChevronLeft, Mail,
  Clock, FileText, Archive, Trash2, Edit3, Paperclip, CheckCircle,
  AlertCircle, Smartphone, Globe, Radio, RefreshCw, Eye, ArrowRight,
  MessageSquare
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { messagesAPI } from '@/api/messages.api';
import './Messages.css';

export default function Messages() {
  // Tabs: 'inbox', 'sent', 'scheduled', 'drafts', 'all', 'archived'
  const [activeTab, setActiveTab] = useState('inbox');
  
  // Lists
  const [inboxMessages, setInboxMessages] = useState([]);
  const [sentMessages, setSentMessages] = useState([]);
  const [scheduledMessages, setScheduledMessages] = useState([]);
  const [draftMessages, setDraftMessages] = useState([]);
  const [allMessages, setAllMessages] = useState([]);
  const [archivedMessages, setArchivedMessages] = useState([]);
  
  // Selection & Details
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [conversationThread, setConversationThread] = useState([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Current logged in user info
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();
  const currentUserId = currentUser._id || currentUser.id;
  
  // Modals
  const [showCompose, setShowCompose] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState(null);

  // Users for recipient selection
  const [users, setUsers] = useState([]);
  const [replyText, setReplyText] = useState('');

  // Compose Form (Doc Fields)
  const [composeForm, setComposeForm] = useState({
    recipientType: 'all', // 'all', 'teacher', 'parent', 'student', 'school_management'
    receiver: '',
    subject: '',
    message: '',
    deliveryType: 'instant', // 'instant' | 'scheduled'
    scheduledAt: '',
    channels: ['in_app'], // 'in_app', 'web_push', 'firebase'
    attachments: [],
  });

  // Attachment input helper
  const [newAttachmentName, setNewAttachmentName] = useState('');
  const [newAttachmentUrl, setNewAttachmentUrl] = useState('');

  // Initial load
  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      await Promise.allSettled([
        fetchInbox(),
        fetchSent(),
        fetchScheduled(),
        fetchDrafts(),
        fetchAll(),
        fetchArchived(),
        fetchUsersList()
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchInbox = async () => {
    try {
      const data = await messagesAPI.getInbox();
      setInboxMessages(Array.isArray(data) ? data : []);
    } catch (e) {
      console.warn('Error fetching inbox:', e);
      setInboxMessages([]);
    }
  };

  const fetchSent = async () => {
    try {
      const data = await messagesAPI.getSentMessages();
      setSentMessages(Array.isArray(data) ? data : []);
    } catch (e) {
      console.warn('Error fetching sent messages:', e);
      setSentMessages([]);
    }
  };

  const fetchScheduled = async () => {
    try {
      const data = await messagesAPI.getScheduledMessages();
      setScheduledMessages(Array.isArray(data) ? data : []);
    } catch (e) {
      console.warn('Error fetching scheduled messages:', e);
      setScheduledMessages([]);
    }
  };

  const fetchDrafts = async () => {
    try {
      const data = await messagesAPI.getDraftMessages();
      setDraftMessages(Array.isArray(data) ? data : []);
    } catch (e) {
      console.warn('Error fetching drafts:', e);
      setDraftMessages([]);
    }
  };

  const fetchAll = async () => {
    try {
      const data = await messagesAPI.getAllMessages();
      setAllMessages(Array.isArray(data) ? data : []);
    } catch (e) {
      console.warn('Error fetching all messages:', e);
      setAllMessages([]);
    }
  };

  const fetchArchived = async () => {
    try {
      const data = await messagesAPI.getArchivedMessages();
      setArchivedMessages(Array.isArray(data) ? data : []);
    } catch (e) {
      console.warn('Error fetching archived messages:', e);
      setArchivedMessages([]);
    }
  };

  const fetchUsersList = async () => {
    try {
      const data = await messagesAPI.getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (e) {
      console.warn('Error fetching users:', e);
      setUsers([]);
    }
  };

  // Filter users based on selected recipientType
  const filteredUsers = useMemo(() => {
    if (!composeForm.recipientType || composeForm.recipientType === 'all') {
      return users;
    }
    return users.filter(u => {
      const role = (u.role || '').toLowerCase();
      if (composeForm.recipientType === 'teacher') return role === 'teacher';
      if (composeForm.recipientType === 'parent') return role === 'parent';
      if (composeForm.recipientType === 'student') return role === 'student';
      if (composeForm.recipientType === 'school_management') {
        return role === 'school_management' || role === 'manager' || role === 'admin';
      }
      return true;
    });
  }, [users, composeForm.recipientType]);

  // Current active list
  const currentList = useMemo(() => {
    switch (activeTab) {
      case 'inbox': return inboxMessages;
      case 'sent': return sentMessages;
      case 'scheduled': return scheduledMessages;
      case 'drafts': return draftMessages;
      case 'archived': return archivedMessages;
      case 'all': default: return allMessages;
    }
  }, [activeTab, inboxMessages, sentMessages, scheduledMessages, draftMessages, archivedMessages, allMessages]);

  // Search filter
  const displayedMessages = useMemo(() => {
    if (!searchTerm.trim()) return currentList;
    const term = searchTerm.toLowerCase();
    return currentList.filter(m => {
      const sName = m.sender?.name || '';
      const rName = m.receiver?.name || '';
      const subj = m.subject || '';
      const body = m.message || '';
      return sName.toLowerCase().includes(term) ||
             rName.toLowerCase().includes(term) ||
             subj.toLowerCase().includes(term) ||
             body.toLowerCase().includes(term);
    });
  }, [currentList, searchTerm]);

  // Handle message select & load conversation thread
  const handleSelectMessage = async (msg) => {
    setSelectedMessage(msg);
    setReplyText('');

    // 1. Immediately compute instant local thread from cached inbox & sent messages
    const currentUser = (() => {
      try {
        return JSON.parse(localStorage.getItem('user') || '{}');
      } catch {
        return {};
      }
    })();
    const currentUserId = currentUser._id || currentUser.id;

    const cleanSubj = (msg.subject || '').replace(/^(re:\s*|fwd:\s*)+/i, '').trim().toLowerCase();
    const otherId = String(msg.sender?._id || msg.sender) === String(currentUserId)
      ? (msg.receiver?._id || msg.receiver)
      : (msg.sender?._id || msg.sender);

    const allCombined = [...inboxMessages, ...sentMessages, ...allMessages];
    const localThread = allCombined
      .filter((m) => {
        const mSubj = (m.subject || '').replace(/^(re:\s*|fwd:\s*)+/i, '').trim().toLowerCase();
        const isMatchSubj = cleanSubj && mSubj === cleanSubj;
        const isBetween = otherId && (
          (String(m.sender?._id || m.sender) === String(otherId) &&
            (String(m.receiver?._id || m.receiver) === String(currentUserId) || !m.receiver)) ||
          (String(m.sender?._id || m.sender) === String(currentUserId) &&
            (String(m.receiver?._id || m.receiver) === String(otherId) || !m.receiver))
        );
        return m._id === msg._id || (isMatchSubj && isBetween);
      })
      .filter((v, i, a) => a.findIndex((t) => t._id === v._id) === i)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    setConversationThread(localThread.length > 0 ? localThread : [msg]);

    // 2. Query backend thread API for 100% full database history
    try {
      setLoadingThread(true);
      const serverThread = await messagesAPI.getThread(msg._id);
      if (serverThread && serverThread.length > 0) {
        setConversationThread(serverThread);
      }
    } catch (err) {
      console.warn('Error fetching server thread:', err);
    } finally {
      setLoadingThread(false);
    }

    // 3. Mark read if needed
    if (!msg.isRead && activeTab === 'inbox') {
      try {
        await messagesAPI.getMessageDetails(msg._id);
        fetchInbox();
      } catch (e) {
        console.warn('Error marking read:', e);
      }
    }
  };

  // Channel toggle helper
  const handleChannelToggle = (channel) => {
    setComposeForm(prev => {
      const exists = prev.channels.includes(channel);
      const updated = exists
        ? prev.channels.filter(c => c !== channel)
        : [...prev.channels, channel];
      return { ...prev, channels: updated.length ? updated : ['in_app'] };
    });
  };

  // Add attachment
  const handleAddAttachment = () => {
    if (!newAttachmentName.trim()) return;
    const item = {
      name: newAttachmentName.trim(),
      url: newAttachmentUrl.trim() || '#',
      fileType: newAttachmentName.endsWith('.pdf') ? 'pdf' : 'document'
    };
    setComposeForm(prev => ({
      ...prev,
      attachments: [...prev.attachments, item]
    }));
    setNewAttachmentName('');
    setNewAttachmentUrl('');
  };

  // Remove attachment
  const handleRemoveAttachment = (idx) => {
    setComposeForm(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== idx)
    }));
  };

  // Rich Text Editor formatting helper
  const handleFormatText = (prefix, suffix = '') => {
    const textarea = document.getElementById('compose-message-textarea');
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = composeForm.message;
    const selected = val.substring(start, end) || 'text';
    const updated = val.substring(0, start) + prefix + selected + suffix + val.substring(end);
    setComposeForm(p => ({ ...p, message: updated }));
  };

  // Open Compose Modal fresh
  const handleOpenCompose = () => {
    setEditingDraftId(null);
    setComposeForm({
      recipientType: 'all',
      receiver: '',
      subject: '',
      message: '',
      deliveryType: 'instant',
      scheduledAt: '',
      channels: ['in_app'],
      attachments: [],
    });
    setShowCompose(true);
  };

  // Resume editing a Draft
  const handleResumeDraft = (draft) => {
    setEditingDraftId(draft._id);
    setComposeForm({
      recipientType: draft.recipientType || 'all',
      receiver: draft.receiver?._id || draft.receiver || '',
      subject: draft.subject || '',
      message: draft.message || '',
      deliveryType: draft.deliveryType || 'instant',
      scheduledAt: draft.scheduledAt ? new Date(draft.scheduledAt).toISOString().slice(0, 16) : '',
      channels: draft.channels || ['in_app'],
      attachments: draft.attachments || [],
    });
    setShowCompose(true);
  };

  // Submit Send / Schedule
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!composeForm.subject.trim() || !composeForm.message.trim()) {
      alert('Please enter both subject and message content.');
      return;
    }

    try {
      if (editingDraftId) {
        await messagesAPI.updateMessage(editingDraftId, {
          ...composeForm,
          status: composeForm.deliveryType === 'scheduled' ? 'scheduled' : 'sent',
        });
      } else {
        await messagesAPI.sendMessage(composeForm);
      }
      setShowCompose(false);
      setEditingDraftId(null);
      loadAllData();
      alert(composeForm.deliveryType === 'scheduled' ? 'Message scheduled successfully!' : 'Message sent successfully!');
    } catch (err) {
      console.error('Error sending message:', err);
      alert('Failed to send message: ' + err.message);
    }
  };

  // Save Draft
  const handleSaveDraft = async () => {
    try {
      await messagesAPI.saveDraft({
        id: editingDraftId,
        ...composeForm,
      });
      setShowCompose(false);
      setEditingDraftId(null);
      fetchDrafts();
      alert('Draft saved successfully!');
    } catch (err) {
      console.error('Error saving draft:', err);
      alert('Failed to save draft: ' + err.message);
    }
  };

  // Archive / Unarchive
  const handleToggleArchive = async (msgId) => {
    try {
      await messagesAPI.archiveMessage(msgId);
      loadAllData();
      if (selectedMessage?._id === msgId) {
        setSelectedMessage(prev => prev ? ({ ...prev, status: prev.status === 'archived' ? 'sent' : 'archived' }) : null);
      }
    } catch (err) {
      console.error('Error archiving message:', err);
      alert('Failed to archive: ' + err.message);
    }
  };

  // Delete message
  const handleDeleteMessage = async (msgId) => {
    if (!window.confirm('Are you sure you want to delete this message?')) return;
    try {
      await messagesAPI.deleteMessage(msgId);
      loadAllData();
      if (selectedMessage?._id === msgId) {
        setSelectedMessage(null);
      }
    } catch (err) {
      console.error('Error deleting message:', err);
      alert('Failed to delete message: ' + err.message);
    }
  };

  // Send Reply
  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedMessage) return;
    try {
      const targetReceiver = selectedMessage.sender?._id || selectedMessage.receiver?._id;
      const cleanSubj = (selectedMessage.subject || '').replace(/^(re:\s*)+/i, '').trim();
      const res = await messagesAPI.sendMessage({
        receiver: targetReceiver,
        subject: `Re: ${cleanSubj}`,
        message: replyText.trim(),
        deliveryType: 'instant',
      });
      setReplyText('');
      if (res?.data) {
        setConversationThread((prev) => [...prev, res.data]);
      }
      loadAllData();
      alert('Reply sent successfully!');
    } catch (err) {
      console.error('Error replying:', err);
      alert('Failed to send reply: ' + err.message);
    }
  };

  const getTimeAgo = (date) => {
    if (!date) return 'Just now';
    const now = new Date();
    const past = new Date(date);
    const diffMs = now - past;
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  return (
    <div className="messages-page p-4 max-w-7xl mx-auto space-y-6">
      {/* ========================================================
          PAGE HEADER
      ======================================================== */}
      <div className="page-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b">
        <div>
          <h1 className="page-title text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Mail className="w-7 h-7 text-purple-600" />
            Messages
          </h1>
          <p className="page-description text-sm text-gray-500">
            Super Admin Communication Hub — Inbox, Sent, Scheduled, Drafts, Conversations & Archive
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleOpenCompose}
            className="bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Compose Message
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={loadAllData}
            title="Refresh All"
            className="text-gray-500 hover:text-gray-800"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* ========================================================
          NAVIGATION TABS (AS PER CLIENT DOC)
      ======================================================== */}
      <div className="message-navigation-tabs flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {[
          { id: 'inbox', label: 'Inbox', icon: Inbox, count: inboxMessages.length },
          { id: 'sent', label: 'Sent Messages', icon: Send, count: sentMessages.length },
          { id: 'scheduled', label: 'Scheduled Messages', icon: Clock, count: scheduledMessages.length },
          { id: 'drafts', label: 'Draft Messages', icon: FileText, count: draftMessages.length },
          { id: 'all', label: 'All Conversations', icon: Mail, count: allMessages.length },
          { id: 'archived', label: 'Archived Messages', icon: Archive, count: archivedMessages.length },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedMessage(null);
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-white text-gray-600 hover:bg-purple-50 hover:text-purple-700 border border-gray-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${isActive ? 'bg-purple-800 text-white' : 'bg-gray-100 text-gray-600'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ========================================================
          MAIN 2-COLUMN WORKSPACE: LIST & DETAIL VIEW
      ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Message List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
            <Input
              placeholder={`Search in ${activeTab}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 bg-white"
            />
            {searchTerm && (
              <X
                className="w-4 h-4 absolute right-3 top-3 text-gray-400 cursor-pointer hover:text-gray-600"
                onClick={() => setSearchTerm('')}
              />
            )}
          </div>

          <div className="message-list-container bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm divide-y divide-gray-100 max-h-[720px] overflow-y-auto">
            {loading ? (
              <div className="py-12 text-center text-gray-400">Loading messages...</div>
            ) : displayedMessages.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <Mail className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                <p className="text-sm font-medium">No messages found in {activeTab}</p>
              </div>
            ) : (
              displayedMessages.map(msg => {
                const isSelected = selectedMessage?._id === msg._id;
                const isUnread = !msg.isRead && activeTab === 'inbox';
                const displayName =
                  activeTab === 'inbox'
                    ? msg.sender?.name || 'System'
                    : msg.receiver?.name || (msg.recipientType ? `Role: ${msg.recipientType}` : 'All Users');

                return (
                  <div
                    key={msg._id}
                    onClick={() => handleSelectMessage(msg)}
                    className={`p-3.5 transition-colors cursor-pointer flex items-start gap-3 relative ${
                      isSelected
                        ? 'bg-purple-50/70 border-l-4 border-purple-600'
                        : isUnread
                        ? 'bg-blue-50/40 hover:bg-gray-50'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
                      {displayName.charAt(0).toUpperCase()}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className={`text-sm truncate ${isUnread ? 'font-bold text-gray-900' : 'font-medium text-gray-800'}`}>
                          {displayName}
                        </span>
                        <span className="text-xs text-gray-400 flex-shrink-0">
                          {getTimeAgo(msg.createdAt)}
                        </span>
                      </div>

                      <p className={`text-xs truncate mb-1 ${isUnread ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                        {msg.subject || '(No Subject)'}
                      </p>

                      <p className="text-xs text-gray-500 truncate">
                        {msg.message?.replace(/<[^>]+>/g, '') || ''}
                      </p>

                      {/* Badges */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        {msg.status === 'scheduled' && (
                          <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
                            <Clock className="w-3 h-3 mr-1" />
                            {msg.scheduledAt ? new Date(msg.scheduledAt).toLocaleString() : 'Scheduled'}
                          </Badge>
                        )}
                        {msg.status === 'draft' && (
                          <Badge variant="outline" className="text-xs bg-slate-100 text-slate-700 border-slate-300">
                            Draft
                          </Badge>
                        )}
                        {msg.status === 'archived' && (
                          <Badge variant="outline" className="text-xs bg-gray-100 text-gray-600 border-gray-300">
                            Archived
                          </Badge>
                        )}
                        {msg.attachments?.length > 0 && (
                          <span className="text-xs text-gray-400 flex items-center gap-0.5">
                            <Paperclip className="w-3 h-3" /> {msg.attachments.length}
                          </span>
                        )}
                      </div>
                    </div>

                    {isUnread && (
                      <span className="w-2 h-2 rounded-full bg-purple-600 absolute right-3 top-3.5" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Detail View & Actions */}
        <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl shadow-sm min-h-[500px] flex flex-col overflow-hidden">
          {selectedMessage ? (
            <div className="p-6 flex-1 flex flex-col space-y-4">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-1">{selectedMessage.subject}</h2>
                  <div className="text-xs text-gray-500 space-y-0.5">
                    <p>
                      <strong className="text-gray-700">From:</strong> {selectedMessage.sender?.name || 'Unknown'} ({selectedMessage.sender?.email || 'N/A'})
                    </p>
                    <p>
                      <strong className="text-gray-700">To:</strong>{' '}
                      {selectedMessage.receiver?.name
                        ? `${selectedMessage.receiver.name} (${selectedMessage.receiver.email || ''})`
                        : selectedMessage.recipientType
                        ? `Audience: ${selectedMessage.recipientType.toUpperCase()}`
                        : 'All Users'}
                    </p>
                    <p className="text-gray-400">{new Date(selectedMessage.createdAt).toLocaleString()}</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5">
                  {selectedMessage.status === 'draft' ? (
                    <Button
                      size="sm"
                      onClick={() => handleResumeDraft(selectedMessage)}
                      className="bg-purple-600 hover:bg-purple-700 text-white text-xs"
                    >
                      <Edit3 className="w-3.5 h-3.5 mr-1" /> Resume Edit
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleArchive(selectedMessage._id)}
                      className="text-xs"
                    >
                      <Archive className="w-3.5 h-3.5 mr-1" />
                      {selectedMessage.status === 'archived' ? 'Unarchive' : 'Archive'}
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeleteMessage(selectedMessage._id)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 text-xs"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Status info bar */}
              <div className="flex flex-wrap items-center gap-2 p-2.5 bg-slate-50 border rounded-lg text-xs text-gray-600">
                <span className="font-semibold text-gray-700">Delivery:</span>
                <span className="capitalize">{selectedMessage.deliveryType || 'Instant'}</span>
                {selectedMessage.scheduledAt && (
                  <span>(Scheduled for: {new Date(selectedMessage.scheduledAt).toLocaleString()})</span>
                )}
                {selectedMessage.channels && (
                  <span className="flex items-center gap-1 ml-auto text-gray-500">
                    Channels: {selectedMessage.channels.join(', ')}
                  </span>
                )}
              </div>

              {/* Conversation Thread / Chat Chain */}
              <div className="flex-1 py-4 space-y-4 overflow-y-auto max-h-[500px] border-b">
                {conversationThread && conversationThread.length > 1 ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-dashed border-slate-200">
                      <span className="text-xs font-bold text-slate-600 uppercase tracking-wide flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-purple-600" />
                        Conversation History ({conversationThread.length} Messages in this Chat)
                      </span>
                      {loadingThread && <span className="text-[11px] text-purple-600 animate-pulse">Syncing thread...</span>}
                    </div>

                    {conversationThread.map((item, idx) => {
                      const isMe =
                        String(item.sender?._id || item.sender) === String(currentUserId) ||
                        item.sender?.role === 'super_admin' ||
                        item.sender?.role === 'admin';

                      return (
                        <div
                          key={item._id || idx}
                          className={`p-3.5 rounded-xl border text-sm transition-all ${
                            item._id === selectedMessage._id
                              ? isMe
                                ? 'bg-purple-50/80 border-purple-300 ring-1 ring-purple-300'
                                : 'bg-blue-50/80 border-blue-300 ring-1 ring-blue-300'
                              : isMe
                              ? 'bg-slate-50 border-slate-200'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          {/* Thread message header */}
                          <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                  isMe ? 'bg-purple-600 text-white' : 'bg-slate-700 text-white'
                                }`}
                              >
                                {(item.sender?.name || 'U').charAt(0).toUpperCase()}
                              </div>
                              <span className="font-semibold text-slate-800 text-xs">
                                {isMe ? 'You (Admin)' : item.sender?.name || 'User'}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                ({item.sender?.email || item.sender?.role || ''})
                              </span>
                              {item._id === selectedMessage._id && (
                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-purple-100 text-purple-700">
                                  Selected
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400">
                              {new Date(item.createdAt).toLocaleString()}
                            </span>
                          </div>

                          {/* Original Subject label */}
                          {idx === 0 && (
                            <div className="text-xs font-semibold text-slate-600 mb-1">
                              Original Message: <span className="text-slate-800 font-bold">{item.subject}</span>
                            </div>
                          )}

                          {/* Message Body */}
                          <div className="text-slate-800 whitespace-pre-wrap leading-relaxed text-sm">
                            {item.message}
                          </div>

                          {/* Attachments if any */}
                          {item.attachments?.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {item.attachments.map((att, aIdx) => (
                                <a
                                  key={aIdx}
                                  href={att.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-slate-200 text-purple-700 rounded text-[11px] hover:underline"
                                >
                                  <Paperclip className="w-3 h-3" /> {att.name}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div>
                    {selectedMessage.subject?.toLowerCase().startsWith('re:') && (
                      <div className="mb-3 p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-center gap-1.5">
                        <Reply className="w-3.5 h-3.5 text-amber-600" />
                        <span>This message is a reply to: <strong>{selectedMessage.subject.replace(/^(re:\s*)+/i, '')}</strong></span>
                      </div>
                    )}
                    <div className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                      {selectedMessage.message}
                    </div>
                  </div>
                )}
              </div>

              {/* Attachments */}
              {selectedMessage.attachments?.length > 0 && (
                <div className="py-2">
                  <h4 className="text-xs font-bold text-gray-700 uppercase mb-2">Attachments ({selectedMessage.attachments.length}):</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedMessage.attachments.map((att, i) => (
                      <a
                        key={i}
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 border border-purple-200 text-purple-700 rounded-md text-xs font-medium hover:bg-purple-100"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        {att.name}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Reply (Only if not draft) */}
              {selectedMessage.status !== 'draft' && (
                <div className="pt-2">
                  <h4 className="text-xs font-bold text-gray-700 uppercase mb-2 flex items-center gap-1">
                    <Reply className="w-3.5 h-3.5 text-purple-600" /> Reply to this conversation
                  </h4>
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type your reply here..."
                    className="w-full p-2.5 border rounded-lg text-sm focus:ring-2 focus:ring-purple-400 outline-none"
                  />
                  <div className="flex justify-end mt-2">
                    <Button
                      size="sm"
                      onClick={handleSendReply}
                      disabled={!replyText.trim()}
                      className="bg-purple-600 hover:bg-purple-700 text-white text-xs"
                    >
                      <Send className="w-3.5 h-3.5 mr-1" /> Send Reply
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="py-24 text-center text-gray-400 m-auto">
              <Mail className="w-14 h-14 mx-auto text-gray-300 mb-3" />
              <h3 className="text-base font-semibold text-gray-600">No message selected</h3>
              <p className="text-xs text-gray-400">Click any message on the left to preview details and reply</p>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================
          COMPOSE MESSAGE MODAL (CLIENT DOC REQUIREMENTS)
      ======================================================== */}
      {showCompose && (
        <div className="messages-modal-overlay" onClick={() => setShowCompose(false)}>
          <div
            className="messages-compose-modal"
            style={{ maxWidth: '980px', width: '95vw' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Send className="w-5 h-5 text-purple-600" />
                {editingDraftId ? 'Edit Draft / Scheduled Message' : 'Compose Message'}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setShowCompose(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            <form onSubmit={handleSendMessage} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
              {/* Top Row: Recipient Type & Recipient Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3 bg-purple-50/50 border border-purple-200 rounded-xl">
                <div>
                  <label className="text-xs font-bold text-gray-800 uppercase block mb-1">
                    1. Recipient Type *
                  </label>
                  <select
                    value={composeForm.recipientType}
                    onChange={(e) => setComposeForm(p => ({ ...p, recipientType: e.target.value, receiver: '' }))}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-purple-400"
                  >
                    <option value="all">👥 All Users</option>
                    <option value="teacher">👨‍🏫 Teachers Only</option>
                    <option value="parent">👨‍👩‍👧 Parents Only</option>
                    <option value="student">🎓 Students Only</option>
                    <option value="school_management">🏫 School Management</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-800 uppercase block mb-1">
                    2. Select Specific Recipient (Optional / All)
                  </label>
                  <select
                    value={composeForm.receiver}
                    onChange={(e) => setComposeForm(p => ({ ...p, receiver: e.target.value }))}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-purple-400"
                  >
                    <option value="">-- Send to All in {composeForm.recipientType.toUpperCase()} --</option>
                    {filteredUsers.map(u => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.email || u.phone || u.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="text-sm font-semibold text-gray-800 block mb-1">Subject *</label>
                <Input
                  value={composeForm.subject}
                  onChange={(e) => setComposeForm(p => ({ ...p, subject: e.target.value }))}
                  required
                  placeholder="Enter message subject (e.g. Exam Timetable Update, Fee Notice)"
                  className="bg-white"
                />
              </div>

              {/* Message Body with Rich Text Toolbar */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm font-semibold text-gray-800">Message Content (Rich Text) *</label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleFormatText('**', '**')}
                      className="px-2 py-0.5 border rounded text-xs font-bold hover:bg-gray-100"
                      title="Bold"
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText('*', '*')}
                      className="px-2 py-0.5 border rounded text-xs italic hover:bg-gray-100"
                      title="Italic"
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText('• ')}
                      className="px-2 py-0.5 border rounded text-xs hover:bg-gray-100"
                      title="Bullet point"
                    >
                      • List
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText('> ')}
                      className="px-2 py-0.5 border rounded text-xs hover:bg-gray-100"
                      title="Quote"
                    >
                      Quote
                    </button>
                  </div>
                </div>

                <textarea
                  id="compose-message-textarea"
                  rows={6}
                  value={composeForm.message}
                  onChange={(e) => setComposeForm(p => ({ ...p, message: e.target.value }))}
                  required
                  placeholder="Type your complete message here..."
                  className="w-full p-3 border rounded-lg text-sm focus:ring-2 focus:ring-purple-400 outline-none leading-relaxed"
                />
              </div>

              {/* Attachments Section */}
              <div className="p-3 bg-gray-50 border rounded-lg space-y-2">
                <label className="text-xs font-bold text-gray-700 uppercase flex items-center gap-1">
                  <Paperclip className="w-3.5 h-3.5 text-purple-600" /> Attachments (PDF, Documents, Links)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Input
                    placeholder="File / Document Name"
                    value={newAttachmentName}
                    onChange={(e) => setNewAttachmentName(e.target.value)}
                    className="text-xs bg-white h-8"
                  />
                  <Input
                    placeholder="File URL or Link"
                    value={newAttachmentUrl}
                    onChange={(e) => setNewAttachmentUrl(e.target.value)}
                    className="text-xs bg-white h-8"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleAddAttachment}
                    className="text-xs h-8"
                  >
                    + Add Attachment
                  </Button>
                </div>

                {composeForm.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {composeForm.attachments.map((att, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-100 text-purple-800 rounded text-xs font-medium">
                        {att.name}
                        <X className="w-3 h-3 cursor-pointer hover:text-red-500" onClick={() => handleRemoveAttachment(idx)} />
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Row: Communication Channels & Delivery Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
                {/* Communication channels */}
                <div>
                  <label className="text-xs font-bold text-gray-800 uppercase block mb-1.5">
                    Communication Channels *
                  </label>
                  <div className="flex flex-wrap items-center gap-4 p-2.5 bg-slate-50 border rounded-lg">
                    <label className="flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={composeForm.channels.includes('in_app')}
                        onChange={() => handleChannelToggle('in_app')}
                        className="rounded text-purple-600"
                      />
                      <Smartphone className="w-3.5 h-3.5 text-purple-600" />
                      In-App
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={composeForm.channels.includes('web_push')}
                        onChange={() => handleChannelToggle('web_push')}
                        className="rounded text-purple-600"
                      />
                      <Globe className="w-3.5 h-3.5 text-purple-600" />
                      Website Push
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={composeForm.channels.includes('firebase')}
                        onChange={() => handleChannelToggle('firebase')}
                        className="rounded text-purple-600"
                      />
                      <Radio className="w-3.5 h-3.5 text-purple-600" />
                      Firebase
                    </label>
                  </div>
                </div>

                {/* Delivery Type */}
                <div>
                  <label className="text-xs font-bold text-gray-800 uppercase block mb-1.5">
                    Delivery Type: Instant / Scheduled *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className={`radio-card text-xs p-2 rounded-lg border cursor-pointer flex items-center gap-2 ${composeForm.deliveryType === 'instant' ? 'bg-purple-100 border-purple-400 text-purple-900 font-semibold' : 'bg-white border-gray-200'}`}>
                      <input
                        type="radio"
                        name="deliveryType"
                        value="instant"
                        checked={composeForm.deliveryType === 'instant'}
                        onChange={() => setComposeForm(p => ({ ...p, deliveryType: 'instant' }))}
                        className="hidden"
                      />
                      <Send className="w-3.5 h-3.5 text-purple-600" />
                      <span>Instant Send</span>
                    </label>

                    <label className={`radio-card text-xs p-2 rounded-lg border cursor-pointer flex items-center gap-2 ${composeForm.deliveryType === 'scheduled' ? 'bg-purple-100 border-purple-400 text-purple-900 font-semibold' : 'bg-white border-gray-200'}`}>
                      <input
                        type="radio"
                        name="deliveryType"
                        value="scheduled"
                        checked={composeForm.deliveryType === 'scheduled'}
                        onChange={() => setComposeForm(p => ({ ...p, deliveryType: 'scheduled' }))}
                        className="hidden"
                      />
                      <Clock className="w-3.5 h-3.5 text-purple-600" />
                      <span>Scheduled</span>
                    </label>
                  </div>

                  {composeForm.deliveryType === 'scheduled' && (
                    <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded-md">
                      <label className="text-xs font-semibold text-amber-800 block mb-1">
                        Choose Date & Time *
                      </label>
                      <Input
                        type="datetime-local"
                        value={composeForm.scheduledAt}
                        onChange={(e) => setComposeForm(p => ({ ...p, scheduledAt: e.target.value }))}
                        required={composeForm.deliveryType === 'scheduled'}
                        className="bg-white text-xs h-8"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSaveDraft}
                  className="text-xs"
                >
                  <FileText className="w-3.5 h-3.5 mr-1" />
                  Save as Draft
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCompose(false)}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="bg-purple-600 hover:bg-purple-700 text-white text-xs shadow-sm"
                  >
                    {composeForm.deliveryType === 'scheduled' ? 'Schedule Message' : 'Send Message'}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
