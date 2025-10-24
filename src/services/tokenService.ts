import type { UserJoinData, TokenResponse, AgoraConfig } from '../types/agora';

const API_BASE_URL = 'https://10.0.0.101:3002'; // Use HTTPS backend

export class TokenService {
  /**
   * Generate a new Agora token for the user
   */
  static async generateToken(joinData: UserJoinData): Promise<AgoraConfig> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/token/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(joinData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.details || error.error || 'Failed to generate token');
      }

      const result: TokenResponse = await response.json();
      
      return {
        appId: result.data.appId,
        token: result.data.token,
        channel: result.data.channelName,
        uid: result.data.uid,
      };
    } catch (error) {
      console.error('Token generation error:', error);
      throw error instanceof Error ? error : new Error('Unknown error occurred');
    }
  }

  /**
   * Validate if a token is still valid (basic check)
   */
  static isTokenExpired(expiresAt: string): boolean {
    return new Date() >= new Date(expiresAt);
  }

  /**
   * Store token data locally for session management
   */
  static storeTokenData(tokenData: AgoraConfig & { expiresAt: string; role: string }) {
    try {
      localStorage.setItem('agoraTokenData', JSON.stringify(tokenData));
    } catch (error) {
      console.warn('Failed to store token data locally:', error);
    }
  }

  /**
   * Retrieve stored token data
   */
  static getStoredTokenData(): (AgoraConfig & { expiresAt: string; role: string }) | null {
    try {
      const data = localStorage.getItem('agoraTokenData');
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.warn('Failed to retrieve stored token data:', error);
      return null;
    }
  }

  /**
   * Clear stored token data
   */
  static clearStoredTokenData() {
    try {
      localStorage.removeItem('agoraTokenData');
    } catch (error) {
      console.warn('Failed to clear stored token data:', error);
    }
  }
}