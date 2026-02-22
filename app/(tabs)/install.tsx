import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform,
  TextInput, Modal, NativeModules, SectionList, Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Constants from "expo-constants";
import Animated, {
  useSharedValue, useAnimatedStyle,
  withTiming, withRepeat, withSequence, withSpring, withDelay,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useSpace, ClonedApp, CloneJob } from "@/context/VMContext";
import * as Crypto from "expo-crypto";

const C = Colors.dark;
const SCREEN_WIDTH = Dimensions.get("window").width;

// ─── Types ────────────────────────────────────────────────────────────────────

interface AppDef {
  packageName: string;
  label: string;
  category: string;
  color: string;
  icon: string;
  isSystem?: boolean;
  versionName?: string;
}

// ─── Fallback catalog (used in Expo Go / web preview) ─────────────────────────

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
  { packageName: "com.bereal.mobile", label: "BeReal", category: "Social", color: "#aaa", icon: "camera-reverse-outline", versionName: "2.8.2" },
  { packageName: "com.facebook.katana", label: "Facebook", category: "Social", color: "#1877F2", icon: "logo-facebook", versionName: "456.0.0" },
  { packageName: "com.google.android.apps.maps", label: "Google Maps", category: "Navigation", color: "#4285F4", icon: "map-outline", versionName: "11.122.0" },
  { packageName: "com.amazon.mShop.android.shopping", label: "Amazon", category: "Shopping", color: "#FF9900", icon: "storefront-outline", versionName: "25.14.0" },
  { packageName: "com.google.android.apps.photos", label: "Google Photos", category: "Photos", color: "#EA4335", icon: "images-outline", versionName: "6.76.0" },
];

const SYSTEM_APPS: AppDef[] = [
  { packageName: "com.android.settings", label: "Settings", category: "System", color: "#78909C", icon: "settings-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.phone", label: "Phone", category: "System", color: "#4CAF50", icon: "call-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.mms", label: "Messages", category: "System", color: "#2196F3", icon: "chatbubble-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.camera2", label: "Camera", category: "System", color: "#FF5722", icon: "camera-outline", isSystem: true, versionName: "14" },
  { packageName: "com.google.android.apps.wellbeing", label: "Digital Wellbeing", category: "System", color: "#00BCD4", icon: "time-outline", isSystem: true, versionName: "1.6.0" },
  { packageName: "com.android.contacts", label: "Contacts", category: "System", color: "#9C27B0", icon: "people-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.calendar", label: "Calendar", category: "System", color: "#F44336", icon: "calendar-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.calculator2", label: "Calculator", category: "System", color: "#607D8B", icon: "calculator-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.deskclock", label: "Clock", category: "System", color: "#FF9800", icon: "alarm-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.documentsui", label: "Files", category: "System", color: "#795548", icon: "folder-outline", isSystem: true, versionName: "14" },
  { packageName: "com.google.android.dialer", label: "Google Phone", category: "System", color: "#4CAF50", icon: "call-outline", isSystem: true, versionName: "114.0" },
  { packageName: "com.google.android.inputmethod.latin", label: "Gboard", category: "System", color: "#4285F4", icon: "keypad-outline", isSystem: true, versionName: "13.7.08" },
  { packageName: "com.android.systemui", label: "System UI", category: "System (core)", color: "#455A64", icon: "phone-portrait-outline", isSystem: true, versionName: "14" },
  { packageName: "com.android.launcher3", label: "Launcher", category: "System (core)", color: "#37474F", icon: "home-outline", isSystem: true, versionName: "14" },
  { packageName: "com.google.android.gms", label: "Google Play Services", category: "System (core)", color: "#4285F4", icon: "logo-google", isSystem: true, versionName: "24.10.14" },
];

// ─── Detect environment ────────────────────────────────────────────────────────
// Bug fix: replaced deprecated Constants.executionEnvironment with Constants.appOwnership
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

// ─── Account labels ────────────────────────────────────────────────────────────

const ACCOUNT_LABELS = ["Personal", "Work", "Business", "Secondary", "Alt", "Backup", "Family", "Gaming"];

const CLONE_STAGE_LABELS: Record<CloneJob["stage"], string> = {
  reading: "Reading app data...",
  isolating: "Isolating storage space...",
  account: "Setting up account container...",
  done: "Clone ready",
  failed: "Failed",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

// Bug fix: replaced infinite async loop with Reanimated composition (no memory leaks)
function ScanningState() {
  const dot1 = useSharedValue(0.3);
  const dot2 = useSharedValue(0.3);
  const dot3 = useSharedValue(0.3);

  useEffect(() => {
    dot1.value = withRepeat(
      withSequence(withTiming(1, { duration: 300 }), withTiming(0.3, { duration: 500 })),
      -1, false
    );
    dot2.value = withDelay(200, withRepeat(
      withSequence(withTiming(1, { duration: 300 }), withTiming(0.3, { duration: 500 })),
      -1, false
    ));
    dot3.value = withDelay(400, withRepeat(
      withSequence(withTiming(1, { duration: 300 }), withTiming(0.3, { duration: 500 })),
      -1, false
    ));
  }, []);

  const s1 = useAnimatedStyle(() => ({ opacity: dot1.value }));
  const s2 = useAnimatedStyle(() => ({ opacity: dot2.value }));
  const s3 = useAnimatedStyle(() => ({ opacity: dot3.value }));

  return (
    <View style={styles.scanning}>
      <View style={styles.scanningDots}>
        <Animated.View style={[styles.scanningDot, s1]} />
        <Animated.View style={[styles.scanningDot, s2]} />
        <Animated.View style={[styles.scanningDot, s3]} />
      </View>
      <Text style={styles.scanningText}>Scanning device apps...</Text>
    </View>
  );
}

function AppRow({ app, cloneCount, onClone }: { app: AppDef; cloneCount: number; onClone: () => void }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <View style={styles.appRow}>
      <View style={[styles.appRowIcon, { backgroundColor: app.color + "20", borderColor: app.color + "40" }]}>
        <Ionicons name={app.icon as any} size={22} color={app.color} />
      </View>
      <View style={styles.appRowInfo}>
        <View style={styles.appRowTitleRow}>
          <Text style={styles.appRowLabel}>{app.label}</Text>
          {app.isSystem && (
            <View style={styles.systemPill}>
              <Ionicons name="construct-outline" size={9} color="#FF9800" />
              <Text style={styles.systemPillText}>System</Text>
            </View>
          )}
        </View>
        <View style={styles.appRowMeta}>
          <Text style={styles.appRowCategory}>{app.category}</Text>
          {app.versionName && <Text style={styles.appRowVersion}>v{app.versionName}</Text>}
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

// Bug fix: moved early return into JSX to avoid violating Rules of Hooks
function CloneProgressSheet({ job, visible, onDone }: { job: CloneJob | null; visible: boolean; onDone: () => void }) {
  const isDone = job?.stage === "done";
  const shimmer = useSharedValue(0);

  useEffect(() => {
    if (!visible || !job) return;
    if (!isDone) {
      shimmer.value = withRepeat(withSequence(withTiming(1, { duration: 800 }), withTiming(0, { duration: 800 })), -1, false);
    } else {
      shimmer.value = withTiming(1);
    }
  }, [isDone, visible, job]);

  const shimStyle = useAnimatedStyle(() => ({ opacity: 0.6 + shimmer.value * 0.4 }));
  const stages: CloneJob["stage"][] = ["reading", "isolating", "account", "done"];
  const curIdx = job ? stages.indexOf(job.stage) : 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => {}}>
      <View style={styles.progressOverlay}>
        <View style={styles.progressSheet}>
          <View style={styles.progressSheetHandle} />
          {job ? (
            <>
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
                        {done ? <Ionicons name="checkmark" size={12} color={C.bg} /> : active ? (
                          <Animated.View style={[styles.progressStageActiveDot, shimStyle]} />
                        ) : <View style={styles.progressStageIdleDot} />}
                      </View>
                      <Text style={[styles.progressStageLabel, (done || isDone) && { color: C.success }, active && { color: C.accent }]}>
                        {CLONE_STAGE_LABELS[s]}
                      </Text>
                    </View>
                  );
                })}
              </View>
              {/* Bug fix: use numeric flex-based width bar instead of template literal % string */}
              <View style={styles.progressBarTrack}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      width: (SCREEN_WIDTH - 48) * (isDone ? 1 : (curIdx / (stages.length - 1)) * 0.85),
                    },
                  ]}
                />
              </View>
              {isDone && (
                <Pressable style={styles.progressDoneBtn} onPress={onDone}>
                  <Text style={styles.progressDoneBtnText}>Go to Virtual Space</Text>
                </Pressable>
              )}
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function CloneConfigModal({ app, visible, onClose, onConfirm, existingCount }: {
  app: AppDef | null; visible: boolean; onClose: () => void;
  onConfirm: (label: string, stealth: boolean) => void; existingCount: number;
}) {
  const [label, setLabel] = useState("");
  const [stealth, setStealth] = useState(false);

  // Bug fix: also reset stealth when app changes
  useEffect(() => {
    if (app) {
      setLabel(ACCOUNT_LABELS[Math.min(existingCount, ACCOUNT_LABELS.length - 1)]);
      setStealth(false);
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
            <Text style={styles.configSub}>Creates an isolated copy with its own storage, account, and session</Text>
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
              style={[styles.configConfirmBtn, { backgroundColor: app.color === "#aaa" ? C.accent : app.color }]}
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

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function CloneScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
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

  // Scan for device apps on mount
  useEffect(() => {
    setScanning(true);
    const scanDelay = setTimeout(async () => {
      const real = await queryInstalledApps();
      setDeviceApps(real);
      setScanning(false);
    }, isPreview ? 1200 : 300);
    return () => clearTimeout(scanDelay);
  }, []);

  // Bug fix: clear interval on unmount to prevent memory leaks / state updates after unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const userApps = deviceApps ?? POPULAR_APPS;

  const filteredUser = userApps.filter(
    (a) => a.label.toLowerCase().includes(query.toLowerCase()) || a.category.toLowerCase().includes(query.toLowerCase())
  );
  const filteredSystem = SYSTEM_APPS.filter(
    (a) => a.label.toLowerCase().includes(query.toLowerCase()) || a.category.toLowerCase().includes(query.toLowerCase())
  );

  const sections = [
    { title: `Installed Apps (${filteredUser.length})`, data: filteredUser, key: "user" },
    ...(showSystemApps ? [{ title: `System Apps (${filteredSystem.length})`, data: filteredSystem, key: "system" }] : []),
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

    // Bug fix: capture existingCount BEFORE the interval starts (not inside it as a stale closure)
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
          color: capturedApp.color === "#aaa" ? "#888" : capturedApp.color,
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
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Clone App</Text>
          <Text style={styles.subtitle}>
            {isPreview ? "Preview mode · Popular apps shown" : "Apps installed on this device"}
          </Text>
        </View>
        {!settings.rootEnabled && (
          <View style={styles.noRootBadge}>
            <Ionicons name="lock-closed-outline" size={11} color={C.textMuted} />
            <Text style={styles.noRootText}>No root</Text>
          </View>
        )}
        {settings.rootEnabled && (
          <View style={styles.rootBadge}>
            <Ionicons name="skull-outline" size={11} color="#FF9800" />
            <Text style={styles.rootBadgeText}>Root</Text>
          </View>
        )}
      </View>

      {/* Preview banner */}
      {isPreview && (
        <View style={styles.previewBanner}>
          <Ionicons name="phone-portrait-outline" size={14} color={C.accent} />
          <Text style={styles.previewBannerText}>
            Install on a real Android device to see your actual installed apps. Popular apps shown as preview.
          </Text>
        </View>
      )}

      {/* System apps banner when root enabled but system apps not shown */}
      {settings.rootEnabled && !settings.showSystemApps && (
        <View style={styles.rootBanner}>
          <Ionicons name="skull" size={13} color="#FF9800" />
          <Text style={styles.rootBannerText}>Root access active. Enable "Show System Apps" in Settings to see system packages.</Text>
        </View>
      )}

      {/* Search */}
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

      {/* Content */}
      {scanning ? (
        <ScanningState />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.packageName}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionHeaderText}>{section.title}</Text>
              {section.key === "system" && (
                <View style={styles.sectionRootPill}>
                  <Ionicons name="skull-outline" size={9} color="#FF9800" />
                  <Text style={styles.sectionRootText}>Requires root</Text>
                </View>
              )}
            </View>
          )}
          renderItem={({ item }) => (
            <AppRow
              app={item}
              cloneCount={getCloneCount(item.packageName)}
              onClone={() => handleClonePress(item)}
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="search-outline" size={36} color={C.textMuted} />
              <Text style={styles.emptyText}>No apps found</Text>
            </View>
          }
        />
      )}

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

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingHorizontal: 18, marginTop: 8, marginBottom: 10 },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 26, color: C.text, letterSpacing: -0.5 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, marginTop: 2 },
  noRootBadge: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderColor: C.cardBorder, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: C.card },
  noRootText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 10, color: C.textMuted },
  rootBadge: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderColor: "rgba(255,152,0,0.4)", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: "rgba(255,152,0,0.08)" },
  rootBadgeText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 10, color: "#FF9800" },
  previewBanner: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginHorizontal: 18, marginBottom: 10, backgroundColor: C.accentGlow, borderRadius: 12, borderWidth: 1, borderColor: "rgba(0,212,255,0.2)", padding: 11 },
  previewBannerText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textSecondary, flex: 1, lineHeight: 17 },
  rootBanner: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginHorizontal: 18, marginBottom: 10, backgroundColor: "rgba(255,152,0,0.07)", borderRadius: 12, borderWidth: 1, borderColor: "rgba(255,152,0,0.25)", padding: 11 },
  rootBannerText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: "#FF9800", flex: 1, lineHeight: 17 },
  searchWrap: { flexDirection: "row", alignItems: "center", marginHorizontal: 18, marginBottom: 6, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, paddingHorizontal: 12, paddingVertical: 10 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontFamily: "SpaceGrotesk_400Regular", fontSize: 14, color: C.text },
  scanning: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14 },
  scanningDots: { flexDirection: "row", gap: 8 },
  scanningDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.accent },
  scanningText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, color: C.textSecondary },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingTop: 16, paddingBottom: 8 },
  sectionHeaderText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 11, color: C.textSecondary, textTransform: "uppercase", letterSpacing: 0.8 },
  sectionRootPill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(255,152,0,0.1)", borderRadius: 6, borderWidth: 1, borderColor: "rgba(255,152,0,0.3)", paddingHorizontal: 7, paddingVertical: 3 },
  sectionRootText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 9, color: "#FF9800" },
  listContent: { paddingBottom: 120 },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: C.cardBorder, marginLeft: 82 },
  appRow: { flexDirection: "row", alignItems: "center", paddingVertical: 11, paddingHorizontal: 18, gap: 12 },
  appRowIcon: { width: 48, height: 48, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  appRowInfo: { flex: 1, gap: 3 },
  appRowTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  appRowLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14, color: C.text },
  systemPill: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(255,152,0,0.1)", borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2 },
  systemPillText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 9, color: "#FF9800" },
  appRowMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
  appRowCategory: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textMuted },
  appRowVersion: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textMuted },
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
