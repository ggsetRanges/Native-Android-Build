import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, Platform, Switch, Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useSpace, SpaceSettings } from "@/context/VMContext";

const C = Colors.dark;

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function ToggleRow({
  label, description, value, onChange, icon, accentColor = C.accent, danger = false,
}: {
  label: string; description?: string; value: boolean; onChange: (v: boolean) => void;
  icon: string; accentColor?: string; danger?: boolean;
}) {
  const color = danger ? C.danger : accentColor;
  return (
    <View style={styles.toggleRow}>
      <View style={[styles.toggleIcon, { backgroundColor: value ? `${color}15` : C.surfaceElevated }]}>
        <Ionicons name={icon as any} size={15} color={value ? color : C.textSecondary} />
      </View>
      <View style={styles.toggleInfo}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {description ? <Text style={styles.toggleDesc}>{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={(v) => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onChange(v); }}
        trackColor={{ false: C.surfaceElevated, true: `${color}35` }}
        thumbColor={value ? color : C.textMuted}
        ios_backgroundColor={C.surfaceElevated}
      />
    </View>
  );
}

function StorageBar({ label, color, usedMb, totalMb }: { label: string; color: string; usedMb: number; totalMb: number }) {
  const pct = Math.min(1, usedMb / totalMb);
  return (
    <View style={styles.storageBarRow}>
      <View style={styles.storageBarHeader}>
        <View style={styles.storageBarLeft}>
          <View style={[styles.storageBarDot, { backgroundColor: color }]} />
          <Text style={styles.storageBarLabel}>{label}</Text>
        </View>
        <Text style={styles.storageBarValue}>{usedMb.toFixed(0)} MB</Text>
      </View>
      <View style={styles.storageTrack}>
        <View style={[styles.storageFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { settings, setSettings, clones, totalStorageMb, spaceEnabled, removeAllClones } = useSpace();
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const update = (patch: Partial<SpaceSettings>) => setSettings({ ...settings, ...patch });

  const handleClearData = () => setShowClearConfirm(true);

  const confirmClearData = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    removeAllClones();
    setShowClearConfirm(false);
  };

  const uniqueApps = [...new Map(clones.map((c) => [c.sourcePackage, c])).values()];

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Space Settings</Text>
            <Text style={styles.subtitle}>Virtual environment configuration</Text>
          </View>
          <View style={[styles.statusBadge, spaceEnabled && styles.statusBadgeOn]}>
            <View style={[styles.statusDot, { backgroundColor: spaceEnabled ? C.success : C.textMuted }]} />
            <Text style={[styles.statusText, { color: spaceEnabled ? C.success : C.textSecondary }]}>
              {spaceEnabled ? "Running" : "Stopped"}
            </Text>
          </View>
        </View>

        <SectionHeader title="Virtual Space" />
        <View style={styles.card}>
          <ToggleRow
            label="Auto-Start"
            description="Start Virtual Space when device boots"
            value={settings.autoStart}
            onChange={(v) => update({ autoStart: v })}
            icon="power-outline"
          />
          <View style={styles.divider} />
          <ToggleRow
            label="Data Isolation"
            description="Each clone has completely separate storage, preventing data cross-contamination"
            value={settings.dataIsolation}
            onChange={(v) => update({ dataIsolation: v })}
            icon="server-outline"
          />
          <View style={styles.divider} />
          <ToggleRow
            label="Notification Mirror"
            description="Receive notifications from all cloned apps independently"
            value={settings.notificationMirror}
            onChange={(v) => update({ notificationMirror: v })}
            icon="notifications-outline"
            accentColor="#FFB347"
          />
        </View>

        <SectionHeader title="Privacy" />
        <View style={styles.card}>
          <ToggleRow
            label="Global Stealth Mode"
            description="Hide all cloned app icons from your device launcher"
            value={settings.stealthMode}
            onChange={(v) => update({ stealthMode: v })}
            icon="eye-off-outline"
          />
          <View style={styles.divider} />
          <ToggleRow
            label="Lock Virtual Space"
            description="Require biometric or PIN to open Virtual Space"
            value={settings.lockEnabled}
            onChange={(v) => update({ lockEnabled: v })}
            icon="lock-closed-outline"
          />
          {settings.lockEnabled && (
            <>
              <View style={styles.divider} />
              <View style={styles.lockTypeRow}>
                <Text style={styles.lockTypeLabel}>Lock Type</Text>
                <View style={styles.lockTypePills}>
                  {(["face", "fingerprint", "pin"] as SpaceSettings["lockType"][]).map((t) => (
                    <Pressable
                      key={t}
                      style={[styles.lockTypePill, settings.lockType === t && styles.lockTypePillActive]}
                      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); update({ lockType: t }); }}
                    >
                      <Ionicons
                        name={t === "face" ? "scan-outline" : t === "fingerprint" ? "finger-print-outline" : "keypad-outline"}
                        size={13}
                        color={settings.lockType === t ? C.accent : C.textSecondary}
                      />
                      <Text style={[styles.lockTypePillText, settings.lockType === t && { color: C.accent }]}>
                        {t === "face" ? "Face" : t === "fingerprint" ? "Fingerprint" : "PIN"}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </>
          )}
        </View>

        <SectionHeader title="Root Access" />
        <View style={styles.card}>
          <ToggleRow
            label="Enable Root Access"
            description="Grant VirtuSpace elevated permissions. Required for system app cloning and deeper isolation."
            value={settings.rootEnabled}
            onChange={(v) => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              update({ rootEnabled: v, ...(!v ? { showSystemApps: false } : {}) });
            }}
            icon="skull-outline"
            accentColor="#FF9800"
          />
          {settings.rootEnabled && (
            <>
              <View style={styles.divider} />
              <View style={styles.rootWarning}>
                <Ionicons name="warning-outline" size={13} color="#FF9800" />
                <Text style={styles.rootWarningText}>
                  Root access allows system-level operations but may void device warranty and reduce security. Use with caution.
                </Text>
              </View>
              <View style={styles.divider} />
              <ToggleRow
                label="Show System Apps"
                description="List system and core Android apps in the Clone catalog (not recommended)"
                value={settings.showSystemApps}
                onChange={(v) => update({ showSystemApps: v })}
                icon="construct-outline"
                accentColor="#FF9800"
              />
            </>
          )}
        </View>

        <SectionHeader title="Storage" />
        <View style={styles.card}>
          <View style={styles.storageSummary}>
            <View style={styles.storageSummaryLeft}>
              <Text style={styles.storageTotalValue}>{totalStorageMb.toFixed(0)} MB</Text>
              <Text style={styles.storageTotalLabel}>Total used across {clones.length} clone{clones.length !== 1 ? "s" : ""}</Text>
            </View>
            <Ionicons name="folder-outline" size={28} color={C.textMuted} />
          </View>
          {uniqueApps.length > 0 && (
            <>
              <View style={styles.divider} />
              <View style={styles.storageBars}>
                {uniqueApps.map((app) => {
                  const appTotal = clones.filter((c) => c.sourcePackage === app.sourcePackage).reduce((s, c) => s + c.storageUsedMb, 0);
                  return (
                    <StorageBar key={app.sourcePackage} label={app.sourceLabel} color={app.color} usedMb={appTotal} totalMb={totalStorageMb || 100} />
                  );
                })}
              </View>
            </>
          )}
          <View style={styles.divider} />
          <Pressable style={styles.clearDataBtn} onPress={handleClearData}>
            <Ionicons name="trash-outline" size={14} color={C.danger} />
            <Text style={styles.clearDataText}>Clear All Clone Data</Text>
          </Pressable>
        </View>

        <SectionHeader title="About" />
        <View style={styles.card}>
          <InfoRow label="Engine" value="VirtuSpace v3.1.0" />
          <View style={styles.divider} />
          <InfoRow label="Clones" value={String(clones.length)} />
          <View style={styles.divider} />
          <InfoRow label="Isolation" value={settings.dataIsolation ? "Full (userspace)" : "Partial"} />
          <View style={styles.divider} />
          <InfoRow label="Multi-Account" value="Supported" highlight />
          <View style={styles.divider} />
          <InfoRow label="Root Access" value={settings.rootEnabled ? "Enabled" : "Disabled"} highlight={settings.rootEnabled} highlightColor="#FF9800" />
        </View>

        <View style={styles.howItWorksCard}>
          <Text style={styles.howItWorksTitle}>How Virtual Space Works</Text>
          <View style={styles.howItWorksList}>
            <HowItWorksItem icon="copy-outline" text="Creates an isolated copy of any app with its own account and data" />
            <HowItWorksItem icon="shield-checkmark-outline" text="Data isolation prevents cross-contamination between clones" />
            <HowItWorksItem icon="people-outline" text="Multi-account support: run two WhatsApps, two Instagrams, and more" />
            <HowItWorksItem icon="eye-off-outline" text="Stealth mode hides cloned apps from your main launcher" />
          </View>
        </View>
      </ScrollView>

      <Modal visible={showClearConfirm} transparent animationType="fade" onRequestClose={() => setShowClearConfirm(false)}>
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmBox}>
            <View style={styles.confirmIconWrap}>
              <Ionicons name="trash" size={26} color={C.danger} />
            </View>
            <Text style={styles.confirmTitle}>Clear All Clone Data?</Text>
            <Text style={styles.confirmDesc}>
              This will permanently erase all storage data for every cloned app. Their accounts will be logged out.
            </Text>
            <View style={styles.confirmActions}>
              <Pressable style={styles.confirmCancel} onPress={() => setShowClearConfirm(false)}>
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.confirmDelete} onPress={confirmClearData}>
                <Text style={styles.confirmDeleteText}>Clear All</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function InfoRow({ label, value, highlight, highlightColor }: { label: string; value: string; highlight?: boolean; highlightColor?: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoRowLabel}>{label}</Text>
      <Text style={[styles.infoRowValue, highlight && { color: highlightColor ?? C.success }]}>{value}</Text>
    </View>
  );
}

function HowItWorksItem({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.howItem}>
      <Ionicons name={icon as any} size={14} color={C.accent} style={{ marginTop: 1 }} />
      <Text style={styles.howItemText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingHorizontal: 18, paddingBottom: 120 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginTop: 8, marginBottom: 20 },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 26, color: C.text, letterSpacing: -0.5 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, marginTop: 2 },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: C.cardBorder, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: C.card },
  statusBadgeOn: { borderColor: "rgba(0,230,118,0.35)", backgroundColor: "rgba(0,230,118,0.07)" },
  statusDot: { width: 7, height: 7, borderRadius: 3.5 },
  statusText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12 },
  sectionTitle: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12, color: C.textSecondary, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10, marginTop: 4 },
  card: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, overflow: "hidden", marginBottom: 20 },
  divider: { height: 1, backgroundColor: C.cardBorder },
  toggleRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 14, gap: 12 },
  toggleIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  toggleInfo: { flex: 1 },
  toggleLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14, color: C.text },
  toggleDesc: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textMuted, marginTop: 2, lineHeight: 15 },
  lockTypeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 13 },
  lockTypeLabel: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 13, color: C.textSecondary },
  lockTypePills: { flexDirection: "row", gap: 6 },
  lockTypePill: { flexDirection: "row", alignItems: "center", gap: 5, borderWidth: 1, borderColor: C.cardBorder, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: C.surfaceElevated },
  lockTypePillActive: { borderColor: "rgba(0,212,255,0.4)", backgroundColor: C.accentGlow },
  lockTypePillText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 11, color: C.textSecondary },
  rootWarning: { flexDirection: "row", alignItems: "flex-start", gap: 8, paddingVertical: 4 },
  rootWarningText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: "#FF9800", flex: 1, lineHeight: 17 },
  storageSummary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 14 },
  storageSummaryLeft: { gap: 2 },
  storageTotalValue: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 22, color: C.text },
  storageTotalLabel: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textSecondary },
  storageBars: { paddingHorizontal: 14, paddingVertical: 12, gap: 10 },
  storageBarRow: { gap: 5 },
  storageBarHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  storageBarLeft: { flexDirection: "row", alignItems: "center", gap: 6 },
  storageBarDot: { width: 8, height: 8, borderRadius: 4 },
  storageBarLabel: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12, color: C.text },
  storageBarValue: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12, color: C.textSecondary },
  storageTrack: { height: 4, backgroundColor: C.surfaceElevated, borderRadius: 2, overflow: "hidden" },
  storageFill: { height: 4, borderRadius: 2 },
  clearDataBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 14 },
  clearDataText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14, color: C.danger },
  infoRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 13 },
  infoRowLabel: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, color: C.textSecondary },
  infoRowValue: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 13, color: C.text },
  howItWorksCard: { backgroundColor: C.accentGlow, borderRadius: 16, borderWidth: 1, borderColor: "rgba(0,212,255,0.2)", padding: 16, marginBottom: 8 },
  howItWorksTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 14, color: C.accent, marginBottom: 12 },
  howItWorksList: { gap: 10 },
  howItem: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  howItemText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, flex: 1, lineHeight: 18 },
  confirmOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.78)", alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  confirmBox: { backgroundColor: C.surfaceElevated, borderRadius: 22, borderWidth: 1, borderColor: C.cardBorder, padding: 24, width: "100%", alignItems: "center", gap: 10 },
  confirmIconWrap: { width: 56, height: 56, borderRadius: 18, backgroundColor: "rgba(255,71,87,0.12)", borderWidth: 1, borderColor: "rgba(255,71,87,0.25)", alignItems: "center", justifyContent: "center", marginBottom: 4 },
  confirmTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 18, color: C.text, textAlign: "center" },
  confirmDesc: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, color: C.textSecondary, textAlign: "center", lineHeight: 20, marginBottom: 6 },
  confirmActions: { flexDirection: "row", gap: 10, width: "100%" },
  confirmCancel: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, backgroundColor: C.card },
  confirmCancelText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 15, color: C.textSecondary },
  confirmDelete: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 14, backgroundColor: C.danger },
  confirmDeleteText: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 15, color: "#fff" },
});
