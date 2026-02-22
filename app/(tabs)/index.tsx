import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform,
  FlatList, Alert, Modal, ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue, useAnimatedStyle,
  withSequence, withTiming, withSpring, withRepeat,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useSpace, ClonedApp } from "@/context/VMContext";

const C = Colors.dark;

function timeAgo(ts?: number) {
  if (!ts) return "Never";
  const diff = Date.now() - ts;
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

function AppAvatar({ color, label, size = 52 }: { color: string; label: string; size?: number }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size * 0.26, backgroundColor: color + "22", borderColor: color + "50" }]}>
      <Text style={[styles.avatarLetter, { color, fontSize: size * 0.42 }]}>{label.charAt(0)}</Text>
    </View>
  );
}

function RunningRing({ active }: { active: boolean }) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (active) {
      scale.value = withRepeat(withSequence(withTiming(1.5, { duration: 1000, easing: Easing.out(Easing.ease) }), withTiming(1, { duration: 0 })), -1, false);
      opacity.value = withRepeat(withSequence(withTiming(0.6, { duration: 100 }), withTiming(0, { duration: 900 })), -1, false);
    } else {
      scale.value = withTiming(1);
      opacity.value = withTiming(0);
    }
  }, [active]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  if (!active) return null;
  return <Animated.View style={[styles.runningRing, ringStyle]} />;
}

function CloneCard({ clone, onPress }: { clone: ClonedApp; onPress: () => void }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const isRunning = clone.status === "running";

  const handlePress = () => {
    scale.value = withSequence(withTiming(0.94, { duration: 70 }), withSpring(1, { damping: 14 }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Animated.View style={[styles.cloneCard, animStyle, isRunning && styles.cloneCardActive]}>
      <Pressable style={styles.cloneCardInner} onPress={handlePress}>
        <View style={styles.cloneCardTop}>
          <View style={{ position: "relative" }}>
            <RunningRing active={isRunning} />
            <AppAvatar color={clone.color} label={clone.sourceLabel} />
          </View>
          {clone.stealthMode && (
            <View style={styles.stealthBadge}>
              <Ionicons name="eye-off" size={9} color={C.textMuted} />
            </View>
          )}
          {isRunning && (
            <View style={styles.runningBadge}>
              <View style={styles.runningDot} />
            </View>
          )}
        </View>
        <Text style={styles.cloneCardLabel} numberOfLines={1}>{clone.sourceLabel}</Text>
        <View style={[styles.accountPill, { borderColor: clone.color + "50" }]}>
          <Text style={[styles.accountPillText, { color: clone.color }]}>{clone.accountLabel}</Text>
        </View>
        <Text style={styles.cloneCardMeta}>{timeAgo(clone.lastOpened)}</Text>
      </Pressable>
    </Animated.View>
  );
}

function EngineOffState({ onStart }: { onStart: () => void }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(withSequence(withTiming(1.06, { duration: 1200 }), withTiming(1, { duration: 1200 })), -1, false);
  }, []);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <View style={styles.engineOff}>
      <Animated.View style={[styles.engineOffOrb, pulseStyle]}>
        <Ionicons name="layers-outline" size={36} color={C.accent} />
      </Animated.View>
      <Text style={styles.engineOffTitle}>Virtual Space is offline</Text>
      <Text style={styles.engineOffSub}>Start the engine to run your cloned apps in an isolated environment with separate accounts and data</Text>
      <Pressable style={styles.engineOffBtn} onPress={onStart}>
        <Ionicons name="power" size={16} color={C.bg} />
        <Text style={styles.engineOffBtnText}>Start Virtual Space</Text>
      </Pressable>
    </View>
  );
}

function EmptyClones() {
  return (
    <View style={styles.emptyClones}>
      <Ionicons name="copy-outline" size={44} color={C.textMuted} />
      <Text style={styles.emptyClonesTitle}>No apps cloned yet</Text>
      <Text style={styles.emptyClonesSub}>Go to Clone tab to duplicate your apps with separate accounts</Text>
      <Pressable style={styles.emptyClonesBtn} onPress={() => router.push("/(tabs)/install")}>
        <Text style={styles.emptyClonesBtnText}>Clone your first app</Text>
        <Ionicons name="arrow-forward" size={14} color={C.accent} />
      </Pressable>
    </View>
  );
}

function CloneDetailModal({
  clone, visible, onClose, onLaunch, onStop, onRemove, onStealthToggle, spaceEnabled,
}: {
  clone: ClonedApp | null; visible: boolean; onClose: () => void;
  onLaunch: () => void; onStop: () => void; onRemove: () => void; onStealthToggle: () => void;
  spaceEnabled: boolean;
}) {
  if (!clone) return null;
  const isRunning = clone.status === "running";

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />

          <View style={styles.modalHeader}>
            <AppAvatar color={clone.color} label={clone.sourceLabel} size={56} />
            <View style={styles.modalHeaderInfo}>
              <Text style={styles.modalTitle}>{clone.sourceLabel}</Text>
              <View style={[styles.accountPill, { borderColor: clone.color + "60", alignSelf: "flex-start" }]}>
                <Text style={[styles.accountPillText, { color: clone.color }]}>{clone.accountLabel}</Text>
              </View>
              <Text style={styles.modalPkg}>{clone.sourcePackage}</Text>
            </View>
            <Pressable style={styles.modalClose} onPress={onClose}>
              <Ionicons name="close" size={18} color={C.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.modalInfoGrid}>
            <ModalInfoCell label="Status" value={isRunning ? "Running" : clone.status === "suspended" ? "Suspended" : "Idle"} highlight={isRunning} />
            <ModalInfoCell label="Storage" value={`${clone.storageUsedMb.toFixed(1)} MB`} />
            <ModalInfoCell label="Account" value={`#${clone.accountNum}`} />
            <ModalInfoCell label="Opened" value={timeAgo(clone.lastOpened)} />
          </View>

          <View style={styles.modalDivider} />

          <View style={styles.modalFeatureRow}>
            <Pressable style={styles.featureBtn} onPress={onStealthToggle}>
              <View style={[styles.featureBtnIcon, clone.stealthMode && { backgroundColor: C.accentGlow, borderColor: "rgba(0,212,255,0.3)" }]}>
                <Ionicons name={clone.stealthMode ? "eye-off" : "eye-outline"} size={18} color={clone.stealthMode ? C.accent : C.textSecondary} />
              </View>
              <Text style={styles.featureBtnText}>Stealth</Text>
              <Text style={[styles.featureBtnSub, { color: clone.stealthMode ? C.accent : C.textMuted }]}>{clone.stealthMode ? "On" : "Off"}</Text>
            </Pressable>

            <Pressable style={styles.featureBtn} onPress={() => {}}>
              <View style={styles.featureBtnIcon}>
                <Ionicons name="notifications-outline" size={18} color={C.textSecondary} />
              </View>
              <Text style={styles.featureBtnText}>Alerts</Text>
              <Text style={[styles.featureBtnSub, { color: clone.notificationsEnabled ? C.success : C.textMuted }]}>
                {clone.notificationsEnabled ? "On" : "Off"}
              </Text>
            </Pressable>

            <Pressable style={styles.featureBtn} onPress={() => {}}>
              <View style={styles.featureBtnIcon}>
                <Ionicons name="server-outline" size={18} color={C.textSecondary} />
              </View>
              <Text style={styles.featureBtnText}>Storage</Text>
              <Text style={styles.featureBtnSub}>{clone.storageUsedMb.toFixed(0)} MB</Text>
            </Pressable>
          </View>

          <View style={styles.modalActions}>
            {!spaceEnabled ? (
              <View style={styles.modalWarning}>
                <Ionicons name="warning-outline" size={13} color={C.warning} />
                <Text style={styles.modalWarningText}>Start Virtual Space to open apps</Text>
              </View>
            ) : isRunning ? (
              <Pressable style={styles.modalBtnStop} onPress={onStop}>
                <Ionicons name="stop-circle-outline" size={18} color={C.danger} />
                <Text style={[styles.modalBtnText, { color: C.danger }]}>Force Stop</Text>
              </Pressable>
            ) : (
              <Pressable style={styles.modalBtnLaunch} onPress={onLaunch}>
                <Ionicons name="play-circle" size={18} color={C.bg} />
                <Text style={[styles.modalBtnText, { color: C.bg }]}>Open in Virtual Space</Text>
              </Pressable>
            )}
            <Pressable style={styles.modalBtnRemove} onPress={onRemove}>
              <Ionicons name="trash-outline" size={14} color={C.danger} />
              <Text style={[styles.modalBtnText, { color: C.danger, fontSize: 13 }]}>Remove Clone</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ModalInfoCell({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.modalInfoCell}>
      <Text style={styles.modalInfoLabel}>{label}</Text>
      <Text style={[styles.modalInfoValue, highlight && { color: C.success }]}>{value}</Text>
    </View>
  );
}

export default function SpaceScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { spaceEnabled, setSpaceEnabled, clones, launchClone, stopClone, removeClone, toggleStealth, runningClones } = useSpace();
  const [selected, setSelected] = useState<ClonedApp | null>(null);

  const btnScale = useSharedValue(1);
  const btnStyle = useAnimatedStyle(() => ({ transform: [{ scale: btnScale.value }] }));

  const handleToggle = () => {
    btnScale.value = withSequence(withTiming(0.93, { duration: 70 }), withSpring(1));
    Haptics.impactAsync(spaceEnabled ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy);
    setSpaceEnabled(!spaceEnabled);
  };

  const handleLaunch = () => {
    if (!selected) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    launchClone(selected.id);
    setSelected(null);
  };

  const handleStop = () => {
    if (!selected) return;
    stopClone(selected.id);
    setSelected(null);
  };

  const handleRemove = () => {
    if (!selected) return;
    Alert.alert("Remove Clone", `Remove "${selected.sourceLabel} (${selected.accountLabel})" from your Virtual Space? All isolated data will be erased.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); removeClone(selected.id); setSelected(null); } },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Virtual Space</Text>
          <Text style={styles.subtitle}>
            {spaceEnabled
              ? `${clones.length} clone${clones.length !== 1 ? "s" : ""} · ${runningClones.length} running`
              : "Isolated multi-account environment"}
          </Text>
        </View>
        <Animated.View style={btnStyle}>
          <Pressable style={[styles.engineToggle, spaceEnabled && styles.engineToggleOn]} onPress={handleToggle}>
            <Ionicons name={spaceEnabled ? "power" : "power-outline"} size={14} color={spaceEnabled ? C.success : C.textSecondary} />
            <Text style={[styles.engineToggleText, spaceEnabled && { color: C.success }]}>
              {spaceEnabled ? "Running" : "Stopped"}
            </Text>
          </Pressable>
        </Animated.View>
      </View>

      {!spaceEnabled ? (
        <EngineOffState onStart={handleToggle} />
      ) : clones.length === 0 ? (
        <EmptyClones />
      ) : (
        <FlatList
          data={clones}
          keyExtractor={(c) => c.id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
          renderItem={({ item }) => (
            <CloneCard clone={item} onPress={() => setSelected(item)} />
          )}
          scrollEnabled={!!clones.length}
          showsVerticalScrollIndicator={false}
        />
      )}

      <CloneDetailModal
        clone={selected}
        visible={!!selected}
        onClose={() => setSelected(null)}
        onLaunch={handleLaunch}
        onStop={handleStop}
        onRemove={handleRemove}
        onStealthToggle={() => { if (selected) { toggleStealth(selected.id); setSelected(null); } }}
        spaceEnabled={spaceEnabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingHorizontal: 18, marginTop: 8, marginBottom: 16 },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 26, color: C.text, letterSpacing: -0.5 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, marginTop: 2 },
  engineToggle: { flexDirection: "row", alignItems: "center", gap: 5, borderWidth: 1, borderColor: C.cardBorder, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: C.card },
  engineToggleOn: { borderColor: "rgba(0,230,118,0.35)", backgroundColor: "rgba(0,230,118,0.07)" },
  engineToggleText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12, color: C.textSecondary },
  gridContent: { paddingHorizontal: 18, paddingBottom: 120 },
  gridRow: { gap: 12, marginBottom: 12 },
  cloneCard: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.cardBorder,
    overflow: "hidden",
  },
  cloneCardActive: { borderColor: "rgba(0,230,118,0.3)", backgroundColor: "rgba(0,230,118,0.04)" },
  cloneCardInner: { padding: 16, alignItems: "center", gap: 6 },
  cloneCardTop: { position: "relative", marginBottom: 2 },
  avatar: { borderWidth: 1, alignItems: "center", justifyContent: "center" },
  avatarLetter: { fontFamily: "SpaceGrotesk_700Bold" },
  stealthBadge: { position: "absolute", top: -4, right: -4, backgroundColor: C.surfaceElevated, borderRadius: 6, padding: 3, borderWidth: 1, borderColor: C.cardBorder },
  runningBadge: { position: "absolute", bottom: -2, right: -2, backgroundColor: C.card, borderRadius: 6, padding: 2 },
  runningDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.success },
  runningRing: { position: "absolute", inset: -8, borderRadius: 60, borderWidth: 1.5, borderColor: C.success },
  cloneCardLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 13, color: C.text, textAlign: "center" },
  accountPill: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  accountPillText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 10 },
  cloneCardMeta: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textMuted },
  engineOff: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40, gap: 14 },
  engineOffOrb: { width: 88, height: 88, borderRadius: 44, backgroundColor: C.accentGlow, borderWidth: 1, borderColor: "rgba(0,212,255,0.25)", alignItems: "center", justifyContent: "center" },
  engineOffTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 20, color: C.text, textAlign: "center" },
  engineOffSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, color: C.textSecondary, textAlign: "center", lineHeight: 20 },
  engineOffBtn: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: C.accent, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 28, marginTop: 6 },
  engineOffBtnText: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 15, color: C.bg },
  emptyClones: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40, gap: 10 },
  emptyClonesTitle: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 18, color: C.textSecondary },
  emptyClonesSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, color: C.textMuted, textAlign: "center", lineHeight: 20 },
  emptyClonesBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  emptyClonesBtnText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 13, color: C.accent },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "flex-end" },
  modalSheet: { backgroundColor: C.surfaceElevated, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderTopColor: C.cardBorder, paddingBottom: 34 },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: C.textMuted, alignSelf: "center", marginTop: 12, marginBottom: 4 },
  modalHeader: { flexDirection: "row", alignItems: "flex-start", gap: 14, paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: C.cardBorder },
  modalHeaderInfo: { flex: 1, gap: 5 },
  modalTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 20, color: C.text },
  modalPkg: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textMuted },
  modalClose: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.card, alignItems: "center", justifyContent: "center" },
  modalInfoGrid: { flexDirection: "row", paddingHorizontal: 20, paddingVertical: 16, gap: 0 },
  modalInfoCell: { flex: 1, alignItems: "center", gap: 3 },
  modalInfoLabel: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  modalInfoValue: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 14, color: C.text },
  modalDivider: { height: 1, backgroundColor: C.cardBorder, marginHorizontal: 20 },
  modalFeatureRow: { flexDirection: "row", paddingHorizontal: 20, paddingVertical: 16, gap: 10 },
  featureBtn: { flex: 1, alignItems: "center", gap: 6 },
  featureBtnIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder, alignItems: "center", justifyContent: "center" },
  featureBtnText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 11, color: C.text },
  featureBtnSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textMuted },
  modalActions: { paddingHorizontal: 20, paddingTop: 4, gap: 10 },
  modalWarning: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(255,179,71,0.08)", borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,179,71,0.2)", padding: 14 },
  modalWarningText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.warning, flex: 1 },
  modalBtnLaunch: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: C.accent, borderRadius: 16, paddingVertical: 14 },
  modalBtnStop: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "rgba(255,71,87,0.1)", borderRadius: 16, paddingVertical: 14, borderWidth: 1, borderColor: "rgba(255,71,87,0.3)" },
  modalBtnRemove: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10 },
  modalBtnText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 15 },
});
