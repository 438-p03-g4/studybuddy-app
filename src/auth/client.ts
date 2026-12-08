import { API_BASE_URL } from '@/api/config';
import { authenticatedFetch } from '@/auth/authenticatedFetch';

export { API_BASE_URL };

export type UserProfile = {
  id: number;
  email: string;
  displayName: string;
};

export async function fetchCurrentUser(): Promise<UserProfile | null> {
  const response = await authenticatedFetch('/api/auth/me');

  if (response.status === 401 || response.status === 403) {
    return null;
  }

  if (!response.ok) {
    throw new Error(
      `Backend returned HTTP ${response.status} while checking sign-in.`
    );
  }

  return (await response.json()) as UserProfile;
}

export async function updateDisplayName(
  displayName: string
): Promise<UserProfile> {
  const response = await authenticatedFetch(
    '/api/auth/me/display-name',
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ displayName }),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Backend returned HTTP ${response.status} while saving your display name.`
    );
  }

  return (await response.json()) as UserProfile;
}

export async function deleteCurrentUser(): Promise<void> {
  const response = await authenticatedFetch('/api/auth/me', {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error(
      `Backend returned HTTP ${response.status} while deleting your account.`
    );
  }
}

export function startOAuthLogin(
  provider: 'google' | 'github'
): void {
  if (typeof window === 'undefined') {
    throw new Error('Sign-in must be started from a browser.');
  }

  window.location.assign(
    `${API_BASE_URL}/oauth2/authorization/${provider}`
  );
}