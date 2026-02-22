import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform,
  TextInput, Modal, NativeModules, SectionList, Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import Constants from "expo-constants";
import Animated, {
  useSharedValue, useAnimatedStyle,
  withTiming, withRepeat, withSequence, withSpring, withDelay,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/context/ThemeContext";
import { useSpace, ClonedApp, CloneJob } from "@/context/VMContext";
import * as Crypto from "expo-crypto";

const SCREEN_WIDTH = Dimensions.get("window").width;

interface AppDef {
  packageName: string;
  label: string;
  category: string;
  color: string;
  icon: string;
  isSystem?: boolean;
  versionName?: string;
}

const POPULAR_APPS: AppDef[] = [
  { packageName: "com.whatsapp", label: "WhatsApp", category: "Messaging", color: "#25D366", icon: "chatbubbles-outline", versionName: "2.24.6" },
  { packageName: "com.instagram.android", label: "Instagram", category: "Social", color: "#E1306C", icon: "camera-outline", versionName: "320.0.0" },
  { packageName: "org.telegram.messenger", label: "Telegram", category: "Messaging", color: "#0088CC", icon: "paper-plane-outline", versionName: "10.11.1" },
  { packageName: "com.facebook.orca", label: "Messenger", category: "Messaging", color: "#0084FF", icon: "chatbubble-ellipses-outline", versionName: "432.0.0" },
  { packageName: "com.zhiliaoapp.musically", label: "TikTok", category: "Social", color: "#FF0050", icon: "musical-notes-outline", versionName: "32.5.3" },
  { packageName: "com.snapchat.android", label: "Snapchat", category: "Social", color: "#FFFC00", icon: "happy-outline", versionName: "12.81.0" },
  { packageName: "com.twitter.android", label: "X (Twitter)", category: "Social", color: "#1DA1F2", icon: "logo-twitter", versionName: "10.32.0" },
  { packageName: "com.discord", label: "Discord", category: "Communication", color: "#5865F2", icon: "headset-outline", versionName: "205.18" },
  { packageName: "jp.naver.line.android", label: "LINE", category: "Messaging", color: "#00B900", icon: "chatbubbles-outline", versionName: "14.3.1" },
  { packageName: "com.tencent.mm", label: "WeChat", category: "Messaging", color: "#07C160", icon: "chatbox-ellipses-outline", versionName: "8.0.43" },
  { packageName: "com.google.android.youtube", label: "YouTube", category: "Video", color: "#FF0000", icon: "logo-youtube", versionName: "19.11.34" },
  { packageName: "com.google.android.gm", label: "Gmail", category: "Productivity", color: "#EA4335", icon: "mail-outline", versionName: "2024.03.17" },
  { packageName: "com.spotify.music", label: "Spotify", category: "Music", color: "#1DB954", icon: "musical-note-outline", versionName: "8.9.36" },
  { packageName: "com.netflix.mediaclient", label: "Netflix", category: "Video", color: "#E50914", icon: "film-outline", versionName: "8.88.0" },
  { packageName: "com.paypal.android.p2pmobile", label: "PayPal", category: "Finance", color: "#0070BA", icon: "card-outline", versionName: "8.62.0" },
  { packageName: "com.ubercab", label: "Uber", category: "Transport", color: "#276EF1", icon: "car-outline", versionName: "4.482.10003" },
  { packageName: "com.linkedin.android", label: "LinkedIn", category: "Productivity", color: "#0A66C2", icon: "briefcase-outline", versionName: "4.1.912" },
  { packageName: "com.pinterest", label: "Pinterest", category: "Social", color: "#E60023", icon: "images-outline", versionName: "11.29.0" },
  { packageName: "com.reddit.frontpage", label: "Reddit", category: "Social", color: "#FF4500", icon: "logo-reddit", versionName: "2024.13.0" },
  { packageName: "com.bereal.mobile", label: "BeReal", category: "Social", color: "#888888", icon: "camera-reverse-outline", versionName: "2.8.2" },
  { packageName: "com.facebook.katana", label: "Facebook", category: "Social", color: "#1877F2", icon: "logo-facebook", versionName: "456.0.0" },
  { packageName: "com.google.android.apps.maps", label: "Google Maps", category: "Navigation", color: "#4285F4", icon: "map-outline", versionName: "11.122.0" },
  { packageName: "com.amazon.mShop.android.shopping", label: "Amazon", category: "Shopping", color: "#FF9900", icon: "storefront-outline", versionName: "25.14.0" },
];

const SYSTEM_APPS: AppDef[] = [
  { packageName: "com.android.settings", label: "Settings", category: "System", color: "#78909C", icon: "settings-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.phone", label: "Phone", category: "System", color: "#4CAF50", icon: "call-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.mms", label: "Messages", category: "System", color: "#2196F3", icon: "chatbubble-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.camera2", label: "Camera", category: "System", color: "#FF5722", icon: "camera-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.contacts", label: "Contacts", category: "System", color: "#9C27B0", icon: "people-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.calendar", label: "Calendar", category: "System", color: "#F44336", icon: "calendar-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.calculator2", label: "Calculator", category: "System", color: "#607D8B", icon: "calculator-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.deskclock", label: "Clock", category: "System", color: "#FF9800", icon: "alarm-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.documentsui", label: "Files", category: "System", color: "#795548", icon: "folder-outline", isSystem: true, versionName: "14" },
  { packageName: "com.google.android.gms", label: "Play Services", category: "System (core)", color: "#4285F4", icon: "logo-google", isSystem: true, versionName: "24.10.14" },
];

function isExpoGo(): boolean {
  const ownership = (Constants as any).appOwnership;
  if (ownership) return ownership === "expo";
  return (Constants.executionEnvironment as string) === "storeClient";
}

async function queryInstalledApps(): Promise<AppDef[] | null> {
  if (Platform.OS !== "android") return null;
  if (isExpoGo()) return null;
  try {
    const { InstalledApps } = NativeModules;
    if (!InstalledApps?.getApps) return null;
    const raw = await InstalledApps.getApps({ includeSystem: false });
    return raw.map((a: any) => ({
      packageName: a.packageName,
      label: a.appName ?? a.packageName,
      category: "Installed",
      color: a.color ?? "#607D8B",
      icon: "apps-outline",
      versionName: a.versionName,
    }));
  } catch {
    return null;
  }
}

const ACCOUNT_LABELS = ["Personal", "Work", "Business", "Secondary", "Alt", "Backup", "Family", "Gaming"];

const CLONE_STAGE_LABELS: Record<CloneJob["stage"], string> = {
  reading: "Reading app data...",
  isolating: "Isolating storage space...",
  account: "Setting up account container...",
  done: "Clone ready",
  failed: "Failed",
};

function ScanningState({ colors }: { colors: any }) {
  const dot1 = useSharedValue(0.3);
  const dot2 = useSharedValue(0.3);
  const dot3 = useSharedValue(0.3);

  useEffect(() => {
    const seq = withRepeat(withSequence(withTiming(1, { duration: 320 }), withTiming(0.3, { duration: 520 })), -1, false);
    dot1.value = seq;
    dot2.value = withDelay(210, withRepeat(withSequence(withTiming(1, { duration: 320 }), withTiming(0.3, { duration: 520 })), -1, false));
    dot3.value = withDelay(420, withRepeat(withSequence(withTiming(1, { duration: 320 }), withTiming(0.3, { duration: 520 })), -1, false));
  }, []);

  const s1 = useAnimatedStyle(() => ({ opacity: dot1.value }));
  const s2 = useAnimatedStyle(() => ({ opacity: dot2.value }));
  const s3 = useAnimatedStyle(() => ({ opacity: dot3.value }));

  return (
    <View style={styles.scanning}>
      <View style={styles.scanningDots}>
        <Animated.View style={[styles.scanningDot, { backgroundColor: colors.accent }, s1]} />
        <Animated.View style={[styles.scanningDot, { backgroundColor: colors.accent }, s2]} />
        <Animated.View style={[styles.scanningDot, { backgroundColor: colors.accent }, s3]} />
      </View>
      <Text style={[styles.scanningText, { color: colors.textSecondary }]}>Scanning device apps...</Text>
    </View>
  );
}

function AppRow({ app, cloneCount, onClone, colors }: {
  app: AppDef; cloneCount: number; onClone: () => void; colors: any;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <View style={[styles.appRow, { borderBottomColor: colors.separator }]}>
      <View style={[styles.appRowIcon, { backgroundColor: app.color + "1A", borderColor: app.color + "35" }]}>
        <Ionicons name={app.icon as any} size={20} color={app.color} />
      </View>
      <View style={styles.appRowInfo}>
        <View style={styles.appRowTitleRow}>
          <Text style={[styles.appRowLabel, { color: colors.text }]}>{app.label}</Text>
          {app.isSystem && (
            <View style={[styles.systemPill, { backgroundColor: "#FF9F0A14", borderColor: "#FF9F0A35" }]}>
              <Ionicons name="construct-outline" size={8} color="#FF9F0A" />
              <Text style={styles.systemPillText}>System</Text>
            </View>
          )}
        </View>
        <View style={styles.appRowMeta}>
          <Text style={[styles.appRowCategory, { color: colors.textMuted }]}>{app.category}</Text>
          {app.versionName && (
            <Text style={[styles.appRowVersion, { color: colors.textMuted }]}>v{app.versionName}</Text>
          )}
          {cloneCount > 0 && (
            <View style={[styles.cloneCountBadge, { borderColor: app.color + "50", backgroundColor: app.color + "12" }]}>
              <Text style={[styles.cloneCountText, { color: app.color }]}>
                {cloneCount} clone{cloneCount !== 1 ? "s" : ""}
              </Text>
            </View>
          )}
        </View>
      </View>
      <Animated.View style={animStyle}>
        <Pressable
          style={[styles.cloneBtn, { backgroundColor: colors.accent }]}
          onPress={() => {
            scale.value = withSequence(withTiming(0.88, { duration: 80 }), withSpring(1, { damping: 16 }));
            onClone();
          }}
        >
          <Ionicons name="copy" size={12} color="#fff" />
          <Text style={styles.cloneBtnText}>Clone</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

function CloneProgressSheet({ job, visible, onDone, colors, isDark }: {
  job: CloneJob | null; visible: boolean; onDone: () => void; colors: any; isDark: boolean;
}) {
  const isDone = job?.stage === "done";
  const shimmer = useSharedValue(0);

  useEffect(() => {
    if (!visible || !job) return;
    if (!isDone) {
      shimmer.value = withRepeat(
        withSequence(withTiming(1, { duration: 800 }), withTiming(0, { duration: 800 })),
        -1, false
      );
    } else {
      shimmer.value = withTiming(1);
    }
  }, [isDone, visible, job]);

  const shimStyle = useAnimatedStyle(() => ({ opacity: 0.55 + shimmer.value * 0.45 }));
  const stages: CloneJob["stage"][] = ["reading", "isolating", "account", "done"];
  const curIdx = job ? stages.indexOf(job.stage) : 0;
  const barWidth = isDone ? (SCREEN_WIDTH - 56) : (SCREEN_WIDTH - 56) * (curIdx / (stages.length - 1)) * 0.88;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => {}}>
      <View style={[styles.progressOverlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.progressSheet, { borderColor: colors.glassBorder }]}>
          <BlurView intensity={isDark ? 80 : 90} tint={isDark ? "dark" : "light"} style={StyleSheet.absoluteFill} />
          <View style={styles.progressContent}>
            <View style={[styles.progressSheetHandle, { backgroundColor: colors.textQuaternary }]} />
            {job ? (
              <>
                <View style={styles.progressHeader}>
                  <Text style={[styles.progressTitle, { color: colors.text }]}>
                    {isDone ? "Clone Ready" : "Cloning App..."}
                  </Text>
                  <Text style={[styles.progressSub, { color: colors.textSecondary }]}>{job.appLabel}</Text>
                </View>
                <View style={styles.progressStages}>
                  {stages.map((s, i) => {
                    const done = i < curIdx || isDone;
                    const active = i === curIdx && !isDone;
                    return (
                      <View key={s} style={styles.progressStageRow}>
                        <View style={[
                          styles.progressStageCircle,
                          { borderColor: colors.cardBorder, backgroundColor: colors.card },
                          done && { backgroundColor: colors.success, borderColor: colors.success },
                          active && { borderColor: colors.accent },
                        ]}>
                          {done ? (
                            <Ionicons name="checkmark" size={11} color="#fff" />
                          ) : active ? (
                            <Animated.View style={[styles.progressStageActiveDot, { backgroundColor: colors.accent }, shimStyle]} />
                          ) : (
                            <View style={[styles.progressStageIdleDot, { backgroundColor: colors.textMuted }]} />
                          )}
                        </View>
                        <Text style={[
                          styles.progressStageLabel,
                          { color: colors.textMuted },
                          done && { color: colors.success },
                          active && { color: colors.accent },
                        ]}>
                          {CLONE_STAGE_LABELS[s]}
                        </Text>
                      </View>
                    );
                  })}
                </View>
                <View style={[styles.progressBarTrack, { backgroundColor: colors.card }]}>
                  <View style={[styles.progressBarFill, { width: barWidth, backgroundColor: colors.accent }]} />
                </View>
                {isDone && (
                  <Pressable style={[styles.progressDoneBtn, { backgroundColor: colors.accent }]} onPress={onDone}>
                    <Text style={styles.progressDoneBtnText}>Go to Virtual Space</Text>
                  </Pressable>
                )}
              </>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function CloneConfigModal({ app, visible, onClose, onConfirm, existingCount, colors, isDark }: {
  app: AppDef | null; visible: boolean; onClose: () => void;
  onConfirm: (label: string, stealth: boolean) => void;
  existingCount: number; colors: any; isDark: boolean;
}) {
  const [label, setLabel] = useState("");
  const [stealth, setStealth] = useState(false);

  useEffect(() => {
    if (app) {
      setLabel(ACCOUNT_LABELS[Math.min(existingCount, ACCOUNT_LABELS.length - 1)]);
      setStealth(false);
    }
  }, [app, existingCount]);

  if (!app) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.configOverlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.configSheet, { borderColor: colors.glassBorder }]}>
          <BlurView intensity={isDark ? 80 : 90} tint={isDark ? "dark" : "light"} style={StyleSheet.absoluteFill} />
          <View style={styles.configContent}>
            <View style={[styles.progressSheetHandle, { backgroundColor: colors.textQuaternary }]} />
            <View style={styles.configHeader}>
              <View style={[styles.configAppIcon, { backgroundColor: app.color + "1A", borderColor: app.color + "35" }]}>
                <Ionicons name={app.icon as any} size={28} color={app.color} />
              </View>
              <Text style={[styles.configTitle, { color: colors.text }]}>Clone {app.label}</Text>
              <Text style={[styles.configSub, { color: colors.textSecondary }]}>
                Creates an isolated copy with its own storage, account, and session
              </Text>
            </View>
            <View style={styles.configSection}>
              <Text style={[styles.configSectionLabel, { color: colors.textSecondary }]}>Account Label</Text>
              <TextInput
                style={[styles.configInput, {
                  backgroundColor: colors.card,
                  borderColor: colors.cardBorder,
                  color: colors.text,
                }]}
                value={label}
                onChangeText={setLabel}
                placeholder="e.g. Personal, Work, Alt..."
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.accent}
              />
            </View>
            <View style={styles.configSection}>
              <Text style={[styles.configSectionLabel, { color: colors.textSecondary }]}>Quick Labels</Text>
              <View style={styles.labelChips}>
                {ACCOUNT_LABELS.slice(0, 6).map((l) => (
                  <Pressable
                    key={l}
                    style={[
                      styles.labelChip,
                      {
                        borderColor: label === l ? colors.accent : colors.cardBorder,
                        backgroundColor: label === l ? colors.accentGlow : colors.card,
                      },
                    ]}
                    onPress={() => setLabel(l)}
                  >
                    <Text style={[styles.labelChipText, { color: label === l ? colors.accent : colors.textSecondary }]}>{l}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <Pressable
              style={[styles.stealthRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
              onPress={() => setStealth(!stealth)}
            >
              <View style={styles.stealthRowLeft}>
                <View style={[styles.stealthIcon, {
                  backgroundColor: stealth ? colors.accentGlow : colors.surfaceElevated,
                  borderColor: stealth ? colors.accent + "55" : colors.cardBorder,
                }]}>
                  <Ionicons name="eye-off-outline" size={15} color={stealth ? colors.accent : colors.textSecondary} />
                </View>
                <View>
                  <Text style={[styles.stealthLabel, { color: colors.text }]}>Stealth Mode</Text>
                  <Text style={[styles.stealthDesc, { color: colors.textMuted }]}>Hide from main launcher</Text>
                </View>
              </View>
              <View style={[styles.stealthToggleBox, {
                backgroundColor: stealth ? colors.accent : colors.surfaceElevated,
                borderColor: stealth ? colors.accent : colors.cardBorder,
              }]}>
                <Ionicons name={stealth ? "checkmark" : "close"} size={12} color={stealth ? "#fff" : colors.textMuted} />
              </View>
            </Pressable>
            <View style={styles.configActions}>
              <Pressable
                style={[styles.configCancelBtn, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                onPress={onClose}
              >
                <Text style={[styles.configCancelText, { color: colors.textSecondary }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.configConfirmBtn, { backgroundColor: app.color === "#888888" ? colors.accent : app.color }]}
                onPress={() => { if (label.trim()) onConfirm(label.trim(), stealth); }}
              >
                <Ionicons name="copy" size={14} color="#fff" />
                <Text style={styles.configConfirmText}>Start Cloning</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function CloneScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { colors, isDark } = useTheme();
  const { clones, addClone, cloneJob, setCloneJob, settings } = useSpace();

  const [query, setQuery] = useState("");
  const [selectedApp, setSelectedApp] = useState<AppDef | null>(null);
  const [showConfig, setShowConfig] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [scanning, setScanning] = useState(true);
  const [deviceApps, setDeviceApps] = useState<AppDef[] | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isPreview = Platform.OS !== "android" || isExpoGo();
  const showSystemApps = settings.rootEnabled && settings.showSystemApps;

  useEffect(() => {
    setScanning(true);
    const scanDelay = setTimeout(async () => {
      const real = await queryInstalledApps();
      setDeviceApps(real);
      setScanning(false);
    }, isPreview ? 1200 : 300);
    return () => clearTimeout(scanDelay);
  }, []);

  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const userApps = deviceApps ?? POPULAR_APPS;

  const filteredUser = userApps.filter(
    (a) => a.label.toLowerCase().includes(query.toLowerCase()) || a.category.toLowerCase().includes(query.toLowerCase())
  );
  const filteredSystem = SYSTEM_APPS.filter(
    (a) => a.label.toLowerCase().includes(query.toLowerCase()) || a.category.toLowerCase().includes(query.toLowerCase())
  );

  const sections = [
    { title: `Installed Apps  ${filteredUser.length}`, data: filteredUser, key: "user" },
    ...(showSystemApps ? [{ title: `System Apps  ${filteredSystem.length}`, data: filteredSystem, key: "system" }] : []),
  ];

  const getCloneCount = useCallback(
    (pkg: string) => clones.filter((c) => c.sourcePackage === pkg).length,
    [clones]
  );

  const handleClonePress = (app: AppDef) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedApp(app);
    setShowConfig(true);
  };

  const handleConfirm = (label: string, stealth: boolean) => {
    if (!selectedApp) return;
    const existingCount = getCloneCount(selectedApp.packageName);
    const capturedApp = selectedApp;

    setShowConfig(false);
    setShowProgress(true);

    const stages: CloneJob["stage"][] = ["reading", "isolating", "account", "done"];
    let idx = 0;
    const jobId = Crypto.randomUUID();
    setCloneJob({ id: jobId, appLabel: capturedApp.label, progress: 0, stage: "reading" });

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      idx++;
      if (idx >= stages.length) {
        clearInterval(timerRef.current!);
        timerRef.current = null;
        const newClone: ClonedApp = {
          id: Crypto.randomUUID(),
          sourcePackage: capturedApp.packageName,
          sourceLabel: capturedApp.label,
          category: capturedApp.category,
          accountNum: existingCount + 1,
          accountLabel: label,
          color: capturedApp.color === "#888888" ? "#888" : capturedApp.color,
          status: "idle",
          storageUsedMb: parseFloat((Math.random() * 20 + 5).toFixed(1)),
          createdAt: Date.now(),
          stealthMode: stealth,
          notificationsEnabled: true,
        };
        addClone(newClone);
        setCloneJob({ id: jobId, appLabel: capturedApp.label, progress: 100, stage: "done" });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setCloneJob({ id: jobId, appLabel: capturedApp.label, progress: Math.round((idx / stages.length) * 100), stage: stages[idx] });
      }
    }, 900);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg, paddingTop: topPad }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.title, { color: colors.text }]}>Clone App</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {isPreview ? "Preview mode  · Popular apps shown" : "Apps installed on this device"}
          </Text>
        </View>
        {!settings.rootEnabled && (
          <View style={[styles.noRootBadge, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Ionicons name="lock-closed" size={11} color={colors.textMuted} />
            <Text style={[styles.noRootText, { color: colors.textMuted }]}>No Root</Text>
          </View>
        )}
      </View>

      <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Ionicons name="search" size={15} color={colors.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          value={query}
          onChangeText={setQuery}
          placeholder="Search apps..."
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.accent}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery("")}>
            <Ionicons name="close-circle" size={16} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      {scanning ? (
        <ScanningState colors={colors} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.packageName}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionHeaderText, { color: colors.textSecondary }]}>
                {section.title}
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <AppRow
              app={item}
              cloneCount={getCloneCount(item.packageName)}
              colors={colors}
              onClone={() => handleClonePress(item)}
            />
          )}
        />
      )}

      <CloneConfigModal
        app={selectedApp}
        visible={showConfig}
        onClose={() => setShowConfig(false)}
        onConfirm={handleConfirm}
        existingCount={selectedApp ? getCloneCount(selectedApp.packageName) : 0}
        colors={colors}
        isDark={isDark}
      />

      <CloneProgressSheet
        job={cloneJob}
        visible={showProgress}
        onDone={() => { setShowProgress(false); }}
        colors={colors}
        isDark={isDark}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start",
    paddingHorizontal: 20, marginTop: 8, marginBottom: 14,
  },
  headerLeft: { flex: 1 },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 28, letterSpacing: -0.6 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, marginTop: 2 },
  noRootBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6,
  },
  noRootText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 11 },
  searchBar: {
    flexDirection: "row", alignItems: "center", gap: 9,
    marginHorizontal: 18, marginBottom: 16,
    borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11,
  },
  searchInput: { flex: 1, fontFamily: "SpaceGrotesk_400Regular", fontSize: 14 },
  listContent: { paddingBottom: 120 },
  sectionHeader: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  sectionHeaderText: {
    fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 11,
    textTransform: "uppercase", letterSpacing: 0.8,
  },
  appRow: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 20,
    paddingVertical: 11, gap: 13, borderBottomWidth: 1,
  },
  appRowIcon: {
    width: 44, height: 44, borderRadius: 14, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  appRowInfo: { flex: 1 },
  appRowTitleRow: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 3 },
  appRowLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14 },
  appRowMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  appRowCategory: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11 },
  appRowVersion: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11 },
  systemPill: {
    flexDirection: "row", alignItems: "center", gap: 4,
    borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2,
  },
  systemPillText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 9, color: "#FF9F0A", textTransform: "uppercase", letterSpacing: 0.4 },
  cloneCountBadge: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  cloneCountText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 10 },
  cloneBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12,
  },
  cloneBtnText: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 12, color: "#fff" },
  scanning: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14 },
  scanningDots: { flexDirection: "row", gap: 7 },
  scanningDot: { width: 8, height: 8, borderRadius: 4 },
  scanningText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 14 },

  progressOverlay: { flex: 1, justifyContent: "flex-end" },
  progressSheet: {
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    borderWidth: 1, overflow: "hidden",
  },
  progressContent: { padding: 24 },
  progressSheetHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 20 },
  progressHeader: { alignItems: "center", marginBottom: 24, gap: 5 },
  progressTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 20, letterSpacing: -0.3 },
  progressSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13 },
  progressStages: { gap: 13, marginBottom: 24 },
  progressStageRow: { flexDirection: "row", alignItems: "center", gap: 13 },
  progressStageCircle: {
    width: 26, height: 26, borderRadius: 13, borderWidth: 1.5,
    alignItems: "center", justifyContent: "center",
  },
  progressStageActiveDot: { width: 8, height: 8, borderRadius: 4 },
  progressStageIdleDot: { width: 8, height: 8, borderRadius: 4, opacity: 0.35 },
  progressStageLabel: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 14 },
  progressBarTrack: { height: 4, borderRadius: 2, overflow: "hidden", marginBottom: 24 },
  progressBarFill: { height: 4, borderRadius: 2 },
  progressDoneBtn: {
    alignItems: "center", justifyContent: "center", paddingVertical: 15, borderRadius: 16,
  },
  progressDoneBtnText: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 16, color: "#fff" },

  configOverlay: { flex: 1, justifyContent: "flex-end" },
  configSheet: {
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    borderWidth: 1, overflow: "hidden",
  },
  configContent: { padding: 22 },
  configHeader: { alignItems: "center", gap: 8, marginBottom: 22 },
  configAppIcon: {
    width: 72, height: 72, borderRadius: 22, borderWidth: 1,
    alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  configTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 20, letterSpacing: -0.3 },
  configSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, textAlign: "center", lineHeight: 19 },
  configSection: { marginBottom: 16 },
  configSectionLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 11, textTransform: "uppercase", letterSpacing: 0.7, marginBottom: 9 },
  configInput: {
    borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12,
    fontFamily: "SpaceGrotesk_400Regular", fontSize: 15,
  },
  labelChips: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  labelChip: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 7 },
  labelChipText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 13 },
  stealthRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 18,
  },
  stealthRowLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  stealthIcon: {
    width: 36, height: 36, borderRadius: 11, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  stealthLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14 },
  stealthDesc: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, marginTop: 1 },
  stealthToggleBox: {
    width: 28, height: 28, borderRadius: 9, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  configActions: { flexDirection: "row", gap: 10 },
  configCancelBtn: {
    flex: 1, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderRadius: 16, paddingVertical: 15,
  },
  configCancelText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 15 },
  configConfirmBtn: {
    flex: 2, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, borderRadius: 16, paddingVertical: 15,
  },
  configConfirmText: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 15, color: "#fff" },
});
