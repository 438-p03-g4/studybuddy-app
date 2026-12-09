import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { useSettings } from '@/settings/SettingsContext';
import { StudyBuddyLogoMark } from '@/components/StudyBuddyLogoMark';
import type { StudyGroup } from '@/types/studyGroup';

type StudyGroupLinkProps = {
  group: StudyGroup;
  onPress: () => void;
  onJoin?: () => void;
  isJoining?: boolean;
};

export function StudyGroupLink({ group, onPress, onJoin, isJoining = false }: StudyGroupLinkProps) {
  const { colors, settings } = useSettings();
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(group.iconUrl) && !imageFailed;

  return (
    <View style={[styles.card, { backgroundColor: colors.todoBackground }]}>
      <Pressable
        onPress={onPress}
        style={styles.link}
        accessibilityRole="button"
        accessibilityLabel={`Open ${group.name}`}
      >
        <View style={styles.cover}>
          {showImage ? (
            <Image
              source={{ uri: group.iconUrl }}
              style={styles.coverImage}
              onError={() => setImageFailed(true)}
              accessibilityLabel={`${group.name} cover image`}
            />
          ) : (
            <StudyBuddyLogoMark />
          )}
        </View>
        <View style={styles.details}>
          <Text style={[styles.name, { color: colors.textDark, fontSize: 17 * settings.textScale }]} numberOfLines={2}>
            {group.name}
          </Text>
          <Text style={[styles.course, { color: colors.mutedText, fontSize: 14 * settings.textScale }]}>
            {group.course}
          </Text>
        </View>
      </Pressable>
      {onJoin ? (
        <Pressable
          onPress={onJoin}
          disabled={isJoining}
          style={[styles.joinButton, { backgroundColor: colors.accent, opacity: isJoining ? 0.55 : 1 }]}
          accessibilityRole="button"
          accessibilityLabel={isJoining ? `Joining ${group.name}` : `Join ${group.name}`}
        >
          <Text style={[styles.joinButtonText, { color: colors.pageWhite, fontSize: 13 * settings.textScale }]}>
            {isJoining ? 'Joining...' : 'Join Group'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', borderRadius: 10, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  link: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minWidth: 0 },
  cover: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: 10 },
  coverImage: { width: '100%', height: '100%' },
  details: { flex: 1, gap: 5 },
  name: { fontWeight: '700' },
  course: {},
  joinButton: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  joinButtonText: { fontWeight: '700' },
});
