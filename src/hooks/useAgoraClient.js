import { useState, useEffect, useRef, useMemo } from 'react';
import AgoraRTC from 'agora-rtc-sdk-ng';

// Suppress Agora SDK warnings for OPERATION_ABORTED
AgoraRTC.setLogLevel(3); // 0: DEBUG, 1: INFO, 2: WARNING, 3: ERROR, 4: NONE

/**
 * Custom hook for managing Agora RTC client
 * @param {string} appId - Agora App ID
 * @param {string} channelName - Agora channel name
 * @param {string} token - Agora token
 * @param {string} uid - User ID (use 0 for auto-assigned)
 */
export const useAgoraClient = (appId, channelName, token, uid = 0) => {
    const [client, setClient] = useState(null);
    const [remoteUsers, setRemoteUsers] = useState([]);
    const [isJoined, setIsJoined] = useState(false);
    const [error, setError] = useState(null);
    const clientRef = useRef(null);
    const isMountedRef = useRef(true);
    const abortControllerRef = useRef(null);

    // Create a stable key for this connection
    const connectionKey = useMemo(() => 
        `${appId}-${channelName}-${token}`, 
        [appId, channelName, token]
    );

    useEffect(() => {
        isMountedRef.current = true;
        abortControllerRef.current = new AbortController();
        
        if (!appId || !channelName || !token) {
            return;
        }

        const initClient = async () => {
            // Check if already aborted
            if (abortControllerRef.current?.signal.aborted) {
                console.log('Init aborted before start');
                return;
            }
            
            try {
                // Create Agora client
                const agoraClient = AgoraRTC.createClient({
                    mode: 'rtc',
                    codec: 'vp8',
                });

                // Check abort before continuing
                if (abortControllerRef.current?.signal.aborted) {
                    console.log('Init aborted after client creation');
                    return;
                }

                clientRef.current = agoraClient;
                
                // Only set state if component is still mounted
                if (!isMountedRef.current || abortControllerRef.current?.signal.aborted) {
                    return;
                }
                setClient(agoraClient);

                // Listen to remote user events
                agoraClient.on('user-published', async (user, mediaType) => {
                    if (!isMountedRef.current || abortControllerRef.current?.signal.aborted) return;
                    
                    try {
                        // Subscribe to remote user
                        await agoraClient.subscribe(user, mediaType);
                        console.log('✅ Subscribed to user:', user.uid, mediaType);

                        // Play audio immediately after subscribing
                        if (mediaType === 'audio' && user.audioTrack) {
                            try {
                                user.audioTrack.play();
                                console.log('🔊 Audio track playing for user:', user.uid);
                            } catch (audioErr) {
                                console.error('❌ Error playing audio track:', audioErr);
                                // If autoplay is blocked, user needs to interact with page first
                                if (audioErr.name === 'NotAllowedError') {
                                    console.warn('⚠️ Audio autoplay blocked. User interaction required.');
                                }
                            }
                        }

                        // Update remote users list - IMPORTANT: Update the actual user object
                        if (isMountedRef.current && !abortControllerRef.current?.signal.aborted) {
                            setRemoteUsers((prevUsers) => {
                                const existingUserIndex = prevUsers.findIndex((u) => u.uid === user.uid);
                                
                                if (existingUserIndex >= 0) {
                                    // User exists, update their tracks
                                    const updatedUsers = [...prevUsers];
                                    updatedUsers[existingUserIndex] = {
                                        ...updatedUsers[existingUserIndex],
                                        ...user, // Merge the updated user object
                                        videoTrack: user.videoTrack || updatedUsers[existingUserIndex].videoTrack,
                                        audioTrack: user.audioTrack || updatedUsers[existingUserIndex].audioTrack,
                                    };
                                    console.log('📝 Updated user tracks:', {
                                        uid: updatedUsers[existingUserIndex].uid,
                                        hasVideo: !!updatedUsers[existingUserIndex].videoTrack,
                                        hasAudio: !!updatedUsers[existingUserIndex].audioTrack
                                    });
                                    return updatedUsers;
                                } else {
                                    // New user, add to list
                                    console.log('➕ Added new user:', {
                                        uid: user.uid,
                                        hasVideo: !!user.videoTrack,
                                        hasAudio: !!user.audioTrack
                                    });
                                    return [...prevUsers, user];
                                }
                            });
                        }
                    } catch (err) {
                        if (err.code !== 'OPERATION_ABORTED') {
                            console.error('❌ Error subscribing to user:', err);
                        }
                    }
                });

                agoraClient.on('user-unpublished', (user, mediaType) => {
                    if (!isMountedRef.current || abortControllerRef.current?.signal.aborted) return;
                    console.log('User unpublished:', user.uid, mediaType);
                    setRemoteUsers((prevUsers) =>
                        prevUsers.map((u) =>
                            u.uid === user.uid ? { ...u, [mediaType]: undefined } : u
                        )
                    );
                });

                agoraClient.on('user-left', (user) => {
                    if (!isMountedRef.current || abortControllerRef.current?.signal.aborted) return;
                    console.log('User left:', user.uid);
                    setRemoteUsers((prevUsers) =>
                        prevUsers.filter((u) => u.uid !== user.uid)
                    );
                });

                // Suppress audio level warnings
                agoraClient.on('exception', (event) => {
                    if (event.code === 2002) {
                        // AUDIO_OUTPUT_LEVEL_TOO_LOW - ignore this warning
                        return;
                    }
                    if (event.code !== 'OPERATION_ABORTED') {
                        console.warn('Agora exception:', event);
                    }
                });

                // Check abort before joining
                if (abortControllerRef.current?.signal.aborted) {
                    console.log('Init aborted before join');
                    return;
                }

                // Join channel as audience (viewer mode)
                if (isMountedRef.current) {
                    try {
                        await agoraClient.join(appId, channelName, token, uid);
                        
                        // Check if aborted after join
                        if (!isMountedRef.current || abortControllerRef.current?.signal.aborted) {
                            // Leave immediately if aborted
                            await agoraClient.leave().catch(() => {});
                            return;
                        }
                        
                        setIsJoined(true);
                        setError(null);
                        console.log('✅ Successfully joined channel:', channelName);
                    } catch (joinErr) {
                        // Silently ignore OPERATION_ABORTED during join - this is expected when component unmounts quickly
                        if (joinErr.code === 'OPERATION_ABORTED') {
                            console.log('Join cancelled (component unmounted) - this is normal');
                            return;
                        }
                        throw joinErr; // Re-throw other errors
                    }
                }
            } catch (err) {
                // Only log errors if not aborted
                if (err.code !== 'OPERATION_ABORTED' && !abortControllerRef.current?.signal.aborted) {
                    if (isMountedRef.current) {
                        console.error('Error initializing Agora client:', err);
                        setError(err.message || 'Failed to join channel');
                    }
                }
            }
        };

        initClient();

        // Cleanup on unmount
        return () => {
            // Abort any ongoing operations
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
            
            isMountedRef.current = false;
            
            if (clientRef.current) {
                const currentClient = clientRef.current;
                clientRef.current = null;
                
                // Leave channel asynchronously without waiting
                currentClient.leave()
                    .then(() => console.log('Left channel:', channelName))
                    .catch((err) => {
                        // Silently ignore all errors during cleanup
                    });
                currentClient.removeAllListeners();
            }
            
            setIsJoined(false);
            setRemoteUsers([]);
        };
    }, [connectionKey]); // Only re-run if connection params actually change

    return {
        client,
        remoteUsers,
        isJoined,
        error,
    };
};
