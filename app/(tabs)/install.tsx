import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Alert,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useVM, InstallJob, SandboxedApp } from "@/context/VMContext";
import * as Crypto from "expo-crypto";

const C = Colors.dark;

const STAGE_LABELS: Record<InstallJob["stage"], string> = {
  parsing: "Parsing APK manifest...",
  extracting: "Extracting native libraries...",
  linking: "Linking shared objects...",
  dexopt: "Optimizing DEX bytecode...",
  done: "Installation complete",
  failed: "Installation failed",
};

const APP_COLORS = ["#E1306C", "#0088CC", "#25D366", "#FF6B00", "#7B61FF", "#FF4757", "#2196F3", "#FF9800"];

function InstallProgress({ job }: { job: InstallJob }) {
  const shimmer = useSharedValue(0);

  useEffect(() => {
    if (job.stage !== "done" && job.stage !== "failed") {
      shimmer.value = withRepeat(
        withSequence(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.ease) }), withTiming(0, { duration: 1200 })),
        -1
      );
    } else {
      shimmer.value = withTiming(0);
    }
  }, [job.stage]);

  const shimStyle = useAnimatedStyle(() => ({ opacity: 0.5 + shimmer.value * 0.5 }));
  const isDone = job.stage === "done";
  const isFailed = job.stage === "failed";

  return (
    <View style={styles.installCard}>
      <View style={styles.installCardHeader}>
        <View style={[styles.installCardIcon, isDone && styles.installCardIconDone, isFailed && styles.installCardIconFail]}>
          <Ionicons
            name={isDone ? "checkmark-circle" : isFailed ? "close-circle" : "download"}
            size={22}
            color={isDone ? C.success : isFailed ? C.danger : C.accent}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.installCardFile} numberOfLines={1}>{job.fileName}</Text>
          <Animated.Text style={[styles.installCardStage, shimStyle, isFailed && { color: C.danger }, isDone && { color: C.success }]}>
            {STAGE_LABELS[job.stage]}
          </Animated.Text>
        </View>
        <Text style={styles.installCardPct}>{isDone ? "100%" : isFailed ? "—" : `${job.progress}%`}</Text>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${isFailed ? 100 : job.progress}%`, backgroundColor: isDone ? C.success : isFailed ? C.danger : C.accent },
          ]}
        />
      </View>

      <View style={styles.stagesRow}>
        {(["parsing", "extracting", "linking", "dexopt", "done"] as InstallJob["stage"][]).map((s, i) => {
          const stages: InstallJob["stage"][] = ["parsing", "extracting", "linking", "dexopt", "done"];
          const curIdx = stages.indexOf(job.stage);
          const active = i <= curIdx && !isFailed;
          return (
            <React.Fragment key={s}>
              <View style={[styles.stageChip, active && styles.stageChipActive]}>
                <Text style={[styles.stageChipText, active && { color: C.accent }]}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </Text>
              </View>
              {i < 4 && <View style={[styles.stageLine, active && { backgroundColor: C.accent }]} />}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
}

const RECENT_APK_DEMOS = [
  { name: "com.tiktok.app_35.1.3.apk", sizeMb: 88.3, date: "2 hours ago" },
  { name: "com.facebook.orca_443.apk", sizeMb: 72.1, date: "Yesterday" },
  { name: "com.snapchat.android_12.87.apk", sizeMb: 55.6, date: "3 days ago" },
];

export default function InstallScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { installJob, setInstallJob, addApp, apps } = useVM();
  const [picking, setPicking] = useState(false);
  const installTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const runInstall = (fileName: string, apkPath: string) => {
    const stages: InstallJob["stage"][] = ["parsing", "extracting", "linking", "dexopt", "done"];
    let stageIdx = 0;
    let progress = 0;

    const job: InstallJob = { id: Crypto.randomUUID(), fileName, progress: 0, stage: "parsing" };
    setInstallJob(job);

    installTimerRef.current = setInterval(() => {
      progress += Math.floor(Math.random() * 12) + 6;

      if (progress >= 100) {
        progress = 100;
        stageIdx = stages.length - 1;
      } else if (progress > 80) stageIdx = 3;
      else if (progress > 55) stageIdx = 2;
      else if (progress > 30) stageIdx = 1;
      else stageIdx = 0;

      const currentStage = stages[Math.min(stageIdx, stages.length - 1)];

      setInstallJob({ id: job.id, fileName, progress, stage: currentStage });

      if (progress >= 100) {
        clearInterval(installTimerRef.current!);
        const label = fileName.replace(/\.apk$/i, "").split(".").pop() ?? "App";
        const pkg = fileName.replace(/\.apk$/i, "").replace(/_[\d.]+$/, "");
        const newApp: SandboxedApp = {
          id: Crypto.randomUUID(),
          packageName: pkg.includes(".") ? pkg : `com.installed.${label.toLowerCase()}`,
          label: label.charAt(0).toUpperCase() + label.slice(1),
          versionName: "1.0.0",
          versionCode: 1,
          apkPath,
          apkSizeMb: parseFloat((Math.random() * 80 + 20).toFixed(1)),
          status: "installed",
          installedAt: Date.now(),
          permissions: ["STORAGE"],
          targetSdk: 34,
          minSdk: 21,
          color: APP_COLORS[Math.floor(Math.random() * APP_COLORS.length)],
        };
        setTimeout(() => {
          addApp(newApp);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }, 400);
      }
    }, 400);
  };

  const handlePickAPK = async () => {
    try {
      setPicking(true);
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: false,
      });
      if (!result.canceled && result.assets.length > 0) {
        const file = result.assets[0];
        const name = file.name ?? "unknown.apk";
        if (!name.toLowerCase().endsWith(".apk")) {
          Alert.alert("Invalid File", "Please select a valid .apk file.");
          return;
        }
        runInstall(name, file.uri);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch {
      Alert.alert("Error", "Could not open file picker.");
    } finally {
      setPicking(false);
    }
  };

  const handleDemoInstall = (apkName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    runInstall(apkName, `/sdcard/Download/${apkName}`);
  };

  const isDone = installJob?.stage === "done";
  const isInstalling = installJob && installJob.stage !== "done" && installJob.stage !== "failed";

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>APK Installer</Text>
            <Text style={styles.subtitle}>Install apps into the sandbox container</Text>
          </View>
        </View>

        <Pressable
          style={[styles.dropZone, isInstalling && styles.dropZoneDisabled]}
          onPress={isInstalling ? undefined : handlePickAPK}
          disabled={picking || !!isInstalling}
        >
          <Ionicons name="folder-open-outline" size={36} color={isInstalling ? C.textMuted : C.accent} />
          <Text style={[styles.dropZoneTitle, isInstalling && { color: C.textMuted }]}>
            {picking ? "Opening picker..." : "Browse for APK"}
          </Text>
          <Text style={styles.dropZoneSub}>Tap to select a .apk file from your device</Text>
          <View style={styles.dropZoneBadge}>
            <Text style={styles.dropZoneBadgeText}>.apk</Text>
          </View>
        </Pressable>

        {installJob && (
          <View style={{ marginBottom: 20 }}>
            <Text style={styles.sectionTitle}>Installation Progress</Text>
            <InstallProgress job={installJob} />
            {isDone && (
              <Pressable style={styles.clearBtn} onPress={() => setInstallJob(null)}>
                <Text style={styles.clearBtnText}>Clear</Text>
              </Pressable>
            )}
          </View>
        )}

        <View>
          <Text style={styles.sectionTitle}>Installed ({apps.length})</Text>
          {apps.length === 0 ? (
            <View style={styles.emptySmall}>
              <Text style={styles.emptySmallText}>No apps installed yet</Text>
            </View>
          ) : (
            <View style={styles.installedList}>
              {apps.map((app, i) => (
                <React.Fragment key={app.id}>
                  <View style={styles.installedRow}>
                    <View style={[styles.installedIcon, { backgroundColor: app.color + "22", borderColor: app.color + "44" }]}>
                      <Text style={[styles.installedLetter, { color: app.color }]}>{app.label.charAt(0)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.installedLabel} numberOfLines={1}>{app.label}</Text>
                      <Text style={styles.installedPkg} numberOfLines={1}>{app.packageName}</Text>
                    </View>
                    <Text style={styles.installedSize}>{app.apkSizeMb.toFixed(0)} MB</Text>
                  </View>
                  {i < apps.length - 1 && <View style={styles.sep} />}
                </React.Fragment>
              ))}
            </View>
          )}
        </View>

        <View style={{ marginTop: 20 }}>
          <Text style={styles.sectionTitle}>Demo — Simulate Install</Text>
          <Text style={styles.demoNote}>Simulates the full installation pipeline without a real APK file</Text>
          <View style={styles.demoList}>
            {RECENT_APK_DEMOS.map((d) => (
              <Pressable
                key={d.name}
                style={[styles.demoCard, !!isInstalling && { opacity: 0.4 }]}
                onPress={() => !isInstalling && handleDemoInstall(d.name)}
                disabled={!!isInstalling}
              >
                <View style={styles.demoCardLeft}>
                  <Ionicons name="document-outline" size={18} color={C.accent} />
                  <View>
                    <Text style={styles.demoCardName} numberOfLines={1}>{d.name}</Text>
                    <Text style={styles.demoCardMeta}>{d.sizeMb} MB · {d.date}</Text>
                  </View>
                </View>
                <View style={styles.demoInstallBtn}>
                  <Ionicons name="arrow-down-circle-outline" size={22} color={C.accent} />
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingHorizontal: 18, paddingBottom: 120 },
  header: { marginTop: 8, marginBottom: 20 },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 26, color: C.text, letterSpacing: -0.5 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, marginTop: 2 },
  dropZone: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1.5,
    borderColor: "rgba(0,212,255,0.3)",
    borderStyle: "dashed",
    borderRadius: 20,
    paddingVertical: 36,
    paddingHorizontal: 20,
    backgroundColor: C.accentGlow,
    marginBottom: 24,
    position: "relative",
  },
  dropZoneDisabled: { borderColor: C.cardBorder, backgroundColor: C.card },
  dropZoneTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 17, color: C.accent },
  dropZoneSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary },
  dropZoneBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: C.surfaceElevated,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: C.cardBorder,
  },
  dropZoneBadgeText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 10, color: C.accent },
  sectionTitle: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 12,
    color: C.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  installCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 16,
    gap: 14,
  },
  installCardHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  installCardIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: C.accentGlow,
    borderWidth: 1,
    borderColor: "rgba(0,212,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  installCardIconDone: { backgroundColor: "rgba(0,230,118,0.1)", borderColor: "rgba(0,230,118,0.3)" },
  installCardIconFail: { backgroundColor: "rgba(255,71,87,0.1)", borderColor: "rgba(255,71,87,0.3)" },
  installCardFile: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14, color: C.text },
  installCardStage: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.accent, marginTop: 2 },
  installCardPct: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 18, color: C.text },
  progressTrack: { height: 5, backgroundColor: C.surfaceElevated, borderRadius: 3, overflow: "hidden" },
  progressFill: { height: 5, borderRadius: 3 },
  stagesRow: { flexDirection: "row", alignItems: "center" },
  stageChip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 5,
    paddingHorizontal: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.surfaceElevated,
  },
  stageChipActive: { borderColor: "rgba(0,212,255,0.3)", backgroundColor: C.accentGlow },
  stageChipText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 8, color: C.textMuted, textAlign: "center" },
  stageLine: { width: 4, height: 1, backgroundColor: C.cardBorder },
  clearBtn: { alignSelf: "flex-end", marginTop: 10 },
  clearBtnText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 13, color: C.textSecondary },
  installedList: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, overflow: "hidden" },
  installedRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  installedIcon: { width: 40, height: 40, borderRadius: 11, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  installedLetter: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 18 },
  installedLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14, color: C.text },
  installedPkg: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textMuted, marginTop: 1 },
  installedSize: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12, color: C.textSecondary },
  sep: { height: 1, backgroundColor: C.cardBorder, marginLeft: 66 },
  emptySmall: { alignItems: "center", paddingVertical: 20 },
  emptySmallText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, color: C.textMuted },
  demoNote: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textMuted, marginBottom: 10 },
  demoList: { gap: 8 },
  demoCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 14,
  },
  demoCardLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  demoCardName: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12, color: C.text, maxWidth: 220 },
  demoCardMeta: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textSecondary, marginTop: 2 },
  demoInstallBtn: { padding: 4 },
});
