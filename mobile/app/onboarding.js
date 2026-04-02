import { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Alert,
  KeyboardAvoidingView, Platform, TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useStore } from "../store/useStore";
import { Button, Input, Card } from "../components/ui";
import { C, S, R } from "../services/theme";

const PRESETS = [
  { label: "Gmail",        imap: "imap.gmail.com",    smtp: "smtp.gmail.com",    iport: 993, sport: 587, note: "Use App Password (not your Google password)" },
  { label: "Outlook",      imap: "outlook.office365.com", smtp: "smtp.office365.com", iport: 993, sport: 587, note: "Use your Microsoft account password" },
  { label: "Yahoo",        imap: "imap.mail.yahoo.com", smtp: "smtp.mail.yahoo.com", iport: 993, sport: 465, note: "Use App Password from Yahoo Security settings" },
  { label: "Custom / Other", imap: "", smtp: "", iport: 993, sport: 587, note: "Enter your provider's IMAP & SMTP settings" },
];

export default function Onboarding() {
  const [step, setStep]           = useState(0); // 0=pick provider, 1=enter creds
  const [preset, setPreset]       = useState(null);
  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [displayName, setDisplay] = useState("");
  const [imapHost, setImapHost]   = useState("");
  const [smtpHost, setSmtpHost]   = useState("");
  const [imapPort, setImapPort]   = useState("993");
  const [smtpPort, setSmtpPort]   = useState("587");
  const [loading, setLoading]     = useState(false);
  const { connectAccount } = useStore();
  const router = useRouter();

  const pickPreset = (p) => {
    setPreset(p);
    setImapHost(p.imap);
    setSmtpHost(p.smtp);
    setImapPort(String(p.iport));
    setSmtpPort(String(p.sport));
    setStep(1);
  };

  const handleConnect = async () => {
    if (!email || !password || !imapHost || !smtpHost) {
      Alert.alert("Fill in all required fields");
      return;
    }
    setLoading(true);
    try {
      await connectAccount({
        email_address: email.trim(),
        display_name: displayName || email.trim(),
        imap_host: imapHost.trim(),
        imap_port: parseInt(imapPort),
        smtp_host: smtpHost.trim(),
        smtp_port: parseInt(smtpPort),
        password,
      });
      router.replace("/(tabs)/inbox");
    } catch (e) {
      Alert.alert("Connection Failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  if (step === 0) {
    return (
      <SafeAreaView style={s.safe}>
        <ScrollView contentContainerStyle={s.scroll}>
          <View style={s.head}>
            <Text style={s.title}>Connect your email</Text>
            <Text style={s.sub}>Choose your email provider to get started</Text>
          </View>
          <View style={s.presets}>
            {PRESETS.map((p) => (
              <TouchableOpacity key={p.label} style={s.presetCard} onPress={() => pickPreset(p)} activeOpacity={0.8}>
                <Text style={s.presetLabel}>{p.label}</Text>
                <Text style={s.presetNote}>{p.note}</Text>
                <Text style={s.presetArrow}>→</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => setStep(0)} style={{ marginBottom: S.md }}>
            <Text style={{ color: C.accent, fontSize: 16 }}>← Back</Text>
          </TouchableOpacity>
          <Text style={s.title}>Set up {preset?.label}</Text>
          {preset?.note ? (
            <View style={s.noteBox}>
              <Text style={s.noteText}>ℹ️  {preset.note}</Text>
            </View>
          ) : null}

          <View style={s.form}>
            <Input label="Email Address" value={email} onChangeText={setEmail}
              placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
            <Input label="Password / App Password" value={password} onChangeText={setPassword}
              placeholder="••••••••" secureTextEntry />
            <Input label="Display Name (optional)" value={displayName} onChangeText={setDisplay}
              placeholder="My Gmail" />

            {preset?.label === "Custom / Other" && (
              <>
                <Input label="IMAP Host" value={imapHost} onChangeText={setImapHost} placeholder="imap.yourmail.com" autoCapitalize="none" />
                <Input label="SMTP Host" value={smtpHost} onChangeText={setSmtpHost} placeholder="smtp.yourmail.com" autoCapitalize="none" />
                <View style={{ flexDirection: "row", gap: S.md }}>
                  <Input label="IMAP Port" value={imapPort} onChangeText={setImapPort} keyboardType="numeric" style={{ flex: 1 }} />
                  <Input label="SMTP Port" value={smtpPort} onChangeText={setSmtpPort} keyboardType="numeric" style={{ flex: 1 }} />
                </View>
              </>
            )}

            <Button label="Connect Account" onPress={handleConnect} loading={loading} icon="✓" style={{ marginTop: 8 }} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flexGrow: 1, padding: S.lg, gap: S.lg },
  head: { gap: 6, marginBottom: S.sm },
  title: { fontSize: 26, fontWeight: "800", color: C.textPrimary },
  sub: { fontSize: 14, color: C.textSecondary },
  presets: { gap: S.md },
  presetCard: {
    backgroundColor: C.surface, borderRadius: R.lg, padding: S.md,
    borderWidth: 1, borderColor: C.border,
    flexDirection: "row", alignItems: "center", gap: S.sm,
  },
  presetLabel: { fontSize: 16, fontWeight: "700", color: C.textPrimary, flex: 1 },
  presetNote: { fontSize: 11, color: C.textSecondary, flex: 2 },
  presetArrow: { fontSize: 18, color: C.accent },
  noteBox: { backgroundColor: C.accentDim, borderRadius: R.md, padding: S.md, borderWidth: 1, borderColor: C.accentBorder },
  noteText: { fontSize: 13, color: C.accentLight, lineHeight: 20 },
  form: { gap: S.md },
});
