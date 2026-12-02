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
import { ResponsivePage } from '@/components/ResponsivePage';
import { useSettings } from '@/settings/SettingsContext';
import { useStudyTimers } from '@/timers/StudyTimerContext';

export default function CreateStudyTimerScreen() {
  const router = useRouter();
  const { colors: themeColors, settings } = useSettings();
  const { startTimer } = useStudyTimers();
  const [goal, setGoal] = useState('');
  const [duration, setDuration] = useState('25');

  const durationMinutes = Number(duration);
  const canStart =
    goal.trim().length > 0 &&
    Number.isInteger(durationMinutes) &&
    durationMinutes > 0 &&
    durationMinutes <= 240;

  const handleStart = () => {
    if (!canStart) return;
    startTimer(goal, durationMinutes);
    router.replace('/');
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
            <Text style={[styles.headerTitle, { color: themeColors.pageWhite, fontSize: 18 * settings.textScale }]}>Study Timer</Text>
          </View>

          <View style={styles.form}>
            <Text style={[styles.heading, { color: themeColors.textDark, fontSize: 22 * settings.textScale }]}>Start a focused session</Text>
            <Text style={[styles.label, { color: themeColors.textDark, fontSize: 16 * settings.textScale }]}>What will you work on?</Text>
            <TextInput
              value={goal}
              onChangeText={setGoal}
              placeholder="e.g. Read chapter 4"
              placeholderTextColor={themeColors.mutedText}
              style={[styles.input, { borderColor: themeColors.border, color: themeColors.textDark, fontSize: 16 * settings.textScale }]}
              returnKeyType="next"
              accessibilityLabel="Study goal"
            />

            <Text style={[styles.label, { color: themeColors.textDark, fontSize: 16 * settings.textScale }]}>Duration (minutes)</Text>
            <TextInput
              value={duration}
              onChangeText={(value) => setDuration(value.replace(/[^0-9]/g, ''))}
              placeholder="25"
              placeholderTextColor={themeColors.mutedText}
              keyboardType="number-pad"
              style={[styles.input, styles.durationInput, { borderColor: themeColors.border, color: themeColors.textDark, fontSize: 16 * settings.textScale }]}
              accessibilityLabel="Duration in minutes"
            />
            <Text style={[styles.hint, { color: themeColors.mutedText, fontSize: 13 * settings.textScale }]}>Choose from 1 to 240 minutes.</Text>

            <Pressable
              onPress={handleStart}
              disabled={!canStart}
              style={[styles.startButton, { backgroundColor: themeColors.accent }, !canStart && styles.disabledButton]}
              accessibilityRole="button"
              accessibilityLabel="Start study timer"
            >
              <Text style={[styles.startButtonText, { color: themeColors.pageWhite, fontSize: 16 * settings.textScale }]}>Start Timer</Text>
            </Pressable>
          </View>
        </ResponsivePage>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  page: { flex: 1 },
  header: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 8 },
  backArrow: { fontSize: 20, fontWeight: '700' },
  headerText: { fontWeight: '600' },
  headerTitle: { fontWeight: '700' },
  form: { paddingHorizontal: 20, paddingVertical: 24, gap: 12 },
  heading: { fontWeight: '700', marginBottom: 8 },
  label: { fontWeight: '600' },
  input: { width: '100%', borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12 },
  durationInput: { maxWidth: 180 },
  hint: { marginTop: -6 },
  startButton: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 18, paddingVertical: 12, marginTop: 8 },
  disabledButton: { opacity: 0.45 },
  startButtonText: { fontWeight: '700' },
});
