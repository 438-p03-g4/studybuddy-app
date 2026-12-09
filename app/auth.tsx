import { useEffect } from 'react';
import { Link } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

export default function AuthCallbackScreen() {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      WebBrowser.maybeCompleteAuthSession();
    }
  }, []);

  return (
    <View style={styles.page}>
      <ActivityIndicator />
      <Text>Completing sign-in…</Text>
      <Link href="/login">Back to sign in</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
});