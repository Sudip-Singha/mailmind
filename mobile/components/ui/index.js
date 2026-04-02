import React, { useState } from "react";
import {
  View, Text, TouchableOpacity, ActivityIndicator,
  TextInput, StyleSheet, Animated,
} from "react-native";
import { C, R, S } from "../../services/theme";

// ── Button ────────────────────────────────────────────────────────
export function Button({ label, onPress, variant = "primary", loading, disabled, icon, style }) {
  const bg   = variant === "primary" ? C.accent : variant === "danger" ? C.urgent : "transparent";
  const tc   = variant === "ghost" ? C.textSecondary : "#fff";
  const bord = variant === "ghost" ? { borderWidth: 1, borderColor: C.border } : {};
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={[s.btn, { backgroundColor: bg }, bord, (disabled || loading) && s.btnDim, style]}
      activeOpacity={0.78}
    >
      {loading ? (
        <ActivityIndicator color={tc} size="small" />
      ) : (
        <View style={s.btnRow}>
          {icon ? <Text style={s.btnIcon}>{icon}</Text> : null}
          <Text style={[s.btnLabel, { color: tc }]}>{label}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ── Input ─────────────────────────────────────────────────────────
export function Input({ label, error, style, inputStyle, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[s.inputWrap, style]}>
      {label ? <Text style={s.inputLabel}>{label}</Text> : null}
      <TextInput
        style={[
          s.input,
          focused && s.inputFocused,
          error && s.inputError,
          inputStyle,
        ]}
        placeholderTextColor={C.textMuted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...props}
      />
      {error ? <Text style={s.inputErrorText}>{error}</Text> : null}
    </View>
  );
}

// ── Badge / Chip ──────────────────────────────────────────────────
export function Chip({ label, color, bg, size = "sm" }) {
  return (
    <View style={[s.chip, { backgroundColor: bg || C.surfaceHigh }, size === "md" && s.chipMd]}>
      <Text style={[s.chipText, { color: color || C.textSecondary }, size === "md" && s.chipTextMd]}>
        {label}
      </Text>
    </View>
  );
}

export function CategoryChip({ category }) {
  if (!category) return null;
  const col = C.cat[category] || C.textSecondary;
  return <Chip label={category} color={col} bg={col + "18"} />;
}

export function RiskRow({ isUrgent, isFinancial, isSensitive }) {
  if (!isUrgent && !isFinancial && !isSensitive) return null;
  return (
    <View style={s.riskRow}>
      {isUrgent    && <Chip label="⚡ Urgent"    color={C.urgent}   bg={C.urgentDim} />}
      {isFinancial && <Chip label="💰 Financial" color={C.financial} bg={C.financialDim} />}
      {isSensitive && <Chip label="🔒 Sensitive" color={C.sensitive} bg={C.sensitiveDim} />}
    </View>
  );
}

// ── Card ──────────────────────────────────────────────────────────
export function Card({ children, style, onPress }) {
  if (onPress) {
    return (
      <TouchableOpacity style={[s.card, style]} onPress={onPress} activeOpacity={0.82}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={[s.card, style]}>{children}</View>;
}

// ── Section header ────────────────────────────────────────────────
export function SectionLabel({ children }) {
  return <Text style={s.sectionLabel}>{children}</Text>;
}

// ── Divider ───────────────────────────────────────────────────────
export function Divider({ style }) {
  return <View style={[s.divider, style]} />;
}

// ── Empty state ───────────────────────────────────────────────────
export function Empty({ icon, title, subtitle }) {
  return (
    <View style={s.empty}>
      <Text style={s.emptyIcon}>{icon || "📭"}</Text>
      <Text style={s.emptyTitle}>{title || "Nothing here"}</Text>
      {subtitle ? <Text style={s.emptySubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

// ── Avatar ────────────────────────────────────────────────────────
export function Avatar({ name, size = 38 }) {
  const letter = (name || "?")[0].toUpperCase();
  const hue = (letter.charCodeAt(0) * 37) % 360;
  return (
    <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: `hsl(${hue},55%,30%)` }]}>
      <Text style={[s.avatarText, { fontSize: size * 0.38 }]}>{letter}</Text>
    </View>
  );
}

// ── Credit bar ────────────────────────────────────────────────────
export function CreditBar({ used, max, plan }) {
  const pct = Math.min((used / max) * 100, 100);
  const low = pct >= 80;
  return (
    <View style={s.creditWrap}>
      <View style={s.creditHeader}>
        <Text style={s.creditLabel}>AI Credits — {plan === "pro" ? "Pro" : "Free"}</Text>
        <Text style={[s.creditCount, low && { color: C.warning }]}>{used}/{max}</Text>
      </View>
      <View style={s.creditTrack}>
        <View style={[s.creditFill, { width: `${pct}%`, backgroundColor: low ? C.warning : C.accent }]} />
      </View>
      {low && <Text style={s.creditWarn}>Running low — upgrade to Pro for 500/month</Text>}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────
const s = StyleSheet.create({
  btn: { paddingVertical: 13, paddingHorizontal: 20, borderRadius: R.md, alignItems: "center", justifyContent: "center" },
  btnDim: { opacity: 0.45 },
  btnRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  btnIcon: { fontSize: 16 },
  btnLabel: { fontSize: 15, fontWeight: "700", letterSpacing: 0.1 },

  inputWrap: { gap: 6 },
  inputLabel: { fontSize: 12, fontWeight: "600", color: C.textSecondary, letterSpacing: 0.8, textTransform: "uppercase" },
  input: {
    backgroundColor: C.surfaceHigh, borderRadius: R.md, paddingHorizontal: S.md,
    paddingVertical: 13, color: C.textPrimary, fontSize: 15,
    borderWidth: 1, borderColor: C.border,
  },
  inputFocused: { borderColor: C.accent },
  inputError: { borderColor: C.error },
  inputErrorText: { fontSize: 12, color: C.error },

  chip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: R.full, alignSelf: "flex-start" },
  chipMd: { paddingHorizontal: 12, paddingVertical: 5 },
  chipText: { fontSize: 11, fontWeight: "600", letterSpacing: 0.2 },
  chipTextMd: { fontSize: 13 },
  riskRow: { flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 5 },

  card: { backgroundColor: C.surface, borderRadius: R.lg, padding: S.md, borderWidth: 1, borderColor: C.border },

  sectionLabel: { fontSize: 10, fontWeight: "700", color: C.textMuted, letterSpacing: 1.5, textTransform: "uppercase" },

  divider: { height: 1, backgroundColor: C.border },

  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 60, gap: 10 },
  emptyIcon: { fontSize: 52, marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: C.textPrimary },
  emptySubtitle: { fontSize: 14, color: C.textSecondary, textAlign: "center", maxWidth: 270 },

  avatar: { alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontWeight: "700" },

  creditWrap: { gap: 6 },
  creditHeader: { flexDirection: "row", justifyContent: "space-between" },
  creditLabel: { fontSize: 13, color: C.textSecondary, fontWeight: "600" },
  creditCount: { fontSize: 13, color: C.textPrimary, fontWeight: "700" },
  creditTrack: { height: 5, backgroundColor: C.surfaceHigh, borderRadius: R.full, overflow: "hidden" },
  creditFill: { height: "100%", borderRadius: R.full },
  creditWarn: { fontSize: 11, color: C.warning },
});
