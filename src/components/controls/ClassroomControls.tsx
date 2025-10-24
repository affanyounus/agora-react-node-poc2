import React from 'react';

interface ControlButtonProps {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'default' | 'danger';
}

export const ControlButton: React.FC<ControlButtonProps> = ({
  icon,
  label,
  isActive,
  onClick,
  disabled = false,
  variant = 'default'
}) => {
  const baseClasses = "flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed";
  
  let variantClasses = "";
  if (variant === 'danger') {
    variantClasses = isActive 
      ? "bg-red-600 text-white hover:bg-red-700" 
      : "bg-red-100 text-red-700 hover:bg-red-200";
  } else {
    variantClasses = isActive 
      ? "bg-blue-600 text-white hover:bg-blue-700" 
      : "bg-gray-200 text-gray-700 hover:bg-gray-300";
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseClasses} ${variantClasses}`}
      title={label}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
};

interface ClassroomControlsProps {
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
  isScreenSharing: boolean;
  isRecording: boolean;
  isTeacher: boolean;
  onToggleVideo: () => void;
  onToggleAudio: () => void;
  onToggleScreenShare: () => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onQueryRecording: () => void;
  onLeaveChannel: () => void;
}

export const ClassroomControls: React.FC<ClassroomControlsProps> = ({
  isVideoEnabled,
  isAudioEnabled,
  isScreenSharing,
  isRecording,
  isTeacher,
  onToggleVideo,
  onToggleAudio,
  onToggleScreenShare,
  onStartRecording,
  onStopRecording,
  onQueryRecording,
  onLeaveChannel
}) => {
  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-white rounded-full shadow-lg px-6 py-3 flex gap-3">
      <ControlButton
        icon={
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            {isVideoEnabled ? (
              <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
            ) : (
              <path d="M21 6.5l-4 4V7c0-.55-.45-1-1-1H9.82L21 17.18V6.5zM3.27 2L2 3.27L4.73 6H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.21 0 .39-.08.54-.18L19.73 21 21 19.73 3.27 2z"/>
            )}
          </svg>
        }
        label={isVideoEnabled ? "Turn Off Video" : "Turn On Video"}
        isActive={isVideoEnabled}
        onClick={onToggleVideo}
      />

      <ControlButton
        icon={
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            {isAudioEnabled ? (
              <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>
            ) : (
              <path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/>
            )}
          </svg>
        }
        label={isAudioEnabled ? "Mute" : "Unmute"}
        isActive={isAudioEnabled}
        onClick={onToggleAudio}
      />

      {isTeacher && (
        <ControlButton
          icon={
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              {isScreenSharing ? (
                <path d="M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6zM12 13.5l4-4-1.41-1.41L12 10.67 9.41 8.09 8 9.5l4 4z"/>
              ) : (
                <path d="M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z"/>
              )}
            </svg>
          }
          label={isScreenSharing ? "Stop Sharing" : "Share Screen"}
          isActive={isScreenSharing}
          onClick={onToggleScreenShare}
          variant={isScreenSharing ? 'danger' : 'default'}
        />
      )}

      {isTeacher && (
        <ControlButton
          icon={
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="6" fill="currentColor"/>
            </svg>
          }
          label="Start Recording"
          isActive={false}
          onClick={onStartRecording}
          disabled={isRecording}
          variant="default"
        />
      )}

      {isTeacher && (
        <ControlButton
          icon={
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <rect x="6" y="6" width="12" height="12" fill="currentColor"/>
            </svg>
          }
          label="Stop Recording"
          isActive={isRecording}
          onClick={onStopRecording}
          // disabled={!isRecording}
          variant="danger"
        />
      )}

      {isTeacher && (
        <ControlButton
          icon={
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM13 17h-2v-6h2v6zm0-8h-2V7h2v2z"/>
            </svg>
          }
          label="Query Recording"
          isActive={false}
          onClick={onQueryRecording}
          variant="default"
        />
      )}

      <ControlButton
        icon={
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
            <path d="M19 12h2c0-4.97-4.03-9-9-9v2c3.87 0 7 3.13 7 7z"/>
            <path d="M15 12h2c0-2.76-2.24-5-5-5v2c1.66 0 3 1.34 3 3z"/>
          </svg>
        }
        label="Leave"
        isActive={false}
        onClick={onLeaveChannel}
        variant="danger"
      />
    </div>
  );
};