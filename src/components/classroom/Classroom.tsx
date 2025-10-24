import React, { useState, useEffect } from 'react';
import { 
  useJoin, 
  useLocalCameraTrack, 
  useLocalMicrophoneTrack,
  usePublish,
  useRemoteUsers,
  LocalVideoTrack,
  RemoteUser
} from 'agora-rtc-react';
import type { IAgoraRTCClient } from 'agora-rtc-react';
import { ClassroomControls } from '../controls/ClassroomControls';
import { useAgoraRTC } from '../../hooks/useAgoraRTC';
import { useScreenShare } from '../../hooks/useScreenShare';
import type { AgoraConfig, UserRole } from '../../types/agora';

interface ClassroomProps {
  config: AgoraConfig;
  userRole: UserRole;
  onLeave?: () => void;
  userClient: IAgoraRTCClient;
  screenClient: IAgoraRTCClient;
}

export const Classroom: React.FC<ClassroomProps> = ({ config, userRole, onLeave, userClient, screenClient }) => {
  const [calling, setCalling] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [microphoneEnabled, setMicrophoneEnabled] = useState(false);
  
  const screenUid = 999000000 + Date.now() % 1000000;
  
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const autoJoin = urlParams.get('autoJoin');
    
    if (autoJoin === 'true') {
      console.log('Auto-joining for recording service...');
      setCalling(true);
      setCameraEnabled(true);
      setMicrophoneEnabled(true);
    }
  }, []);
  
  useJoin(
    {
      appid: config.appId,
      channel: config.channel,
      token: config.token,
      uid: config.uid,
    },
    calling,
  );

  const allRemoteUsers = useRemoteUsers();
  const remoteUsers = allRemoteUsers.filter(user => {
    const uid = parseInt(user.uid.toString());
    const isScreenShare = uid >= 999000000;
    if (isScreenShare) {
      console.log('Filtering out screen sharing UID:', uid);
    }
    return !isScreenShare;
  });
  
  const { localCameraTrack } = useLocalCameraTrack(cameraEnabled);
  const { localMicrophoneTrack } = useLocalMicrophoneTrack(microphoneEnabled);
  
  const { isScreenSharing, screenTrack, startScreenShare, stopScreenShare } = useScreenShare(
    screenClient,
    config.appId,
    config.channel,
    screenUid
  );
  
  usePublish([localMicrophoneTrack, localCameraTrack]);

  const { classroomState, startRecording, stopRecording, queryRecording } = useAgoraRTC(config, userRole);

  const handleJoinChannel = () => {
    setCalling(true);
  };

  const handleLeaveChannel = () => {
    setCalling(false);
    onLeave?.();
  };

  const handleToggleVideo = () => {
    setCameraEnabled(!cameraEnabled);
  };

  const handleToggleAudio = () => {
    setMicrophoneEnabled(!microphoneEnabled);
  };

  const handleToggleScreenShare = async () => {
    try {
      if (isScreenSharing) {
        await stopScreenShare();
      } else {
        await startScreenShare();
      }
    } catch (error) {
      console.error('Error toggling screen share:', error);
      alert('Failed to toggle screen share: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  if (!calling) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Join Classroom
            </h1>
            <p className="text-gray-600 mb-6">
              Ready to join as {userRole === 'teacher' ? 'Teacher' : 'Student'}?
            </p>
            <div className="space-y-3 mb-6 text-sm text-left">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-gray-600">Channel: {config.channel}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span className="text-gray-600">Role: {userRole}</span>
              </div>
            </div>
            <button
              onClick={handleJoinChannel}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              Join Classroom
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <header className="bg-white shadow-sm px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              Classroom - {config.channel}
            </h1>
            <p className="text-sm text-gray-600">
              {remoteUsers.length + 1} participant(s) {userRole === 'teacher' ? 'Teaching' : 'Learning'}
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            {classroomState.isRecording && (
              <div className="flex items-center gap-2 text-red-600">
                <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium">Recording</span>
              </div>
            )}
            
            <div className="text-sm text-gray-600">
              Role: <span className="font-medium capitalize">{userRole}</span>
            </div>
            
            <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
              {remoteUsers.length} Student{remoteUsers.length !== 1 ? 's' : ''}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <div className="bg-gray-800 p-4">
          <div className="flex gap-3 overflow-x-auto">
            <div className="flex-shrink-0">
              <div className="relative w-40 h-28 bg-gray-800 rounded-lg overflow-hidden">
                {cameraEnabled && localCameraTrack ? (
                  <LocalVideoTrack
                    track={localCameraTrack}
                    play={true}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="text-gray-400 text-center">
                      <svg className="w-8 h-8 mx-auto mb-1" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                      </svg>
                      <p className="text-xs">Camera Off</p>
                    </div>
                  </div>
                )}
                <div className="absolute bottom-1 left-1 bg-black bg-opacity-70 text-white px-2 py-1 rounded text-xs font-medium">
                  You ({userRole})
                </div>
                <div className="absolute top-1 right-1 flex gap-1">
                  {cameraEnabled && localCameraTrack && (
                    <div className="bg-green-500 w-2 h-2 rounded-full" title="Video On" />
                  )}
                  {microphoneEnabled && localMicrophoneTrack && (
                    <div className="bg-blue-500 w-2 h-2 rounded-full" title="Audio On" />
                  )}
                </div>
              </div>
            </div>

            {remoteUsers.map((user) => (
              <div key={user.uid} className="flex-shrink-0">
                <div className="relative w-40 h-28">
                  <RemoteUser
                    user={user}
                    className="w-full h-full rounded-lg bg-gray-800"
                  />
                  <div className="absolute bottom-1 left-1 bg-black bg-opacity-70 text-white px-2 py-1 rounded text-xs font-medium">
                    {userRole === 'teacher' ? 'Student' : 'User'} {user.uid}
                  </div>
                </div>
              </div>
            ))}

            {remoteUsers.length === 0 && (
              <div className="flex-shrink-0 w-40 h-28 bg-gray-700 rounded-lg flex items-center justify-center">
                <div className="text-center text-gray-400">
                  <svg className="w-6 h-6 text-gray-800 dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
                    <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0 0a8.949 8.949 0 0 0 4.951-1.488A3.987 3.987 0 0 0 13 16h-2a3.987 3.987 0 0 0-3.951 3.512A8.948 8.948 0 0 0 12 21Zm3-11a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/>
                    </svg>

                  <p className="text-xs">Waiting for others</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 p-6 pb-24">
          {isScreenSharing && screenTrack ? (
            <div className="h-full flex items-center justify-center">
              <div className="w-full max-w-6xl bg-black rounded-lg overflow-hidden shadow-2xl">
                <div className="bg-gray-800 px-4 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z"/>
                    </svg>
                    <span className="font-medium">Screen Share</span>
                  </div>
                  <div className="text-gray-300 text-sm">
                    {userRole === 'teacher' ? 'You are sharing your screen' : 'Teacher is sharing screen'}
                  </div>
                </div>
                <div className="w-full bg-black">
                  <LocalVideoTrack
                    track={screenTrack}
                    play={true}
                    className="w-full"
                    style={{ height: 'calc(100vh - 300px)', minHeight: '400px' }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <div className="text-gray-400 mb-6">
                  <svg className="w-24 h-24 mx-auto" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                  </svg>
                </div>
                <h3 className="text-2xl font-medium text-gray-300 mb-4">
                  {userRole === 'teacher' 
                    ? 'Welcome to your classroom!' 
                    : 'Welcome to the classroom!'
                  }
                </h3>
                <p className="text-gray-400 text-lg mb-6 max-w-md">
                  {userRole === 'teacher' 
                    ? 'Share your screen or start teaching. Your students will see everything you share.' 
                    : 'Wait for the teacher to start sharing content or begin the lesson.'
                  }
                </p>
                <div className="flex items-center justify-center gap-8 text-sm text-gray-500">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span>{remoteUsers.length + 1} Connected</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span>Audio/Video Ready</span>
                  </div>
                  {userRole === 'teacher' && (
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                      <span>Share Screen Ready</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <ClassroomControls
        isVideoEnabled={cameraEnabled && !!localCameraTrack}
        isAudioEnabled={microphoneEnabled && !!localMicrophoneTrack}
        isScreenSharing={isScreenSharing}
        isRecording={classroomState.isRecording}
        isTeacher={userRole === 'teacher'}
        onToggleVideo={handleToggleVideo}
        onToggleAudio={handleToggleAudio}
        onToggleScreenShare={handleToggleScreenShare}
        onStartRecording={startRecording}
        onStopRecording={stopRecording}
        onQueryRecording={queryRecording}
        onLeaveChannel={handleLeaveChannel}
      />
    </div>
  );
};