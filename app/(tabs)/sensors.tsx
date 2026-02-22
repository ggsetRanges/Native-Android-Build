import React, { useState } from "react";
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
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useVM, SensorConfig } from "@/context/VMContext";
import { PanResponder } from "react-native";

const C = Colors.dark;

function SensorToggle({
  label,
  description,
  value,
  onChange,
  icon,
}: {
  label: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
  icon: string;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={styles.toggleIcon}>
        <Ionicons name={icon as any} size={16} color={value ? C.accent : C.textSecondary} />
      </View>
      <View style={styles.toggleInfo}>
        <Text style={styles.toggleLabel}>{label}</Text>
        <Text style={styles.toggleDesc}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={(v) => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onChange(v);
        }}
        trackColor={{ false: C.surfaceElevated, true: C.accentGlow }}
        thumbColor={value ? C.accent : C.textMuted}
        ios_backgroundColor={C.surfaceElevated}
      />
    </View>
  );
}

function ValueSlider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const [sliderWidth, setSliderWidth] = useState(200);
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const fillWidth = pct * sliderWidth;

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (evt) => {
      const x = evt.nativeEvent.locationX;
      const ratio = Math.max(0, Math.min(1, x / sliderWidth));
      const newVal = parseFloat((min + ratio * (max - min)).toFixed(3));
      onChange(newVal);
    },
    onPanResponderMove: (evt) => {
      const x = evt.nativeEvent.locationX;
      const ratio = Math.max(0, Math.min(1, x / sliderWidth));
      const newVal = parseFloat((min + ratio * (max - min)).toFixed(3));
      onChange(newVal);
    },
  });

  return (
    <View style={styles.sliderRow}>
      <View style={styles.sliderMeta}>
        <Text style={styles.sliderLabel}>{label}</Text>
        <Text style={styles.sliderValue}>{value.toFixed(3)}</Text>
      </View>
      <View
        style={styles.sliderTrack}
        onLayout={(e) => setSliderWidth(e.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        <View style={[styles.sliderFill, { width: fillWidth }]} />
        <View style={[styles.sliderThumb, { left: Math.max(0, fillWidth - 8) }]} />
      </View>
    </View>
  );
}

const PRESETS = [
  { name: "Idle", accelX: 0.08, accelY: 9.78, accelZ: 0.12, gyroX: 0.001, gyroY: -0.002, gyroZ: 0.0 },
  { name: "Hand Held", accelX: 0.45, accelY: 9.62, accelZ: 0.31, gyroX: 0.012, gyroY: -0.008, gyroZ: 0.003 },
  { name: "Desktop", accelX: 0.01, accelY: 9.81, accelZ: 0.02, gyroX: 0.0, gyroY: 0.0, gyroZ: 0.0 },
  { name: "Walking", accelX: 1.2, accelY: 9.1, accelZ: 0.8, gyroX: 0.05, gyroY: -0.03, gyroZ: 0.02 },
];

export default function SensorsScreen() {
  const insets = useSafeAreaInsets();
  const { sensorConfig, setSensorConfig } = useVM();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const update = (patch: Partial<SensorConfig>) => {
    setSensorConfig({ ...sensorConfig, ...patch });
  };

  const applyPreset = (preset: (typeof PRESETS)[0]) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSensorConfig({
      ...sensorConfig,
      accelX: preset.accelX,
      accelY: preset.accelY,
      accelZ: preset.accelZ,
      gyroX: preset.gyroX,
      gyroY: preset.gyroY,
      gyroZ: preset.gyroZ,
    });
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Sensor Forge</Text>
            <Text style={styles.subtitle}>Spoof device sensor & environment data</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Global Overrides</Text>
          <View style={styles.card}>
            <SensorToggle
              label="Spoof Accelerometer"
              description="Override android.hardware.Sensor.TYPE_ACCELEROMETER"
              value={sensorConfig.spoofAccel}
              onChange={(v) => update({ spoofAccel: v })}
              icon="navigate-outline"
            />
            <View style={styles.divider} />
            <SensorToggle
              label="Spoof Gyroscope"
              description="Override android.hardware.Sensor.TYPE_GYROSCOPE"
              value={sensorConfig.spoofGyro}
              onChange={(v) => update({ spoofGyro: v })}
              icon="sync-outline"
            />
            <View style={styles.divider} />
            <SensorToggle
              label="Spoof Build Props"
              description="Intercept android.os.Build reads"
              value={sensorConfig.spoofBuild}
              onChange={(v) => update({ spoofBuild: v })}
              icon="layers-outline"
            />
            <View style={styles.divider} />
            <SensorToggle
              label="Intercept /proc"
              description="Hook /proc filesystem reads for clean profile"
              value={sensorConfig.spoofProcFs}
              onChange={(v) => update({ spoofProcFs: v })}
              icon="document-outline"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Motion Presets</Text>
          <View style={styles.presetsRow}>
            {PRESETS.map((preset) => (
              <Pressable key={preset.name} style={styles.presetBtn} onPress={() => applyPreset(preset)}>
                <Text style={styles.presetText}>{preset.name}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {sensorConfig.spoofAccel && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Accelerometer Values (m/s²)</Text>
            <View style={styles.card}>
              <ValueSlider label="X" value={sensorConfig.accelX} min={-20} max={20} onChange={(v) => update({ accelX: v })} />
              <View style={styles.divider} />
              <ValueSlider label="Y" value={sensorConfig.accelY} min={-20} max={20} onChange={(v) => update({ accelY: v })} />
              <View style={styles.divider} />
              <ValueSlider label="Z" value={sensorConfig.accelZ} min={-20} max={20} onChange={(v) => update({ accelZ: v })} />
            </View>
          </View>
        )}

        {sensorConfig.spoofGyro && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Gyroscope Values (rad/s)</Text>
            <View style={styles.card}>
              <ValueSlider label="X" value={sensorConfig.gyroX} min={-5} max={5} onChange={(v) => update({ gyroX: v })} />
              <View style={styles.divider} />
              <ValueSlider label="Y" value={sensorConfig.gyroY} min={-5} max={5} onChange={(v) => update({ gyroY: v })} />
              <View style={styles.divider} />
              <ValueSlider label="Z" value={sensorConfig.gyroZ} min={-5} max={5} onChange={(v) => update({ gyroZ: v })} />
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Live Readings (Spoofed)</Text>
          <View style={styles.card}>
            <View style={styles.readingGrid}>
              <ReadingCell label="Accel X" value={sensorConfig.spoofAccel ? sensorConfig.accelX : 0.08} unit="m/s²" active={sensorConfig.spoofAccel} />
              <ReadingCell label="Accel Y" value={sensorConfig.spoofAccel ? sensorConfig.accelY : 9.78} unit="m/s²" active={sensorConfig.spoofAccel} />
              <ReadingCell label="Accel Z" value={sensorConfig.spoofAccel ? sensorConfig.accelZ : 0.12} unit="m/s²" active={sensorConfig.spoofAccel} />
              <ReadingCell label="Gyro X" value={sensorConfig.spoofGyro ? sensorConfig.gyroX : 0.001} unit="rad/s" active={sensorConfig.spoofGyro} />
              <ReadingCell label="Gyro Y" value={sensorConfig.spoofGyro ? sensorConfig.gyroY : -0.002} unit="rad/s" active={sensorConfig.spoofGyro} />
              <ReadingCell label="Gyro Z" value={sensorConfig.spoofGyro ? sensorConfig.gyroZ : 0.0} unit="rad/s" active={sensorConfig.spoofGyro} />
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function ReadingCell({ label, value, unit, active }: { label: string; value: number; unit: string; active: boolean }) {
  return (
    <View style={styles.readingCell}>
      <Text style={styles.readingLabel}>{label}</Text>
      <Text style={[styles.readingValue, active && { color: C.accent }]}>
        {value.toFixed(3)}
      </Text>
      <Text style={styles.readingUnit}>{unit}</Text>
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
  section: { marginBottom: 20 },
  sectionTitle: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 12,
    color: C.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    overflow: "hidden",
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
    backgroundColor: C.surfaceElevated,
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
  presetsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  presetBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.card,
  },
  presetText: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 13,
    color: C.text,
  },
  sliderRow: { paddingHorizontal: 14, paddingVertical: 12, gap: 8 },
  sliderMeta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sliderLabel: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 13, color: C.text },
  sliderValue: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 13, color: C.accent },
  sliderTrack: {
    height: 6,
    backgroundColor: C.surfaceElevated,
    borderRadius: 3,
    position: "relative",
    justifyContent: "center",
  },
  sliderFill: {
    height: 6,
    backgroundColor: C.accent,
    borderRadius: 3,
    position: "absolute",
    left: 0,
  },
  sliderThumb: {
    position: "absolute",
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: C.accent,
    top: -5,
    shadowColor: C.accent,
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  readingGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 14,
    gap: 10,
  },
  readingCell: {
    width: "30%",
    backgroundColor: C.surfaceElevated,
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
    gap: 2,
  },
  readingLabel: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 10,
    color: C.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  readingValue: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 15,
    color: C.text,
    letterSpacing: -0.5,
  },
  readingUnit: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 9,
    color: C.textMuted,
  },
});
