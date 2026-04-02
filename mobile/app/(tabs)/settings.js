import { useEffect, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { useStore } from "../../store/useStore";
import { api } from "../../services/api";
import { Avatar, Button, Card, CreditBar, Divider } from "../../components/ui";
import { C, S, R } from "../../services/theme";

function SettingRow({ label, subtitle, onPress, value, isSwitch, danger }) {
  return (
    <TouchableOpacity style={s.settingRow} onPress={onPress} activeOpacity={isSwitch ? 1 : 0.75}>
      <View style={s.settingInfo}>
        <Text style={[s.settingLabel, danger && { color: C.urgent }]}>{label}</Text>
        {subtitle ? <Text style={s.settingSubtitle}>{subtitle}</Text> : null}
      </View>
      {isSwitch
        ? <Switch value={value} onValueChange={onPress} trackColor={{ true: C.accent }} thumbColor="#fff" />
        : <Text style={[s.settingArrow, danger && { color: C.urgent }]}>→</Text>}
    </TouchableOpacity>
  );
}

function AccountCard({ account, onSync, onRemove, syncing }) {
  return (
    <Card style={s.accountCard}>
      <View style={s.accountTop}>
        <Avatar name={account.display_name || account.email_address} size={36} />
        <View style={s.accountInfo}>
          <Text style={s.accountName}>{account.display_name || account.email_address}</Text>
          <Text style={s.accountHost}>{account.imap_host}</Text>
          {account.last_synced_at && (
            <Text style={s.accountSynced}>
              Last synced: {new Date(account.last_synced_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
            </Text>
          )}
        </View>
      </View>
      <Divider style={{ marginVertical: S.sm }} />
      <View style={s.accountActions}>
        <TouchableOpacity style={s.accountBtn} onPress={() => onSync(account.id)} disabled={syncing}>
          {syncing ? <ActivityIndicator size="small" color={C.accent} /> : <Text style={s.accountBtnText}>↻ Sync Now</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={[s.accountBtn, s.accountBtnDanger]} onPress={() => onRemove(account.id)}>
          <Text style={[s.accountBtnText, { color: C.urgent }]}>Remove</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );
}

export default function Settings() {
  const { user, signOut, accounts, loadAccounts, syncAccount, removeAccount, upgradeToProLocal, refreshProfile } = useStore();
  const [credits, setCredits] = useState(null);
  const [syncing, setSyncing] = useState({});
  const router = useRouter();

  useFocusEffect(useCallback(() => {
    loadAccounts();
    refreshProfile();
    api.ai.credits().then(setCredits).catch(() => {});
  }, []));

  const handleSync = async (id) => {
    setSyncing((p) => ({ ...p, [id]: true }));
    try {
      const res = await syncAccount(id);
      Alert.alert("Sync Complete", `${res.new_emails} new email(s) fetched`);
    } catch (e) {
      Alert.alert("Sync Failed", e.message);
    } finally {
      setSyncing((p) => ({ ...p, [id]: false }));
    }
  };

  const handleRemove = (id) => {
    Alert.alert("Remove Account", "Stop syncing this account?", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removeAccount(id) },
    ]);
  };

  const handleUpgrade = () => {
    Alert.alert(
      "Upgrade to Pro",
      "Get 500 AI replies/month for $4.99/month.\n\n(In production, this connects to Stripe/RevenueCat)",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Upgrade",
          onPress: async () => {
            try {
              await upgradeToProLocal();
              Alert.alert("🎉 Welcome to Pro!", "You now have 500 AI credits/month.");
            } catch (e) {
              Alert.alert("Error", e.message);
            }
          },
        },
      ]
    );
  };

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: async () => { await signOut(); router.replace("/(auth)/signin"); } },
    ]);
  };

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        {/* Profile */}
        <View style={s.profile}>
          <Avatar name={user?.full_name || user?.email || "?"} size={60} />
          <View style={s.profileInfo}>
            <Text style={s.profileName}>{user?.full_name || "User"}</Text>
            <Text style={s.profileEmail}>{user?.email || ""}</Text>
            <View style={s.planRow}>
              <Text style={[s.planBadge, user?.plan === "pro" ? s.planPro : s.planFree]}>
                {user?.plan === "pro" ? "⭐ PRO" : "FREE"}
              </Text>
            </View>
          </View>
        </View>

        {/* Credit bar */}
        {credits && (
          <Card>
            <CreditBar used={credits.used} max={credits.max} plan={credits.plan} />
            {credits.plan !== "pro" && (
              <Button label="Upgrade to Pro — $4.99/mo" onPress={handleUpgrade} style={{ marginTop: S.md }} />
            )}
          </Card>
        )}

        {/* Accounts */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Connected Accounts</Text>
          {accounts.map((acc) => (
            <AccountCard
              key={acc.id}
              account={acc}
              onSync={handleSync}
              onRemove={handleRemove}
              syncing={!!syncing[acc.id]}
            />
          ))}
          <Button
            label="+ Add Email Account"
            variant="ghost"
            onPress={() => router.push("/onboarding")}
          />
        </View>

        {/* App settings */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Account</Text>
          <Card style={{ gap: 0, padding: 0, overflow: "hidden" }}>
            <SettingRow
              label="Sign Out"
              danger
              onPress={handleSignOut}
            />
          </Card>
        </View>

        {/* App info */}
        <View style={s.appInfo}>
          <Text style={s.appInfoText}>MailMind v1.0.0</Text>
          <Text style={s.appInfoText}>AI-powered email assistant</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { padding: S.md, gap: S.lg, paddingBottom: 40 },
  profile: { flexDirection: "row", gap: S.md, alignItems: "center" },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { fontSize: 20, fontWeight: "800", color: C.textPrimary },
  profileEmail: { fontSize: 13, color: C.textSecondary },
  planRow: { flexDirection: "row" },
  planBadge: { fontSize: 11, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 3, borderRadius: R.full, overflow: "hidden", letterSpacing: 1 },
  planFree: { backgroundColor: C.surfaceHigh, color: C.textSecondary },
  planPro: { backgroundColor: C.accentDim, color: C.accentLight },
  section: { gap: S.sm },
  sectionTitle: { fontSize: 12, fontWeight: "700", color: C.textMuted, letterSpacing: 1.2, textTransform: "uppercase", marginLeft: 4 },
  accountCard: { gap: 0 },
  accountTop: { flexDirection: "row", gap: S.sm, alignItems: "flex-start" },
  accountInfo: { flex: 1, gap: 2 },
  accountName: { fontSize: 15, fontWeight: "700", color: C.textPrimary },
  accountHost: { fontSize: 12, color: C.textSecondary },
  accountSynced: { fontSize: 11, color: C.textMuted },
  accountActions: { flexDirection: "row", gap: S.sm },
  accountBtn: { flex: 1, backgroundColor: C.surfaceHigh, borderRadius: R.sm, paddingVertical: 8, alignItems: "center", borderWidth: 1, borderColor: C.border },
  accountBtnDanger: { borderColor: C.urgent + "44" },
  accountBtnText: { fontSize: 13, fontWeight: "600", color: C.accent },
  settingRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: S.md, paddingVertical: 14, gap: S.md },
  settingInfo: { flex: 1 },
  settingLabel: { fontSize: 15, color: C.textPrimary, fontWeight: "500" },
  settingSubtitle: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  settingArrow: { fontSize: 18, color: C.textMuted },
  appInfo: { alignItems: "center", gap: 4, paddingTop: S.sm },
  appInfoText: { fontSize: 12, color: C.textMuted },
});
