import { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useStore } from "../store/useStore";
import { TokenStore, api } from "../services/api";
import { C } from "../services/theme";

function AuthGate({ children }) {
  const [loading, setLoading] = useState(true);
  const { isAuthenticated, setUser } = useStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    (async () => {
      try {
        const token = await TokenStore.get();
        if (token) {
          // Token exists — restore session from profile
          const profile = await api.profile.get();
          setUser(profile);
        }
        // No token = not authenticated, leave user as null
      } catch (_) {
        // Token invalid or expired — clear and force re-login
        await TokenStore.clear();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === "(auth)";
    const inOnboarding = segments[0] === "onboarding";

    if (!isAuthenticated && !inAuth) {
      router.replace("/(auth)/signin");
    }
    if (isAuthenticated && inAuth) {
      router.replace("/(tabs)/inbox");
    }
  }, [isAuthenticated, loading, segments]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={C.accent} size="large" />
      </View>
    );
  }

  return children;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <AuthGate>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="email/[id]" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="draft/[id]" options={{ animation: "slide_from_bottom", presentation: "modal" }} />
          <Stack.Screen name="onboarding" options={{ animation: "fade" }} />
        </Stack>
      </AuthGate>
    </GestureHandlerRootView>
  );
}