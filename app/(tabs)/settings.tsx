import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Switch,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useVM } from "@/context/VMContext";

const C = Colors.dark;

function ToggleRow({
  label,
  description,
  value,
  onChange,
  icon,
  accentColor = C.accent,
}: {
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  icon: string;
  accentColor?: string;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={[styles.toggleIcon, { backgroundColor: value ? `${accentColor}18` : C.surfaceElevated }]}>
        <Ionicons name={icon as any} size={15} color={value ? accentColor : C.textSecondary} />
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
        trackColor={{ false: C.surfaceElevated, true: `${accentColor}30` }}
        thumbColor={value ? accentColor : C.textMuted}
        ios_backgroundColor={C.surfaceElevated}
      />
    </View>
  );
}

function ProfileCard({ profile, active, onSelect }: { profile: any; active: boolean; onSelect: () => void }) {
  return (
    <Pressable
      style={[styles.profileCard, active && styles.profileCardActive]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onSelect();
      }}
    >
      <View style={styles.profileCardLeft}>
        <View style={[styles.profileIcon, active && { backgroundColor: C.accentGlow, borderColor: C.accent }]}>
          <Ionicons name="phone-portrait-outline" size={18} color={active ? C.accent : C.textSecondary} />
        </View>
        <View>
          <Text style={[styles.profileName, active && { color: C.accent }]}>{profile.name}</Text>
          <Text style={styles.profileModel}>{profile.manufacturer} · Android {profile.androidVersion}</Text>
        </View>
      </View>
      {active && (
        <Ionicons name="checkmark-circle" size={20} color={C.accent} />
      )}
    </Pressable>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { vmSettings, setVMSettings, profiles, activeProfileId, setActiveProfileId } = useVM();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const update = (patch: Partial<typeof vmSettings>) => {
    setVMSettings({ ...vmSettings, ...patch });
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Engine Config</Text>
            <Text style={styles.subtitle}>API hooks, framework & hardware settings</Text>
          </View>
        </View>

        <SectionHeader title="Camera API Interception" />
        <View style={styles.card}>
          <ToggleRow
            label="Camera1 API"
            description="android.hardware.Camera"
            value={vmSettings.interceptCamera1}
            onChange={(v) => update({ interceptCamera1: v })}
            icon="camera-outline"
          />
          <View style={styles.divider} />
          <ToggleRow
            label="Camera2 API"
            description="android.hardware.camera2"
            value={vmSettings.interceptCamera2}
            onChange={(v) => update({ interceptCamera2: v })}
            icon="camera-outline"
          />
          <View style={styles.divider} />
          <ToggleRow
            label="CameraX API"
            description="androidx.camera.core"
            value={vmSettings.interceptCameraX}
            onChange={(v) => update({ interceptCameraX: v })}
            icon="camera-reverse-outline"
          />
        </View>

        <SectionHeader title="Audio & Media" />
        <View style={styles.card}>
          <ToggleRow
            label="Audio Injection"
            description="Route video audio to AudioRecord (virtual mic)"
            value={vmSettings.injectAudio}
            onChange={(v) => update({ injectAudio: v })}
            icon="mic-outline"
            accentColor={C.success}
          />
        </View>

        <SectionHeader title="Framework" />
        <View style={styles.card}>
          <ToggleRow
            label="MicroG / GMS"
            description="Sandboxed Google Play Services framework"
            value={vmSettings.microGEnabled}
            onChange={(v) => update({ microGEnabled: v })}
            icon="cube-outline"
            accentColor="#4285F4"
          />
          <View style={styles.divider} />
          <ToggleRow
            label="Hardware Acceleration"
            description="GPU-accelerated YUV decoding pipeline"
            value={vmSettings.hardwareAccel}
            onChange={(v) => update({ hardwareAccel: v })}
            icon="hardware-chip-outline"
          />
          <View style={styles.divider} />
          <ToggleRow
            label="Software YUV Fallback"
            description="CPU fallback when HW codec unavailable"
            value={vmSettings.softwareYUVFallback}
            onChange={(v) => update({ softwareYUVFallback: v })}
            icon="swap-horizontal-outline"
            accentColor={C.warning}
          />
        </View>

        <SectionHeader title="Device Profiles" />
        <View style={styles.card}>
          {profiles.map((profile, idx) => (
            <React.Fragment key={profile.id}>
              <ProfileCard
                profile={profile}
                active={activeProfileId === profile.id}
                onSelect={() => setActiveProfileId(profile.id)}
              />
              {idx < profiles.length - 1 && <View style={styles.divider} />}
            </React.Fragment>
          ))}
        </View>

        {activeProfileId && (() => {
          const p = profiles.find((pr) => pr.id === activeProfileId);
          if (!p) return null;
          return (
            <>
              <SectionHeader title="Build Fingerprint" />
              <View style={styles.fingerprintCard}>
                <Text style={styles.fingerprintText}>{p.fingerprint}</Text>
                <View style={styles.fpMeta}>
                  <View style={styles.fpChip}>
                    <Text style={styles.fpChipText}>SDK {p.sdk}</Text>
                  </View>
                  <View style={styles.fpChip}>
                    <Text style={styles.fpChipText}>{p.manufacturer}</Text>
                  </View>
                  <View style={styles.fpChip}>
                    <Text style={styles.fpChipText}>Android {p.androidVersion}</Text>
                  </View>
                </View>
              </View>
            </>
          );
        })()}

        <View style={styles.aboutCard}>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Engine Version</Text>
            <Text style={styles.aboutValue}>2.4.1-stable</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>JNI Bridge</Text>
            <Text style={styles.aboutValue}>libvirtucam.so</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Interception Mode</Text>
            <Text style={styles.aboutValue}>Inline Hook (64-bit)</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Build</Text>
            <Text style={styles.aboutValue}>Release · {Platform.OS}</Text>
          </View>
        </View>
      </ScrollView>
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
    marginBottom: 20,
    marginTop: 8,
  },
  title: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 26,
    color: C.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 12,
    color: C.textSecondary,
    marginTop: 2,
  },
  sectionTitle: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 12,
    color: C.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
    marginTop: 6,
  },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    overflow: "hidden",
    marginBottom: 20,
  },
  divider: { height: 1, backgroundColor: C.cardBorder },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  toggleIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  toggleInfo: { flex: 1 },
  toggleLabel: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 14,
    color: C.text,
  },
  toggleDesc: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 10,
    color: C.textMuted,
    marginTop: 1,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  profileCardActive: { backgroundColor: "rgba(0,212,255,0.04)" },
  profileCardLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  profileIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: C.surfaceElevated,
    borderWidth: 1,
    borderColor: C.cardBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  profileName: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 14,
    color: C.text,
  },
  profileModel: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 11,
    color: C.textMuted,
    marginTop: 1,
  },
  fingerprintCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 14,
    marginBottom: 20,
    gap: 10,
  },
  fingerprintText: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 10,
    color: C.accent,
    letterSpacing: 0.2,
  },
  fpMeta: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  fpChip: {
    backgroundColor: C.surfaceElevated,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: C.cardBorder,
  },
  fpChipText: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 10,
    color: C.textSecondary,
  },
  aboutCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    overflow: "hidden",
    marginBottom: 20,
  },
  aboutRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  aboutLabel: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 13,
    color: C.textSecondary,
  },
  aboutValue: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 13,
    color: C.text,
  },
});
