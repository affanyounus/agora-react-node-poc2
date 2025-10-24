import { useState, useEffect } from 'react';
import AgoraRTC from 'agora-rtc-react';
import { AgoraRTCProvider } from 'agora-rtc-react';
import { Classroom } from './components/classroom/Classroom';
import { JoinForm } from './components/classroom/JoinForm';
import { TokenService } from './services/tokenService';
import type { AgoraConfig, UserRole, UserJoinData } from './types/agora';

function App() {
  const [currentView, setCurrentView] = useState<'join' | 'classroom'>('join');
  const [userRole, setUserRole] = useState<UserRole>('student');
  const [config, setConfig] = useState<AgoraConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const userClient = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
  const screenClient = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const channelFromUrl = urlParams.get('channel');
    const roleFromUrl = urlParams.get('role') as UserRole;
    const uidFromUrl = urlParams.get('uid');
    const tokenFromUrl = urlParams.get('token');
    const autoJoin = urlParams.get('autoJoin');
    
    if (channelFromUrl && roleFromUrl && uidFromUrl && tokenFromUrl && autoJoin === 'true') {
      console.log('Auto-joining for recording service...');
      const recordingConfig: AgoraConfig = {
        appId: import.meta.env.VITE_AGORA_APP_ID || '',
        token: decodeURIComponent(tokenFromUrl),
        channel: decodeURIComponent(channelFromUrl),
        uid: parseInt(uidFromUrl),
      };
      
      setConfig(recordingConfig);
      setUserRole(roleFromUrl);
      setCurrentView('classroom');
      return;
    }
    
    const storedData = TokenService.getStoredTokenData();
    if (storedData && !TokenService.isTokenExpired(storedData.expiresAt)) {
      setConfig({
        appId: storedData.appId,
        token: storedData.token,
        channel: storedData.channel,
        uid: storedData.uid,
      });
      setUserRole(storedData.role as UserRole);
      setCurrentView('classroom');
    }
  }, []);

  const handleJoin = async (joinData: UserJoinData) => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('Generating token for:', joinData);
      
      const agoraConfig = await TokenService.generateToken(joinData);
      
      console.log('Token generated successfully:', {
        ...agoraConfig,
        token: agoraConfig.token.substring(0, 50) + '...'
      });
      
      TokenService.storeTokenData({
        ...agoraConfig,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours from now
        role: joinData.role,
      });
      
      setConfig(agoraConfig);
      setUserRole(joinData.role);
      setCurrentView('classroom');
      
    } catch (error) {
      console.error('Join error:', error);
      setError(error instanceof Error ? error.message : 'Failed to join classroom');
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveClassroom = () => {
    TokenService.clearStoredTokenData();
    
    setConfig(null);
    setCurrentView('join');
    setError(null);
  };

  if (currentView === 'classroom' && config) {
    return (
      <AgoraRTCProvider client={userClient}>
        <Classroom
          config={config}
          userRole={userRole}
          onLeave={handleLeaveClassroom}
          userClient={userClient}
          screenClient={screenClient}
        />
      </AgoraRTCProvider>
    );
  }

  return (
    <div>
      <JoinForm onJoin={handleJoin} loading={loading} />
      
      {error && (
        <div className="fixed bottom-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg shadow-lg max-w-md">
          <div className="flex items-center">
            <svg className="w-5 h-5 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
            <div>
              <strong>Error:</strong> {error}
            </div>
            <button
              onClick={() => setError(null)}
              className="ml-2 text-red-700 hover:text-red-800"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
