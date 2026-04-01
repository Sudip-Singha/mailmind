import { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useStore } from "../../store/useStore";
import { api } from "../../services/api";
import { Avatar, CategoryChip, RiskRow, Button, Chip, Card } from "../../components/ui";
import { C, S, R } from "../../services/theme";

const TONES = [
  { key: "professional", label: "Professional", icon: "💼" },
  { key: "friendly",     label: "Friendly",     icon: "😊" },
  { key: "concise",      label: "Concise",      icon: "⚡" },
  { key: "formal",       label: "Formal",       icon: "🎩" },
];

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function EmailDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { generateReply, aiLoading, drafts, starEmail, archiveEmail, credits, loadCredits } = useStore();

  const [email, setEmail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTone, setTone] = useState("professional");

  const draft = drafts[id];
  const isGenerating = aiLoading[id];

  useEffect(() => {
    (async () => {
      try {
        const data = await api.emails.get(id);
        setEmail(data);
      } catch (e) {
        Alert.alert("Error", e.message);
        router.back();
      } finally {
        setLoading(false);
      }
    })();
    loadCredits();
  }, [id]);

  const handleGenerate = async () => {
    if ((credits?.remaining ?? 1) <= 0) {
      Alert.alert(
        "No AI Credits",
        "You've used all your free AI credits this month. Upgrade to Pro for 500/month.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Upgrade", onPress: () => router.push("/(tabs)/settings") },
        ]
      );
      return;
    }
    try {
      await generateReply(id, selectedTone);
    } catch (e) {
      Alert.alert("AI Error", e.message);
    }
  };

  const handleStar = () => starEmail(id);
  const handleArchive = () => {
    archiveEmail(id);
    router.back();
  };

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <ActivityIndicator color={C.accent} style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }

  if (!email) return null;

  return (
    <SafeAreaView style={s.safe}>
      {/* Nav */}
      <View style={s.nav}>
        <TouchableOpacity onPress={() => router.back()} style={s.navBack}>
          <Text style={s.navBackText}>←</Text>
        </TouchableOpacity>
        <View style={s.navActions}>
          <TouchableOpacity style={s.navBtn} onPress={handleStar}>
            <Text style={[s.navBtnIcon, email.is_starred && { color: C.financial }]}>
              {email.is_starred ? "★" : "☆"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.navBtn} onPress={handleArchive}>
            <Text style={s.navBtnIcon}>🗄</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent}>
        {/* Subject */}
        <Text style={s.subject}>{email.subject}</Text>

        {/* Sender row */}
        <View style={s.senderRow}>
          <Avatar name={email.sender_name || email.sender} size={40} />
          <View style={s.senderInfo}>
            <Text style={s.senderName}>{email.sender_name || email.sender}</Text>
            <Text style={s.senderEmail}>{email.sender}</Text>
            <Text style={s.emailDate}>{formatDate(email.received_at)}</Text>
          </View>
        </View>

        {/* AI badges */}
        <View style={s.badges}>
          <CategoryChip category={email.category} />
          <RiskRow isUrgent={email.is_urgent} isFinancial={email.is_financial} isSensitive={email.is_sensitive} />
        </View>

        {/* Body */}
        <View style={s.bodyCard}>
          <Text style={s.bodyText}>{email.body_text || "(No content)"}</Text>
        </View>

        {/* AI Section */}
        <View style={s.aiSection}>
          <Text style={s.aiTitle}>✦ AI Reply</Text>

          {/* Credits */}
          {credits && (
            <View style={s.creditPill}>
              <Text style={s.creditText}>
                {credits.remaining} credits left
                {credits.plan === "free" ? " (free)" : " (pro)"}
              </Text>
            </View>
          )}

          {/* Tone picker */}
          {!draft && (
            <>
              <Text style={s.toneLabel}>Reply tone</Text>
              <View style={s.toneRow}>
                {TONES.map((t) => (
                  <TouchableOpacity
                    key={t.key}
                    style={[s.toneChip, selectedTone === t.key && s.toneChipActive]}
                    onPress={() => setTone(t.key)}
                  >
                    <Text style={s.toneIcon}>{t.icon}</Text>
                    <Text style={[s.toneText, selectedTone === t.key && s.toneTextActive]}>{t.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Button
                label={isGenerating ? "Generating…" : "Generate Reply"}
                icon={isGenerating ? undefined : "✦"}
                onPress={handleGenerate}
                loading={isGenerating}
                style={s.generateBtn}
              />
            </>
          )}

          {/* Draft preview */}
          {draft && (
            <Card style={s.draftCard}>
              <View style={s.draftHeader}>
                <Text style={s.draftLabel}>AI-Generated Reply</Text>
                <Chip label={draft.tone} color={C.accentLight} bg={C.accentDim} />
              </View>
              <Text style={s.shortReply}>{draft.short_reply}</Text>
              <View style={s.draftActions}>
                <Button
                  label="Review & Send"
                  onPress={() => router.push(`/draft/${draft.id}`)}
                  style={{ flex: 1 }}
                />
                <Button
                  label="Regenerate"
                  variant="ghost"
                  onPress={handleGenerate}
                  loading={isGenerating}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  nav: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: S.md, paddingVertical: S.sm,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  navBack: { padding: 6 },
  navBackText: { fontSize: 22, color: C.accent },
  navActions: { flexDirection: "row", gap: S.sm },
  navBtn: { width: 36, height: 36, borderRadius: R.full, backgroundColor: C.surfaceHigh, alignItems: "center", justifyContent: "center" },
  navBtnIcon: { fontSize: 17, color: C.textSecondary },
  scroll: { flex: 1 },
  scrollContent: { padding: S.md, gap: S.md, paddingBottom: 40 },
  subject: { fontSize: 20, fontWeight: "800", color: C.textPrimary, lineHeight: 28 },
  senderRow: { flexDirection: "row", gap: S.sm, alignItems: "flex-start" },
  senderInfo: { flex: 1, gap: 2 },
  senderName: { fontSize: 15, fontWeight: "700", color: C.textPrimary },
  senderEmail: { fontSize: 12, color: C.textSecondary },
  emailDate: { fontSize: 12, color: C.textMuted },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  bodyCard: {
    backgroundColor: C.surface, borderRadius: R.lg, padding: S.md,
    borderWidth: 1, borderColor: C.border,
  },
  bodyText: { fontSize: 14, color: C.textPrimary, lineHeight: 22 },
  aiSection: { gap: S.md },
  aiTitle: { fontSize: 17, fontWeight: "800", color: C.accentLight },
  creditPill: {
    alignSelf: "flex-start", backgroundColor: C.accentDim,
    borderRadius: R.full, paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: C.accentBorder,
  },
  creditText: { fontSize: 12, color: C.accentLight, fontWeight: "600" },
  toneLabel: { fontSize: 12, color: C.textSecondary, fontWeight: "600" },
  toneRow: { flexDirection: "row", gap: S.sm, flexWrap: "wrap" },
  toneChip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: R.full,
    backgroundColor: C.surfaceHigh, borderWidth: 1, borderColor: C.border,
  },
  toneChipActive: { backgroundColor: C.accentDim, borderColor: C.accentBorder },
  toneIcon: { fontSize: 13 },
  toneText: { fontSize: 13, color: C.textSecondary, fontWeight: "600" },
  toneTextActive: { color: C.accentLight },
  generateBtn: { marginTop: 4 },
  draftCard: { gap: S.md, backgroundColor: C.accentDim, borderColor: C.accentBorder },
  draftHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  draftLabel: { fontSize: 13, fontWeight: "700", color: C.accentLight },
  shortReply: { fontSize: 14, color: C.textPrimary, lineHeight: 22, fontStyle: "italic" },
  draftActions: { flexDirection: "row", gap: S.sm },
});
