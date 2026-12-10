import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppShell } from '@/components/AppShell';
import { useCurrentUser } from '@/auth/AuthContext';
import { colors, spacing } from '@/constants/theme';
import { TodoListItem } from '@/components/TodoListItem';
import { loadTodos, removeTodo } from '@/storage/todoStore';
import type { TodoItem } from '@/types/todo';
import { useSettings } from '@/settings/SettingsContext';
import { useStudyTimers } from '@/timers/StudyTimerContext';
import { useSync } from '@/sync/SyncProvider';

export default function HomeScreen() {
  const router = useRouter();
  const { colors: themeColors, settings } = useSettings();
  const user = useCurrentUser();
  const userKey = user ? String(user.id) : null;
  const { deleteTimer, deleteTodo, syncVersion } = useSync();
  const { timers, isLoaded: timersLoaded, cancelTimer } = useStudyTimers();
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const refreshTodos = useCallback(async () => {
    if (!userKey) return;
    setIsLoading(true);
    setTodos(await loadTodos(userKey));
    setIsLoading(false);
  }, [userKey]);

  const completeTodo = async (todoId: string) => {
    if (!userKey) return;
    await removeTodo(userKey, todoId);
    setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== todoId));
    await deleteTodo(todoId);
  };

  useEffect(() => {
    if (syncVersion > 0 && userKey) void loadTodos(userKey).then(setTodos);
  }, [syncVersion, userKey]);

  useFocusEffect(
    useCallback(() => {
      void refreshTodos();
    }, [refreshTodos]),
  );

  return (
    <AppShell>
        <ScrollView
          style={[styles.content, { backgroundColor: themeColors.pageWhite }]}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.todoHeader}>
            <Text style={[styles.sectionHeading, { color: themeColors.textDark, fontSize: 20 * settings.textScale }]}>My Todos</Text>
            <Pressable
              onPress={() => router.push('/create-todo')}
              style={[styles.addButton, { backgroundColor: themeColors.accent }]}
              accessibilityRole="button"
              accessibilityLabel="Add Todo"
            >
              <Text style={[styles.addButtonText, { color: themeColors.pageWhite, fontSize: 14 * settings.textScale }]}>+ Add Todo</Text>
            </Pressable>
          </View>

          {isLoading ? (
            <ActivityIndicator color={themeColors.accent} style={styles.loading} />
          ) : todos.length === 0 ? (
            <Text style={[styles.mutedText, { color: themeColors.mutedText, fontSize: 16 * settings.textScale }]}>No todos yet. Tap "+ Add Todo" to create one.</Text>
          ) : (
            todos.map((todo) => (
              <TodoListItem
                item={todo}
                key={todo.id}
                onComplete={() => void completeTodo(todo.id)}
              />
            ))
          )}

          <View style={styles.timerSection}>
            <View style={styles.timerHeader}>
              <Text style={[styles.sectionHeading, { color: themeColors.textDark, fontSize: 20 * settings.textScale }]}>Active Study Timers</Text>
              <Pressable
                onPress={() => router.push('/create-study-timer' as Href)}
                style={[styles.addButton, { backgroundColor: themeColors.accent }]}
                accessibilityRole="button"
                accessibilityLabel="Create Study Timer"
              >
                <Text style={[styles.addButtonText, { color: themeColors.pageWhite, fontSize: 14 * settings.textScale }]}>+ Start Timer</Text>
              </Pressable>
            </View>
            {!timersLoaded ? (
              <ActivityIndicator color={themeColors.accent} style={styles.loading} />
            ) : timers.length === 0 ? (
              <Text style={[styles.noTimers, { color: themeColors.mutedText, fontSize: 16 * settings.textScale }]}>No active timers. Start one to begin a focused session.</Text>
            ) : (
              <View style={styles.timerList}>
                {timers.map((timer) => {
                  const remainingSeconds = Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
                  const minutes = Math.floor(remainingSeconds / 60).toString().padStart(2, '0');
                  const seconds = (remainingSeconds % 60).toString().padStart(2, '0');

                  return (
                    <View key={timer.id} style={[styles.timerCard, { backgroundColor: themeColors.todoBackground, borderColor: themeColors.border }]}>
                      <View style={styles.timerCardCopy}>
                        <Text style={[styles.timerGoal, { color: themeColors.textDark, fontSize: 16 * settings.textScale }]}>{timer.goal}</Text>
                        <Text style={[styles.timerCountdown, { color: themeColors.accent, fontSize: 24 * settings.textScale }]} accessibilityLabel={`${remainingSeconds} seconds remaining`}>
                          {minutes}:{seconds}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => { cancelTimer(timer.id); void deleteTimer(timer.id); }}
                        accessibilityRole="button"
                        accessibilityLabel={`Cancel timer for ${timer.goal}`}
                        style={styles.cancelTimerButton}
                      >
                        <Text style={[styles.cancelTimerText, { color: themeColors.mutedText, fontSize: 13 * settings.textScale }]}>Cancel</Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    backgroundColor: colors.pageWhite,
  },
  contentContainer: {
    paddingHorizontal: spacing.pageHorizontal,
    paddingVertical: spacing.pageVertical,
    gap: 12,
  },
  todoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeading: {
    color: colors.textDark,
    fontSize: 20,
    fontWeight: '700',
  },
  addButton: {
    borderRadius: 8,
    backgroundColor: colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  addButtonText: {
    color: colors.pageWhite,
    fontSize: 14,
    fontWeight: '600',
  },
  mutedText: {
    color: colors.mutedText,
    fontSize: 16,
  },
  loading: {
    paddingVertical: 14,
  },
  timerSection: {
    paddingTop: 26,
    gap: 16,
  },
  timerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  timerList: {
    gap: 10,
  },
  timerCard: {
    minHeight: 74,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  timerCardCopy: {
    flex: 1,
    gap: 4,
  },
  timerGoal: {
    fontWeight: '600',
  },
  timerCountdown: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  cancelTimerButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  cancelTimerText: {
    fontWeight: '600',
  },
  noTimers: {
    color: colors.mutedText,
    fontSize: 16,
  },
});
