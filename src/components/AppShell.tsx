import { useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { Modal, Platform, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { StudyBuddyLogoMark, UserAvatar } from '@/components/StudyBuddyLogoMark';
import { useCurrentUser } from '@/auth/AuthContext';
import { DEV_AUTH_BYPASS_ENABLED } from '@/auth/devBypass';
import { clearAccessToken } from '@/auth/tokenStorage';
import { colors, spacing } from '@/constants/theme';
import { SettingsModal } from '@/components/SettingsModal';
import { useSettings } from '@/settings/SettingsContext';
import { useStudyTimers } from '@/timers/StudyTimerContext';

const MENU_ITEMS = ['Home', 'My Study Groups', 'Find Study Groups', 'Create Study Timer'];

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const router = useRouter();
  const user = useCurrentUser();
  const { settings, colors: themeColors, saveSettings } = useSettings();
  const { clearTimers } = useStudyTimers();
  const [menuVisible, setMenuVisible] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [accountMenuVisible, setAccountMenuVisible] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  const handleSignOut = async () => {
    setSignOutError('');
    setIsSigningOut(true);
    try {
      if (!DEV_AUTH_BYPASS_ENABLED) await clearAccessToken();
      await clearTimers();
      // The identity fields are browser-local; clear them before another user signs in.
      saveSettings({ ...settings, displayName: '', profileImageUri: '' });
      setAccountMenuVisible(false);
      if (Platform.OS === 'web') {
        // Reloading clears the in-memory authenticated user in the root layout.
        window.location.assign('/login');
      } else {
        router.replace('/login' as Href);
      }
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Unable to log out.');
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleMenuItemPress = (item: string) => {
    setMenuVisible(false);

    if (item === 'Home') {
      router.push('/');
    } else if (item === 'My Study Groups') {
      router.push('/study-groups');
    } else if (item === 'Find Study Groups') {
      router.push('/find-study-groups');
    } else if (item === 'Create Study Timer') {
      router.push('/create-study-timer' as Href);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: themeColors.pageWhite }]}>
      <View style={[styles.page, { backgroundColor: themeColors.pageWhite }]}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.push('/')}
            style={styles.brandRow}
            accessibilityRole="button"
            accessibilityLabel="Go to StudyBuddy homepage"
          >
            <StudyBuddyLogoMark />
            <Text style={[styles.brandName, { color: themeColors.textDark, fontSize: 22 * settings.textScale }]}>StudyBuddy</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setSignOutError('');
              setAccountMenuVisible(true);
            }}
            style={styles.accountButton}
            accessibilityRole="button"
            accessibilityLabel="Open account menu"
          >
            <UserAvatar uri={settings.profileImageUri} />
            <Text style={[styles.username, { color: themeColors.textDark, fontSize: 15 * settings.textScale }]}>{settings.displayName || user?.displayName || user?.email || 'StudyBuddy User'}</Text>
            <Text style={[styles.caret, { color: themeColors.mutedText, fontSize: 12 * settings.textScale }]}>▾</Text>
          </Pressable>
        </View>

        <View style={[styles.accentBar, { backgroundColor: themeColors.accent }]}>
          <Pressable
            onPress={() => setMenuVisible(true)}
            style={styles.menuButton}
            accessibilityRole="button"
            accessibilityLabel="Open menu"
          >
              <Text style={[styles.menuIcon, { color: themeColors.pageWhite, fontSize: 23 * settings.textScale }]}>☰</Text>
              <Text style={[styles.menuText, { color: themeColors.pageWhite, fontSize: 15 * settings.textScale }]}>Menu</Text>
          </Pressable>
        </View>

        {children}
      </View>

      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setMenuVisible(false)}>
          <View style={[styles.menuPopup, { backgroundColor: themeColors.pageWhite }]}>
            {MENU_ITEMS.map((item) => (
              <Pressable
                key={item}
                onPress={() => handleMenuItemPress(item)}
                style={styles.menuItem}
              >
                <Text style={[styles.menuItemText, { color: themeColors.textDark, fontSize: 15 * settings.textScale }]}>{item}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
      <Modal
        visible={accountMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAccountMenuVisible(false)}
      >
        <Pressable style={styles.accountBackdrop} onPress={() => setAccountMenuVisible(false)}>
          <View style={[styles.menuPopup, { backgroundColor: themeColors.pageWhite }]}>
            <Pressable
              onPress={() => {
                setAccountMenuVisible(false);
                setSettingsVisible(true);
              }}
              style={styles.menuItem}
              accessibilityRole="button"
              accessibilityLabel="Account settings"
            >
              <Text style={[styles.menuItemText, { color: themeColors.textDark, fontSize: 15 * settings.textScale }]}>Account settings</Text>
            </Pressable>
            <Pressable
              onPress={() => void handleSignOut()}
              disabled={isSigningOut}
              style={styles.menuItem}
              accessibilityRole="button"
              accessibilityLabel="Log out"
            >
              <Text style={[styles.menuItemText, { color: themeColors.textDark, fontSize: 15 * settings.textScale }]}>{isSigningOut ? 'Logging out…' : 'Log out'}</Text>
            </Pressable>
            {signOutError ? (
              <Text accessibilityRole="alert" style={[styles.signOutError, { fontSize: 13 * settings.textScale }]}>{signOutError}</Text>
            ) : null}
          </View>
        </Pressable>
      </Modal>
      <SettingsModal
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
        onDeleted={() => {
          setSettingsVisible(false);
          router.replace('/login');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.pageWhite,
  },
  page: {
    flex: 1,
    backgroundColor: colors.pageWhite,
  },
  header: {
    width: '100%',
    paddingHorizontal: spacing.pageHorizontal,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    color: colors.textDark,
    fontSize: 22,
    fontWeight: '700',
  },
  accountButton: {
    borderRadius: 12,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  username: {
    color: colors.textDark,
    fontSize: 15,
    fontWeight: '500',
  },
  caret: {
    color: colors.mutedText,
    fontSize: 12,
  },
  accountBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
    alignItems: 'flex-end',
    paddingTop: 64,
    paddingRight: 20,
  },
  signOutError: {
    color: '#C94A4A',
    fontSize: 13,
    paddingHorizontal: 16,
    paddingBottom: 10,
    maxWidth: 260,
  },
  accentBar: {
    height: 52,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  menuButton: {
    marginLeft: 20,
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuIcon: {
    color: colors.pageWhite,
    fontSize: 23,
    lineHeight: 24,
  },
  menuText: {
    color: colors.pageWhite,
    fontSize: 15,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
    alignItems: 'flex-start',
    paddingTop: 124,
    paddingLeft: 20,
  },
  menuPopup: {
    minWidth: 220,
    borderRadius: 8,
    backgroundColor: colors.pageWhite,
    paddingVertical: 6,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  menuItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  menuItemText: {
    color: colors.textDark,
    fontSize: 15,
  },
});
