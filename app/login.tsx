import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { startOAuthLogin } from '@/auth/client';
import { useGitHubLogin } from '@/auth/useGitHubLogin';
import { colors } from '@/constants/theme';
import { useSettings } from '@/settings/SettingsContext';

export default function LoginScreen() {
  const github = useGitHubLogin();
  const [googleError, setGoogleError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [provider, setProvider] = useState<'google' | 'github'>('github');

  const { colors: themeColors, settings } = useSettings();

  const isLoading = googleLoading || github.isLoading;
  const error = provider === 'google' ? googleError : github.error;

  function signInWithGoogle() {
    setProvider('google');
    setGoogleError('');
    setGoogleLoading(true);

    try {
      startOAuthLogin('google');
    } catch (cause) {
      setGoogleLoading(false);
      setGoogleError(
        cause instanceof Error
          ? cause.message
          : 'Could not start sign-in.'
      );
    }
  }

  function signInWithGitHub() {
    setProvider('github');
    void github.signIn();
  }

  return (
    <View
      style={[styles.page, { backgroundColor: themeColors.pageWhite }]}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: themeColors.todoBackground },
        ]}
      >
        <Text
          style={[
            styles.title,
            {
              color: themeColors.textDark,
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
              color: themeColors.mutedText,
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
          <ActivityIndicator color={themeColors.accent} />
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={isLoading}
          onPress={signInWithGoogle}
          style={[
            styles.button,
            { backgroundColor: themeColors.accent },
          ]}
        >
          <Text
            style={[
              styles.buttonText,
              {
                color: themeColors.pageWhite,
                fontSize: 16 * settings.textScale,
              },
            ]}
          >
            Continue with Google
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={isLoading || !github.isReady}
          onPress={signInWithGitHub}
          style={[
            styles.button,
            styles.githubButton,
            (isLoading || !github.isReady) && styles.disabled,
          ]}
        >
          <Text
            style={[
              styles.buttonText,
              {
                color: '#FFFFFF',
                fontSize: 16 * settings.textScale,
              },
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