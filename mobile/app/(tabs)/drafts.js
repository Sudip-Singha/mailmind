import { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { api } from "../../services/api";
import { Card, Chip, Empty, Avatar } from "../../components/ui";
import { C, S, R } from "../../services/theme";

const STATUS_FILTERS = ["pending", "sent", "discarded"];

function DraftRow({ draft, onPress }) {
  const statusColor = { pending: C.accent, sent: C.success, discarded: C.textMuted }[draft.status] || C.textMuted;
  const statusBg    = { pending: C.accentDim, sent: C.successDim, discarded: C.surfaceHigh }[draft.status];

  return (
    <TouchableOpacity style={s.row} onPress={onPress} activeOpacity={0.8}>
      <Avatar name={draft.to_address} size={40} />
      <View style={s.rowBody}>
        <View style={s.rowTop}>
          <Text style={s.rowTo} numberOfLines={1}>{draft.to_address}</Text>
          <Chip label={draft.status} color={statusColor} bg={statusBg} />
        </View>
        <Text style={s.rowSubject} numberOfLines={1}>{draft.subject}</Text>
        <Text style={s.rowPreview} numberOfLines={2}>{draft.short_reply || draft.reply}</Text>
        <View style={s.rowMeta}>
          <Chip label={draft.tone} color={C.accentLight} bg={C.accentDim} />
          <Text style={s.rowDate}>{draft.created_at ? new Date(draft.created_at).toLocaleDateString() : ""}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function Drafts() {
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("pending");
  const router = useRouter();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.drafts.list(filter);
      setDrafts(data);
    } catch (_) {}
    finally { setLoading(false); }
  }, [filter]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Text style={s.title}>Drafts</Text>
        <View style={s.filterRow}>
          {STATUS_FILTERS.map((f) => (
            <TouchableOpacity
              key={f} onPress={() => setFilter(f)}
              style={[s.filterBtn, filter === f && s.filterBtnActive]}
            >
              <Text style={[s.filterText, filter === f && s.filterTextActive]}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={C.accent} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={drafts}
          keyExtractor={(d) => d.id}
          renderItem={({ item }) => (
            <DraftRow draft={item} onPress={() => router.push(`/draft/${item.id}`)} />
          )}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={C.accent} />}
          ListEmptyComponent={
            <Empty icon={filter === "sent" ? "✉️" : "✏️"} title={`No ${filter} drafts`} subtitle={filter === "pending" ? "Generate a reply from any email" : undefined} />
          }
          ItemSeparatorComponent={() => <View style={s.sep} />}
          contentContainerStyle={[s.list, drafts.length === 0 && { flex: 1 }]}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: S.md, paddingTop: S.md, paddingBottom: S.sm, borderBottomWidth: 1, borderBottomColor: C.border, gap: S.sm },
  title: { fontSize: 26, fontWeight: "800", color: C.textPrimary },
  filterRow: { flexDirection: "row", gap: S.sm },
  filterBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: R.full, backgroundColor: C.surfaceHigh, borderWidth: 1, borderColor: C.border },
  filterBtnActive: { backgroundColor: C.accentDim, borderColor: C.accentBorder },
  filterText: { fontSize: 13, color: C.textSecondary, fontWeight: "600" },
  filterTextActive: { color: C.accentLight },
  list: { padding: S.md },
  sep: { height: 1, backgroundColor: C.border, marginLeft: 58 },
  row: { flexDirection: "row", gap: S.md, paddingVertical: S.md, alignItems: "flex-start" },
  rowBody: { flex: 1, gap: 4 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowTo: { fontSize: 14, fontWeight: "700", color: C.textPrimary, flex: 1, marginRight: 8 },
  rowSubject: { fontSize: 14, color: C.textSecondary },
  rowPreview: { fontSize: 13, color: C.textMuted, lineHeight: 18 },
  rowMeta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowDate: { fontSize: 11, color: C.textMuted },
});
