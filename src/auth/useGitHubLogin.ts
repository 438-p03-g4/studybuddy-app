import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Alert, Linking, Platform } from 'react-native';
import {
  CodeChallengeMethod,
  ResponseType,
  useAuthRequest,
} from 'expo-auth-session';
import {
  exchangeGitHubCode,
  exchangeGitHubAccessToken,
  getGitHubRedirectUri,
  GITHUB_CLIENT_ID,
  GITHUB_DISCOVERY,
  pollGitHubDeviceToken,
  requestGitHubDeviceCode,
} from '@/auth/githubLogin';

export function useGitHubLogin() {
  const router = useRouter();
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

    if (Platform.OS !== 'web') {
      if (!GITHUB_CLIENT_ID || GITHUB_CLIENT_ID === 'YOUR_GITHUB_CLIENT_ID') {
        setError('GitHub sign-in is not configured.');
        return;
      }

      setIsLoading(true);
      try {
        const device = await requestGitHubDeviceCode();
        await Linking.openURL(device.verificationUri);
        Alert.alert(
          'Authorize StudyBuddy in GitHub',
          `Enter this code in GitHub:\n\n${device.userCode}`
        );
        const providerToken = await pollGitHubDeviceToken(
          device.deviceCode,
          device.intervalSeconds,
          device.expiresIn
        );
        await exchangeGitHubAccessToken(providerToken);
        router.replace('/');
      } catch (cause) {
        setError(
          cause instanceof Error ? cause.message : 'GitHub sign-in failed.'
        );
      } finally {
        setIsLoading(false);
      }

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

      router.replace('/');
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
    isReady: Platform.OS !== 'web'
      ? Boolean(GITHUB_CLIENT_ID)
      : request !== null,
  };
}
