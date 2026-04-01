import { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  TextInput, RefreshControl, ActivityIndicator, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useStore } from "../../store/useStore";
import { Avatar, CategoryChip, RiskRow, Empty } from "../../components/ui";
import { C, S, R } from "../../services/theme";

const FILTERS = [
  { key: "all",      label: "All" },
  { key: "unread",   label: "Unread" },
  { key: "urgent",   label: "🚨 Urgent" },
  { key: "starred",  label: "⭐ Starred" },
  { key: "Sales",    label: "Sales" },
  { key: "Support",  label: "Support" },
  { key: "Finance",  label: "Finance" },
  { key: "Personal", label: "Personal" },
];

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const now = new Date();
  const diff = now - d;
  if (diff < 86400000) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (diff < 604800000) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function EmailRow({ email, onPress, onSync }) {
  return (
    <TouchableOpacity style={[s.row, !email.is_read && s.rowUnread]} onPress={onPress} activeOpacity={0.78}>
      <Avatar name={email.sender_name || email.sender} size={42} />
      <View style={s.rowBody}>
        <View style={s.rowTop}>
          <Text style={[s.rowSender, !email.is_read && s.rowSenderBold]} numberOfLines={1}>
            {email.sender_name || email.sender}
          </Text>
          <Text style={s.rowDate}>{formatDate(email.received_at)}</Text>
        </View>
        <Text style={[s.rowSubject, !email.is_read && s.rowSubjectBold]} numberOfLines={1}>
          {email.subject}
        </Text>
        <Text style={s.rowSnippet} numberOfLines={1}>{email.snippet}</Text>
        <View style={s.rowChips}>
          {email.category && <CategoryChip category={email.category} />}
          <RiskRow isUrgent={email.is_urgent} isFinancial={email.is_financial} isSensitive={email.is_sensitive} />
        </View>
      </View>
      {!email.is_read && <View style={s.unreadDot} />}
    </TouchableOpacity>
  );
}

export default function Inbox() {
  const {
    emails, emailsLoading, emailStats,
    activeFilter, setFilter,
    searchQuery, setSearch,
    accounts, loadEmails, loadAccounts, syncAccount,
    selectedAccountId, setSelectedAccount,
  } = useStore();
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => {
    loadAccounts();
    loadEmails();
  }, []);

  const handleRefresh = useCallback(async () => {
    setSyncing(true);
    try {
      for (const acc of accounts) {
        await syncAccount(acc.id).catch(() => {});
      }
    } finally {
      setSyncing(false);
    }
  }, [accounts]);

  const handleFilter = (key) => {
    setFilter(key);
    loadEmails();
  };

  const handleSearch = (q) => {
    setSearch(q);
    if (q.length === 0 || q.length >= 2) loadEmails();
  };

  return (
    <SafeAreaView style={s.safe}>
      {/* Header */}
      <View style={s.header}>
        <View style={s.headerTop}>
          <View>
            <Text style={s.headerTitle}>Inbox</Text>
            <Text style={s.headerSub}>
              {emailStats.unread > 0 ? `${emailStats.unread} unread` : "All caught up ✓"}
            </Text>
          </View>
          <View style={s.headerActions}>
            <TouchableOpacity style={s.iconBtn} onPress={() => setShowSearch(!showSearch)}>
              <Text style={s.iconBtnText}>🔍</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.iconBtn} onPress={handleRefresh} disabled={syncing}>
              {syncing
                ? <ActivityIndicator color={C.accent} size="small" />
                : <Text style={s.iconBtnText}>↻</Text>}
            </TouchableOpacity>
          </View>
        </View>

        {/* Search bar */}
        {showSearch && (
          <TextInput
            style={s.searchBar}
            value={searchQuery}
            onChangeText={handleSearch}
            placeholder="Search by subject…"
            placeholderTextColor={C.textMuted}
            autoFocus
          />
        )}

        {/* Account tabs if multiple */}
        {accounts.length > 1 && (
          <FlatList
            horizontal showsHorizontalScrollIndicator={false}
            data={[{ id: null, email_address: "All" }, ...accounts]}
            keyExtractor={(a) => a.id || "all"}
            contentContainerStyle={s.accountTabs}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[s.accountTab, selectedAccountId === item.id && s.accountTabActive]}
                onPress={() => { setSelectedAccount(item.id); loadEmails(); }}
              >
                <Text style={[s.accountTabText, selectedAccountId === item.id && s.accountTabTextActive]}>
                  {item.email_address === "All" ? "All" : item.display_name || item.email_address}
                </Text>
              </TouchableOpacity>
            )}
          />
        )}

        {/* Filter chips */}
        <FlatList
          horizontal showsHorizontalScrollIndicator={false}
          data={FILTERS}
          keyExtractor={(f) => f.key}
          contentContainerStyle={s.filters}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[s.filterChip, activeFilter === item.key && s.filterChipActive]}
              onPress={() => handleFilter(item.key)}
            >
              <Text style={[s.filterText, activeFilter === item.key && s.filterTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Email list */}
      <FlatList
        data={emails}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => (
          <EmailRow
            email={item}
            onPress={() => router.push(`/email/${item.id}`)}
          />
        )}
        refreshControl={
          <RefreshControl refreshing={emailsLoading && emails.length === 0} onRefresh={handleRefresh} tintColor={C.accent} />
        }
        ListEmptyComponent={
          emailsLoading
            ? <ActivityIndicator color={C.accent} style={{ marginTop: 60 }} />
            : <Empty icon="📭" title="No emails" subtitle="Pull down to sync your inbox" />
        }
        ItemSeparatorComponent={() => <View style={s.sep} />}
        contentContainerStyle={[s.list, emails.length === 0 && { flex: 1 }]}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { borderBottomWidth: 1, borderBottomColor: C.border, paddingBottom: S.sm },
  headerTop: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: S.md, paddingTop: S.md, paddingBottom: S.sm,
  },
  headerTitle: { fontSize: 26, fontWeight: "800", color: C.textPrimary },
  headerSub: { fontSize: 13, color: C.textSecondary, marginTop: 2 },
  headerActions: { flexDirection: "row", gap: S.sm },
  iconBtn: {
    width: 38, height: 38, borderRadius: R.full,
    backgroundColor: C.surfaceHigh, alignItems: "center", justifyContent: "center",
  },
  iconBtnText: { fontSize: 17 },
  searchBar: {
    marginHorizontal: S.md, marginBottom: S.sm,
    backgroundColor: C.surfaceHigh, borderRadius: R.md, paddingHorizontal: S.md,
    paddingVertical: 10, color: C.textPrimary, fontSize: 15, borderWidth: 1, borderColor: C.border,
  },
  accountTabs: { paddingHorizontal: S.md, gap: S.sm, marginBottom: S.sm },
  accountTab: {
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: R.full,
    backgroundColor: C.surfaceHigh, borderWidth: 1, borderColor: C.border,
  },
  accountTabActive: { backgroundColor: C.accentDim, borderColor: C.accentBorder },
  accountTabText: { fontSize: 12, color: C.textSecondary, fontWeight: "600" },
  accountTabTextActive: { color: C.accentLight },
  filters: { paddingHorizontal: S.md, gap: S.sm, paddingBottom: S.sm },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: R.full,
    backgroundColor: C.surfaceHigh, borderWidth: 1, borderColor: C.border,
  },
  filterChipActive: { backgroundColor: C.accentDim, borderColor: C.accentBorder },
  filterText: { fontSize: 13, color: C.textSecondary, fontWeight: "600" },
  filterTextActive: { color: C.accentLight },
  list: { paddingVertical: S.sm },
  sep: { height: 1, backgroundColor: C.border, marginLeft: 70 },
  row: {
    flexDirection: "row", gap: S.md, paddingHorizontal: S.md,
    paddingVertical: S.md, backgroundColor: C.bg, alignItems: "flex-start",
  },
  rowUnread: { backgroundColor: C.surface + "88" },
  rowBody: { flex: 1, gap: 3 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowSender: { fontSize: 14, color: C.textSecondary, flex: 1 },
  rowSenderBold: { color: C.textPrimary, fontWeight: "700" },
  rowDate: { fontSize: 11, color: C.textMuted },
  rowSubject: { fontSize: 15, color: C.textSecondary },
  rowSubjectBold: { color: C.textPrimary, fontWeight: "700" },
  rowSnippet: { fontSize: 13, color: C.textMuted },
  rowChips: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 2 },
  unreadDot: {
    width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent,
    marginTop: 6, alignSelf: "flex-start",
  },
});
