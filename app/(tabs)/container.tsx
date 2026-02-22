import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, Platform, Switch, Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme, ThemeMode } from "@/context/ThemeContext";
import { useSpace, SpaceSettings } from "@/context/VMContext";

function SectionHeader({ title, colors }: { title: string; colors: any }) {
  return (
    <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{title}</Text>
  );
}

function ToggleRow({
  label, description, value, onChange, icon, accentColor, danger = false, colors,
}: {
  label: string; description?: string; value: boolean; onChange: (v: boolean) => void;
  icon: string; accentColor?: string; danger?: boolean; colors: any;
}) {
  const color = danger ? colors.danger : (accentColor ?? colors.accent);
  return (
    <View style={styles.toggleRow}>
      <View style={[styles.toggleIcon, { backgroundColor: value ? color + "18" : colors.card }]}>
        <Ionicons name={icon as any} size={16} color={value ? color : colors.textSecondary} />
      </View>
      <View style={styles.toggleInfo}>
        <Text style={[styles.toggleLabel, { color: colors.text }]}>{label}</Text>
        {description ? <Text style={[styles.toggleDesc, { color: colors.textMuted }]}>{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={(v) => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onChange(v); }}
        trackColor={{ false: colors.card, true: color + "40" }}
        thumbColor={value ? color : colors.textMuted}
        ios_backgroundColor={colors.card}
      />
    </View>
  );
}

function StorageBar({ label, color, usedMb, totalMb, colors }: {
  label: string; color: string; usedMb: number; totalMb: number; colors: any;
}) {
  const pct = Math.min(1, usedMb / totalMb);
  return (
    <View style={styles.storageBarRow}>
      <View style={styles.storageBarHeader}>
        <View style={styles.storageBarLeft}>
          <View style={[styles.storageBarDot, { backgroundColor: color }]} />
          <Text style={[styles.storageBarLabel, { color: colors.text }]}>{label}</Text>
        </View>
        <Text style={[styles.storageBarValue, { color: colors.textSecondary }]}>{usedMb.toFixed(0)} MB</Text>
      </View>
      <View style={[styles.storageTrack, { backgroundColor: colors.card }]}>
        <View style={[styles.storageFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

function AppearanceSegment({ colors, isDark }: { colors: any; isDark: boolean }) {
  const { mode, setMode } = useTheme();

  const segments: { key: ThemeMode; icon: string; label: string }[] = [
    { key: "day", icon: "sunny", label: "Day" },
    { key: "system", icon: "phone-portrait-outline", label: "Auto" },
    { key: "night", icon: "moon", label: "Night" },
  ];

  return (
    <View style={[styles.segmentControl, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      {segments.map(({ key, icon, label }) => {
        const active = mode === key;
        return (
          <Pressable
            key={key}
            style={[
              styles.segment,
              active && { backgroundColor: colors.accent, borderRadius: 12 },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setMode(key);
            }}
          >
            <Ionicons name={icon as any} size={14} color={active ? "#fff" : colors.textSecondary} />
            <Text style={[styles.segmentText, { color: active ? "#fff" : colors.textSecondary }]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function InfoRow({ label, value, highlight, highlightColor, colors }: {
  label: string; value: string; highlight?: boolean; highlightColor?: string; colors: any;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoRowLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.infoRowValue, { color: highlight ? (highlightColor ?? colors.success) : colors.text }]}>
        {value}
      </Text>
    </View>
  );
}

function HowItWorksItem({ icon, text, colors }: { icon: string; text: string; colors: any }) {
  return (
    <View style={styles.howItem}>
      <Ionicons name={icon as any} size={14} color={colors.accent} style={{ marginTop: 1 }} />
      <Text style={[styles.howItemText, { color: colors.textSecondary }]}>{text}</Text>
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { colors, isDark } = useTheme();
  const { settings, setSettings, clones, totalStorageMb, spaceEnabled, removeAllClones } = useSpace();
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const update = (patch: Partial<SpaceSettings>) => setSettings({ ...settings, ...patch });

  const confirmClearData = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    removeAllClones();
    setShowClearConfirm(false);
  };

  const uniqueApps = [...new Map(clones.map((c) => [c.sourcePackage, c])).values()];

  return (
    <View style={[styles.container, { backgroundColor: colors.bg, paddingTop: topPad }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Virtual environment configuration</Text>
          </View>
          <View style={[
            styles.statusBadge,
            {
              backgroundColor: spaceEnabled ? colors.success + "14" : colors.card,
              borderColor: spaceEnabled ? colors.success + "40" : colors.cardBorder,
            },
          ]}>
            <View style={[styles.statusDot, { backgroundColor: spaceEnabled ? colors.success : colors.textMuted }]} />
            <Text style={[styles.statusText, { color: spaceEnabled ? colors.success : colors.textSecondary }]}>
              {spaceEnabled ? "Running" : "Stopped"}
            </Text>
          </View>
        </View>

        <SectionHeader title="Appearance" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.appearanceRow}>
            <View style={styles.appearanceLeft}>
              <View style={[styles.appearanceIcon, { backgroundColor: colors.accent + "18" }]}>
                <Ionicons name="color-palette-outline" size={16} color={colors.accent} />
              </View>
              <View>
                <Text style={[styles.toggleLabel, { color: colors.text }]}>Theme</Text>
                <Text style={[styles.toggleDesc, { color: colors.textMuted }]}>Display style preference</Text>
              </View>
            </View>
            <AppearanceSegment colors={colors} isDark={isDark} />
          </View>
        </View>

        <SectionHeader title="Virtual Space" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <ToggleRow
            label="Auto-Start"
            description="Start Virtual Space when device boots"
            value={settings.autoStart}
            onChange={(v) => update({ autoStart: v })}
            icon="power-outline"
            colors={colors}
          />
          <View style={[styles.divider, { backgroundColor: colors.separator }]} />
          <ToggleRow
            label="Data Isolation"
            description="Each clone has completely separate storage, preventing data cross-contamination"
            value={settings.dataIsolation}
            onChange={(v) => update({ dataIsolation: v })}
            icon="server-outline"
            colors={colors}
          />
          <View style={[styles.divider, { backgroundColor: colors.separator }]} />
          <ToggleRow
            label="Notification Mirror"
            description="Receive notifications from all cloned apps independently"
            value={settings.notificationMirror}
            onChange={(v) => update({ notificationMirror: v })}
            icon="notifications-outline"
            accentColor="#FF9F0A"
            colors={colors}
          />
        </View>

        <SectionHeader title="Privacy" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <ToggleRow
            label="Global Stealth Mode"
            description="Hide all cloned app icons from your device launcher"
            value={settings.stealthMode}
            onChange={(v) => update({ stealthMode: v })}
            icon="eye-off-outline"
            colors={colors}
          />
          <View style={[styles.divider, { backgroundColor: colors.separator }]} />
          <ToggleRow
            label="Lock Virtual Space"
            description="Require biometric or PIN to open Virtual Space"
            value={settings.lockEnabled}
            onChange={(v) => update({ lockEnabled: v })}
            icon="lock-closed-outline"
            colors={colors}
          />
          {settings.lockEnabled && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.separator }]} />
              <View style={styles.lockTypeRow}>
                <Text style={[styles.lockTypeLabel, { color: colors.textSecondary }]}>Lock Type</Text>
                <View style={styles.lockTypePills}>
                  {(["face", "fingerprint", "pin"] as SpaceSettings["lockType"][]).map((t) => (
                    <Pressable
                      key={t}
                      style={[
                        styles.lockTypePill,
                        {
                          backgroundColor: settings.lockType === t ? colors.accentGlow : colors.card,
                          borderColor: settings.lockType === t ? colors.accent + "55" : colors.cardBorder,
                        },
                      ]}
                      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); update({ lockType: t }); }}
                    >
                      <Ionicons
                        name={t === "face" ? "scan-outline" : t === "fingerprint" ? "finger-print-outline" : "keypad-outline"}
                        size={13}
                        color={settings.lockType === t ? colors.accent : colors.textSecondary}
                      />
                      <Text style={[styles.lockTypePillText, { color: settings.lockType === t ? colors.accent : colors.textSecondary }]}>
                        {t === "face" ? "Face" : t === "fingerprint" ? "Fingerprint" : "PIN"}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </>
          )}
        </View>

        <SectionHeader title="Root Access" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <ToggleRow
            label="Enable Root Access"
            description="Grant VirtuSpace elevated permissions. Required for system app cloning and deeper isolation."
            value={settings.rootEnabled}
            onChange={(v) => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              update({ rootEnabled: v, ...(!v ? { showSystemApps: false } : {}) });
            }}
            icon="skull-outline"
            accentColor="#FF9F0A"
            colors={colors}
          />
          {settings.rootEnabled && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.separator }]} />
              <View style={[styles.rootWarning, { backgroundColor: "#FF9F0A10" }]}>
                <Ionicons name="warning-outline" size={13} color="#FF9F0A" />
                <Text style={styles.rootWarningText}>
                  Root access allows system-level operations but may void device warranty and reduce security. Use with caution.
                </Text>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.separator }]} />
              <ToggleRow
                label="Show System Apps"
                description="List system and core Android apps in the Clone catalog"
                value={settings.showSystemApps}
                onChange={(v) => update({ showSystemApps: v })}
                icon="construct-outline"
                accentColor="#FF9F0A"
                colors={colors}
              />
            </>
          )}
        </View>

        <SectionHeader title="Storage" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.storageSummary}>
            <View style={styles.storageSummaryLeft}>
              <Text style={[styles.storageTotalValue, { color: colors.text }]}>{totalStorageMb.toFixed(0)} MB</Text>
              <Text style={[styles.storageTotalLabel, { color: colors.textSecondary }]}>
                Total across {clones.length} clone{clones.length !== 1 ? "s" : ""}
              </Text>
            </View>
            <Ionicons name="folder-open-outline" size={26} color={colors.textMuted} />
          </View>
          {uniqueApps.length > 0 && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.separator }]} />
              <View style={styles.storageBars}>
                {uniqueApps.map((app) => {
                  const appTotal = clones.filter((c) => c.sourcePackage === app.sourcePackage).reduce((s, c) => s + c.storageUsedMb, 0);
                  return (
                    <StorageBar key={app.sourcePackage} label={app.sourceLabel} color={app.color} usedMb={appTotal} totalMb={totalStorageMb || 100} colors={colors} />
                  );
                })}
              </View>
            </>
          )}
          <View style={[styles.divider, { backgroundColor: colors.separator }]} />
          <Pressable style={styles.clearDataBtn} onPress={() => setShowClearConfirm(true)}>
            <Ionicons name="trash-outline" size={15} color={colors.danger} />
            <Text style={[styles.clearDataText, { color: colors.danger }]}>Clear All Clone Data</Text>
          </Pressable>
        </View>

        <SectionHeader title="About" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <InfoRow label="Engine" value="VirtuSpace v3.1.0" colors={colors} />
          <View style={[styles.divider, { backgroundColor: colors.separator }]} />
          <InfoRow label="Clones" value={String(clones.length)} colors={colors} />
          <View style={[styles.divider, { backgroundColor: colors.separator }]} />
          <InfoRow label="Isolation" value={settings.dataIsolation ? "Full (userspace)" : "Partial"} colors={colors} />
          <View style={[styles.divider, { backgroundColor: colors.separator }]} />
          <InfoRow label="Multi-Account" value="Supported" highlight colors={colors} />
          <View style={[styles.divider, { backgroundColor: colors.separator }]} />
          <InfoRow
            label="Root Access"
            value={settings.rootEnabled ? "Enabled" : "Disabled"}
            highlight={settings.rootEnabled}
            highlightColor="#FF9F0A"
            colors={colors}
          />
        </View>

        <View style={[styles.howItWorksCard, { backgroundColor: colors.accentGlow, borderColor: colors.accent + "28" }]}>
          <Text style={[styles.howItWorksTitle, { color: colors.accent }]}>How Virtual Space Works</Text>
          <View style={styles.howItWorksList}>
            <HowItWorksItem icon="copy-outline" text="Creates an isolated copy of any app with its own account and data" colors={colors} />
            <HowItWorksItem icon="shield-checkmark-outline" text="Data isolation prevents cross-contamination between clones" colors={colors} />
            <HowItWorksItem icon="people-outline" text="Multi-account support: run two WhatsApps, two Instagrams, and more" colors={colors} />
            <HowItWorksItem icon="eye-off-outline" text="Stealth mode hides cloned apps from your main launcher" colors={colors} />
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={showClearConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowClearConfirm(false)}
      >
        <View style={[styles.confirmOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.confirmBox, { borderColor: colors.glassBorder }]}>
            <BlurView intensity={isDark ? 80 : 90} tint={isDark ? "dark" : "light"} style={StyleSheet.absoluteFill} />
            <View style={styles.confirmContent}>
              <View style={[styles.confirmIconWrap, { backgroundColor: colors.danger + "14", borderColor: colors.danger + "30" }]}>
                <Ionicons name="trash" size={24} color={colors.danger} />
              </View>
              <Text style={[styles.confirmTitle, { color: colors.text }]}>Clear All Clone Data?</Text>
              <Text style={[styles.confirmDesc, { color: colors.textSecondary }]}>
                This will permanently erase all storage data for every cloned app. Their accounts will be logged out.
              </Text>
              <View style={styles.confirmActions}>
                <Pressable
                  style={[styles.confirmCancel, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                  onPress={() => setShowClearConfirm(false)}
                >
                  <Text style={[styles.confirmCancelText, { color: colors.textSecondary }]}>Cancel</Text>
                </Pressable>
                <Pressable style={[styles.confirmDelete, { backgroundColor: colors.danger }]} onPress={confirmClearData}>
                  <Text style={styles.confirmDeleteText}>Clear All</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 18, paddingBottom: 120 },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start",
    marginTop: 8, marginBottom: 20,
  },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 28, letterSpacing: -0.6 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, marginTop: 2 },
  statusBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderWidth: 1, borderRadius: 22, paddingHorizontal: 13, paddingVertical: 8,
  },
  statusDot: { width: 7, height: 7, borderRadius: 3.5 },
  statusText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12 },
  sectionTitle: {
    fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 11,
    textTransform: "uppercase", letterSpacing: 0.9,
    marginBottom: 9, marginTop: 6,
  },
  card: {
    borderRadius: 20, borderWidth: 1, overflow: "hidden", marginBottom: 20,
  },
  divider: { height: 1 },

  appearanceRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 14, paddingVertical: 14, gap: 12,
  },
  appearanceLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  appearanceIcon: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  segmentControl: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1, borderRadius: 14, padding: 3, gap: 2,
  },
  segment: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 7,
  },
  segmentText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12 },

  toggleRow: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 14, paddingVertical: 14, gap: 13,
  },
  toggleIcon: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  toggleInfo: { flex: 1 },
  toggleLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14 },
  toggleDesc: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, marginTop: 2, lineHeight: 15 },

  lockTypeRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 14, paddingVertical: 13,
  },
  lockTypeLabel: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 13 },
  lockTypePills: { flexDirection: "row", gap: 6 },
  lockTypePill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7,
  },
  lockTypePillText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 11 },

  rootWarning: {
    flexDirection: "row", alignItems: "flex-start", gap: 9,
    paddingHorizontal: 14, paddingVertical: 11,
  },
  rootWarningText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: "#FF9F0A", flex: 1, lineHeight: 18 },

  storageSummary: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 14, paddingVertical: 14,
  },
  storageSummaryLeft: { gap: 2 },
  storageTotalValue: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 24, letterSpacing: -0.5 },
  storageTotalLabel: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12 },
  storageBars: { paddingHorizontal: 14, paddingVertical: 12, gap: 11 },
  storageBarRow: { gap: 6 },
  storageBarHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  storageBarLeft: { flexDirection: "row", alignItems: "center", gap: 7 },
  storageBarDot: { width: 8, height: 8, borderRadius: 4 },
  storageBarLabel: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 13 },
  storageBarValue: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12 },
  storageTrack: { height: 3, borderRadius: 2, overflow: "hidden" },
  storageFill: { height: 3, borderRadius: 2 },

  clearDataBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 7, paddingVertical: 15,
  },
  clearDataText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14 },

  infoRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 14,
  },
  infoRowLabel: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13 },
  infoRowValue: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 13 },

  howItWorksCard: {
    borderRadius: 20, borderWidth: 1, padding: 18, marginBottom: 8,
  },
  howItWorksTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 14, marginBottom: 13 },
  howItWorksList: { gap: 11 },
  howItem: { flexDirection: "row", gap: 11, alignItems: "flex-start" },
  howItemText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, flex: 1, lineHeight: 18 },

  confirmOverlay: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  confirmBox: {
    borderRadius: 26, borderWidth: 1, overflow: "hidden", width: "100%",
  },
  confirmContent: { padding: 26, alignItems: "center", gap: 10 },
  confirmIconWrap: {
    width: 60, height: 60, borderRadius: 20, borderWidth: 1,
    alignItems: "center", justifyContent: "center", marginBottom: 6,
  },
  confirmTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 19, textAlign: "center", letterSpacing: -0.3 },
  confirmDesc: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, textAlign: "center", lineHeight: 20, marginBottom: 6 },
  confirmActions: { flexDirection: "row", gap: 10, width: "100%" },
  confirmCancel: {
    flex: 1, alignItems: "center", justifyContent: "center",
    paddingVertical: 15, borderRadius: 16, borderWidth: 1,
  },
  confirmCancelText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 15 },
  confirmDelete: {
    flex: 1, alignItems: "center", justifyContent: "center",
    paddingVertical: 15, borderRadius: 16,
  },
  confirmDeleteText: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 15, color: "#fff" },
});
