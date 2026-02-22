import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  FlatList,
  Alert,
  Modal,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
  FadeIn,
  FadeOut,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useVM, SandboxedApp } from "@/context/VMContext";

const C = Colors.dark;

function AppIcon({ color, label }: { color: string; label: string }) {
  const letter = label.charAt(0).toUpperCase();
  return (
    <View style={[styles.appIconBg, { backgroundColor: color + "22", borderColor: color + "44" }]}>
      <Text style={[styles.appIconLetter, { color }]}>{letter}</Text>
    </View>
  );
}

function StatusDot({ status }: { status: SandboxedApp["status"] }) {
  const color =
    status === "running" ? C.success : status === "suspended" ? C.warning : status === "failed" ? C.danger : C.textMuted;
  return <View style={[styles.statusDot, { backgroundColor: color }]} />;
}

function AppCard({
  app,
  onPress,
  onLongPress,
}: {
  app: SandboxedApp;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePress = () => {
    scale.value = withSequence(withTiming(0.93, { duration: 80 }), withSpring(1, { damping: 12 }));
    onPress();
  };

  const statusLabel =
    app.status === "running" ? "Running" : app.status === "suspended" ? "Suspended" : app.status === "failed" ? "Failed" : "Installed";

  return (
    <Animated.View style={animStyle}>
      <Pressable style={styles.appCard} onPress={handlePress} onLongPress={onLongPress}>
        <AppIcon color={app.color} label={app.label} />
        <View style={styles.appCardInfo}>
          <View style={styles.appCardTitleRow}>
            <Text style={styles.appCardLabel} numberOfLines={1}>{app.label}</Text>
            <StatusDot status={app.status} />
          </View>
          <Text style={styles.appCardPkg} numberOfLines={1}>{app.packageName}</Text>
          <View style={styles.appCardMeta}>
            <Text style={styles.appCardMetaText}>v{app.versionName}</Text>
            <Text style={styles.appCardMetaDot}>·</Text>
            <Text style={styles.appCardMetaText}>{app.apkSizeMb.toFixed(1)} MB</Text>
            <Text style={styles.appCardMetaDot}>·</Text>
            <Text style={[styles.appCardMetaText, { color: app.status === "running" ? C.success : app.status === "suspended" ? C.warning : C.textMuted }]}>
              {statusLabel}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
      </Pressable>
    </Animated.View>
  );
}

function AppDetailModal({
  app,
  visible,
  onClose,
  onLaunch,
  onStop,
  onUninstall,
  containerRunning,
}: {
  app: SandboxedApp | null;
  visible: boolean;
  onClose: () => void;
  onLaunch: () => void;
  onStop: () => void;
  onUninstall: () => void;
  containerRunning: boolean;
}) {
  if (!app) return null;
  const isRunning = app.status === "running";

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />

          <View style={styles.modalHeader}>
            <AppIcon color={app.color} label={app.label} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.modalTitle}>{app.label}</Text>
              <Text style={styles.modalPkg}>{app.packageName}</Text>
            </View>
            <Pressable onPress={onClose} style={styles.modalClose}>
              <Ionicons name="close" size={20} color={C.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
            <View style={styles.modalSection}>
              <View style={styles.infoGrid}>
                <InfoCell label="Version" value={app.versionName} />
                <InfoCell label="Target SDK" value={String(app.targetSdk)} />
                <InfoCell label="Min SDK" value={String(app.minSdk)} />
                <InfoCell label="APK Size" value={`${app.apkSizeMb.toFixed(1)} MB`} />
                {app.status === "running" && app.memoryMb && (
                  <InfoCell label="Memory" value={`${app.memoryMb} MB`} />
                )}
                {app.status === "running" && app.pid && (
                  <InfoCell label="PID" value={String(app.pid)} />
                )}
              </View>
            </View>

            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>Permissions</Text>
              <View style={styles.permissionsWrap}>
                {app.permissions.map((p) => (
                  <View key={p} style={styles.permChip}>
                    <Ionicons name="shield-checkmark-outline" size={10} color={C.warning} />
                    <Text style={styles.permText}>{p}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>APK Path</Text>
              <View style={styles.pathBox}>
                <Ionicons name="folder-outline" size={13} color={C.accent} />
                <Text style={styles.pathText} numberOfLines={2}>{app.apkPath}</Text>
              </View>
            </View>
          </ScrollView>

          <View style={styles.modalActions}>
            {!containerRunning ? (
              <View style={styles.modalWarning}>
                <Ionicons name="warning-outline" size={13} color={C.warning} />
                <Text style={styles.modalWarningText}>Start the container to launch apps</Text>
              </View>
            ) : isRunning ? (
              <Pressable style={[styles.modalBtn, styles.modalBtnDanger]} onPress={onStop}>
                <Ionicons name="stop-circle-outline" size={18} color={C.danger} />
                <Text style={[styles.modalBtnText, { color: C.danger }]}>Force Stop</Text>
              </Pressable>
            ) : (
              <Pressable style={[styles.modalBtn, styles.modalBtnPrimary]} onPress={onLaunch}>
                <Ionicons name="play-circle-outline" size={18} color={C.bg} />
                <Text style={[styles.modalBtnText, { color: C.bg }]}>Launch in Container</Text>
              </Pressable>
            )}
            <Pressable style={styles.modalBtnUninstall} onPress={onUninstall}>
              <Ionicons name="trash-outline" size={16} color={C.danger} />
              <Text style={[styles.modalBtnText, { color: C.danger, fontSize: 13 }]}>Uninstall</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoCell}>
      <Text style={styles.infoCellLabel}>{label}</Text>
      <Text style={styles.infoCellValue}>{value}</Text>
    </View>
  );
}

export default function AppsScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { apps, containerRunning, setContainerRunning, launchApp, stopApp, removeApp, runningApps } = useVM();
  const [selectedApp, setSelectedApp] = useState<SandboxedApp | null>(null);

  const toggleContainer = () => {
    Haptics.impactAsync(containerRunning ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy);
    setContainerRunning(!containerRunning);
  };

  const handleLaunch = () => {
    if (!selectedApp) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    launchApp(selectedApp.id);
    setSelectedApp(null);
  };

  const handleStop = () => {
    if (!selectedApp) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    stopApp(selectedApp.id);
    setSelectedApp(null);
  };

  const handleUninstall = () => {
    if (!selectedApp) return;
    Alert.alert(
      "Uninstall App",
      `Remove "${selectedApp.label}" from the container?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Uninstall",
          style: "destructive",
          onPress: () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            removeApp(selectedApp.id);
            setSelectedApp(null);
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>VirtuSpace</Text>
          <Text style={styles.subtitle}>{apps.length} app{apps.length !== 1 ? "s" : ""} installed</Text>
        </View>
        <Pressable
          style={[styles.containerToggle, containerRunning && styles.containerToggleActive]}
          onPress={toggleContainer}
        >
          <View style={[styles.containerDot, { backgroundColor: containerRunning ? C.success : C.textMuted }]} />
          <Text style={[styles.containerToggleText, containerRunning && { color: C.success }]}>
            {containerRunning ? "Running" : "Stopped"}
          </Text>
        </Pressable>
      </View>

      {!containerRunning && (
        <Pressable style={styles.startBanner} onPress={toggleContainer}>
          <Ionicons name="play-circle" size={22} color={C.accent} />
          <View style={{ flex: 1 }}>
            <Text style={styles.startBannerTitle}>Container is offline</Text>
            <Text style={styles.startBannerSub}>Tap to boot the sandbox environment</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={C.accent} />
        </Pressable>
      )}

      {runningApps.length > 0 && (
        <View style={styles.runningBar}>
          <View style={styles.runningDot} />
          <Text style={styles.runningBarText}>{runningApps.length} app{runningApps.length !== 1 ? "s" : ""} running in container</Text>
        </View>
      )}

      {apps.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="apps-outline" size={52} color={C.textMuted} />
          <Text style={styles.emptyTitle}>No apps installed</Text>
          <Text style={styles.emptySub}>Go to Install tab to add APKs to your container</Text>
        </View>
      ) : (
        <FlatList
          data={apps}
          keyExtractor={(a) => a.id}
          renderItem={({ item }) => (
            <AppCard
              app={item}
              onPress={() => setSelectedApp(item)}
              onLongPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setSelectedApp(item);
              }}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!apps.length}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
        />
      )}

      <AppDetailModal
        app={selectedApp}
        visible={!!selectedApp}
        onClose={() => setSelectedApp(null)}
        onLaunch={handleLaunch}
        onStop={handleStop}
        onUninstall={handleUninstall}
        containerRunning={containerRunning}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 18,
    marginBottom: 14,
    marginTop: 8,
  },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 26, color: C.text, letterSpacing: -0.5 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, marginTop: 2 },
  containerToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: C.cardBorder,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: C.card,
  },
  containerToggleActive: { borderColor: "rgba(0,230,118,0.35)", backgroundColor: "rgba(0,230,118,0.07)" },
  containerDot: { width: 7, height: 7, borderRadius: 3.5 },
  containerToggleText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12, color: C.textSecondary },
  startBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "rgba(0,212,255,0.2)",
    borderRadius: 14,
    backgroundColor: C.accentGlow,
    padding: 14,
  },
  startBannerTitle: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14, color: C.text },
  startBannerSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textSecondary, marginTop: 1 },
  runningBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginHorizontal: 18,
    marginBottom: 10,
    backgroundColor: "rgba(0,230,118,0.06)",
    borderWidth: 1,
    borderColor: "rgba(0,230,118,0.2)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  runningDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: C.success },
  runningBarText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12, color: C.success },
  listContent: { paddingHorizontal: 18, paddingBottom: 120 },
  sep: { height: 1, backgroundColor: C.cardBorder, marginLeft: 80 },
  appCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    gap: 14,
  },
  appIconBg: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  appIconLetter: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 22 },
  appCardInfo: { flex: 1, gap: 3 },
  appCardTitleRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  appCardLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 15, color: C.text, flex: 1 },
  statusDot: { width: 7, height: 7, borderRadius: 3.5 },
  appCardPkg: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textSecondary },
  appCardMeta: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 1 },
  appCardMetaText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textMuted },
  appCardMetaDot: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textMuted },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 18, color: C.textSecondary },
  emptySub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, color: C.textMuted, textAlign: "center", lineHeight: 20 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: C.surfaceElevated,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderTopColor: C.cardBorder,
    maxHeight: "85%",
    paddingBottom: 34,
  },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: C.textMuted, alignSelf: "center", marginTop: 12, marginBottom: 8 },
  modalHeader: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.cardBorder },
  modalTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 18, color: C.text },
  modalPkg: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textSecondary, marginTop: 2 },
  modalClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.card, alignItems: "center", justifyContent: "center" },
  modalSection: { paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.cardBorder },
  modalSectionTitle: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 11, color: C.textSecondary, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 10 },
  infoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  infoCell: { backgroundColor: C.card, borderRadius: 10, borderWidth: 1, borderColor: C.cardBorder, padding: 10, minWidth: "30%" },
  infoCellLabel: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  infoCellValue: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 14, color: C.text, marginTop: 2 },
  permissionsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  permChip: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(255,179,71,0.1)", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: "rgba(255,179,71,0.25)" },
  permText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 10, color: C.warning },
  pathBox: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: C.card, borderRadius: 10, borderWidth: 1, borderColor: C.cardBorder, padding: 10 },
  pathText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textSecondary, flex: 1 },
  modalActions: { paddingHorizontal: 20, paddingTop: 16, gap: 10 },
  modalWarning: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(255,179,71,0.08)", borderRadius: 12, borderWidth: 1, borderColor: "rgba(255,179,71,0.2)", padding: 13 },
  modalWarningText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.warning, flex: 1 },
  modalBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14 },
  modalBtnPrimary: { backgroundColor: C.accent },
  modalBtnDanger: { backgroundColor: "rgba(255,71,87,0.1)", borderWidth: 1, borderColor: "rgba(255,71,87,0.3)" },
  modalBtnText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 15 },
  modalBtnUninstall: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10 },
});
