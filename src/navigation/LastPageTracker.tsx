import { useRootNavigationState, usePathname, useRouter, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useCurrentUser } from '@/auth/AuthContext';
import { isRestorableRoute, isSignInRoute } from '@/navigation/lastRoute';
import { loadLastRoute, saveLastRoute } from '@/storage/lastRouteStore';

/**
 * Remembers the last page the signed-in student visited and, when the app is
 * opened at the home page (or right after signing in), takes them back to it.
 * Opening a specific link, such as a study group someone shared, always wins.
 * Renders nothing.
 */
export function LastPageTracker() {
  const user = useCurrentUser();
  const userKey = user ? String(user.id) : null;
  const pathname = usePathname();
  const router = useRouter();
  const navigationReady = Boolean(useRootNavigationState()?.key);

  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  // Saving waits until the restore has been decided, otherwise opening the home
  // page would overwrite the saved page before it could be read.
  const [readyUserKey, setReadyUserKey] = useState<string | null>(null);

  useEffect(() => {
    if (userKey === null) {
      setReadyUserKey(null);
      return;
    }
    if (readyUserKey === userKey || !navigationReady) return;
    // Wait out the sign-in pages; the student lands on "/" right after them.
    if (isSignInRoute(pathname)) return;

    let active = true;

    if (pathname !== '/') {
      setReadyUserKey(userKey);
      return () => {
        active = false;
      };
    }

    void loadLastRoute(userKey).then((route) => {
      if (!active) return;
      // Skip if the student already navigated somewhere while this was loading.
      if (route && route !== '/' && pathnameRef.current === '/') {
        router.replace(route as Href);
      }
      setReadyUserKey(userKey);
    });

    return () => {
      active = false;
    };
  }, [userKey, readyUserKey, navigationReady, pathname, router]);

  useEffect(() => {
    if (userKey === null || readyUserKey !== userKey || !isRestorableRoute(pathname)) return;
    void saveLastRoute(userKey, pathname);
  }, [readyUserKey, userKey, pathname]);

  return null;
}
