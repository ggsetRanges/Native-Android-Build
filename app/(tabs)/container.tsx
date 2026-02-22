import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Switch,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useVM, ContainerConfig } from "@/context/VMContext";

const C = Colors.dark;

const ANDROID_VERSIONS = [
  { label: "Android 14 (API 34)", version: "14", sdk: 34 },
  { label: "Android 13 (API 33)", version: "13", sdk: 33 },
  { label: "Android 12 (API 32)", version: "12", sdk: 32 },
  { label: "Android 11 (API 30)", version: "11", sdk: 30 },
];

const CPU_OPTIONS = [1, 2, 4];
const MEMORY_OPTIONS = [512, 1024, 2048];
const STORAGE_OPTIONS = [1024, 2048, 4096, 8192];

function ToggleRow({
  label,
  description,
  value,
  onChange,
  icon,
  accentColor = C.accent,
  danger = false,
}: {
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  icon: string;
  accentColor?: string;
  danger?: boolean;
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
        onValueChange={(v) => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onChange(v);
        }}
        trackColor={{ false: C.surfaceElevated, true: `${color}30` }}
        thumbColor={value ? color : C.textMuted}
        ios_backgroundColor={C.surfaceElevated}
      />
    </View>
  );
}

function SegmentedPicker<T extends string | number>({
  options,
  value,
  onChange,
  renderLabel,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  renderLabel: (v: T) => string;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((opt) => {
        const active = opt === value;
        return (
          <Pressable
            key={String(opt)}
            style={[styles.segmentBtn, active && styles.segmentBtnActive]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onChange(opt);
            }}
          >
            <Text style={[styles.segmentText, active && { color: C.accent }]}>{renderLabel(opt)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSub}>{subtitle}</Text> : null}
    </View>
  );
}

export default function ContainerScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { containerConfig, setContainerConfig, apps, totalStorageUsedMb, containerRunning } = useVM();

  const update = (patch: Partial<ContainerConfig>) => {
    setContainerConfig({ ...containerConfig, ...patch });
  };

  const handleAndroidVersion = (opt: typeof ANDROID_VERSIONS[0]) => {
    if (containerRunning) {
      Alert.alert("Container Running", "Stop the container before changing the Android version.");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    update({ androidVersion: opt.version, sdk: opt.sdk });
  };

  const storageUsedPct = Math.min(1, totalStorageUsedMb / containerConfig.storageQuotaMb);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Container</Text>
            <Text style={styles.subtitle}>Sandbox environment configuration</Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <SummaryCell label="Android" value={`v${containerConfig.androidVersion}`} icon="logo-android" />
            <SummaryCell label="CPU Cores" value={String(containerConfig.cpuCores)} icon="hardware-chip-outline" />
            <SummaryCell label="RAM Limit" value={`${containerConfig.memoryLimitMb >= 1024 ? (containerConfig.memoryLimitMb / 1024).toFixed(0) + " GB" : containerConfig.memoryLimitMb + " MB"}`} icon="server-outline" />
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.storageMeter}>
            <View style={styles.storageMeterHeader}>
              <Text style={styles.storageMeterLabel}>Storage</Text>
              <Text style={styles.storageMeterValue}>
                {totalStorageUsedMb.toFixed(0)} MB / {containerConfig.storageQuotaMb >= 1024 ? (containerConfig.storageQuotaMb / 1024) + " GB" : containerConfig.storageQuotaMb + " MB"}
              </Text>
            </View>
            <View style={styles.storageTrack}>
              <View style={[styles.storageFill, { width: `${storageUsedPct * 100}%`, backgroundColor: storageUsedPct > 0.85 ? C.danger : C.accent }]} />
            </View>
            <Text style={styles.storageSub}>{apps.length} app{apps.length !== 1 ? "s" : ""} installed</Text>
          </View>
        </View>

        <SectionHeader title="Android Version" subtitle="Requires container restart to apply" />
        <View style={styles.card}>
          {ANDROID_VERSIONS.map((opt, i) => {
            const active = containerConfig.androidVersion === opt.version;
            return (
              <React.Fragment key={opt.version}>
                <Pressable style={styles.versionRow} onPress={() => handleAndroidVersion(opt)}>
                  <View style={[styles.versionRadio, active && styles.versionRadioActive]} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.versionLabel, active && { color: C.accent }]}>{opt.label}</Text>
                  </View>
                  {active && <Ionicons name="checkmark" size={16} color={C.accent} />}
                </Pressable>
                {i < ANDROID_VERSIONS.length - 1 && <View style={styles.divider} />}
              </React.Fragment>
            );
          })}
        </View>

        <SectionHeader title="Resources" />
        <View style={styles.card}>
          <View style={styles.resourceRow}>
            <Text style={styles.resourceLabel}>CPU Cores</Text>
            <SegmentedPicker
              options={CPU_OPTIONS}
              value={containerConfig.cpuCores}
              onChange={(v) => update({ cpuCores: v as number })}
              renderLabel={(v) => String(v)}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.resourceRow}>
            <Text style={styles.resourceLabel}>RAM Limit</Text>
            <SegmentedPicker
              options={MEMORY_OPTIONS}
              value={containerConfig.memoryLimitMb}
              onChange={(v) => update({ memoryLimitMb: v as number })}
              renderLabel={(v) => v >= 1024 ? `${v / 1024}G` : `${v}M`}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.resourceRow}>
            <Text style={styles.resourceLabel}>Storage Quota</Text>
            <SegmentedPicker
              options={STORAGE_OPTIONS}
              value={containerConfig.storageQuotaMb}
              onChange={(v) => update({ storageQuotaMb: v as number })}
              renderLabel={(v) => v >= 1024 ? `${v / 1024}G` : `${v}M`}
            />
          </View>
        </View>

        <SectionHeader title="Isolation & Spoofing" />
        <View style={styles.card}>
          <ToggleRow
            label="Network Isolation"
            description="Block sandbox from accessing host network stack"
            value={containerConfig.isolateNetwork}
            onChange={(v) => update({ isolateNetwork: v })}
            icon="shield-outline"
          />
          <View style={styles.divider} />
          <ToggleRow
            label="Fake GPS"
            description="Override location APIs with spoofed coordinates"
            value={containerConfig.fakeGps}
            onChange={(v) => update({ fakeGps: v })}
            icon="location-outline"
            accentColor={C.warning}
          />
          <View style={styles.divider} />
          <ToggleRow
            label="Camera Interception"
            description="Redirect Camera1/2/X API calls to virtual feed"
            value={containerConfig.interceptCamera}
            onChange={(v) => update({ interceptCamera: v })}
            icon="camera-outline"
          />
          <View style={styles.divider} />
          <ToggleRow
            label="Custom User-Agent"
            description="Override Dalvik/WebView user-agent string"
            value={containerConfig.customUseragent}
            onChange={(v) => update({ customUseragent: v })}
            icon="globe-outline"
          />
        </View>

        <SectionHeader title="Advanced" />
        <View style={styles.card}>
          <ToggleRow
            label="Root Emulation"
            description="Expose /system/bin/su to sandboxed apps"
            value={containerConfig.rootEmulation}
            onChange={(v) => update({ rootEmulation: v })}
            icon="key-outline"
            danger
          />
          <View style={styles.divider} />
          <ToggleRow
            label="Xposed Framework"
            description="Enable Xposed/LSPosed hook layer"
            value={containerConfig.xposedFramework}
            onChange={(v) => update({ xposedFramework: v })}
            icon="git-branch-outline"
            danger
          />
        </View>

        {containerConfig.customUseragent && (
          <View style={styles.uaBox}>
            <Text style={styles.uaLabel}>Current User-Agent</Text>
            <Text style={styles.uaText}>{containerConfig.useragent}</Text>
          </View>
        )}

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="information-circle-outline" size={14} color={C.textSecondary} />
            <Text style={styles.infoText}>
              This sandbox uses a userspace container (no root required). Apps are installed in an isolated environment and cannot access host system data.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function SummaryCell({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <View style={styles.summaryCell}>
      <Ionicons name={icon as any} size={13} color={C.textSecondary} />
      <Text style={styles.summaryCellValue}>{value}</Text>
      <Text style={styles.summaryCellLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingHorizontal: 18, paddingBottom: 120 },
  header: { marginTop: 8, marginBottom: 20 },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 26, color: C.text, letterSpacing: -0.5 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, marginTop: 2 },
  summaryCard: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.cardBorder, marginBottom: 24, padding: 16 },
  summaryRow: { flexDirection: "row", justifyContent: "space-around" },
  summaryCell: { alignItems: "center", gap: 4 },
  summaryCellValue: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 18, color: C.text },
  summaryCellLabel: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  summaryDivider: { height: 1, backgroundColor: C.cardBorder, marginVertical: 14 },
  storageMeter: { gap: 6 },
  storageMeterHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  storageMeterLabel: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12, color: C.textSecondary },
  storageMeterValue: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12, color: C.text },
  storageTrack: { height: 5, backgroundColor: C.surfaceElevated, borderRadius: 3, overflow: "hidden" },
  storageFill: { height: 5, borderRadius: 3 },
  storageSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textMuted },
  sectionTitle: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12, color: C.textSecondary, textTransform: "uppercase", letterSpacing: 1 },
  sectionSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textMuted, marginTop: 2 },
  card: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, overflow: "hidden", marginBottom: 20 },
  divider: { height: 1, backgroundColor: C.cardBorder },
  versionRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 14, gap: 12 },
  versionRadio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: C.textMuted },
  versionRadioActive: { borderColor: C.accent, backgroundColor: C.accent },
  versionLabel: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 14, color: C.text },
  resourceRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 13, gap: 12 },
  resourceLabel: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 13, color: C.text, flex: 1 },
  segmented: { flexDirection: "row", backgroundColor: C.surfaceElevated, borderRadius: 10, overflow: "hidden", borderWidth: 1, borderColor: C.cardBorder },
  segmentBtn: { paddingHorizontal: 12, paddingVertical: 7, alignItems: "center", justifyContent: "center" },
  segmentBtnActive: { backgroundColor: C.accentGlow },
  segmentText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12, color: C.textSecondary },
  toggleRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 13, gap: 12 },
  toggleIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  toggleInfo: { flex: 1 },
  toggleLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14, color: C.text },
  toggleDesc: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textMuted, marginTop: 1 },
  uaBox: { backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, padding: 14, marginBottom: 20, gap: 6 },
  uaLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 11, color: C.textSecondary, textTransform: "uppercase", letterSpacing: 0.8 },
  uaText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.accent, lineHeight: 17 },
  infoCard: { backgroundColor: "rgba(0,212,255,0.05)", borderRadius: 14, borderWidth: 1, borderColor: "rgba(0,212,255,0.15)", padding: 14, marginBottom: 8 },
  infoRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  infoText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, flex: 1, lineHeight: 18 },
});
