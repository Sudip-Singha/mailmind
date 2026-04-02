import { Tabs } from "expo-router";
import { View, Text, StyleSheet } from "react-native";
import { useStore } from "../../store/useStore";
import { C } from "../../services/theme";

function TabIcon({ emoji, label, focused, badge }) {
  return (
    <View style={s.tabItem}>
      <View style={[s.iconWrap, focused && s.iconWrapActive]}>
        <Text style={[s.emoji, focused && s.emojiFocused]}>{emoji}</Text>
        {badge > 0 && (
          <View style={s.badge}>
            <Text style={s.badgeText}>{badge > 99 ? "99+" : badge}</Text>
          </View>
        )}
      </View>
      <Text style={[s.label, focused && s.labelFocused]}>{label}</Text>
    </View>
  );
}

export default function TabsLayout() {
  const { emailStats } = useStore();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: s.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="inbox"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="📬" label="Inbox" focused={focused} badge={emailStats.unread} />
          ),
        }}
      />
      <Tabs.Screen
        name="drafts"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="✏️" label="Drafts" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="⚙️" label="Settings" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const s = StyleSheet.create({
  tabBar: {
    backgroundColor: C.surface,
    borderTopColor: C.border,
    borderTopWidth: 1,
    height: 72,
    paddingBottom: 8,
  },
  tabItem: { alignItems: "center", gap: 2, paddingTop: 6 },
  iconWrap: { position: "relative", width: 42, height: 32, alignItems: "center", justifyContent: "center", borderRadius: 12 },
  iconWrapActive: { backgroundColor: C.accentDim },
  emoji: { fontSize: 20, opacity: 0.6 },
  emojiFocused: { opacity: 1 },
  label: { fontSize: 10, color: C.textMuted, fontWeight: "600" },
  labelFocused: { color: C.accentLight },
  badge: {
    position: "absolute", top: -4, right: -6,
    backgroundColor: C.urgent, borderRadius: 10,
    minWidth: 16, height: 16, alignItems: "center", justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: { fontSize: 9, color: "#fff", fontWeight: "800" },
});
