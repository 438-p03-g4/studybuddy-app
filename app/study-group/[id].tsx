import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { createForumMessage, fetchStudyGroupForum, leaveStudyGroup, transferStudyGroupOwnership } from '@/api/forum';
import { AppShell } from '@/components/AppShell';
import { useCurrentUser } from '@/auth/AuthContext';
import { useSettings } from '@/settings/SettingsContext';
import type { ForumMessage, StudyGroupForum } from '@/types/forum';

function createMockForum(userId: number, userName: string): StudyGroupForum {
  return {
    group: {
      id: 0,
      name: 'CST438 Study Buddies',
      course: 'CST438',
      description: 'A friendly place to compare notes, ask questions, and prepare for upcoming assignments.',
      ownerId: userId,
    },
    members: [
      { id: userId, displayName: userName, owner: true },
      { id: 1002, displayName: 'Jamie Lee', owner: false },
      { id: 1003, displayName: 'Taylor Smith', owner: false },
      { id: 1004, displayName: 'Morgan Davis', owner: false },
      { id: 1005, displayName: 'Riley Chen', owner: false },
      { id: 1006, displayName: 'Jordan Williams', owner: false },
      { id: 1007, displayName: 'Casey Brown', owner: false },
      { id: 1008, displayName: 'Avery Martinez', owner: false },
    ],
    messages: [
      { id: 1, content: 'Welcome to the group! What topics should we cover at our next study session?', authorId: userId, authorName: userName, createdAt: '2026-11-24T18:30:00Z' },
      { id: 2, content: 'I would like to review the API routing examples from this week.', authorId: 1002, authorName: 'Jamie Lee', createdAt: '2026-11-24T19:02:00Z' },
      { id: 3, content: 'That works for me. I can bring a few practice questions.', authorId: 1003, authorName: 'Taylor Smith', createdAt: '2026-11-24T19:18:00Z' },
    ],
    currentUserId: userId,
  };
}

export default function StudyGroupForumScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, settings } = useSettings();
  const user = useCurrentUser();
  const currentUserId = user?.id ?? 0;
  const currentUserName = settings.displayName.trim() || user?.displayName?.trim() || user?.email?.split('@')[0] || 'Developer';
  const [forum, setForum] = useState<StudyGroupForum | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [infoVisible, setInfoVisible] = useState(false);
  const [leaveConfirmVisible, setLeaveConfirmVisible] = useState(false);
  const [transferVisible, setTransferVisible] = useState(false);
  const [transferConfirmMember, setTransferConfirmMember] = useState<StudyGroupForum['members'][number] | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    if (id === 'mock') {
      setForum(createMockForum(currentUserId, currentUserName));
      setIsLoading(false);
      return;
    }
    const controller = new AbortController();
    fetchStudyGroupForum(id, controller.signal)
      .then(setForum)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setErrorMessage(error instanceof Error ? error.message : 'Unable to load this study group.');
      })
      .finally(() => setIsLoading(false));
    return () => controller.abort();
  }, [currentUserId, currentUserName, id]);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 2000);
  };

  const currentUser = forum ? forum.members.find((member) => member.id === forum.currentUserId) : undefined;
  const isOwner = Boolean(forum && forum.group.ownerId === forum.currentUserId);

  const handleLeavePress = () => {
    if (!forum || !id) return;
    if (isOwner) {
      showFeedback('error', 'Transfer ownership before leaving the group.');
      return;
    }
    setLeaveConfirmVisible(true);
  };

  const confirmLeave = async () => {
    if (!forum || !id) return;
    setLeaveConfirmVisible(false);
    try {
      if (id !== 'mock') await leaveStudyGroup(id);
      showFeedback('success', 'You left the study group.');
      setTimeout(() => router.replace('/study-groups'), 2000);
    } catch (error) {
      showFeedback('error', error instanceof Error ? error.message : 'Unable to leave this study group.');
    }
  };

  const confirmTransfer = async () => {
    if (!forum || !id || !transferConfirmMember) return;
    const newOwner = transferConfirmMember;
    try {
      if (id !== 'mock') await transferStudyGroupOwnership(id, newOwner.id);
      setForum((current) => current ? {
        ...current,
        group: { ...current.group, ownerId: newOwner.id },
        members: current.members.map((member) => ({ ...member, owner: member.id === newOwner.id })),
      } : current);
      setTransferConfirmMember(null);
      setTransferVisible(false);
      showFeedback('success', `${newOwner.displayName} is now the group owner.`);
    } catch (error) {
      showFeedback('error', error instanceof Error ? error.message : 'Unable to transfer group ownership.');
    }
  };

  const sendMessage = async () => {
    const content = messageText.trim();
    if (!id || !content || isSending) return;
    setIsSending(true);
    try {
      const message = id === 'mock'
        ? { id: Date.now(), content, authorId: 0, authorName: 'You', createdAt: new Date().toISOString() }
        : await createForumMessage(id, content);
      setForum((current) => current ? { ...current, messages: [...current.messages, message] } : current);
      setMessageText('');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to post message.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AppShell>
      <KeyboardAvoidingView style={[styles.page, { backgroundColor: colors.pageWhite }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.forumHeader, { borderBottomColor: colors.border }]}>
          <Pressable onPress={() => router.replace('/study-groups')} accessibilityRole="button" accessibilityLabel="Back to My Study Groups">
            <Text style={[styles.backText, { color: colors.accent, fontSize: 15 * settings.textScale }]}>← Back</Text>
          </Pressable>
          <View style={styles.titleRow}>
            <Text testID="study-group-forum-title" numberOfLines={1} style={[styles.title, { color: colors.textDark, fontSize: 20 * settings.textScale }]}>{forum?.group.name ?? 'Study Group'}</Text>
            <Pressable onPress={() => setInfoVisible(true)} accessibilityRole="button" accessibilityLabel="View study group information">
              <Text style={[styles.infoIcon, { color: colors.accent }]}>ⓘ</Text>
            </Pressable>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.centered}><ActivityIndicator color={colors.accent} accessibilityLabel="Loading study group" /></View>
        ) : errorMessage ? (
          <View style={styles.centered}><Text style={[styles.error, { color: '#C94A4A', fontSize: 15 * settings.textScale }]}>{errorMessage}</Text></View>
        ) : (
          <>
            <ScrollView style={styles.messages} contentContainerStyle={styles.messageContent} showsVerticalScrollIndicator>
              {forum?.messages.length ? forum.messages.map((message) => <MessageBubble key={message.id} message={message} colors={colors} textScale={settings.textScale} />) : (
                <Text style={[styles.emptyState, { color: colors.mutedText, fontSize: 16 * settings.textScale }]}>No messages yet. Start the conversation.</Text>
              )}
            </ScrollView>
            <View style={[styles.composer, { borderTopColor: colors.border, backgroundColor: colors.pageWhite }]}>
              <TextInput
                value={messageText}
                onChangeText={setMessageText}
                placeholder="Write a message..."
                placeholderTextColor={colors.mutedText}
                multiline
                maxLength={4000}
                style={[styles.messageInput, { color: colors.textDark, borderColor: colors.border, fontSize: 16 * settings.textScale }]}
                accessibilityLabel="New forum message"
              />
              <Pressable onPress={() => void sendMessage()} disabled={!messageText.trim() || isSending} style={[styles.sendButton, { backgroundColor: colors.accent, opacity: !messageText.trim() || isSending ? 0.5 : 1 }]} accessibilityRole="button" accessibilityLabel="Send message">
                <Text style={[styles.sendText, { color: colors.pageWhite, fontSize: 15 * settings.textScale }]}>{isSending ? 'Sending...' : 'Send'}</Text>
              </Pressable>
            </View>
          </>
        )}
      </KeyboardAvoidingView>

      <Modal visible={infoVisible} transparent animationType="fade" onRequestClose={() => setInfoVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View
            accessibilityRole="dialog"
            accessibilityLabel="Group Information"
            style={[styles.infoCard, { backgroundColor: colors.pageWhite }]}
          >
            <View style={styles.infoTitleRow}>
              <Text style={[styles.infoTitle, { color: colors.textDark, fontSize: 21 * settings.textScale }]}>Group Information</Text>
              <Pressable onPress={() => setInfoVisible(false)} accessibilityRole="button" accessibilityLabel="Close group information"><Text style={[styles.closeText, { color: colors.accent }]}>✕</Text></Pressable>
            </View>
            <Text style={[styles.infoLabel, { color: colors.mutedText, fontSize: 13 * settings.textScale }]}>Course</Text>
            <Text style={[styles.infoValue, { color: colors.textDark, fontSize: 16 * settings.textScale }]}>{forum?.group.course}</Text>
            <Text style={[styles.infoLabel, { color: colors.mutedText, fontSize: 13 * settings.textScale }]}>Description</Text>
            <Text style={[styles.infoValue, { color: colors.textDark, fontSize: 16 * settings.textScale }]}>{forum?.group.description || 'No description provided.'}</Text>
            <Text style={[styles.infoLabel, { color: colors.mutedText, fontSize: 13 * settings.textScale }]}>Your Name</Text>
            <Text style={[styles.infoValue, { color: colors.textDark, fontSize: 16 * settings.textScale }]}>{currentUser?.displayName || 'Unknown user'}</Text>
            <Text style={[styles.infoLabel, { color: colors.mutedText, fontSize: 13 * settings.textScale }]}>Members</Text>
            <ScrollView style={styles.memberList}>
              {forum?.members.map((member) => (
                <View key={member.id} style={styles.memberRow}>
                  <Text style={[styles.member, { color: colors.textDark, fontSize: 16 * settings.textScale }]}>{member.displayName}{member.owner ? ' 👑' : ''}</Text>
                </View>
              ))}
            </ScrollView>
            <View style={styles.groupActionRow}>
              {isOwner ? (
                <Pressable
                  onPress={() => setTransferVisible(true)}
                  style={[styles.secondaryAction, { borderColor: colors.accent }]}
                  accessibilityRole="button"
                  accessibilityLabel="Transfer Ownership"
                >
                  <Text style={[styles.secondaryActionText, { color: colors.accent, fontSize: 14 * settings.textScale }]}>Transfer Ownership</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={handleLeavePress}
                style={[styles.dangerAction, { backgroundColor: '#C94A4A' }]}
                accessibilityRole="button"
                accessibilityLabel="Leave Group"
              >
                <Text style={[styles.actionText, { color: colors.pageWhite, fontSize: 14 * settings.textScale }]}>Leave Group</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={leaveConfirmVisible} transparent animationType="fade" onRequestClose={() => setLeaveConfirmVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.confirmCard, { backgroundColor: colors.pageWhite }]}>
            <Text style={[styles.infoTitle, { color: colors.textDark, fontSize: 20 * settings.textScale }]}>Are you sure?</Text>
            <Text style={[styles.infoValue, { color: colors.textDark, fontSize: 16 * settings.textScale }]}>You will be removed from this group and it will be removed from your library.</Text>
            <View style={styles.groupActionRow}>
              <Pressable onPress={() => setLeaveConfirmVisible(false)} style={[styles.secondaryAction, { borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel="Cancel leaving group">
                <Text style={[styles.secondaryActionText, { color: colors.textDark, fontSize: 14 * settings.textScale }]}>Cancel</Text>
              </Pressable>
              <Pressable onPress={() => void confirmLeave()} style={[styles.dangerAction, { backgroundColor: '#C94A4A' }]} accessibilityRole="button" accessibilityLabel="Confirm leave group">
                <Text style={[styles.actionText, { color: colors.pageWhite, fontSize: 14 * settings.textScale }]}>Leave Group</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={transferVisible} transparent animationType="fade" onRequestClose={() => { setTransferVisible(false); setTransferConfirmMember(null); }}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.infoCard, { backgroundColor: colors.pageWhite }]}>
            <View style={styles.infoTitleRow}>
              <Text style={[styles.infoTitle, { color: colors.textDark, fontSize: 21 * settings.textScale }]}>Transfer Ownership</Text>
              <Pressable onPress={() => { setTransferVisible(false); setTransferConfirmMember(null); }} accessibilityRole="button" accessibilityLabel="Close transfer ownership">
                <Text style={[styles.closeText, { color: colors.accent }]}>✕</Text>
              </Pressable>
            </View>
            {transferConfirmMember ? (
              <>
                <Text style={[styles.infoValue, { color: colors.textDark, fontSize: 16 * settings.textScale }]}>Are you sure you want to make {transferConfirmMember.displayName} the new owner?</Text>
                <View style={styles.groupActionRow}>
                  <Pressable onPress={() => setTransferConfirmMember(null)} style={[styles.secondaryAction, { borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel="Cancel ownership transfer">
                    <Text style={[styles.secondaryActionText, { color: colors.textDark, fontSize: 14 * settings.textScale }]}>Cancel</Text>
                  </Pressable>
                  <Pressable onPress={() => void confirmTransfer()} style={[styles.primaryAction, { backgroundColor: colors.accent }]} accessibilityRole="button" accessibilityLabel="Confirm ownership transfer">
                    <Text style={[styles.actionText, { color: colors.pageWhite, fontSize: 14 * settings.textScale }]}>Make New Owner</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <ScrollView style={styles.transferList}>
                {forum?.members.filter((member) => member.id !== forum.currentUserId).map((member) => (
                  <View key={member.id} style={styles.transferRow}>
                    <Text style={[styles.member, { color: colors.textDark, fontSize: 16 * settings.textScale }]}>{member.displayName}</Text>
                    <Pressable onPress={() => setTransferConfirmMember(member)} style={[styles.primaryAction, { backgroundColor: colors.accent }]} accessibilityRole="button" accessibilityLabel={`Make ${member.displayName} new owner`}>
                      <Text style={[styles.actionText, { color: colors.pageWhite, fontSize: 13 * settings.textScale }]}>Make New Owner</Text>
                    </Pressable>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {feedback ? (
        <View pointerEvents="none" testID="group-feedback" style={[styles.feedbackPopup, { backgroundColor: feedback.type === 'success' ? '#2E7D32' : '#C94A4A' }]}>
          <Text style={[styles.feedbackText, { color: colors.pageWhite, fontSize: 15 * settings.textScale }]}>{feedback.message}</Text>
        </View>
      ) : null}
    </AppShell>
  );
}

function MessageBubble({ message, colors, textScale }: { message: ForumMessage; colors: ReturnType<typeof useSettings>['colors']; textScale: number }) {
  return (
    <View style={[styles.messageBubble, { backgroundColor: colors.todoBackground }]}>
      <View style={styles.messageMeta}>
        <Text style={[styles.author, { color: colors.textDark, fontSize: 14 * textScale }]}>{message.authorName}</Text>
        <Text style={[styles.timestamp, { color: colors.mutedText, fontSize: 12 * textScale }]}>{new Date(message.createdAt).toLocaleString()}</Text>
      </View>
      <Text style={[styles.messageBody, { color: colors.textDark, fontSize: 16 * textScale }]}>{message.content}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  forumHeader: { minHeight: 72, paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, gap: 6 },
  backText: { fontWeight: '600' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { flex: 1, fontWeight: '700' },
  infoIcon: { fontSize: 23, fontWeight: '700' },
  messages: { flex: 1 },
  messageContent: { padding: 20, gap: 12, flexGrow: 1 },
  messageBubble: { borderRadius: 10, padding: 14, gap: 8 },
  messageMeta: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  author: { fontWeight: '700' },
  timestamp: { flexShrink: 1 },
  messageBody: { lineHeight: 23 },
  emptyState: { textAlign: 'center', marginTop: 24 },
  composer: { borderTopWidth: 1, padding: 12, gap: 10 },
  messageInput: { minHeight: 72, maxHeight: 160, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, textAlignVertical: 'top' },
  sendButton: { alignSelf: 'flex-end', borderRadius: 8, paddingHorizontal: 18, paddingVertical: 11 },
  sendText: { fontWeight: '700' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  error: { textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.48)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  infoCard: { width: '100%', maxWidth: 520, borderRadius: 16, padding: 22, gap: 10 },
  infoTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  infoTitle: { fontWeight: '700' },
  closeText: { fontSize: 20, fontWeight: '700' },
  infoLabel: { fontWeight: '700', marginTop: 8 },
  infoValue: { lineHeight: 22 },
  member: { paddingVertical: 2 },
  memberList: { maxHeight: 190 },
  memberRow: { paddingVertical: 2 },
  groupActionRow: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  secondaryAction: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  secondaryActionText: { fontWeight: '700' },
  dangerAction: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  primaryAction: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  actionText: { fontWeight: '700', textAlign: 'center' },
  confirmCard: { width: '100%', maxWidth: 460, borderRadius: 16, padding: 22, gap: 14 },
  transferList: { maxHeight: 360 },
  transferRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 8 },
  feedbackPopup: { position: 'absolute', bottom: 24, left: 20, right: 20, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 13, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 5 },
  feedbackText: { fontWeight: '700', textAlign: 'center' },
});
