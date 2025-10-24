import { useState, useCallback, useEffect } from 'react';
import type { AgoraConfig, ClassroomState, UserRole } from '../types/agora';

// Helper functions for recording token management
const RECORDING_TOKEN_KEY = 'agora_recording_token';

interface RecordingTokenData {
  token: string;
  channel: string;
  expiresAt: string;
}

const storeRecordingToken = (tokenData: RecordingTokenData) => {
  try {
    localStorage.setItem(RECORDING_TOKEN_KEY, JSON.stringify(tokenData));
  } catch (error) {
    console.warn('Failed to store recording token:', error);
  }
};

const getStoredRecordingToken = (channel: string): string | null => {
  try {
    const data = localStorage.getItem(RECORDING_TOKEN_KEY);
    if (!data) return null;
    
    const tokenData: RecordingTokenData = JSON.parse(data);
    
    // Check if token is for the same channel and not expired
    if (tokenData.channel === channel && new Date() < new Date(tokenData.expiresAt)) {
      return tokenData.token;
    }
    
    // Remove expired or different channel token
    localStorage.removeItem(RECORDING_TOKEN_KEY);
    return null;
  } catch (error) {
    console.warn('Failed to retrieve stored recording token:', error);
    return null;
  }
};

const clearRecordingToken = () => {
  try {
    localStorage.removeItem(RECORDING_TOKEN_KEY);
  } catch (error) {
    console.warn('Failed to clear recording token:', error);
  }
};

export const useAgoraRTC = (config: AgoraConfig, role: UserRole) => {
  const [classroomState, setClassroomState] = useState<ClassroomState>({
    joined: false,
    localTracks: {},
    remoteUsers: [],
    isTeacher: role === 'teacher',
    isVideoEnabled: false,
    isAudioEnabled: false,
    isScreenSharing: false,
    isRecording: false,
  });

  const [recordingToken, setRecordingToken] = useState<string | null>(null);

  // Function to generate a new recording token
  const generateNewRecordingToken = useCallback(async () => {
    console.log('Generating new recording token for channel:', config.channel);
    
    try {
      console.log('Fetching new recording token...');
      const response = await fetch('https://10.0.0.101:3002/api/token/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          channelName: config.channel,
          uid: "999",
          role: "recording"
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Token generation failed:', errorData);
        throw new Error('Failed to generate recording token');
      }

      const result = await response.json();
      console.log('Token generation response:', result);
      const token = result.data.token;
      
      // Store token with expiration info
      storeRecordingToken({
        token: token,
        channel: config.channel,
        expiresAt: result.data.expiresAt
      });
      
      setRecordingToken(token);
      console.log('Generated and stored new recording token successfully');
      return token;
    } catch (error) {
      console.error('Failed to generate recording token:', error);
      return null;
    }
  }, [config.channel]);

  // Generate or retrieve recording token when component mounts
  useEffect(() => {
    const generateRecordingToken = async () => {
      console.log('Generating recording token for channel:', config.channel);
      
      // First check if we have a valid stored token
      const storedToken = getStoredRecordingToken(config.channel);
      if (storedToken) {
        setRecordingToken(storedToken);
        console.log('Using stored recording token');
        return;
      }

      // Generate new token if none exists or expired
      try {
        console.log('Fetching new recording token...');
        const response = await fetch('https://10.0.0.101:3002/api/token/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            channelName: config.channel,
            uid: "999",
            role: "recording"
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          console.error('Token generation failed:', errorData);
          throw new Error('Failed to generate recording token');
        }

        const result = await response.json();
        console.log('Token generation response:', result);
        const token = result.data.token;
        
        // Store token with expiration info
        storeRecordingToken({
          token: token,
          channel: config.channel,
          expiresAt: result.data.expiresAt
        });
        
        setRecordingToken(token);
        console.log('Generated and stored new recording token successfully');
      } catch (error) {
        console.error('Failed to generate recording token:', error);
      }
    };

    generateRecordingToken();
  }, [config.channel]);

  const startRecording = useCallback(async () => {
    console.log('=== FRONTEND START RECORDING ===');
    console.log('Recording token available:', !!recordingToken);
    console.log('Channel:', config.channel);
    
    let tokenToUse = recordingToken;
    
    // If no token available, generate a new one
    if (!tokenToUse) {
      console.log('No token available, generating new one...');
      tokenToUse = await generateNewRecordingToken();
      
      if (!tokenToUse) {
        console.error('Failed to generate recording token');
        alert('Failed to generate recording token. Please try again.');
        return;
      }
    }

    console.log('Starting recording with token:', tokenToUse.substring(0, 50) + '...');
    setClassroomState(prev => ({ ...prev, isRecording: true }));
    
    const requestBody = {
      channelName: config.channel,
      uid: "999", // Use string UID
      recordingToken: tokenToUse // Pass the stored token
    };
    
    console.log('Request body:', JSON.stringify(requestBody, null, 2));
    
    try {
      const response = await fetch('https://10.0.0.101:3002/api/recording/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);
      
      const result = await response.json();
      console.log('Response data:', JSON.stringify(result, null, 2));
      
      if (!response.ok) {
        console.error('Start recording failed:', result);
        setClassroomState(prev => ({ ...prev, isRecording: false }));
        alert('Failed to start recording: ' + (result.error || 'Unknown error'));
        return;
      }
      
      console.log('Recording started successfully:', result);
      alert('Recording started successfully!');
    } catch (error) {
      console.error('Start recording error:', error);
      setClassroomState(prev => ({ ...prev, isRecording: false }));
      alert('Failed to start recording: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }, [config.channel, recordingToken, generateNewRecordingToken]);

  const stopRecording = useCallback(async () => {
    console.log('=== FRONTEND STOP RECORDING ===');
    console.log('Channel:', config.channel);
    
    const requestBody = {
      channelName: config.channel
    };
    
    console.log('Request body:', JSON.stringify(requestBody, null, 2));
    
    try {
      const response = await fetch('https://10.0.0.101:3002/api/recording/stop', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);
      
      const result = await response.json();
      console.log('Response data:', JSON.stringify(result, null, 2));
      
      if (!response.ok) {
        console.error('Stop recording failed:', result);
        alert('Failed to stop recording: ' + (result.error || 'Unknown error'));
        return;
      }
      
      setClassroomState(prev => ({ ...prev, isRecording: false }));
      console.log('Recording stopped successfully:', result);
      alert('Recording stopped successfully!');
      
      // Don't clear the token - keep it for the next recording session
      // Only clear if it's expired
      console.log('Keeping recording token for next session');
    } catch (error) {
      console.error('Stop recording error:', error);
      alert('Failed to stop recording: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }, [config.channel]);

  const queryRecording = useCallback(async () => {
    console.log('=== FRONTEND QUERY RECORDING ===');
    console.log('Channel:', config.channel);
    
    try {
      const response = await fetch(`https://10.0.0.101:3002/api/recording/query/${config.channel}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);
      
      const result = await response.json();
      console.log('Response data:', JSON.stringify(result, null, 2));

      // Update state based on query result regardless of response status
      if (result.isRecording !== undefined) {
        setClassroomState(prev => ({ 
          ...prev, 
          isRecording: result.isRecording 
        }));
      }
      
      if (response.ok) {
        console.log('Recording query successful:', result);
        alert(`Recording Status: ${result.isRecording ? 'RECORDING' : 'NOT RECORDING'}`);
        return result;
      } else {
        console.log('Recording query failed:', result);
        alert('Query failed: ' + (result.error || result.message || 'Unknown error'));
        return result;
      }
    } catch (error) {
      console.error('Query recording error:', error);
      alert('Failed to query recording status: ' + (error instanceof Error ? error.message : 'Unknown error'));
      return null;
    }
  }, [config.channel]);

  return {
    classroomState,
    startRecording,
    stopRecording,
    queryRecording,
    clearRecordingToken, // Expose this for manual cleanup if needed
  };
};