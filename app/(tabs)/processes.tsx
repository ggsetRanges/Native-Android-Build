import React, { useState } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform, FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useSpace, ActivityEvent, ActivityType } from "@/context/VMContext";

const C = Colors.dark;

type Filter = "all" | "launch" | "notification" | "system";

const TYPE_CONFIG: Record<ActivityType, { icon: string; color: string; label: string }> = {
  launch: { icon: "play-circle", color: C.success, label: "Launch" },
  stop: { icon: "stop-circle", color: C.danger, label: "Stop" },
  notification: { icon: "notifications", color: "#FFB347", label: "Alert" },
  clone_add: { icon: "copy", color: C.accent, label: "Clone" },
  clone_remove: { icon: "trash", color: C.danger, label: "Remove" },
  space_start: { icon: "power", color: C.accent, label: "System" },
  space_stop: { icon: "power", color: C.textMuted, label: "System" },
  stealth: { icon: "eye-off", color: C.textSecondary, label: "Stealth" },
};

function timeAgo(ts: number) {
  const diff = Date.now() - ts;
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)} min ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

function ActivityRow({ event }: { event: ActivityEvent }) {
  const cfg = TYPE_CONFIG[event.type];
  return (
    <View style={styles.row}>
      <View style={[styles.rowDot, { backgroundColor: event.appColor ?? cfg.color }]} />
      <View style={[styles.rowIconWrap, { backgroundColor: (event.appColor ?? cfg.color) + "18" }]}>
        <Ionicons name={cfg.icon as any} size={14} color={event.appColor ?? cfg.color} />
      </View>
      <View style={styles.rowContent}>
        <Text style={styles.rowMessage} numberOfLines={2}>{event.message}</Text>
        <View style={styles.rowMeta}>
          <View style={[styles.rowTypePill, { borderColor: (event.appColor ?? cfg.color) + "40" }]}>
            <Text style={[styles.rowTypeText, { color: event.appColor ?? cfg.color }]}>{cfg.label}</Text>
          </View>
          <Text style={styles.rowTime}>{timeAgo(event.timestamp)}</Text>
        </View>
      </View>
    </View>
  );
}

function FilterPill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={[styles.filterPill, active && styles.filterPillActive]}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
    >
      <Text style={[styles.filterPillText, active && { color: C.accent }]}>{label}</Text>
    </Pressable>
  );
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "launch", label: "Launches" },
  { key: "notification", label: "Notifications" },
  { key: "system", label: "System" },
];

export default function ActivityScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { activityLog, clearActivity, spaceEnabled, runningClones } = useSpace();
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = activityLog.filter((e) => {
    if (filter === "all") return true;
    if (filter === "launch") return e.type === "launch" || e.type === "stop";
    if (filter === "notification") return e.type === "notification";
    if (filter === "system") return ["space_start", "space_stop", "clone_add", "clone_remove", "stealth"].includes(e.type);
    return true;
  });

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Activity</Text>
          <Text style={styles.subtitle}>Virtual Space event timeline</Text>
        </View>
        {activityLog.length > 0 && (
          <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); clearActivity(); }} style={styles.clearBtn}>
            <Ionicons name="trash-outline" size={14} color={C.textSecondary} />
            <Text style={styles.clearBtnText}>Clear</Text>
          </Pressable>
        )}
      </View>

      {spaceEnabled && runningClones.length > 0 && (
        <View style={styles.liveCard}>
          <View style={styles.livePulse} />
          <Text style={styles.liveText}>{runningClones.length} app{runningClones.length !== 1 ? "s" : ""} running live in Virtual Space</Text>
          <View style={styles.liveAvatars}>
            {runningClones.slice(0, 3).map((c) => (
              <View key={c.id} style={[styles.liveAvatar, { backgroundColor: c.color + "30", borderColor: c.color + "60" }]}>
                <Text style={[styles.liveAvatarText, { color: c.color }]}>{c.sourceLabel.charAt(0)}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <FilterPill key={f.key} label={f.label} active={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </View>

      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="list-outline" size={48} color={C.textMuted} />
          <Text style={styles.emptyTitle}>No activity yet</Text>
          <Text style={styles.emptySub}>Events from your Virtual Space will appear here</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(e) => e.id}
          renderItem={({ item }) => <ActivityRow event={item} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!filtered.length}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingHorizontal: 18, marginTop: 8, marginBottom: 14 },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 26, color: C.text, letterSpacing: -0.5 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, marginTop: 2 },
  clearBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder },
  clearBtnText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12, color: C.textSecondary },
  liveCard: {
    flexDirection: "row", alignItems: "center", gap: 10,
    marginHorizontal: 18, marginBottom: 14,
    backgroundColor: "rgba(0,230,118,0.06)", borderRadius: 14, borderWidth: 1, borderColor: "rgba(0,230,118,0.25)", padding: 14,
  },
  livePulse: { width: 9, height: 9, borderRadius: 4.5, backgroundColor: C.success },
  liveText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 13, color: C.success, flex: 1 },
  liveAvatars: { flexDirection: "row", gap: -4 },
  liveAvatar: { width: 26, height: 26, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  liveAvatarText: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 12 },
  filterRow: { flexDirection: "row", gap: 8, paddingHorizontal: 18, marginBottom: 10 },
  filterPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: C.cardBorder, backgroundColor: C.card },
  filterPillActive: { borderColor: "rgba(0,212,255,0.4)", backgroundColor: C.accentGlow },
  filterPillText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12, color: C.textSecondary },
  listContent: { paddingHorizontal: 18, paddingBottom: 120 },
  sep: { height: 1, backgroundColor: C.cardBorder, marginLeft: 60 },
  row: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 13, gap: 12 },
  rowDot: { width: 3, height: "100%", borderRadius: 2, position: "absolute", left: 0, top: 0, opacity: 0.6 },
  rowIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  rowContent: { flex: 1, gap: 5 },
  rowMessage: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, color: C.text, lineHeight: 19 },
  rowMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowTypePill: { borderWidth: 1, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 },
  rowTypeText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 9, textTransform: "uppercase", letterSpacing: 0.5 },
  rowTime: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textMuted },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 18, color: C.textSecondary },
  emptySub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, color: C.textMuted, textAlign: "center", lineHeight: 20 },
});
