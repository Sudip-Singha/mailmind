import { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useStore } from "../../store/useStore";
import { api } from "../../services/api";
import { Button, Card, Chip } from "../../components/ui";
import { C, S, R } from "../../services/theme";

export default function DraftDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { approveDraft, discardDraft } = useStore();

  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editedReply, setEditedReply] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.drafts.get(id)
      .then((d) => { setDraft(d); setEditedReply(d.reply); })
      .catch((e) => { Alert.alert("Error", e.message); router.back(); })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSend = async () => {
    Alert.alert(
      "Send Reply",
      `This will send your reply to ${draft.to_address}. Continue?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send",
          onPress: async () => {
            setSending(true);
            try {
              await approveDraft(id, isEditing ? editedReply : null);
              Alert.alert("✓ Sent", "Your reply was sent successfully.", [
                { text: "OK", onPress: () => router.replace("/(tabs)/inbox") },
              ]);
            } catch (e) {
              Alert.alert("Send Failed", e.message);
            } finally {
              setSending(false);
            }
          },
        },
      ]
    );
  };

  const handleDiscard = () => {
    Alert.alert("Discard Draft", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: async () => {
          await discardDraft(id).catch(() => {});
          router.back();
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <ActivityIndicator color={C.accent} style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }

  if (!draft) return null;

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={() => router.back()} style={s.closeBtn}>
            <Text style={s.closeBtnText}>✕</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>Review Reply</Text>
          <Chip label={draft.status.toUpperCase()} color={draft.status === "sent" ? C.success : C.accentLight} bg={draft.status === "sent" ? C.successDim : C.accentDim} size="md" />
        </View>

        <ScrollView style={s.scroll} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          {/* To / Subject */}
          <Card style={s.metaCard}>
            <View style={s.metaRow}>
              <Text style={s.metaKey}>To</Text>
              <Text style={s.metaVal}>{draft.to_address}</Text>
            </View>
            <View style={s.divider} />
            <View style={s.metaRow}>
              <Text style={s.metaKey}>Subject</Text>
              <Text style={s.metaVal}>{draft.subject}</Text>
            </View>
            <View style={s.divider} />
            <View style={s.metaRow}>
              <Text style={s.metaKey}>Tone</Text>
              <Text style={[s.metaVal, { color: C.accentLight }]}>{draft.tone}</Text>
            </View>
          </Card>

          {/* Short reply preview */}
          {draft.short_reply ? (
            <View style={s.shortCard}>
              <Text style={s.shortLabel}>SUMMARY</Text>
              <Text style={s.shortText}>{draft.short_reply}</Text>
            </View>
          ) : null}

          {/* Full reply */}
          <View style={s.replySection}>
            <View style={s.replySectionHeader}>
              <Text style={s.replySectionTitle}>Full Reply</Text>
              {draft.status !== "sent" && (
                <TouchableOpacity
                  style={s.editToggle}
                  onPress={() => setIsEditing(!isEditing)}
                >
                  <Text style={s.editToggleText}>{isEditing ? "✓ Done" : "✎ Edit"}</Text>
                </TouchableOpacity>
              )}
            </View>

            {isEditing ? (
              <TextInput
                style={s.replyInput}
                value={editedReply}
                onChangeText={setEditedReply}
                multiline
                textAlignVertical="top"
                autoFocus
                placeholder="Edit your reply…"
                placeholderTextColor={C.textMuted}
              />
            ) : (
              <Card style={s.replyCard}>
                <Text style={s.replyText}>{isEditing ? editedReply : draft.reply}</Text>
              </Card>
            )}
          </View>

          {/* Actions */}
          {draft.status !== "sent" ? (
            <View style={s.actions}>
              <Button
                label="Send Reply"
                icon="✉"
                onPress={handleSend}
                loading={sending}
              />
              <Button
                label="Discard"
                variant="danger"
                icon="✕"
                onPress={handleDiscard}
                disabled={sending}
              />
            </View>
          ) : (
            <Card style={s.sentCard}>
              <Text style={s.sentText}>✓ This reply was sent successfully</Text>
            </Card>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: S.md,
    paddingVertical: S.sm, borderBottomWidth: 1, borderBottomColor: C.border, gap: S.sm,
  },
  closeBtn: {
    width: 36, height: 36, borderRadius: R.full, backgroundColor: C.surfaceHigh,
    alignItems: "center", justifyContent: "center",
  },
  closeBtnText: { fontSize: 15, color: C.textSecondary },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: "700", color: C.textPrimary },
  scroll: { flex: 1 },
  content: { padding: S.md, gap: S.md, paddingBottom: 40 },
  metaCard: { gap: 0, padding: 0, overflow: "hidden" },
  metaRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: S.md, paddingVertical: 11, gap: S.md },
  metaKey: { fontSize: 12, fontWeight: "700", color: C.textMuted, width: 60, textTransform: "uppercase", letterSpacing: 0.5 },
  metaVal: { flex: 1, fontSize: 14, color: C.textPrimary },
  divider: { height: 1, backgroundColor: C.border },
  shortCard: { backgroundColor: C.accentDim, borderRadius: R.lg, padding: S.md, borderWidth: 1, borderColor: C.accentBorder, gap: 6 },
  shortLabel: { fontSize: 10, fontWeight: "700", color: C.textMuted, letterSpacing: 1.5 },
  shortText: { fontSize: 14, color: C.accentLight, lineHeight: 21, fontStyle: "italic" },
  replySection: { gap: S.sm },
  replySectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  replySectionTitle: { fontSize: 13, fontWeight: "700", color: C.textSecondary, textTransform: "uppercase", letterSpacing: 0.8 },
  editToggle: { backgroundColor: C.surfaceHigh, borderRadius: R.sm, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: C.accentBorder },
  editToggleText: { fontSize: 13, fontWeight: "700", color: C.accent },
  replyInput: {
    backgroundColor: C.surfaceHigh, borderRadius: R.md, padding: S.md,
    color: C.textPrimary, fontSize: 14, lineHeight: 22,
    minHeight: 200, borderWidth: 1, borderColor: C.accent,
  },
  replyCard: { backgroundColor: C.surface },
  replyText: { fontSize: 14, color: C.textPrimary, lineHeight: 22 },
  actions: { gap: S.sm },
  sentCard: { backgroundColor: C.successDim, borderColor: C.success + "44", alignItems: "center" },
  sentText: { fontSize: 15, color: C.success, fontWeight: "700" },
});
