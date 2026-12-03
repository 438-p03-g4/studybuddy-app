import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { fetchStudyGroups, joinStudyGroup } from '@/api/studyGroups';
import { AppShell } from '@/components/AppShell';
import { colors, spacing } from '@/constants/theme';
import type { StudyGroup } from '@/types/studyGroup';
import { useSettings } from '@/settings/SettingsContext';
import { StudyGroupLink } from '@/components/StudyGroupLink';

export default function FindStudyGroupsScreen() {
  const router = useRouter();
  const { colors: themeColors, settings } = useSettings();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 700;
  const [query, setQuery] = useState('');
  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [joiningGroupId, setJoiningGroupId] = useState<string | null>(null);
  const [joinedGroupIds, setJoinedGroupIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const loadedGroups = await fetchStudyGroups(query, controller.signal);
        setGroups(loadedGroups.filter((group) => !joinedGroupIds.includes(group.id)));
      } catch (error) {
        if (!controller.signal.aborted) {
          setGroups([]);
          setErrorMessage(error instanceof Error ? error.message : 'Unable to load study groups.');
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, 250);

    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [query, joinedGroupIds]);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 2000);
  };

  const handleJoin = async (group: StudyGroup) => {
    if (joiningGroupId) return;
    setJoiningGroupId(group.id);
    try {
      await joinStudyGroup(group.id);
      setJoinedGroupIds((currentIds) => currentIds.includes(group.id) ? currentIds : [...currentIds, group.id]);
      setGroups((currentGroups) => currentGroups.filter((currentGroup) => currentGroup.id !== group.id));
      showFeedback('success', `You joined ${group.name}.`);
    } catch (error) {
      showFeedback('error', error instanceof Error ? error.message : 'Unable to join this study group.');
    } finally {
      setJoiningGroupId(null);
    }
  };

  const visibleGroups = groups.filter((group) => !joinedGroupIds.includes(group.id));

  return (
    <AppShell>
      <View style={[styles.pageContent, { backgroundColor: themeColors.pageWhite }]}>
        <Text style={[styles.sectionHeading, { color: themeColors.textDark, fontSize: 20 * settings.textScale }]}>Find Study Groups</Text>
        <View style={[styles.searchRow, isDesktop && styles.searchRowDesktop]}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by group name or course"
            placeholderTextColor={themeColors.mutedText}
            style={[styles.searchInput, { borderColor: themeColors.border, color: themeColors.textDark, fontSize: 16 * settings.textScale }, isDesktop && styles.searchInputDesktop]}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Search study groups"
          />
          <Pressable
            onPress={() => router.push('/create-group')}
            style={[styles.createButton, { backgroundColor: themeColors.accent }]}
            accessibilityRole="button"
            accessibilityLabel="Create Group"
          >
            <Text style={[styles.createButtonText, { color: themeColors.pageWhite, fontSize: 15 * settings.textScale }]}>Create Group</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <ActivityIndicator color={themeColors.accent} style={styles.loading} />
        ) : errorMessage ? (
          <Text style={[styles.errorMessage, { color: themeColors.textDark, fontSize: 15 * settings.textScale }]}>{errorMessage}</Text>
        ) : visibleGroups.length === 0 ? (
          <Text style={[styles.emptyState, { color: themeColors.mutedText, fontSize: 16 * settings.textScale }]}>No Groups Found</Text>
        ) : (
          <ScrollView
            style={styles.groupList}
            contentContainerStyle={styles.groupListContent}
            showsVerticalScrollIndicator={false}
          >
            {visibleGroups.map((group) => (
              <StudyGroupLink
                key={group.id}
                group={group}
                onPress={() => router.push(`/study-group/${group.id}` as never)}
                onJoin={() => void handleJoin(group)}
                isJoining={joiningGroupId === group.id}
              />
            ))}
          </ScrollView>
        )}
      </View>
      {feedback ? (
        <View pointerEvents="none" testID="group-feedback" style={[styles.feedbackPopup, { backgroundColor: feedback.type === 'success' ? '#2E7D32' : '#C94A4A' }]}>
          <Text style={[styles.feedbackText, { color: themeColors.pageWhite, fontSize: 15 * settings.textScale }]}>{feedback.message}</Text>
        </View>
      ) : null}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  pageContent: {
    flex: 1,
    backgroundColor: colors.pageWhite,
    paddingHorizontal: spacing.pageHorizontal,
    paddingVertical: spacing.pageVertical,
    gap: 12,
  },
  sectionHeading: {
    color: colors.textDark,
    fontSize: 20,
    fontWeight: '700',
  },
  searchRow: {
    width: '100%',
    gap: 10,
  },
  searchRowDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: colors.mutedText,
    borderRadius: 6,
    color: colors.textDark,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  searchInputDesktop: {
    flex: 1,
  },
  createButton: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  createButtonText: {
    color: colors.pageWhite,
    fontSize: 15,
    fontWeight: '600',
  },
  loading: {
    paddingVertical: 18,
  },
  groupList: {
    flex: 1,
  },
  groupListContent: {
    gap: 12,
    paddingBottom: 20,
  },
  emptyState: {
    color: colors.mutedText,
    fontSize: 16,
    paddingTop: 8,
  },
  errorMessage: {
    fontSize: 15,
  },
  feedbackPopup: { position: 'absolute', bottom: 24, left: 20, right: 20, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 13, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 5 },
  feedbackText: { fontWeight: '700', textAlign: 'center' },
});
