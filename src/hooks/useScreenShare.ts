import { useState, useCallback, useRef, useEffect } from 'react';
import type { IAgoraRTCClient, ILocalVideoTrack } from 'agora-rtc-react';

interface ScreenShareState {
  isScreenSharing: boolean;
  screenTrack: ILocalVideoTrack | null;
  screenClientJoined: boolean;
}

export const useScreenShare = (
  screenClient: IAgoraRTCClient,
  appId: string,
  channel: string,
  screenUid: number
) => {
  const [state, setState] = useState<ScreenShareState>({
    isScreenSharing: false,
    screenTrack: null,
    screenClientJoined: false,
  });

  const screenTrackRef = useRef<unknown>(null);
  const screenClientJoinedRef = useRef<boolean>(false);

  const cleanup = useCallback(async () => {
    if (screenTrackRef.current) {
      if (Array.isArray(screenTrackRef.current)) {
        screenTrackRef.current.forEach((track: unknown) => {
          if (track && typeof track === 'object' && 'stop' in track && 'close' in track) {
            (track as { stop: () => void; close: () => void }).stop();
            (track as { stop: () => void; close: () => void }).close();
          }
        });
      } else {
        const track = screenTrackRef.current as { stop: () => void; close: () => void };
        if (track && 'stop' in track && 'close' in track) {
          track.stop();
          track.close();
        }
      }
      screenTrackRef.current = null;
    }

    if (screenClientJoinedRef.current) {
      try {
        await screenClient.leave();
        screenClientJoinedRef.current = false;
      } catch (error) {
        console.error('Error leaving screen client:', error);
      }
    }

    setState({
      isScreenSharing: false,
      screenTrack: null,
      screenClientJoined: false,
    });
  }, [screenClient]);

  const startScreenShare = useCallback(async () => {
    if (state.isScreenSharing) return;

    try {
      console.log('Starting screen share...');
      
      console.log('Generating token for screen sharing UID:', screenUid);
      const tokenResponse = await fetch('https://10.0.0.101:3002/api/token/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          channelName: channel,
          uid: screenUid.toString(),
          role: "student"
        }),
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to generate screen sharing token');
      }

      const tokenResult = await tokenResponse.json();
      const screenToken = tokenResult.data.token;
      console.log('Generated screen sharing token successfully');
      
      await screenClient.join(appId, channel, screenToken, screenUid);
      screenClientJoinedRef.current = true;
      
      const AgoraRTC = (await import('agora-rtc-react')).default;
      const screenTrack = await AgoraRTC.createScreenVideoTrack(
        { encoderConfig: '1080p_1' },
        'auto'
      );

      screenTrackRef.current = screenTrack;

      if (Array.isArray(screenTrack)) {
        await screenClient.publish(screenTrack);
        setState({
          isScreenSharing: true,
          screenTrack: screenTrack[0],
          screenClientJoined: true,
        });
      } else {
        await screenClient.publish(screenTrack);
        setState({
          isScreenSharing: true,
          screenTrack: screenTrack,
          screenClientJoined: true,
        });
      }
      
      console.log('Screen share started successfully');
    } catch (error) {
      console.error('Failed to start screen share:', error);
      
      try {
        if (screenTrackRef.current) {
          if (Array.isArray(screenTrackRef.current)) {
            screenTrackRef.current.forEach((track: unknown) => {
              if (track && typeof track === 'object' && 'stop' in track && 'close' in track) {
                (track as { stop: () => void; close: () => void }).stop();
                (track as { stop: () => void; close: () => void }).close();
              }
            });
          } else {
            const track = screenTrackRef.current as { stop: () => void; close: () => void };
            if (track && 'stop' in track && 'close' in track) {
              track.stop();
              track.close();
            }
          }
          screenTrackRef.current = null;
        }

        if (screenClientJoinedRef.current) {
          await screenClient.leave();
          screenClientJoinedRef.current = false;
        }

        setState({
          isScreenSharing: false,
          screenTrack: null,
          screenClientJoined: false,
        });
      } catch (cleanupError) {
        console.error('Error during cleanup:', cleanupError);
      }
      throw error;
    }
  }, [screenClient, appId, channel, screenUid, state.isScreenSharing]);

  const stopScreenShare = useCallback(async () => {
    if (!state.isScreenSharing) return;

    try {
      console.log('Stopping screen share...');
      if (screenTrackRef.current) {
        if (Array.isArray(screenTrackRef.current)) {
          screenTrackRef.current.forEach((track: unknown) => {
            if (track && typeof track === 'object' && 'stop' in track && 'close' in track) {
              (track as { stop: () => void; close: () => void }).stop();
              (track as { stop: () => void; close: () => void }).close();
            }
          });
        } else {
          const track = screenTrackRef.current as { stop: () => void; close: () => void };
          if (track && 'stop' in track && 'close' in track) {
            track.stop();
            track.close();
          }
        }
        screenTrackRef.current = null;
      }

      if (screenClientJoinedRef.current) {
        try {
          await screenClient.leave();
          screenClientJoinedRef.current = false;
        } catch (error) {
          console.error('Error leaving screen client:', error);
        }
      }

      setState({
        isScreenSharing: false,
        screenTrack: null,
        screenClientJoined: false,
      });
      
      console.log('Screen share stopped successfully');
    } catch (error) {
      console.error('Failed to stop screen share:', error);
    }
  }, [state.isScreenSharing, screenClient]);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    isScreenSharing: state.isScreenSharing,
    screenTrack: state.screenTrack,
    startScreenShare,
    stopScreenShare,
  };
};