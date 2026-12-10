import { makeRedirectUri } from 'expo-auth-session';
import { API_BASE_URL, type UserProfile } from '@/auth/client';
import { saveAccessToken } from '@/auth/tokenStorage';

export const GITHUB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID ?? '';

export const GITHUB_DISCOVERY = {
  authorizationEndpoint: 'https://github.com/login/oauth/authorize',
  tokenEndpoint: 'https://github.com/login/oauth/access_token',
};

export function getGitHubRedirectUri(): string {
  return makeRedirectUri({
    scheme: 'studybuddy',
    path: 'auth',
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function exchangeGitHubCode(
  code: string,
  codeVerifier: string,
  redirectUri: string
): Promise<UserProfile> {
  const response = await fetch(`${API_BASE_URL}/auth/github`, {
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
    let message = `GitHub sign-in failed (HTTP ${response.status}).`;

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

export async function requestGitHubDeviceCode(): Promise<{
  deviceCode: string;
  userCode: string;
  verificationUri: string;
  intervalSeconds: number;
  expiresIn: number;
}> {
  const response = await fetch('https://github.com/login/device/code', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: GITHUB_CLIENT_ID,
      scope: 'read:user user:email',
    }).toString(),
  });

  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok || !body || typeof body.device_code !== 'string') {
    throw new Error('GitHub could not start device sign-in.');
  }

  return {
    deviceCode: body.device_code,
    userCode: typeof body.user_code === 'string' ? body.user_code : '',
    verificationUri:
      typeof body.verification_uri_complete === 'string'
        ? body.verification_uri_complete
        : String(body.verification_uri ?? 'https://github.com/login/device'),
    intervalSeconds:
      typeof body.interval === 'number' && body.interval > 0
        ? body.interval
        : 5,
    expiresIn: typeof body.expires_in === 'number' ? body.expires_in : 900,
  };
}

export async function pollGitHubDeviceToken(
  deviceCode: string,
  intervalSeconds: number,
  expiresIn: number
): Promise<string> {
  const deadline = Date.now() + expiresIn * 1000;
  let interval = intervalSeconds;

  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, interval * 1000));

    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: GITHUB_CLIENT_ID,
        device_code: deviceCode,
        grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      }).toString(),
    });

    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    const error = body && typeof body.error === 'string' ? body.error : '';

    if (response.ok && body && typeof body.access_token === 'string') {
      return body.access_token;
    }

    if (error === 'authorization_pending') continue;
    if (error === 'slow_down') {
      interval += 5;
      continue;
    }
    if (error === 'expired_token') {
      throw new Error('The GitHub sign-in code expired. Please try again.');
    }
    if (error === 'access_denied') {
      throw new Error('GitHub sign-in was denied.');
    }

    throw new Error('GitHub could not complete device sign-in.');
  }

  throw new Error('The GitHub sign-in code expired. Please try again.');
}

export async function exchangeGitHubAccessToken(
  accessToken: string
): Promise<UserProfile> {
  const response = await fetch(`${API_BASE_URL}/auth/github/access-token`, {
    method: 'POST',
    credentials: 'omit',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ accessToken }),
  });

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`GitHub sign-in failed (HTTP ${response.status}).`);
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
