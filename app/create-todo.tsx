import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors } from '@/constants/theme';
import { ResponsivePage } from '@/components/ResponsivePage';
import { useCurrentUser } from '@/auth/AuthContext';
import { createTodo, loadTodos, saveTodos } from '@/storage/todoStore';
import { useSettings } from '@/settings/SettingsContext';
import { useSync } from '@/sync/SyncProvider';

export default function CreateTodoScreen() {
  const router = useRouter();
  const user = useCurrentUser();
  const { requestSync } = useSync();
  const { colors: themeColors, settings } = useSettings();
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');

  const handleCreate = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !user) return;

    const userKey = String(user.id);
    const existing = await loadTodos(userKey);
    await saveTodos(userKey, [...existing, createTodo(trimmedTitle, tag.trim())]);
    requestSync();
    setTitle('');
    setTag('');
    router.back();
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: themeColors.pageWhite }]}>
      <KeyboardAvoidingView
        style={[styles.page, { backgroundColor: themeColors.pageWhite }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ResponsivePage>
          <View style={[styles.header, { backgroundColor: themeColors.accent }]}>
            <Pressable
              onPress={() => router.back()}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Text style={[styles.backArrow, { color: themeColors.pageWhite }]}>←</Text>
            <Text style={[styles.headerText, { color: themeColors.pageWhite, fontSize: 15 * settings.textScale }]}>Back</Text>
            </Pressable>
            <Text style={[styles.headerTitle, { color: themeColors.pageWhite, fontSize: 18 * settings.textScale }]}>Create New Todo</Text>
          </View>

          <View style={styles.form}>
            <Text style={[styles.heading, { color: themeColors.textDark, fontSize: 20 * settings.textScale }]}>My Todos</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Title (required)"
              placeholderTextColor={themeColors.mutedText}
              style={[styles.input, { borderColor: themeColors.border, color: themeColors.textDark, fontSize: 16 * settings.textScale }]}
              returnKeyType="next"
              accessibilityLabel="Title (required)"
            />
            <TextInput
              value={tag}
              onChangeText={setTag}
              placeholder="Tag (optional)"
              placeholderTextColor={themeColors.mutedText}
              style={[styles.input, { borderColor: themeColors.border, color: themeColors.textDark, fontSize: 16 * settings.textScale }]}
              returnKeyType="done"
              accessibilityLabel="Tag (optional)"
            />
            <Pressable
              onPress={() => void handleCreate()}
              disabled={title.trim().length === 0}
              style={[styles.createButton, { backgroundColor: themeColors.accent }, title.trim().length === 0 && styles.disabledButton]}
              accessibilityRole="button"
              accessibilityLabel="Create Todo"
            >
              <Text style={[styles.createButtonText, { color: themeColors.pageWhite, fontSize: 15 * settings.textScale }]}>Create Todo</Text>
            </Pressable>
          </View>
        </ResponsivePage>
      </KeyboardAvoidingView>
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
    height: 56,
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backArrow: {
    color: colors.pageWhite,
    fontSize: 20,
    fontWeight: '700',
  },
  headerText: {
    color: colors.pageWhite,
    fontSize: 15,
    fontWeight: '600',
  },
  headerTitle: {
    color: colors.pageWhite,
    fontSize: 18,
    fontWeight: '700',
  },
  form: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    gap: 12,
  },
  heading: {
    color: colors.textDark,
    fontSize: 20,
    fontWeight: '700',
  },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: colors.mutedText,
    borderRadius: 4,
    color: colors.textDark,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  createButton: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  disabledButton: {
    opacity: 0.5,
  },
  createButtonText: {
    color: colors.pageWhite,
    fontSize: 15,
    fontWeight: '600',
  },
});
