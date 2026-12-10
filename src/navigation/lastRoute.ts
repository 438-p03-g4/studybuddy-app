/**
 * Only these pages are remembered. Forms (create group, todo, timer) are left
 * out because reopening an empty form is not useful; the page visited before
 * the form stays remembered instead. Login pages are never remembered.
 */
const RESTORABLE_ROUTE = /^\/(study-groups|find-study-groups|study-group\/[A-Za-z0-9_-]+)?$/;

export function isRestorableRoute(route: unknown): route is string {
  return typeof route === 'string' && route.length <= 200 && RESTORABLE_ROUTE.test(route);
}

/** One saved route per signed-in user, so students sharing a browser stay separate. */
export function lastRouteKey(userKey: string): string {
  return `studybuddy.last-route.v1.${userKey}`;
}

/** Landing pages shown while signing in. The saved page is restored after them. */
export function isSignInRoute(pathname: string): boolean {
  return pathname === '/login' || pathname.startsWith('/login/');
}
