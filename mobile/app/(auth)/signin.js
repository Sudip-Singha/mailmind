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

export default function SignIn() {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const { signIn } = useStore();
  const router = useRouter();

  const handleSignIn = async () => {
    if (!email || !password) { Alert.alert("Fill in all fields"); return; }
    setLoading(true);
    try {
      const user = await signIn(email.trim(), password);
      if (!user.onboarded) router.replace("/onboarding");
      else router.replace("/(tabs)/inbox");
    } catch (e) {
      Alert.alert("Sign In Failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          {/* Logo */}
          <View style={s.logoWrap}>
            <View style={s.logoIcon}><Text style={s.logoEmoji}>✦</Text></View>
            <Text style={s.logoName}>MailMind</Text>
            <Text style={s.logoTagline}>Your AI-powered inbox</Text>
          </View>

          {/* Form */}
          <View style={s.form}>
            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Input
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              secureTextEntry
            />
            <Button label="Sign In" onPress={handleSignIn} loading={loading} style={{ marginTop: 8 }} />
          </View>

          {/* Footer */}
          <View style={s.footer}>
            <Text style={s.footerText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => router.push("/(auth)/signup")}>
              <Text style={s.footerLink}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flexGrow: 1, justifyContent: "center", padding: S.lg },
  logoWrap: { alignItems: "center", marginBottom: S.xxl },
  logoIcon: {
    width: 72, height: 72, borderRadius: R.xxl,
    backgroundColor: C.accentDim, borderWidth: 1, borderColor: C.accentBorder,
    alignItems: "center", justifyContent: "center", marginBottom: S.md,
  },
  logoEmoji: { fontSize: 30, color: C.accentLight },
  logoName: { fontSize: 32, fontWeight: "800", color: C.textPrimary, letterSpacing: -0.5 },
  logoTagline: { fontSize: 15, color: C.textSecondary, marginTop: 6 },
  form: { gap: S.md },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: S.xl },
  footerText: { color: C.textSecondary, fontSize: 14 },
  footerLink: { color: C.accentLight, fontSize: 14, fontWeight: "700" },
});
