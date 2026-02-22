import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  interpolate,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useVM } from "@/context/VMContext";

const C = Colors.dark;

function formatDuration(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function PulsingOrb({ active }: { active: boolean }) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    if (active) {
      scale.value = withRepeat(
        withSequence(withTiming(1.15, { duration: 900 }), withTiming(1, { duration: 900 })),
        -1,
        false
      );
      opacity.value = withRepeat(
        withSequence(withTiming(1, { duration: 900 }), withTiming(0.5, { duration: 900 })),
        -1,
        false
      );
    } else {
      scale.value = withTiming(1);
      opacity.value = withTiming(0.4);
    }
  }, [active]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <View style={styles.orbContainer}>
      <Animated.View
        style={[
          styles.orbOuter,
          animStyle,
          { borderColor: active ? C.accent : C.textMuted },
        ]}
      />
      <View
        style={[
          styles.orbInner,
          { backgroundColor: active ? C.accent : C.textMuted },
        ]}
      />
    </View>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon,
  accent = false,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: string;
  accent?: boolean;
}) {
  return (
    <View style={[styles.statCard, accent && { borderColor: C.accentGlow }]}>
      <Ionicons name={icon as any} size={14} color={accent ? C.accent : C.textSecondary} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, accent && { color: C.accent }]}>{value}</Text>
      {sub ? <Text style={styles.statSub}>{sub}</Text> : null}
    </View>
  );
}

function ScanLine() {
  const translateY = useSharedValue(-60);

  useEffect(() => {
    translateY.value = withRepeat(
      withTiming(60, { duration: 2200, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[styles.scanLine, animStyle]} />
  );
}

function InterceptionBadge({ label, active }: { label: string; active: boolean }) {
  return (
    <View style={[styles.badge, { borderColor: active ? C.accent : C.textMuted }]}>
      <View style={[styles.badgeDot, { backgroundColor: active ? C.success : C.textMuted }]} />
      <Text style={[styles.badgeText, { color: active ? C.text : C.textSecondary }]}>{label}</Text>
    </View>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { isRunning, setIsRunning, sessionDuration, framesInjected, droppedFrames, vmSettings, activeProfileId, profiles, activeMediaId, mediaItems } = useVM();

  const activeProfile = profiles.find((p) => p.id === activeProfileId);
  const activeMedia = mediaItems.find((m) => m.id === activeMediaId);

  const btnScale = useSharedValue(1);
  const btnAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: btnScale.value }],
  }));

  const handleToggleVM = () => {
    btnScale.value = withSequence(withTiming(0.94, { duration: 80 }), withTiming(1, { duration: 120 }));
    Haptics.impactAsync(isRunning ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy);
    setIsRunning(!isRunning);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.appTitle}>VirtuCam OS</Text>
            <Text style={styles.appSubtitle}>Virtual Camera Engine</Text>
          </View>
          <View style={[styles.versionBadge]}>
            <Text style={styles.versionText}>v2.4.1</Text>
          </View>
        </View>

        <View style={styles.vmCard}>
          <View style={styles.scanLineContainer}>
            {isRunning && <ScanLine />}
          </View>
          <View style={styles.vmCardInner}>
            <PulsingOrb active={isRunning} />
            <Text style={styles.vmStatus}>{isRunning ? "VM ACTIVE" : "VM OFFLINE"}</Text>
            <Text style={styles.vmSubStatus}>
              {isRunning
                ? `Session: ${formatDuration(sessionDuration)}`
                : "Tap to initialize sandbox"}
            </Text>

            <Animated.View style={btnAnimStyle}>
              <Pressable
                style={[styles.vmButton, isRunning && styles.vmButtonActive]}
                onPress={handleToggleVM}
              >
                <Ionicons
                  name={isRunning ? "stop" : "play"}
                  size={18}
                  color={isRunning ? C.danger : C.bg}
                />
                <Text style={[styles.vmButtonText, isRunning && { color: C.danger }]}>
                  {isRunning ? "Halt Engine" : "Launch Engine"}
                </Text>
              </Pressable>
            </Animated.View>
          </View>
        </View>

        <View style={styles.statsRow}>
          <StatCard
            label="Frames"
            value={isRunning ? framesInjected.toLocaleString() : "—"}
            sub="injected"
            icon="image-outline"
            accent={isRunning}
          />
          <StatCard
            label="Dropped"
            value={isRunning ? String(droppedFrames) : "—"}
            sub="frames"
            icon="warning-outline"
          />
          <StatCard
            label="FPS"
            value={isRunning ? "30" : "—"}
            sub="target"
            icon="speedometer-outline"
            accent={isRunning}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>API Interception</Text>
          <View style={styles.badgeRow}>
            <InterceptionBadge label="Camera1" active={vmSettings.interceptCamera1} />
            <InterceptionBadge label="Camera2" active={vmSettings.interceptCamera2} />
            <InterceptionBadge label="CameraX" active={vmSettings.interceptCameraX} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Active Configuration</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="phone-portrait-outline" size={14} color={C.textSecondary} />
              <Text style={styles.infoLabel}>Device Profile</Text>
              <Text style={styles.infoValue}>{activeProfile?.name ?? "None"}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Ionicons name="film-outline" size={14} color={C.textSecondary} />
              <Text style={styles.infoLabel}>Media Source</Text>
              <Text style={styles.infoValue}>
                {activeMedia ? activeMedia.name : "Not set"}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Ionicons name="cube-outline" size={14} color={C.textSecondary} />
              <Text style={styles.infoLabel}>MicroG</Text>
              <Text style={[styles.infoValue, { color: vmSettings.microGEnabled ? C.success : C.textMuted }]}>
                {vmSettings.microGEnabled ? "Enabled" : "Disabled"}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Ionicons name="hardware-chip-outline" size={14} color={C.textSecondary} />
              <Text style={styles.infoLabel}>HW Accel</Text>
              <Text style={[styles.infoValue, { color: vmSettings.hardwareAccel ? C.success : C.warning }]}>
                {vmSettings.hardwareAccel ? "Active" : "SW Fallback"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Engine Log</Text>
          <View style={styles.logCard}>
            {isRunning ? (
              <>
                <LogLine time="00:00" msg="Sandbox container initialized" ok />
                <LogLine time="00:00" msg="Camera API hooks installed" ok />
                <LogLine time="00:00" msg={`Interception: Camera1=${vmSettings.interceptCamera1}, Camera2=${vmSettings.interceptCamera2}`} ok />
                <LogLine time={formatDuration(Math.max(0, sessionDuration - 1))} msg="Media injection pipeline started" ok />
                {vmSettings.microGEnabled && <LogLine time="00:01" msg="MicroG framework loaded" ok />}
                <LogLine time={formatDuration(sessionDuration)} msg="Stream active — awaiting frames" ok />
              </>
            ) : (
              <Text style={styles.logEmpty}>Engine not running.</Text>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function LogLine({ time, msg, ok }: { time: string; msg: string; ok?: boolean }) {
  return (
    <View style={styles.logLine}>
      <Text style={styles.logTime}>{time}</Text>
      <Ionicons
        name={ok ? "checkmark-circle" : "alert-circle"}
        size={10}
        color={ok ? C.success : C.danger}
        style={{ marginRight: 5 }}
      />
      <Text style={styles.logMsg} numberOfLines={1}>{msg}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingHorizontal: 18, paddingBottom: 120 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginTop: 8,
    marginBottom: 20,
  },
  appTitle: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 26,
    color: C.text,
    letterSpacing: -0.5,
  },
  appSubtitle: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 12,
    color: C.textSecondary,
    marginTop: 2,
  },
  versionBadge: {
    borderWidth: 1,
    borderColor: C.cardBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: C.surfaceElevated,
  },
  versionText: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 11,
    color: C.accent,
  },
  vmCard: {
    backgroundColor: C.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.cardBorder,
    overflow: "hidden",
    marginBottom: 16,
  },
  scanLineContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
    opacity: 0.3,
  },
  scanLine: {
    height: 2,
    backgroundColor: C.accent,
    shadowColor: C.accent,
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  vmCardInner: {
    alignItems: "center",
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  orbContainer: { width: 80, height: 80, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  orbOuter: {
    position: "absolute",
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1.5,
  },
  orbInner: { width: 12, height: 12, borderRadius: 6 },
  vmStatus: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 20,
    color: C.text,
    letterSpacing: 2,
    marginBottom: 4,
  },
  vmSubStatus: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 13,
    color: C.textSecondary,
    marginBottom: 24,
  },
  vmButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.accent,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  vmButtonActive: {
    backgroundColor: "rgba(255,71,87,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,71,87,0.35)",
  },
  vmButtonText: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 15,
    color: C.bg,
  },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  statCard: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 12,
    gap: 4,
  },
  statLabel: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 10,
    color: C.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  statValue: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 20,
    color: C.text,
    letterSpacing: -0.5,
  },
  statSub: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 10,
    color: C.textMuted,
  },
  section: { marginBottom: 20 },
  sectionTitle: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 12,
    color: C.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  badgeRow: { flexDirection: "row", gap: 8 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: C.card,
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 11,
  },
  infoCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    overflow: "hidden",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  infoLabel: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 13,
    color: C.textSecondary,
    flex: 1,
  },
  infoValue: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 13,
    color: C.text,
  },
  divider: { height: 1, backgroundColor: C.cardBorder, marginHorizontal: 16 },
  logCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 14,
    gap: 8,
  },
  logLine: { flexDirection: "row", alignItems: "center", gap: 4 },
  logTime: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 10,
    color: C.accent,
    width: 40,
  },
  logMsg: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 11,
    color: C.textSecondary,
    flex: 1,
  },
  logEmpty: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 12,
    color: C.textMuted,
    textAlign: "center",
    paddingVertical: 8,
  },
});
