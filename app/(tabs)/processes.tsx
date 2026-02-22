import React, { useState } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform, FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/context/ThemeContext";
import { useSpace, ActivityEvent, ActivityType } from "@/context/VMContext";

type Filter = "all" | "launch" | "notification" | "system";

const TYPE_CONFIG: Record<ActivityType, { icon: string; label: string }> = {
  launch: { icon: "play-circle", label: "Launch" },
  stop: { icon: "stop-circle", label: "Stop" },
  notification: { icon: "notifications", label: "Alert" },
  clone_add: { icon: "copy", label: "Clone" },
  clone_remove: { icon: "trash", label: "Remove" },
  space_start: { icon: "power", label: "System" },
  space_stop: { icon: "power", label: "System" },
  stealth: { icon: "eye-off", label: "Stealth" },
};

const TYPE_COLORS: Record<ActivityType, string> = {
  launch: "#34C759",
  stop: "#FF3B30",
  notification: "#FF9F0A",
  clone_add: "#007AFF",
  clone_remove: "#FF3B30",
  space_start: "#007AFF",
  space_stop: "#8E8E93",
  stealth: "#8E8E93",
};

function timeAgo(ts: number) {
  const diff = Date.now() - ts;
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)} min ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

function ActivityRow({ event, colors }: { event: ActivityEvent; colors: any }) {
  const cfg = TYPE_CONFIG[event.type];
  const typeColor = event.appColor ?? TYPE_COLORS[event.type];
  return (
    <View style={[styles.row, { borderBottomColor: colors.separator }]}>
      <View style={[styles.rowAccent, { backgroundColor: typeColor }]} />
      <View style={[styles.rowIconWrap, { backgroundColor: typeColor + "18" }]}>
        <Ionicons name={cfg.icon as any} size={14} color={typeColor} />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowMessage, { color: colors.text }]} numberOfLines={2}>
          {event.message}
        </Text>
        <View style={styles.rowMeta}>
          <View style={[styles.rowTypePill, { borderColor: typeColor + "40", backgroundColor: typeColor + "10" }]}>
            <Text style={[styles.rowTypeText, { color: typeColor }]}>{cfg.label}</Text>
          </View>
          <Text style={[styles.rowTime, { color: colors.textMuted }]}>{timeAgo(event.timestamp)}</Text>
        </View>
      </View>
    </View>
  );
}

function FilterPill({ label, active, onPress, colors }: {
  label: string; active: boolean; onPress: () => void; colors: any;
}) {
  return (
    <Pressable
      style={[
        styles.filterPill,
        {
          backgroundColor: active ? colors.accent : colors.card,
          borderColor: active ? colors.accent : colors.cardBorder,
        },
      ]}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
    >
      <Text style={[styles.filterPillText, { color: active ? "#fff" : colors.textSecondary }]}>{label}</Text>
    </Pressable>
  );
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "launch", label: "Launches" },
  { key: "notification", label: "Alerts" },
  { key: "system", label: "System" },
];

export default function ActivityScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { colors, isDark } = useTheme();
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
    <View style={[styles.container, { backgroundColor: colors.bg, paddingTop: topPad }]}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Activity</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Virtual Space event timeline
          </Text>
        </View>
        {activityLog.length > 0 && (
          <Pressable
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); clearActivity(); }}
            style={[styles.clearBtn, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          >
            <Ionicons name="trash-outline" size={14} color={colors.textSecondary} />
            <Text style={[styles.clearBtnText, { color: colors.textSecondary }]}>Clear</Text>
          </Pressable>
        )}
      </View>

      {spaceEnabled && runningClones.length > 0 && (
        <View style={[styles.liveCard, { borderColor: colors.success + "30" }]}>
          <BlurView
            intensity={isDark ? 55 : 70}
            tint={isDark ? "dark" : "light"}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.liveCardInner}>
            <View style={[styles.livePulse, { backgroundColor: colors.success }]} />
            <Text style={[styles.liveText, { color: colors.success }]}>
              {runningClones.length} app{runningClones.length !== 1 ? "s" : ""} running in Virtual Space
            </Text>
            <View style={styles.liveAvatars}>
              {runningClones.slice(0, 3).map((c) => (
                <View key={c.id} style={[styles.liveAvatar, { backgroundColor: c.color + "28", borderColor: c.color + "55" }]}>
                  <Text style={[styles.liveAvatarText, { color: c.color }]}>{c.sourceLabel.charAt(0)}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <FilterPill
            key={f.key}
            label={f.label}
            active={filter === f.key}
            colors={colors}
            onPress={() => setFilter(f.key)}
          />
        ))}
      </View>

      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <View style={[styles.emptyIconWrap, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}>
            <Ionicons name="pulse-outline" size={32} color={colors.textMuted} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>No activity yet</Text>
          <Text style={[styles.emptySub, { color: colors.textMuted }]}>
            Events from your Virtual Space will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(e) => e.id}
          renderItem={({ item }) => <ActivityRow event={item} colors={colors} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!filtered.length}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start",
    paddingHorizontal: 20, marginTop: 8, marginBottom: 16,
  },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 28, letterSpacing: -0.6 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, marginTop: 2 },
  clearBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 13, paddingVertical: 8, borderRadius: 12, borderWidth: 1,
  },
  clearBtnText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12 },
  liveCard: {
    marginHorizontal: 18, marginBottom: 14,
    borderRadius: 18, borderWidth: 1, overflow: "hidden",
  },
  liveCardInner: {
    flexDirection: "row", alignItems: "center", gap: 10, padding: 14,
  },
  livePulse: { width: 8, height: 8, borderRadius: 4 },
  liveText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 13, flex: 1 },
  liveAvatars: { flexDirection: "row", gap: 4 },
  liveAvatar: { width: 26, height: 26, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  liveAvatarText: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 12 },
  filterRow: { flexDirection: "row", gap: 7, paddingHorizontal: 18, marginBottom: 14 },
  filterPill: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 22,
    borderWidth: 1,
  },
  filterPillText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12 },
  listContent: { paddingHorizontal: 18, paddingBottom: 120 },
  row: {
    flexDirection: "row", alignItems: "flex-start", paddingVertical: 13,
    gap: 12, borderBottomWidth: 1,
  },
  rowAccent: { width: 2.5, height: "100%", borderRadius: 2, position: "absolute", left: 0, top: 0, opacity: 0.7 },
  rowIconWrap: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center", flexShrink: 0, marginLeft: 8 },
  rowContent: { flex: 1, gap: 6 },
  rowMessage: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, lineHeight: 19 },
  rowMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowTypePill: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  rowTypeText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 9, textTransform: "uppercase", letterSpacing: 0.6 },
  rowTime: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 40 },
  emptyIconWrap: {
    width: 80, height: 80, borderRadius: 26, borderWidth: 1,
    alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  emptyTitle: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 18 },
  emptySub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, textAlign: "center", lineHeight: 20 },
});
