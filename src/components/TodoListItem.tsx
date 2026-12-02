import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/theme';
import type { TodoItem } from '@/types/todo';
import { useSettings } from '@/settings/SettingsContext';

export function TodoListItem({ item, onComplete }: { item: TodoItem; onComplete: () => void }) {
  const { colors: themeColors, settings } = useSettings();
  return (
    <View style={[styles.container, { backgroundColor: themeColors.todoBackground }]} accessible accessibilityLabel={`Todo ${item.title}`}>
      <View style={styles.details}>
        <Text style={[styles.title, { color: themeColors.textDark, fontSize: 16 * settings.textScale }]}>{item.title}</Text>
        {item.tag.length > 0 && <Text style={[styles.tag, { color: themeColors.textDark, backgroundColor: themeColors.tagBackground, fontSize: 12 * settings.textScale }]}>{item.tag}</Text>}
      </View>
      <Pressable
        onPress={onComplete}
        style={[styles.completeButton, { backgroundColor: themeColors.accent }]}
        accessibilityRole="button"
        accessibilityLabel={`Mark ${item.title} completed`}
      >
        <Text style={[styles.completeButtonText, { color: themeColors.pageWhite, fontSize: 13 * settings.textScale }]}>Mark Completed</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 12,
    backgroundColor: colors.todoBackground,
    padding: 16,
    gap: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  details: { flex: 1, gap: 8 },
  title: {
    color: colors.textDark,
    fontSize: 16,
    fontWeight: '500',
  },
  tag: {
    alignSelf: 'flex-start',
    color: colors.textDark,
    fontSize: 12,
    borderRadius: 8,
    backgroundColor: colors.tagBackground,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  completeButton: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  completeButtonText: {
    fontWeight: '700',
  },
});
