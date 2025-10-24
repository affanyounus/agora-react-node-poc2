import React, { useEffect, useRef } from 'react';
import type { RemoteUser } from '../../types/agora';

interface VideoPlayerProps {
  uid: string | number;
  isLocal?: boolean;
  remoteUser?: RemoteUser;
  className?: string;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ 
  uid, 
  isLocal = false, 
  remoteUser, 
  className = "" 
}) => {
  const videoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isLocal && videoRef.current) {
      // Local video will be played by the useAgoraRTC hook
      videoRef.current.id = 'local-video';
    } else if (remoteUser && videoRef.current) {
      videoRef.current.id = `remote-video-${uid}`;
      if (remoteUser.videoTrack) {
        remoteUser.videoTrack.play(`remote-video-${uid}`);
      }
    }
  }, [uid, isLocal, remoteUser]);

  return (
    <div className={`relative overflow-hidden rounded-lg shadow-lg bg-gray-900 ${className}`}>
      <div 
        ref={videoRef} 
        className="w-full h-full rounded-lg overflow-hidden"
        style={{ minHeight: '200px' }}
      />
      <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-sm">
        {isLocal ? 'You' : `User ${uid}`}
      </div>
      {!isLocal && remoteUser && (
        <div className="absolute top-2 right-2 flex gap-1">
          {remoteUser.hasVideo && (
            <div className="bg-green-500 w-2 h-2 rounded-full" title="Video On" />
          )}
          {remoteUser.hasAudio && (
            <div className="bg-blue-500 w-2 h-2 rounded-full" title="Audio On" />
          )}
        </div>
      )}
    </div>
  );
};