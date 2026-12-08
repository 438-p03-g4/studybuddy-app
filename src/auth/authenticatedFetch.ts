import { API_BASE_URL } from '@/api/config';
import {
  clearAccessToken,
  getAccessToken,
} from '@/auth/tokenStorage';

export async function authenticatedFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  if (!path.startsWith('/') || path.startsWith('//')) {
    throw new Error('An API path starting with / is required.');
  }

  const token = await getAccessToken();
  const headers = new Headers(options.headers);

  headers.set('Accept', 'application/json');

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: token ? 'omit' : 'include',
  });

  if (token && response.status === 401) {
    await clearAccessToken();
  }

  return response;
}