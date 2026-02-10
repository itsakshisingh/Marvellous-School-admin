import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Mic, MicOff, User, Maximize2 } from 'lucide-react';
import { Button } from './ui/button';
import './StudentVideoTile.css';

/**
 * Student Video Tile Component
 * Renders individual student's video stream
 */
export default function StudentVideoTile({ remoteUser, studentInfo }) {
    const videoRef = useRef(null);
    const containerRef = useRef(null);
    const [isVideoMuted, setIsVideoMuted] = useState(false);
    const [isAudioMuted, setIsAudioMuted] = useState(false); // Changed to false - play audio by default
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [videoPlaying, setVideoPlaying] = useState(false);
    const [audioPlaying, setAudioPlaying] = useState(false);
    const [audioLevel, setAudioLevel] = useState(0);

    // Handle video track
    useEffect(() => {
        console.log('StudentVideoTile - remoteUser:', remoteUser);
        console.log('Has videoTrack:', !!remoteUser?.videoTrack);
        console.log('Has audioTrack:', !!remoteUser?.audioTrack);
        console.log('VideoTrack object:', remoteUser?.videoTrack);
        console.log('AudioTrack object:', remoteUser?.audioTrack);
        
        if (remoteUser && remoteUser.videoTrack && videoRef.current) {
            try {
                console.log('Playing video track to element:', videoRef.current);
                remoteUser.videoTrack.play(videoRef.current);
                setVideoPlaying(true);
                console.log('✅ Video track playing successfully');
            } catch (err) {
                console.error('❌ Error playing video track:', err);
                setVideoPlaying(false);
            }
        } else {
            console.log('⚠️ Cannot play video - missing:', {
                hasRemoteUser: !!remoteUser,
                hasVideoTrack: !!remoteUser?.videoTrack,
                hasVideoRef: !!videoRef.current
            });
        }

        return () => {
            if (remoteUser?.videoTrack) {
                try {
                    remoteUser.videoTrack.stop();
                    setVideoPlaying(false);
                    console.log('Stopped video track');
                } catch (err) {
                    console.error('Error stopping video track:', err);
                }
            }
        };
    }, [remoteUser, remoteUser?.videoTrack]);

    // Handle audio track
    useEffect(() => {
        if (remoteUser?.audioTrack) {
            try {
                // Play audio track
                if (!isAudioMuted) {
                    remoteUser.audioTrack.play();
                    remoteUser.audioTrack.setVolume(100);
                    setAudioPlaying(true);
                    console.log('🔊 Audio track playing');
                } else {
                    remoteUser.audioTrack.setVolume(0);
                    setAudioPlaying(false);
                }

                // Monitor audio level
                const interval = setInterval(() => {
                    if (remoteUser.audioTrack) {
                        const level = remoteUser.audioTrack.getVolumeLevel();
                        setAudioLevel(level);
                    }
                }, 100);

                return () => {
                    clearInterval(interval);
                };
            } catch (err) {
                console.error('❌ Error handling audio track:', err);
                setAudioPlaying(false);
            }
        } else {
            setAudioPlaying(false);
        }
    }, [remoteUser?.audioTrack, isAudioMuted]);

    const toggleAudio = () => {
        setIsAudioMuted(!isAudioMuted);
    };

    const toggleFullscreen = async () => {
        try {
            if (!document.fullscreenElement) {
                // Enter fullscreen
                const element = containerRef.current;
                if (element.requestFullscreen) {
                    await element.requestFullscreen();
                } else if (element.webkitRequestFullscreen) {
                    await element.webkitRequestFullscreen();
                } else if (element.mozRequestFullScreen) {
                    await element.mozRequestFullScreen();
                } else if (element.msRequestFullscreen) {
                    await element.msRequestFullscreen();
                }
                setIsFullscreen(true);
            } else {
                // Exit fullscreen
                if (document.exitFullscreen) {
                    await document.exitFullscreen();
                } else if (document.webkitExitFullscreen) {
                    await document.webkitExitFullscreen();
                } else if (document.mozCancelFullScreen) {
                    await document.mozCancelFullScreen();
                } else if (document.msExitFullscreen) {
                    await document.msExitFullscreen();
                }
                setIsFullscreen(false);
            }
        } catch (err) {
            console.error('Fullscreen error:', err);
        }
    };

    // Listen for fullscreen changes
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('mozfullscreenchange', handleFullscreenChange);
        document.addEventListener('MSFullscreenChange', handleFullscreenChange);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
            document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
            document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
        };
    }, []);

    const hasVideo = remoteUser?.videoTrack;
    const hasAudio = remoteUser?.audioTrack;

    return (
        <div className="student-video-tile" ref={containerRef}>
            <div className="video-container">
                {hasVideo ? (
                    <div 
                        ref={videoRef} 
                        className="video-player"
                        style={{ 
                            width: '100%', 
                            height: '100%',
                            backgroundColor: '#000'
                        }}
                    />
                ) : (
                    <div className="no-video">
                        <CameraOff className="w-12 h-12 text-gray-400" />
                        <p className="text-sm text-gray-500 mt-2">Camera Off</p>
                        <p className="text-xs text-gray-400 mt-1">Waiting for video stream...</p>
                    </div>
                )}

                {/* Student Info Overlay */}
                <div className="student-info-overlay">
                    <div className="flex items-center gap-2">
                        <div className="student-avatar-small">
                            <User className="w-4 h-4" />
                        </div>
                        <div>
                            <div className="student-name-small">
                                {studentInfo?.studentId?.name || 'Student'}
                            </div>
                            <div className="exam-id-small">
                                Exam: {studentInfo?.examId?.slice(-6) || 'N/A'}
                            </div>
                        </div>
                    </div>
                    <div className="connection-status">
                        <span className={`status-dot ${studentInfo?.status || 'active'}`} />
                        {studentInfo?.status || 'Live'}
                    </div>
                </div>

                {/* Control Buttons */}
                <div className="video-controls">
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={toggleAudio}
                        title={isAudioMuted ? 'Unmute' : 'Mute'}
                        className="control-btn"
                    >
                        {isAudioMuted ? (
                            <MicOff className="w-4 h-4" />
                        ) : (
                            <Mic className="w-4 h-4" />
                        )}
                    </Button>
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={toggleFullscreen}
                        title="Fullscreen"
                        className="control-btn"
                    >
                        <Maximize2 className="w-4 h-4" />
                    </Button>
                </div>

                {/* Audio/Video Indicators */}
                <div className="media-indicators">
                    {!hasVideo && (
                        <div className="indicator no-video-indicator">
                            <CameraOff className="w-3 h-3" />
                        </div>
                    )}
                    {!hasAudio && (
                        <div className="indicator no-audio-indicator">
                            <MicOff className="w-3 h-3" />
                        </div>
                    )}
                    {hasAudio && audioPlaying && (
                        <div className="indicator audio-active-indicator">
                            <Mic className="w-3 h-3" />
                            <div 
                                className="audio-level-bar"
                                style={{ 
                                    width: `${Math.min(audioLevel * 100, 100)}%`,
                                    backgroundColor: audioLevel > 0.5 ? '#10b981' : '#3b82f6'
                                }}
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
