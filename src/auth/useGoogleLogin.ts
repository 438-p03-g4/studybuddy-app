import { useState } from 'react';
import { Platform } from 'react-native';
import {
  CodeChallengeMethod,
  ResponseType,
  useAuthRequest,
} from 'expo-auth-session';
import {
  exchangeGoogleCode,
  getGoogleRedirectUri,
  GOOGLE_CLIENT_ID,
  GOOGLE_DISCOVERY,
} from '@/auth/googleLogin';

export function useGoogleLogin() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const redirectUri = getGoogleRedirectUri();

  const [request, , promptAsync] = useAuthRequest(
    {
      clientId: GOOGLE_CLIENT_ID || 'not-configured',
      redirectUri,
      responseType: ResponseType.Code,
      scopes: ['openid', 'email', 'profile'],
      usePKCE: true,
      codeChallengeMethod: CodeChallengeMethod.S256,
    },
    GOOGLE_DISCOVERY
  );

  async function signIn(): Promise<void> {
    setError('');

    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      setError('Google sign-in on this platform is not available yet.');
      return;
    }

    if (
      !GOOGLE_CLIENT_ID ||
      GOOGLE_CLIENT_ID === 'YOUR_GOOGLE_CLIENT_ID'
    ) {
      setError('Google sign-in is not configured.');
      return;
    }

    if (!request?.codeVerifier || isLoading) {
      return;
    }

    const codeVerifier = request.codeVerifier;

    setIsLoading(true);

    try {
      const result = await promptAsync();

      if (result.type === 'cancel' || result.type === 'dismiss') {
        return;
      }

      if (result.type !== 'success' || !result.params.code) {
        throw new Error('Google sign-in could not be completed.');
      }

      await exchangeGoogleCode(
        result.params.code,
        codeVerifier,
        redirectUri
      );

      window.location.replace('/');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Google sign-in failed.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  return {
    signIn,
    isLoading,
    error,
    isReady: request !== null,
  };
}