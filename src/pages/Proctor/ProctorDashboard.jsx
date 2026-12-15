import { useState, useEffect, useMemo } from 'react';
import React from 'react';
import { Monitor, Users, Video, RefreshCw, AlertCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { proctorAPI } from '@/api/proctor.api';
import StudentVideoTile from '@/components/StudentVideoTile';
import { useAgoraClient } from '@/hooks/useAgoraClient';
import { hasPermission } from '@/config/permissions';
import './ProctorDashboard.css';

const AGORA_APP_ID = import.meta.env.VITE_AGORA_APP_ID || '';

export default function ProctorDashboard() {
    const currentLoggedInRole = useMemo(() => {
        try {
            const uStr = localStorage.getItem('user');
            if (uStr) {
                const u = JSON.parse(uStr);
                return (u.role || '').toLowerCase();
            }
        } catch (_) {}
        return '';
    }, []);

    const canLiveMonitor = useMemo(() => hasPermission(currentLoggedInRole, 'LIVE_MONITORING'), [currentLoggedInRole]);

    const [activeStudents, setActiveStudents] = useState([]);
    const [studentTokens, setStudentTokens] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [refreshing, setRefreshing] = useState(false);

    // Fetch active students
    const fetchActiveStudents = async () => {
        try {
            setRefreshing(true);

            // Check authentication first
            const token = localStorage.getItem('token');
            const userStr = localStorage.getItem('user');
            const userRole = localStorage.getItem('userRole');

            // Validation 1: Token must exist
            if (!token) {
                console.error('❌ No authentication token found');
                setError('You are not logged in. Please login to access this feature.');
                setActiveStudents([]);
                // Redirect to login after 2 seconds
                setTimeout(() => {
                    window.location.href = '/login';
                }, 2000);
                return;
            }

            // Validation 2: User data must exist
            if (!userStr) {
                console.error('❌ No user data found');
                setError('Session expired. Please login again.');
                localStorage.clear();
                setTimeout(() => {
                    window.location.href = '/login';
                }, 2000);
                return;
            }

            // Validation 3: Role must be admin or super_admin
            let user;
            try {
                user = JSON.parse(userStr);
            } catch (e) {
                console.error('❌ Invalid user data in localStorage');
                setError('Invalid session data. Please login again.');
                localStorage.clear();
                setTimeout(() => {
                    window.location.href = '/login';
                }, 2000);
                return;
            }

            const role = user.role || userRole;
            if (role !== 'admin' && role !== 'super_admin') {
                console.error('❌ Access denied - insufficient permissions');
                console.error('Your role:', role);
                setError(`Access denied. This feature is only available for Admins and Super Admins. Your role: ${role}`);
                setActiveStudents([]);
                return;
            }

            console.log('✅ Authorization check passed');
            console.log('👤 User:', user.name || user.email);
            console.log('🔑 Role:', role);
            console.log('🔐 Token (first 20 chars):', token.substring(0, 20) + '...');

            // Make API call
            const data = await proctorAPI.getActiveStudents();
            
            // Remove duplicates based on channelName - keep only unique channels
            const uniqueStudents = [];
            const seenChannels = new Set();
            
            if (Array.isArray(data)) {
                data.forEach(student => {
                    if (student.channelName && !seenChannels.has(student.channelName)) {
                        seenChannels.add(student.channelName);
                        uniqueStudents.push(student);
                    }
                });
            }
            
            console.log('Total students from API:', data?.length || 0);
            console.log('Unique channels:', uniqueStudents.length);
            
            setActiveStudents(uniqueStudents);
            setError(null);

            // Fetch Agora tokens for each unique student channel
            if (uniqueStudents.length > 0) {
                const tokens = {};
                for (const student of uniqueStudents) {
                    if (student.channelName) {
                        try {
                            const tokenData = await proctorAPI.getAdminToken(student.channelName);
                            tokens[student.channelName] = tokenData.token;
                        } catch (err) {
                            console.error(`Failed to get token for ${student.channelName}:`, err);
                        }
                    }
                }
                setStudentTokens(tokens);
            }
        } catch (err) {
            console.error('❌ Error fetching active students:', err);

            // Handle specific error cases
            if (err.response?.status === 401) {
                setError('Session expired. Please login again.');
                localStorage.clear();
                setTimeout(() => {
                    window.location.href = '/login';
                }, 2000);
            } else if (err.response?.status === 403) {
                setError('Access denied. You do not have permission to access this feature. Please contact your administrator.');
            } else if (err.message?.includes('Authentication required')) {
                setError(err.message);
                setTimeout(() => {
                    window.location.href = '/login';
                }, 2000);
            } else {
                setError('Failed to fetch active students. Please try again or contact support.');
            }
            setActiveStudents([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        // Request camera and microphone permissions
        const requestMediaPermissions = async () => {
            try {
                console.log('🎥 Requesting camera and microphone permissions...');
                const stream = await navigator.mediaDevices.getUserMedia({ 
                    video: true, 
                    audio: true 
                });
                console.log('✅ Camera and microphone access granted');
                // Stop the stream immediately as we just needed permissions
                stream.getTracks().forEach(track => track.stop());
            } catch (err) {
                console.error('❌ Failed to get camera/microphone permissions:', err);
                setError('Camera and microphone access is required for live monitoring. Please allow access in your browser settings.');
            }
        };

        requestMediaPermissions();

        // Initial fetch
        fetchActiveStudents();

        // Auto-refresh every 10 seconds
        const interval = setInterval(fetchActiveStudents, 10000);

        return () => clearInterval(interval);
    }, []);

    // Statistics
    const stats = {
        totalStudents: activeStudents.length,
        activeCount: activeStudents.filter(s => s.status === 'active').length,
    };

    if (!AGORA_APP_ID) {
        return (
            <div className="proctor-dashboard">
                <div className="error-container">
                    <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
                    <h2 className="text-xl font-semibold mb-2">Agora App ID Missing</h2>
                    <p className="text-gray-600 mb-4">
                        Please add your Agora App ID to the .env file:
                    </p>
                    <code className="bg-gray-100 px-4 py-2 rounded">
                        VITE_AGORA_APP_ID=your_app_id_here
                    </code>
                </div>
            </div>
        );
    }

    if (!canLiveMonitor) {
        return (
            <div className="proctor-dashboard">
                <div className="p-8 text-center bg-white rounded-lg border border-gray-200 shadow-sm mt-6">
                    <div className="w-12 h-12 mx-auto mb-3 text-red-500 bg-red-100 rounded-full flex items-center justify-center font-bold text-xl">🔒</div>
                    <h2 className="text-xl font-bold text-gray-800 mb-2">Access Restricted</h2>
                    <p className="text-gray-600 max-w-md mx-auto">
                        Super Admin has disabled your permission for Live Exam Proctoring. Please contact your administrator if you need access.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="proctor-dashboard">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Live Monitoring Dashboard</h1>
                    <p className="page-description">
                        Real-time video monitoring of students during exams
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="live-indicator">
                        <span className="live-dot" />
                        LIVE
                    </div>
                    <Button
                        onClick={fetchActiveStudents}
                        disabled={refreshing}
                        variant="outline"
                        size="sm"
                    >
                        <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
                <Card className="stat-card">
                    <div className="stat-icon active">
                        <Users className="w-6 h-6" />
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Total Students</div>
                        <div className="stat-value">{stats.totalStudents}</div>
                    </div>
                </Card>

                <Card className="stat-card">
                    <div className="stat-icon active">
                        <Video className="w-6 h-6" />
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Active Streams</div>
                        <div className="stat-value">{stats.activeCount}</div>
                    </div>
                </Card>

                <Card className="stat-card">
                    <div className="stat-icon">
                        <Monitor className="w-6 h-6" />
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Connected Channels</div>
                        <div className="stat-value">{Object.keys(studentTokens).length}</div>
                    </div>
                </Card>
            </div>

            {/* Error Message */}
            {error && (
                <div className="error-banner">
                    <AlertCircle className="w-5 h-5" />
                    <span>{error}</span>
                </div>
            )}

            {/* Loading State */}
            {loading ? (
                <div className="loading-container">
                    <div className="spinner" />
                    <p className="text-gray-600 mt-4">Loading active students...</p>
                </div>
            ) : activeStudents.length === 0 ? (
                /* Empty State */
                <div className="empty-state">
                    <Monitor className="empty-state-icon" />
                    <h3 className="empty-state-title">No Active Students</h3>
                    <p className="empty-state-description">
                        There are currently no students taking exams with video monitoring enabled.
                    </p>
                </div>
            ) : (
                /* Video Grid */
                <div className="video-grid">
                    {activeStudents.map((student) => (
                        <StudentVideoStream
                            key={`${student.channelName}-${student.studentId?._id}`}
                            student={student}
                            appId={AGORA_APP_ID}
                            token={studentTokens[student.channelName]}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

/**
 * Individual Student Video Stream Component
 * Handles Agora connection for each student
 */
const StudentVideoStream = React.memo(({ student, appId, token }) => {
    const { remoteUsers, isJoined, error } = useAgoraClient(
        appId,
        student.channelName,
        token,
        0 // Use 0 for auto-assigned UID
    );

    if (error) {
        return (
            <div className="video-error-tile">
                <AlertCircle className="w-8 h-8 text-red-500 mb-2" />
                <p className="text-sm text-red-600">Connection Error</p>
                <p className="text-xs text-gray-500 mt-1">{student.studentId?.name}</p>
            </div>
        );
    }

    if (!isJoined || remoteUsers.length === 0) {
        return (
            <div className="video-loading-tile">
                <div className="spinner-small" />
                <p className="text-sm text-gray-600 mt-2">Connecting...</p>
                <p className="text-xs text-gray-500 mt-1">{student.studentId?.name}</p>
            </div>
        );
    }

    // Render video tile for first remote user (student)
    const remoteUser = remoteUsers[0];
    return <StudentVideoTile remoteUser={remoteUser} studentInfo={student} />;
}, (prevProps, nextProps) => {
    // Only re-render if these specific props change
    return (
        prevProps.student.channelName === nextProps.student.channelName &&
        prevProps.token === nextProps.token &&
        prevProps.appId === nextProps.appId
    );
});
