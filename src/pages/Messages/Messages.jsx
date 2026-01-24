import { useState, useEffect } from 'react';
import { Send, Inbox, User, Search, X, Plus, Reply, ChevronLeft, Mail } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { messagesAPI } from '@/api/messages.api';
import './Messages.css';

export default function Messages() {
  const [messages, setMessages] = useState([]);
  const [sentMessages, setSentMessages] = useState([]);
  const [allMessages, setAllMessages] = useState([]);
  const [activeTab, setActiveTab] = useState('inbox'); // 'inbox', 'sent', or 'all'
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCompose, setShowCompose] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showBulkEmailModal, setShowBulkEmailModal] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [users, setUsers] = useState([]);
  const [composeForm, setComposeForm] = useState({
    receiver: '',
    subject: '',
    message: ''
  });
  const [emailForm, setEmailForm] = useState({
    receiverId: '',
    subject: '',
    message: ''
  });
  const [bulkEmailForm, setBulkEmailForm] = useState({
    subject: '',
    message: '',
    recipients: [] // Empty means all users
  });

  useEffect(() => {
    fetchMessages();
    fetchSentMessages();
    fetchAllMessages();
    fetchUsers();
  }, []);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const data = await messagesAPI.getInbox();
      console.log('Fetched messages:', data);
      setMessages(data || []);
    } catch (error) {
      console.error('Error fetching messages:', error);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchSentMessages = async () => {
    try {
      console.log('Starting to fetch sent messages...');
      const data = await messagesAPI.getSentMessages();
      console.log('Fetched sent messages:', data);
      console.log('Number of sent messages:', data?.length || 0);
      setSentMessages(data || []);
    } catch (error) {
      console.error('Error fetching sent messages:', error);
      setSentMessages([]);
    }
  };

  const fetchAllMessages = async () => {
    try {
      console.log('Starting to fetch all messages...');
      const data = await messagesAPI.getAllMessages();
      console.log('Fetched all messages:', data);
      console.log('Number of all messages:', data?.length || 0);
      setAllMessages(data || []);
    } catch (error) {
      console.error('Error fetching all messages:', error);
      setAllMessages([]);
    }
  };

  const fetchUsers = async () => {
    try {
      console.log('Starting to fetch users...');
      const userData = await messagesAPI.getUsers();
      console.log('Fetched users:', userData);
      console.log('Number of users:', userData.length);
      setUsers(userData || []);
      
      if (!userData || userData.length === 0) {
        console.warn('No users found or empty response');
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
      alert('Unable to load users. Please refresh the page.');
    }
  };

  const handleMessageClick = async (messageId) => {
    try {
      const messageDetails = await messagesAPI.getMessageDetails(messageId);
      console.log('Message details:', messageDetails);
      setSelectedMessage(messageDetails);
      
      // Refresh messages to update read status
      await fetchMessages();
    } catch (error) {
      console.error('Error fetching message details:', error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!composeForm.receiver || !composeForm.subject || !composeForm.message) {
      alert('Please fill all fields');
      return;
    }

    try {
      await messagesAPI.sendMessage(composeForm);
      alert('Message sent successfully!');
      setShowCompose(false);
      setComposeForm({ receiver: '', subject: '', message: '' });
      fetchMessages(); // Refresh inbox
      fetchSentMessages(); // Refresh sent messages
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    }
  };

  const handleReply = async () => {
    if (!replyText.trim()) {
      alert('Please enter a reply message');
      return;
    }

    try {
      await messagesAPI.sendMessage({
        receiver: selectedMessage.sender._id,
        subject: `Re: ${selectedMessage.subject}`,
        message: replyText
      });
      alert('Reply sent successfully!');
      setReplyText('');
      fetchMessages(); // Refresh inbox
      fetchSentMessages(); // Refresh sent messages
    } catch (error) {
      console.error('Error sending reply:', error);
      alert('Failed to send reply');
    }
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    if (!emailForm.receiverId || !emailForm.subject || !emailForm.message) {
      alert('Please fill all fields');
      return;
    }

    try {
      await messagesAPI.sendEmail(emailForm);
      alert('Email sent successfully!');
      setEmailForm({ receiverId: '', subject: '', message: '' });
      setShowEmailModal(false);
      fetchMessages(); // Refresh inbox
      fetchSentMessages(); // Refresh sent messages
    } catch (error) {
      console.error('Error sending email:', error);
      alert('Failed to send email: ' + error.message);
    }
  };

  const handleSendBulkEmail = async (e) => {
    e.preventDefault();
    if (!bulkEmailForm.subject || !bulkEmailForm.message) {
      alert('Please fill subject and message');
      return;
    }

    try {
      const result = await messagesAPI.sendBulkEmail(bulkEmailForm);
      alert(`Bulk email sent successfully to ${result.emailsSent} users!`);
      setBulkEmailForm({ subject: '', message: '', recipients: [] });
      setShowBulkEmailModal(false);
      fetchMessages(); // Refresh inbox
      fetchSentMessages(); // Refresh sent messages
    } catch (error) {
      console.error('Error sending bulk email:', error);
      alert('Failed to send bulk email: ' + error.message);
    }
  };

  const handleEmailInputChange = (e) => {
    const { name, value } = e.target;
    setEmailForm(prev => ({ ...prev, [name]: value }));
  };

  const handleBulkEmailInputChange = (e) => {
    const { name, value } = e.target;
    setBulkEmailForm(prev => ({ ...prev, [name]: value }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setComposeForm(prev => ({ ...prev, [name]: value }));
  };

  // Get current messages based on active tab
  const currentMessages = activeTab === 'inbox' ? messages : 
                         activeTab === 'sent' ? sentMessages : 
                         allMessages;
  
  const filteredMessages = currentMessages.filter(message => {
    const searchFields = activeTab === 'inbox' 
      ? [message.sender?.name, message.subject, message.message]
      : activeTab === 'sent'
      ? [message.receiver?.name, message.subject, message.message]
      : [message.sender?.name, message.receiver?.name, message.subject, message.message];
    
    return searchFields.some(field => 
      field?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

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

  if (loading) {
    return (
      <div className="messages-page">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-500">Loading messages...</div>
        </div>
      </div>
    );
  }
  return (
    <div className="messages-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Messages</h1>
          <p className="page-description">Send messages and emails</p>
        </div>
        <div className="flex gap-2">
          {/* <Button 
            className="btn-primary"
            onClick={() => setShowCompose(true)}
          >
            <Send className="w-4 h-4" />
            Message
          </Button> */}
          <Button 
            className="btn-secondary"
            onClick={() => setShowEmailModal(true)}
          >
            <Mail className="w-4 h-4" />
            Send Email
          </Button>
          {/* <Button 
            className="btn-success"
            onClick={() => setShowBulkEmailModal(true)}
          >
            <Mail className="w-4 h-4" />
            Bulk Email
          </Button> */}
        </div>
      </div>

      {/* Compose Modal */}
      {showCompose && (
        <div className="modal-overlay" onClick={() => setShowCompose(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Compose Message</h2>
              <Button variant="ghost" size="sm" onClick={() => setShowCompose(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            <form onSubmit={handleSendMessage}>
              <div className="space-y-4 modal-body">
                <div className="form-group">
                  <label>To * ({users.length} users available)</label>
                  <select
                    name="receiver"
                    value={composeForm.receiver}
                    onChange={handleInputChange}
                    required
                    className="w-full p-2 border rounded"
                  >
                    <option value="">Select recipient</option>
                    {users.length === 0 ? (
                      <option disabled>Loading users...</option>
                    ) : (
                      users.map(user => (
                        <option key={user._id} value={user._id}>
                          {user.name} ({user.email}) - {user.role}
                        </option>
                      ))
                    )}
                  </select>
                  {users.length === 0 && (
                    <small className="text-red-500">No users loaded. Check console for errors.</small>
                  )}
                </div>

                <div className="form-group">
                  <label>Subject *</label>
                  <Input
                    name="subject"
                    value={composeForm.subject}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter message subject"
                  />
                </div>

                <div className="form-group">
                  <label>Message *</label>
                  <textarea
                    name="message"
                    value={composeForm.message}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter your message"
                    rows={6}
                    className="w-full p-2 border rounded"
                  />
                </div>
              </div>

              <div className="modal-footer">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowCompose(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" className="btn-primary">
                  <Send className="w-4 h-4 mr-2" />
                  Send Message
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Email Modal */}
      {showEmailModal && (
        <div className="modal-overlay" onClick={() => setShowEmailModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Send Email</h2>
              <Button variant="ghost" size="sm" onClick={() => setShowEmailModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            <form onSubmit={handleSendEmail}>
              <div className="space-y-4 modal-body">
                <div className="form-group">
                  <label>To * ({users.length} users available)</label>
                  <select
                    name="receiverId"
                    value={emailForm.receiverId}
                    onChange={handleEmailInputChange}
                    required
                    className="w-full p-2 border rounded"
                  >
                    <option value="">Select recipient</option>
                    {users.length === 0 ? (
                      <option disabled>Loading users...</option>
                    ) : (
                      users.map(user => (
                        <option key={user._id} value={user._id}>
                          {user.name} ({user.email}) - {user.role}
                        </option>
                      ))
                    )}
                  </select>
                  {users.length === 0 && (
                    <small className="text-red-500">No users loaded. Check console for errors.</small>
                  )}
                </div>

                <div className="form-group">
                  <label>Subject *</label>
                  <Input
                    name="subject"
                    value={emailForm.subject}
                    onChange={handleEmailInputChange}
                    required
                    placeholder="Enter email subject"
                  />
                </div>

                <div className="form-group">
                  <label>Message *</label>
                  <textarea
                    name="message"
                    value={emailForm.message}
                    onChange={handleEmailInputChange}
                    required
                    placeholder="Enter your email message"
                    rows={8}
                    className="w-full p-2 border rounded"
                  />
                </div>
              </div>

              <div className="modal-footer">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowEmailModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" className="btn-primary">
                  <Mail className="w-4 h-4 mr-2" />
                  Send Email
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Email Modal */}
      {/* {showBulkEmailModal && (
        <div className="modal-overlay" onClick={() => setShowBulkEmailModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Send Bulk Email</h2>
              <Button variant="ghost" size="sm" onClick={() => setShowBulkEmailModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            <form onSubmit={handleSendBulkEmail}>
              <div className="space-y-4 modal-body">
                <div className="p-3 border border-blue-200 rounded alert-info bg-blue-50">
                  <p className="text-sm text-blue-700">
                    📧 This will send email to <strong>all active users ({users.length} users)</strong>
                  </p>
                </div>

                <div className="form-group">
                  <label>Subject *</label>
                  <Input
                    name="subject"
                    value={bulkEmailForm.subject}
                    onChange={handleBulkEmailInputChange}
                    required
                    placeholder="Enter email subject"
                  />
                </div>

                <div className="form-group">
                  <label>Message *</label>
                  <textarea
                    name="message"
                    value={bulkEmailForm.message}
                    onChange={handleBulkEmailInputChange}
                    required
                    placeholder="Enter your email message (will be sent to all users)"
                    rows={10}
                    className="w-full p-2 border rounded"
                  />
                </div>

                <div className="p-3 border border-yellow-200 rounded alert-warning bg-yellow-50">
                  <p className="text-sm text-yellow-700">
                    ⚠️ <strong>Warning:</strong> This action will send email to all active users. Please review your message before sending.
                  </p>
                </div>
              </div>

              <div className="modal-footer">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowBulkEmailModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" className="btn-success">
                  <Mail className="w-4 h-4 mr-2" />
                  Send to All Users
                </Button>
              </div>
            </form>
          </div>
        </div>
      )} */}

      <div className="messages-container">
        <Card className="messages-sidebar">
          <CardHeader>
            {/* Tabs for Inbox/Sent */}
            <div className="mb-4 message-tabs">
              {/* <button
                className={`tab-button ${activeTab === 'inbox' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('inbox');
                  setSelectedMessage(null);
                  fetchMessages();
                }}
              >
                <Inbox className="w-4 h-4" />
                Inbox ({messages.length})
              </button> */}
              {/* <button
                className={`tab-button ${activeTab === 'sent' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('sent');
                  setSelectedMessage(null);
                  fetchSentMessages();
                }}
              >
                <Send className="w-4 h-4" />
                Sent ({sentMessages.length})
              </button> */}
              <button
                className={`tab-button ${activeTab === 'all' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('all');
                  setSelectedMessage(null);
                  fetchAllMessages();
                }}
              >
                <Mail className="w-4 h-4" />
                All Messages ({allMessages.length})
              </button>
            </div>

            <div className="search-box">
              <Search className="search-icon" />
              <Input
                placeholder={`Search ${activeTab} messages...`}
                className="search-input"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <Button
                size="sm" 
                variant="outline" 
                className="ml-2"
                onClick={() => {
                  if (activeTab === 'inbox') {
                    fetchMessages();
                  } else if (activeTab === 'sent') {
                    fetchSentMessages();
                  } else {
                    fetchAllMessages();
                  }
                }}
              >
                🔄 Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="message-list">
              {filteredMessages.length === 0 ? (
                <div className="py-8 text-center empty-state">
                  <Mail className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                  <p className="text-gray-500">No messages found</p>
                  {searchTerm && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => setSearchTerm('')}
                      className="mt-2"
                    >
                      Clear search
                    </Button>
                  )}
                </div>
              ) : (
                filteredMessages.map((message) => (
                  <div 
                    key={message._id} 
                    className={`message-item ${selectedMessage?._id === message._id ? 'active' : ''} ${!message.isRead ? 'unread' : ''}`}
                    onClick={() => handleMessageClick(message._id)}
                  >
                    <div className="message-avatar">
                      <div className="avatar-circle">
                        {activeTab === 'inbox' 
                          ? (message.sender?.name?.charAt(0)?.toUpperCase() || 'U')
                          : activeTab === 'sent'
                          ? (message.receiver?.name?.charAt(0)?.toUpperCase() || 'B') // B for Bulk if no receiver
                          : (message.sender?.name?.charAt(0)?.toUpperCase() || message.receiver?.name?.charAt(0)?.toUpperCase() || 'M')
                        }
                      </div>
                    </div>
                    <div className="message-preview">
                      <div className="message-header">
                        <span className="sender-name">
                          {activeTab === 'inbox' 
                            ? (message.sender?.name || 'Unknown User')
                            : activeTab === 'sent'
                            ? (message.receiver?.name || (message.isBulk ? 'Bulk Email' : message.isEmail ? 'Email' : 'Unknown Recipient'))
                            : `${message.sender?.name || 'Unknown'} → ${message.receiver?.name || (message.isBulk ? 'All Users' : 'Unknown')}`
                          }
                        </span>
                        <span className="message-time">
                          {getTimeAgo(message.createdAt)}
                        </span>
                        {(message.isBulk || message.isEmail) && (
                          <span className="message-type-badge">
                            {message.isBulk ? '📧 Bulk' : message.isEmail ? '✉️ Email' : '💬 Message'}
                          </span>
                        )}
                      </div>
                      <div className="message-subject">{message.subject}</div>
                      <div className="message-excerpt">
                        {message.message?.substring(0, 80)}...
                      </div>
                    </div>
                    {!message.isRead && (
                      <Badge className="unread-badge">New</Badge>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="message-content">
          {selectedMessage ? (
            <>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="sender-avatar">
                      {selectedMessage.sender?.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <div>
                      <div className="sender-name-large">
                        {selectedMessage.sender?.name || 'Unknown User'}
                      </div>
                      <div className="sender-email">
                        {selectedMessage.sender?.email || 'No email'}
                      </div>
                    </div>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      setReplyText('');
                      document.querySelector('.reply-textarea')?.focus();
                    }}
                  >
                    <Reply className="w-4 h-4 mr-2" />
                    Reply
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="message-body">
                  <div className="message-subject-large">
                    {selectedMessage.subject}
                  </div>
                  <div className="message-date">
                    {new Date(selectedMessage.createdAt).toLocaleString()}
                  </div>
                  
                  <div className="message-text">
                    {selectedMessage.message?.split('\n').map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </div>

                  <div className="reply-section">
                    <h4 className="reply-title">Reply to this message</h4>
                    <textarea 
                      className="reply-textarea"
                      placeholder="Type your reply..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      rows={6}
                    />
                    <div className="reply-actions">
                      <Button 
                        className="btn-primary"
                        onClick={handleReply}
                        disabled={!replyText.trim()}
                      >
                        <Send className="w-4 h-4 mr-2" />
                        Send Reply
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Mail className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                <h3 className="mb-2 text-lg font-medium text-gray-500">No message selected</h3>
                <p className="text-gray-400">Select a message from the inbox to view its contents</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
