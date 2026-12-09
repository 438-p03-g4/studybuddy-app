import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useGitHubLogin } from '@/auth/useGitHubLogin';
import { useGoogleLogin } from '@/auth/useGoogleLogin';
import { useSettings } from '@/settings/SettingsContext';

export default function LoginScreen() {
  const github = useGitHubLogin();
  const google = useGoogleLogin();

  const [provider, setProvider] = useState<'google' | 'github'>('google');

  const { colors, settings } = useSettings();

  const isLoading = github.isLoading || google.isLoading;
  const error = provider === 'google' ? google.error : github.error;

  function signIn(selectedProvider: 'google' | 'github') {
    setProvider(selectedProvider);

    const login = selectedProvider === 'google' ? google : github;
    void login.signIn();
  }

  return (
    <View style={[styles.page, { backgroundColor: colors.pageWhite }]}>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.todoBackground },
        ]}
      >
        <Text
          style={[
            styles.title,
            {
              color: colors.textDark,
              fontSize: 28 * settings.textScale,
            },
          ]}
        >
          Welcome to StudyBuddy
        </Text>

        <Text
          style={[
            styles.subtitle,
            {
              color: colors.mutedText,
              fontSize: 16 * settings.textScale,
            },
          ]}
        >
          Sign in to continue to your study space.
        </Text>

        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}

        {isLoading ? (
          <ActivityIndicator color={colors.accent} />
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={isLoading || !google.isReady}
          onPress={() => signIn('google')}
          style={[
            styles.button,
            { backgroundColor: colors.accent },
            (isLoading || !google.isReady) && styles.disabled,
          ]}
        >
          <Text
            style={[
              styles.buttonText,
              { fontSize: 16 * settings.textScale },
            ]}
          >
            Continue with Google
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={isLoading || !github.isReady}
          onPress={() => signIn('github')}
          style={[
            styles.button,
            styles.githubButton,
            (isLoading || !github.isReady) && styles.disabled,
          ]}
        >
          <Text
            style={[
              styles.buttonText,
              { fontSize: 16 * settings.textScale },
            ]}
          >
            Continue with GitHub
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    gap: 16,
    padding: 28,
    borderRadius: 16,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 8,
  },
  button: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  githubButton: {
    backgroundColor: '#24292F',
  },
  disabled: {
    opacity: 0.5,
  },
  error: {
    color: '#B42318',
    fontSize: 14,
    textAlign: 'center',
  },
});