import { useState } from 'react';
import { Platform } from 'react-native';
import {
  CodeChallengeMethod,
  ResponseType,
  useAuthRequest,
} from 'expo-auth-session';
import {
  exchangeGitHubCode,
  getGitHubRedirectUri,
  GITHUB_CLIENT_ID,
  GITHUB_DISCOVERY,
} from '@/auth/githubLogin';

export function useGitHubLogin() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const redirectUri = getGitHubRedirectUri();

  const [request, , promptAsync] = useAuthRequest(
    {
      clientId: GITHUB_CLIENT_ID || 'not-configured',
      redirectUri,
      responseType: ResponseType.Code,
      scopes: ['read:user', 'user:email'],
      usePKCE: true,
      codeChallengeMethod: CodeChallengeMethod.S256,
    },
    GITHUB_DISCOVERY
  );

  async function signIn(): Promise<void> {
    setError('');

    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      setError('GitHub sign-in on this platform is not available yet.');
      return;
    }

    if (
      !GITHUB_CLIENT_ID ||
      GITHUB_CLIENT_ID === 'YOUR_GITHUB_CLIENT_ID'
    ) {
      setError('GitHub sign-in is not configured.');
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
        throw new Error('GitHub sign-in could not be completed.');
      }

      await exchangeGitHubCode(
        result.params.code,
        codeVerifier,
        redirectUri
      );

      window.location.replace('/');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'GitHub sign-in failed.'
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