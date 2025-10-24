import type { 
  IAgoraRTCClient, 
  ICameraVideoTrack, 
  IMicrophoneAudioTrack, 
  ILocalVideoTrack,
  IRemoteVideoTrack,
  IRemoteAudioTrack
} from 'agora-rtc-sdk-ng';

export interface AgoraConfig {
  appId: string;
  token: string;
  channel: string;
  uid: string | number;
}

export interface UserJoinData {
  channelName: string;
  uid: string | number;
  role: UserRole;
}

export interface TokenResponse {
  success: boolean;
  data: {
    token: string;
    appId: string;
    channelName: string;
    uid: string | number;
    role: string;
    expiresAt: string;
    expiresIn: number;
  };
}

export interface LocalTracks {
  videoTrack?: ICameraVideoTrack;
  audioTrack?: IMicrophoneAudioTrack;
  screenTrack?: ILocalVideoTrack;
}

export interface RemoteUser {
  uid: string | number;
  hasVideo: boolean;
  hasAudio: boolean;
  videoTrack?: IRemoteVideoTrack;
  audioTrack?: IRemoteAudioTrack;
}

export interface ClassroomState {
  joined: boolean;
  localTracks: LocalTracks;
  remoteUsers: RemoteUser[];
  isTeacher: boolean;
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
  isScreenSharing: boolean;
  isRecording: boolean;
  client?: IAgoraRTCClient;
}

export type UserRole = 'teacher' | 'student';