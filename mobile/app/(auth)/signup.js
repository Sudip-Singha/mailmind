import { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useStore } from "../../store/useStore";
import { Button, Input } from "../../components/ui";
import { C, S, R } from "../../services/theme";

export default function SignUp() {
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [loading, setLoading]   = useState(false);
  const { signUp } = useStore();
  const router = useRouter();

  const handleSignUp = async () => {
    if (!name || !email || !password) { Alert.alert("Fill in all fields"); return; }
    if (password !== confirm) { Alert.alert("Passwords don't match"); return; }
    if (password.length < 6) { Alert.alert("Password must be at least 6 characters"); return; }
    setLoading(true);
    try {
      await signUp(email.trim(), password, name.trim());
      router.replace("/onboarding");
    } catch (e) {
      Alert.alert("Sign Up Failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={s.header}>
            <TouchableOpacity onPress={() => router.back()} style={s.back}>
              <Text style={s.backText}>←</Text>
            </TouchableOpacity>
            <Text style={s.title}>Create Account</Text>
            <Text style={s.subtitle}>Start your free plan — 20 AI replies/month</Text>
          </View>

          <View style={s.form}>
            <Input label="Full Name" value={name} onChangeText={setName} placeholder="Jane Smith" />
            <Input
              label="Email" value={email} onChangeText={setEmail}
              placeholder="you@example.com" keyboardType="email-address"
              autoCapitalize="none" autoCorrect={false}
            />
            <Input label="Password" value={password} onChangeText={setPassword}
              placeholder="Min 6 characters" secureTextEntry />
            <Input label="Confirm Password" value={confirm} onChangeText={setConfirm}
              placeholder="••••••••" secureTextEntry />
            <Button label="Create Account" onPress={handleSignUp} loading={loading} style={{ marginTop: 8 }} />
          </View>

          <Text style={s.terms}>
            By signing up you agree to our Terms of Service and Privacy Policy.
          </Text>

          {/* Free vs Pro */}
          <View style={s.planRow}>
            <View style={[s.planCard, s.planFree]}>
              <Text style={s.planTitle}>Free</Text>
              <Text style={s.planPrice}>$0/mo</Text>
              <Text style={s.planFeature}>20 AI replies/month</Text>
              <Text style={s.planFeature}>IMAP/SMTP accounts</Text>
              <Text style={s.planFeature}>Smart categorization</Text>
            </View>
            <View style={[s.planCard, s.planPro]}>
              <View style={s.planBadge}><Text style={s.planBadgeText}>PRO</Text></View>
              <Text style={s.planTitle}>Pro</Text>
              <Text style={[s.planPrice, { color: C.accentLight }]}>$4.99/mo</Text>
              <Text style={s.planFeature}>500 AI replies/month</Text>
              <Text style={s.planFeature}>Priority support</Text>
              <Text style={s.planFeature}>All features</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flexGrow: 1, padding: S.lg, gap: S.lg },
  header: { gap: 6, marginBottom: S.sm },
  back: { marginBottom: S.sm },
  backText: { fontSize: 22, color: C.accent },
  title: { fontSize: 28, fontWeight: "800", color: C.textPrimary },
  subtitle: { fontSize: 14, color: C.textSecondary },
  form: { gap: S.md },
  terms: { fontSize: 12, color: C.textMuted, textAlign: "center", lineHeight: 18 },
  planRow: { flexDirection: "row", gap: S.md },
  planCard: {
    flex: 1, borderRadius: R.lg, padding: S.md, gap: 6,
    borderWidth: 1, borderColor: C.border, backgroundColor: C.surface,
  },
  planPro: { borderColor: C.accentBorder, backgroundColor: C.accentDim, position: "relative" },
  planBadge: {
    position: "absolute", top: -10, right: 10,
    backgroundColor: C.accent, borderRadius: R.full,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  planBadgeText: { fontSize: 9, fontWeight: "800", color: "#fff", letterSpacing: 1 },
  planTitle: { fontSize: 15, fontWeight: "700", color: C.textPrimary },
  planPrice: { fontSize: 20, fontWeight: "800", color: C.textPrimary },
  planFeature: { fontSize: 12, color: C.textSecondary },
});
