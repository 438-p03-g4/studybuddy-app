import { makeRedirectUri } from 'expo-auth-session';
import { API_BASE_URL, type UserProfile } from '@/auth/client';
import { saveAccessToken } from '@/auth/tokenStorage';

export const GOOGLE_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '';

export const GOOGLE_DISCOVERY = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
};

export function getGoogleRedirectUri(): string {
  return makeRedirectUri({
    scheme: 'studybuddy',
    path: 'auth',
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function exchangeGoogleCode(
  code: string,
  codeVerifier: string,
  redirectUri: string
): Promise<UserProfile> {
  const response = await fetch(`${API_BASE_URL}/auth/google`, {
    method: 'POST',
    credentials: 'omit',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      code,
      codeVerifier,
      redirectUri,
    }),
  });

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    let message = `Google sign-in failed (HTTP ${response.status}).`;

    if (response.status === 409) {
      message =
        'An account with this email already exists. ' +
        'Use your original sign-in method. Existing accounts may ' +
        'need migration before using the new login.';
    } else if (
      isRecord(body) &&
      typeof body.detail === 'string' &&
      body.detail.length <= 500
    ) {
      message = body.detail;
    }

    throw new Error(message);
  }

  if (
    !isRecord(body) ||
    typeof body.accessToken !== 'string' ||
    body.tokenType !== 'Bearer' ||
    typeof body.expiresIn !== 'number' ||
    !isRecord(body.user)
  ) {
    throw new Error('The backend returned an invalid login response.');
  }

  const user = body.user;

  if (
    typeof user.id !== 'number' ||
    !Number.isSafeInteger(user.id) ||
    user.id <= 0 ||
    typeof user.email !== 'string' ||
    typeof user.displayName !== 'string'
  ) {
    throw new Error('The backend returned an invalid user profile.');
  }

  await saveAccessToken(body.accessToken, body.expiresIn);

  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
  };
}

export async function exchangeGoogleIdToken(
  idToken: string
): Promise<UserProfile> {
  const response = await fetch(`${API_BASE_URL}/auth/google/id-token`, {
    method: 'POST',
    credentials: 'omit',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ idToken }),
  });

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(`Google sign-in failed (HTTP ${response.status}).`);
  }

  if (
    !isRecord(body) ||
    typeof body.accessToken !== 'string' ||
    body.tokenType !== 'Bearer' ||
    typeof body.expiresIn !== 'number' ||
    !isRecord(body.user)
  ) {
    throw new Error('The backend returned an invalid login response.');
  }

  const user = body.user;

  if (
    typeof user.id !== 'number' ||
    !Number.isSafeInteger(user.id) ||
    user.id <= 0 ||
    typeof user.email !== 'string' ||
    typeof user.displayName !== 'string'
  ) {
    throw new Error('The backend returned an invalid user profile.');
  }

  await saveAccessToken(body.accessToken, body.expiresIn);

  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
  };
}
