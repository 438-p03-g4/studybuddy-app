import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Platform } from 'react-native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import {
  CodeChallengeMethod,
  ResponseType,
  useAuthRequest,
} from 'expo-auth-session';
import {
  exchangeGoogleCode,
  exchangeGoogleIdToken,
  getGoogleRedirectUri,
  GOOGLE_CLIENT_ID,
  GOOGLE_DISCOVERY,
} from '@/auth/googleLogin';

export function useGoogleLogin() {
  const router = useRouter();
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

    if (Platform.OS !== 'web') {
      if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID === 'YOUR_GOOGLE_CLIENT_ID') {
        setError('Google sign-in is not configured.');
        return;
      }

      setIsLoading(true);

      try {
        GoogleSignin.configure({ webClientId: GOOGLE_CLIENT_ID });
        await GoogleSignin.hasPlayServices({
          showPlayServicesUpdateDialog: true,
        });
        const result = await GoogleSignin.signIn();

        if (result.type === 'cancelled') return;
        if (!result.data.idToken) {
          throw new Error('Google did not return an ID token.');
        }

        await exchangeGoogleIdToken(result.data.idToken);
        router.replace('/');
      } catch (cause) {
        setError(
          cause instanceof Error ? cause.message : 'Google sign-in failed.'
        );
      } finally {
        setIsLoading(false);
      }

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

      router.replace('/');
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
    isReady: Platform.OS !== 'web'
      ? Boolean(GOOGLE_CLIENT_ID)
      : request !== null,
  };
}
