import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform,
  FlatList, TextInput, Modal, ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue, useAnimatedStyle,
  withTiming, withRepeat, withSequence, withSpring,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useSpace, ClonedApp, CloneJob } from "@/context/VMContext";
import * as Crypto from "expo-crypto";

const C = Colors.dark;

interface AppDef {
  packageName: string;
  label: string;
  category: string;
  color: string;
  icon: string;
}

const APP_CATALOG: AppDef[] = [
  { packageName: "com.whatsapp", label: "WhatsApp", category: "Messaging", color: "#25D366", icon: "chatbubbles-outline" },
  { packageName: "com.instagram.android", label: "Instagram", category: "Social", color: "#E1306C", icon: "camera-outline" },
  { packageName: "org.telegram.messenger", label: "Telegram", category: "Messaging", color: "#0088CC", icon: "paper-plane-outline" },
  { packageName: "com.facebook.orca", label: "Messenger", category: "Messaging", color: "#0084FF", icon: "chatbubble-ellipses-outline" },
  { packageName: "com.zhiliaoapp.musically", label: "TikTok", category: "Social", color: "#FF0050", icon: "musical-notes-outline" },
  { packageName: "com.snapchat.android", label: "Snapchat", category: "Social", color: "#FFFC00", icon: "happy-outline" },
  { packageName: "com.twitter.android", label: "X (Twitter)", category: "Social", color: "#1DA1F2", icon: "logo-twitter" },
  { packageName: "com.discord", label: "Discord", category: "Communication", color: "#5865F2", icon: "headset-outline" },
  { packageName: "jp.naver.line.android", label: "LINE", category: "Messaging", color: "#00B900", icon: "chatbubbles-outline" },
  { packageName: "com.tencent.mm", label: "WeChat", category: "Messaging", color: "#07C160", icon: "chatbox-ellipses-outline" },
  { packageName: "com.google.android.youtube", label: "YouTube", category: "Video", color: "#FF0000", icon: "logo-youtube" },
  { packageName: "com.google.android.gm", label: "Gmail", category: "Productivity", color: "#EA4335", icon: "mail-outline" },
  { packageName: "com.spotify.music", label: "Spotify", category: "Music", color: "#1DB954", icon: "musical-note-outline" },
  { packageName: "com.netflix.mediaclient", label: "Netflix", category: "Video", color: "#E50914", icon: "film-outline" },
  { packageName: "com.paypal.android.p2pmobile", label: "PayPal", category: "Finance", color: "#003087", icon: "card-outline" },
  { packageName: "com.ubercab", label: "Uber", category: "Transport", color: "#000000", icon: "car-outline" },
  { packageName: "com.linkedin.android", label: "LinkedIn", category: "Productivity", color: "#0A66C2", icon: "briefcase-outline" },
  { packageName: "com.pinterest", label: "Pinterest", category: "Social", color: "#E60023", icon: "images-outline" },
  { packageName: "com.reddit.frontpage", label: "Reddit", category: "Social", color: "#FF4500", icon: "logo-reddit" },
  { packageName: "com.bereal.mobile", label: "BeReal", category: "Social", color: "#FFFFFF", icon: "camera-reverse-outline" },
];

const ACCOUNT_LABELS = ["Personal", "Work", "Business", "Secondary", "Alt", "Backup", "Family", "Gaming"];

const CLONE_STAGES: CloneJob["stage"][] = ["reading", "isolating", "account", "done"];
const CLONE_STAGE_LABELS: Record<CloneJob["stage"], string> = {
  reading: "Reading app data...",
  isolating: "Isolating storage space...",
  account: "Setting up account container...",
  done: "Clone ready",
  failed: "Failed",
};

function AppRow({
  app, cloneCount, onClone,
}: {
  app: AppDef; cloneCount: number; onClone: () => void;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <View style={styles.appRow}>
      <View style={[styles.appRowIcon, { backgroundColor: app.color + "20", borderColor: app.color + "40" }]}>
        <Ionicons name={app.icon as any} size={22} color={app.color} />
      </View>
      <View style={styles.appRowInfo}>
        <Text style={styles.appRowLabel}>{app.label}</Text>
        <View style={styles.appRowMeta}>
          <Text style={styles.appRowCategory}>{app.category}</Text>
          {cloneCount > 0 && (
            <>
              <Text style={styles.appRowDot}>·</Text>
              <View style={[styles.cloneCountBadge, { borderColor: app.color + "50" }]}>
                <Text style={[styles.cloneCountText, { color: app.color }]}>{cloneCount} clone{cloneCount !== 1 ? "s" : ""}</Text>
              </View>
            </>
          )}
        </View>
      </View>
      <Animated.View style={animStyle}>
        <Pressable
          style={styles.cloneBtn}
          onPress={() => {
            scale.value = withSequence(withTiming(0.88, { duration: 80 }), withSpring(1));
            onClone();
          }}
        >
          <Ionicons name="copy-outline" size={13} color={C.accent} />
          <Text style={styles.cloneBtnText}>Clone</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

function CloneProgressSheet({
  job, visible, onDone,
}: {
  job: CloneJob | null; visible: boolean; onDone: () => void;
}) {
  if (!job) return null;
  const isDone = job.stage === "done";

  const shimmer = useSharedValue(0);
  useEffect(() => {
    if (!isDone) {
      shimmer.value = withRepeat(withSequence(withTiming(1, { duration: 800 }), withTiming(0, { duration: 800 })), -1, false);
    } else {
      shimmer.value = withTiming(1);
    }
  }, [isDone]);
  const shimStyle = useAnimatedStyle(() => ({ opacity: 0.6 + shimmer.value * 0.4 }));

  const stages: CloneJob["stage"][] = ["reading", "isolating", "account", "done"];
  const curIdx = stages.indexOf(job.stage);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => {}}>
      <View style={styles.progressOverlay}>
        <View style={styles.progressSheet}>
          <View style={styles.progressSheetHandle} />
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>{isDone ? "Clone Ready" : "Cloning App..."}</Text>
            <Text style={styles.progressSub}>{job.appLabel}</Text>
          </View>

          <View style={styles.progressStages}>
            {stages.map((s, i) => {
              const done = i < curIdx || isDone;
              const active = i === curIdx && !isDone;
              return (
                <View key={s} style={styles.progressStageRow}>
                  <View style={[styles.progressStageCircle, done && styles.progressStageCircleDone, active && styles.progressStageCircleActive]}>
                    {done ? (
                      <Ionicons name="checkmark" size={12} color={C.bg} />
                    ) : active ? (
                      <Animated.View style={[styles.progressStageActiveDot, shimStyle]} />
                    ) : (
                      <View style={styles.progressStageIdleDot} />
                    )}
                  </View>
                  {i < stages.length - 1 && <View style={[styles.progressStageLine, (done || isDone) && { backgroundColor: C.success }]} />}
                  <Text style={[styles.progressStageLabel, (done || isDone) && { color: C.success }, active && { color: C.accent }]}>
                    {CLONE_STAGE_LABELS[s]}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.progressBarTrack}>
            <Animated.View style={[styles.progressBarFill, { width: `${isDone ? 100 : (curIdx / (stages.length - 1)) * 85}%` }]} />
          </View>

          {isDone && (
            <Pressable style={styles.progressDoneBtn} onPress={onDone}>
              <Text style={styles.progressDoneBtnText}>Go to Virtual Space</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

function CloneConfigModal({
  app, visible, onClose, onConfirm, existingCount,
}: {
  app: AppDef | null; visible: boolean; onClose: () => void;
  onConfirm: (label: string, stealth: boolean) => void;
  existingCount: number;
}) {
  const [label, setLabel] = useState("");
  const [stealth, setStealth] = useState(false);

  useEffect(() => {
    if (app) {
      const idx = existingCount;
      setLabel(ACCOUNT_LABELS[Math.min(idx, ACCOUNT_LABELS.length - 1)]);
    }
  }, [app, existingCount]);

  if (!app) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.configOverlay}>
        <View style={styles.configSheet}>
          <View style={styles.progressSheetHandle} />

          <View style={styles.configHeader}>
            <View style={[styles.configAppIcon, { backgroundColor: app.color + "20", borderColor: app.color + "40" }]}>
              <Ionicons name={app.icon as any} size={28} color={app.color} />
            </View>
            <Text style={styles.configTitle}>Clone {app.label}</Text>
            <Text style={styles.configSub}>This will create an isolated copy with its own storage and account</Text>
          </View>

          <View style={styles.configSection}>
            <Text style={styles.configSectionLabel}>Account Label</Text>
            <TextInput
              style={styles.configInput}
              value={label}
              onChangeText={setLabel}
              placeholder="e.g. Personal, Work, Alt..."
              placeholderTextColor={C.textMuted}
              selectionColor={C.accent}
            />
          </View>

          <View style={styles.configSection}>
            <Text style={styles.configSectionLabel}>Quick Labels</Text>
            <View style={styles.labelChips}>
              {ACCOUNT_LABELS.slice(0, 6).map((l) => (
                <Pressable key={l} style={[styles.labelChip, label === l && { borderColor: C.accent, backgroundColor: C.accentGlow }]} onPress={() => setLabel(l)}>
                  <Text style={[styles.labelChipText, label === l && { color: C.accent }]}>{l}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <Pressable style={styles.stealthRow} onPress={() => setStealth(!stealth)}>
            <View style={styles.stealthRowLeft}>
              <View style={[styles.stealthIcon, stealth && { backgroundColor: C.accentGlow, borderColor: "rgba(0,212,255,0.3)" }]}>
                <Ionicons name="eye-off-outline" size={15} color={stealth ? C.accent : C.textSecondary} />
              </View>
              <View>
                <Text style={styles.stealthLabel}>Stealth Mode</Text>
                <Text style={styles.stealthDesc}>Hide from main launcher</Text>
              </View>
            </View>
            <View style={[styles.stealthToggleBox, stealth && { backgroundColor: C.accentGlow, borderColor: C.accent }]}>
              <Ionicons name={stealth ? "checkmark" : "close"} size={13} color={stealth ? C.accent : C.textMuted} />
            </View>
          </Pressable>

          <View style={styles.configActions}>
            <Pressable style={styles.configCancelBtn} onPress={onClose}>
              <Text style={styles.configCancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.configConfirmBtn, { backgroundColor: app.color }]}
              onPress={() => { if (label.trim()) onConfirm(label.trim(), stealth); }}
            >
              <Ionicons name="copy" size={15} color="#fff" />
              <Text style={styles.configConfirmText}>Start Cloning</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function CloneScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { clones, addClone, cloneJob, setCloneJob } = useSpace();
  const [query, setQuery] = useState("");
  const [selectedApp, setSelectedApp] = useState<AppDef | null>(null);
  const [showConfig, setShowConfig] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const filtered = APP_CATALOG.filter(
    (a) => a.label.toLowerCase().includes(query.toLowerCase()) || a.category.toLowerCase().includes(query.toLowerCase())
  );

  const getCloneCount = (pkg: string) => clones.filter((c) => c.sourcePackage === pkg).length;

  const handleClonePress = (app: AppDef) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedApp(app);
    setShowConfig(true);
  };

  const handleConfirm = (label: string, stealth: boolean) => {
    if (!selectedApp) return;
    setShowConfig(false);
    setShowProgress(true);

    const stages: CloneJob["stage"][] = ["reading", "isolating", "account", "done"];
    let idx = 0;
    const jobId = Crypto.randomUUID();
    setCloneJob({ id: jobId, appLabel: selectedApp.label, progress: 0, stage: "reading" });

    timerRef.current = setInterval(() => {
      idx++;
      if (idx >= stages.length) {
        clearInterval(timerRef.current!);
        const existingCount = getCloneCount(selectedApp.packageName);
        const newClone: ClonedApp = {
          id: Crypto.randomUUID(),
          sourcePackage: selectedApp.packageName,
          sourceLabel: selectedApp.label,
          category: selectedApp.category,
          accountNum: existingCount + 1,
          accountLabel: label,
          color: selectedApp.color,
          status: "idle",
          storageUsedMb: parseFloat((Math.random() * 20 + 5).toFixed(1)),
          createdAt: Date.now(),
          stealthMode: stealth,
          notificationsEnabled: true,
        };
        addClone(newClone);
        setCloneJob({ id: jobId, appLabel: selectedApp.label, progress: 100, stage: "done" });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setCloneJob({ id: jobId, appLabel: selectedApp.label, progress: Math.round((idx / stages.length) * 100), stage: stages[idx] });
      }
    }, 900);
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Clone App</Text>
          <Text style={styles.subtitle}>Select an app to run a parallel isolated copy</Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Ionicons name="information-circle-outline" size={14} color={C.accent} />
        <Text style={styles.infoText}>Each clone is completely isolated — separate storage, account, and data. Run two WhatsApp accounts simultaneously.</Text>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={15} color={C.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Search apps..."
          placeholderTextColor={C.textMuted}
          selectionColor={C.accent}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery("")} style={{ padding: 4 }}>
            <Ionicons name="close-circle" size={16} color={C.textMuted} />
          </Pressable>
        )}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(a) => a.packageName}
        renderItem={({ item }) => (
          <AppRow
            app={item}
            cloneCount={getCloneCount(item.packageName)}
            onClone={() => handleClonePress(item)}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={36} color={C.textMuted} />
            <Text style={styles.emptyText}>No apps found</Text>
          </View>
        }
      />

      <CloneConfigModal
        app={selectedApp}
        visible={showConfig}
        onClose={() => setShowConfig(false)}
        onConfirm={handleConfirm}
        existingCount={selectedApp ? getCloneCount(selectedApp.packageName) : 0}
      />

      <CloneProgressSheet
        job={cloneJob}
        visible={showProgress}
        onDone={() => { setShowProgress(false); setCloneJob(null); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: 18, marginTop: 8, marginBottom: 14 },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 26, color: C.text, letterSpacing: -0.5 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, marginTop: 2 },
  infoCard: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginHorizontal: 18, marginBottom: 14, backgroundColor: C.accentGlow, borderRadius: 12, borderWidth: 1, borderColor: "rgba(0,212,255,0.2)", padding: 12 },
  infoText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, flex: 1, lineHeight: 18 },
  searchWrap: { flexDirection: "row", alignItems: "center", marginHorizontal: 18, marginBottom: 10, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, paddingHorizontal: 12, paddingVertical: 10 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontFamily: "SpaceGrotesk_400Regular", fontSize: 14, color: C.text },
  listContent: { paddingHorizontal: 18, paddingBottom: 120 },
  sep: { height: 1, backgroundColor: C.cardBorder, marginLeft: 70 },
  appRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 12 },
  appRowIcon: { width: 48, height: 48, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  appRowInfo: { flex: 1, gap: 4 },
  appRowLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 15, color: C.text },
  appRowMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
  appRowCategory: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textMuted },
  appRowDot: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textMuted },
  cloneCountBadge: { borderWidth: 1, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 },
  cloneCountText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 9 },
  cloneBtn: { flexDirection: "row", alignItems: "center", gap: 5, borderWidth: 1, borderColor: "rgba(0,212,255,0.3)", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: C.accentGlow },
  cloneBtnText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12, color: C.accent },
  empty: { alignItems: "center", justifyContent: "center", paddingVertical: 60, gap: 10 },
  emptyText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 14, color: C.textMuted },
  progressOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "flex-end" },
  progressSheet: { backgroundColor: C.surfaceElevated, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderTopColor: C.cardBorder, paddingHorizontal: 24, paddingBottom: 40 },
  progressSheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: C.textMuted, alignSelf: "center", marginTop: 12, marginBottom: 20 },
  progressHeader: { alignItems: "center", marginBottom: 28, gap: 4 },
  progressTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 20, color: C.text },
  progressSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, color: C.textSecondary },
  progressStages: { gap: 0, marginBottom: 24 },
  progressStageRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  progressStageCircle: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.cardBorder, alignItems: "center", justifyContent: "center" },
  progressStageCircleDone: { backgroundColor: C.success, borderColor: C.success },
  progressStageCircleActive: { borderColor: C.accent, backgroundColor: C.accentGlow },
  progressStageActiveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent },
  progressStageIdleDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.textMuted },
  progressStageLine: { display: "none" },
  progressStageLabel: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 14, color: C.textMuted, flex: 1 },
  progressBarTrack: { height: 5, backgroundColor: C.card, borderRadius: 3, overflow: "hidden", marginBottom: 28 },
  progressBarFill: { height: 5, backgroundColor: C.accent, borderRadius: 3 },
  progressDoneBtn: { backgroundColor: C.accent, borderRadius: 16, paddingVertical: 15, alignItems: "center" },
  progressDoneBtnText: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 15, color: C.bg },
  configOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "flex-end" },
  configSheet: { backgroundColor: C.surfaceElevated, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderTopColor: C.cardBorder, paddingHorizontal: 20, paddingBottom: 36 },
  configHeader: { alignItems: "center", paddingVertical: 20, gap: 8 },
  configAppIcon: { width: 64, height: 64, borderRadius: 18, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  configTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 20, color: C.text },
  configSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, textAlign: "center", lineHeight: 18 },
  configSection: { marginBottom: 16 },
  configSectionLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 11, color: C.textSecondary, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8 },
  configInput: { backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.cardBorder, paddingHorizontal: 14, paddingVertical: 13, fontFamily: "SpaceGrotesk_400Regular", fontSize: 15, color: C.text },
  labelChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  labelChip: { borderWidth: 1, borderColor: C.cardBorder, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: C.card },
  labelChipText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12, color: C.textSecondary },
  stealthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, padding: 14, marginBottom: 20 },
  stealthRowLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  stealthIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.surfaceElevated, borderWidth: 1, borderColor: C.cardBorder, alignItems: "center", justifyContent: "center" },
  stealthLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14, color: C.text },
  stealthDesc: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textMuted, marginTop: 1 },
  stealthToggleBox: { width: 32, height: 32, borderRadius: 10, backgroundColor: C.surfaceElevated, borderWidth: 1, borderColor: C.cardBorder, alignItems: "center", justifyContent: "center" },
  configActions: { flexDirection: "row", gap: 10 },
  configCancelBtn: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, backgroundColor: C.card },
  configCancelText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 15, color: C.textSecondary },
  configConfirmBtn: { flex: 2, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14 },
  configConfirmText: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 15, color: "#fff" },
});
