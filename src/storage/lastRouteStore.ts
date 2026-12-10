import AsyncStorage from '@react-native-async-storage/async-storage';
import { isRestorableRoute, lastRouteKey } from '@/navigation/lastRoute';

export async function loadLastRoute(userKey: string): Promise<string | null> {
  try {
    const stored = await AsyncStorage.getItem(lastRouteKey(userKey));
    return isRestorableRoute(stored) ? stored : null;
  } catch {
    return null;
  }
}

export async function saveLastRoute(userKey: string, route: string): Promise<void> {
  await AsyncStorage.setItem(lastRouteKey(userKey), route);
}
