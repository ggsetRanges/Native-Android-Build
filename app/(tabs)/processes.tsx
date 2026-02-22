import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useVM, SandboxedApp } from "@/context/VMContext";

const C = Colors.dark;

function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = Math.min(1, value / max);
  return (
    <View style={styles.miniBarTrack}>
      <View style={[styles.miniBarFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

function ProcessRow({ app, onStop }: { app: SandboxedApp; onStop: () => void }) {
  const [cpu, setCpu] = useState(app.cpuUsage ?? 0);
  const [mem, setMem] = useState(app.memoryMb ?? 0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCpu((c) => Math.max(0.5, Math.min(30, c + (Math.random() - 0.5) * 3)));
      setMem((m) => Math.max(40, Math.min(500, m + (Math.random() - 0.5) * 8)));
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.processRow}>
      <View style={[styles.processIcon, { backgroundColor: app.color + "22", borderColor: app.color + "44" }]}>
        <Text style={[styles.processLetter, { color: app.color }]}>{app.label.charAt(0)}</Text>
      </View>
      <View style={styles.processInfo}>
        <View style={styles.processTopRow}>
          <Text style={styles.processLabel} numberOfLines={1}>{app.label}</Text>
          <View style={styles.pidBadge}>
            <Text style={styles.pidText}>PID {app.pid}</Text>
          </View>
        </View>
        <Text style={styles.processPkg} numberOfLines={1}>{app.packageName}</Text>
        <View style={styles.processMetrics}>
          <View style={styles.metricCol}>
            <Text style={styles.metricLabel}>CPU</Text>
            <MiniBar value={cpu} max={30} color={cpu > 15 ? C.warning : C.accent} />
            <Text style={styles.metricValue}>{cpu.toFixed(1)}%</Text>
          </View>
          <View style={styles.metricCol}>
            <Text style={styles.metricLabel}>MEM</Text>
            <MiniBar value={mem} max={512} color={mem > 400 ? C.danger : C.success} />
            <Text style={styles.metricValue}>{Math.round(mem)} MB</Text>
          </View>
        </View>
      </View>
      <Pressable style={styles.stopBtn} onPress={onStop}>
        <Ionicons name="stop-circle-outline" size={26} color={C.danger} />
      </Pressable>
    </View>
  );
}

function ContainerStats({ cpuTotal, memTotal, memLimit }: { cpuTotal: number; memTotal: number; memLimit: number }) {
  return (
    <View style={styles.statsCard}>
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Container CPU</Text>
          <Text style={styles.statValue}>{cpuTotal.toFixed(1)}%</Text>
          <MiniBar value={cpuTotal} max={100} color={C.accent} />
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Container RAM</Text>
          <Text style={styles.statValue}>{Math.round(memTotal)} MB</Text>
          <MiniBar value={memTotal} max={memLimit} color={memTotal > memLimit * 0.8 ? C.danger : C.success} />
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Processes</Text>
          <Text style={styles.statValue}>{Math.max(0, Math.round(cpuTotal / 2) + 3)}</Text>
          <MiniBar value={Math.max(0, Math.round(cpuTotal / 2) + 3)} max={20} color={C.warning} />
        </View>
      </View>
    </View>
  );
}

function SystemProcessRow({ name, cpu, mem }: { name: string; cpu: string; mem: string }) {
  return (
    <View style={styles.sysRow}>
      <Ionicons name="cog-outline" size={12} color={C.textMuted} style={{ marginRight: 6 }} />
      <Text style={styles.sysName} numberOfLines={1}>{name}</Text>
      <Text style={styles.sysCpu}>{cpu}</Text>
      <Text style={styles.sysMem}>{mem}</Text>
    </View>
  );
}

export default function ProcessesScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { runningApps, stopApp, containerRunning, cpuTotal, memTotal, containerConfig } = useVM();

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Processes</Text>
            <Text style={styles.subtitle}>Sandbox runtime monitor</Text>
          </View>
          <View style={[styles.statusBadge, !containerRunning && { borderColor: C.cardBorder }]}>
            <View style={[styles.statusDot, { backgroundColor: containerRunning ? C.success : C.textMuted }]} />
            <Text style={[styles.statusText, { color: containerRunning ? C.success : C.textSecondary }]}>
              {containerRunning ? "Container up" : "Offline"}
            </Text>
          </View>
        </View>

        {containerRunning && (
          <>
            <Text style={styles.sectionTitle}>Container Overview</Text>
            <ContainerStats
              cpuTotal={cpuTotal}
              memTotal={memTotal}
              memLimit={containerConfig.memoryLimitMb}
            />
          </>
        )}

        <Text style={styles.sectionTitle}>
          User Apps {runningApps.length > 0 ? `(${runningApps.length} running)` : ""}
        </Text>

        {!containerRunning ? (
          <View style={styles.offlineCard}>
            <Ionicons name="cube-outline" size={36} color={C.textMuted} />
            <Text style={styles.offlineTitle}>Container is offline</Text>
            <Text style={styles.offlineSub}>Boot the container from the Apps tab to launch processes</Text>
          </View>
        ) : runningApps.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="pulse-outline" size={36} color={C.textMuted} />
            <Text style={styles.emptyTitle}>No running apps</Text>
            <Text style={styles.emptySub}>Launch apps from the Apps tab to see them here</Text>
          </View>
        ) : (
          <View style={styles.processList}>
            {runningApps.map((app, i) => (
              <React.Fragment key={app.id}>
                <ProcessRow
                  app={app}
                  onStop={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    stopApp(app.id);
                  }}
                />
                {i < runningApps.length - 1 && <View style={styles.sep} />}
              </React.Fragment>
            ))}
          </View>
        )}

        {containerRunning && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 20 }]}>System Daemons</Text>
            <View style={styles.sysTable}>
              <View style={styles.sysHeader}>
                <Text style={[styles.sysHeaderText, { flex: 1 }]}>Process</Text>
                <Text style={styles.sysHeaderText}>CPU</Text>
                <Text style={styles.sysHeaderText}>MEM</Text>
              </View>
              <SystemProcessRow name="zygote64" cpu="0.1%" mem="12 MB" />
              <SystemProcessRow name="system_server" cpu="1.4%" mem="88 MB" />
              <SystemProcessRow name="com.android.vending" cpu="0.3%" mem="44 MB" />
              <SystemProcessRow name="com.google.android.gms" cpu="0.8%" mem="62 MB" />
              <SystemProcessRow name="android.hardware.camera" cpu="0.2%" mem="18 MB" />
              <SystemProcessRow name="surfaceflinger" cpu="2.1%" mem="34 MB" />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingHorizontal: 18, paddingBottom: 120 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginTop: 8, marginBottom: 16 },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 26, color: C.text, letterSpacing: -0.5 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary, marginTop: 2 },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: "rgba(0,230,118,0.3)", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: "rgba(0,230,118,0.06)" },
  statusDot: { width: 7, height: 7, borderRadius: 3.5 },
  statusText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12 },
  sectionTitle: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12, color: C.textSecondary, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 },
  statsCard: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, padding: 16, marginBottom: 20 },
  statsRow: { flexDirection: "row", alignItems: "flex-start" },
  statItem: { flex: 1, gap: 4 },
  statLabel: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  statValue: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 20, color: C.text },
  statDivider: { width: 1, backgroundColor: C.cardBorder, marginHorizontal: 14, alignSelf: "stretch" },
  miniBarTrack: { height: 4, backgroundColor: C.surfaceElevated, borderRadius: 2, overflow: "hidden", marginTop: 4 },
  miniBarFill: { height: 4, borderRadius: 2 },
  processList: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, overflow: "hidden", marginBottom: 10 },
  sep: { height: 1, backgroundColor: C.cardBorder, marginLeft: 66 },
  processRow: { flexDirection: "row", alignItems: "flex-start", padding: 14, gap: 12 },
  processIcon: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center", marginTop: 2 },
  processLetter: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 18 },
  processInfo: { flex: 1, gap: 3 },
  processTopRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  processLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14, color: C.text, flex: 1 },
  pidBadge: { backgroundColor: C.surfaceElevated, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, borderColor: C.cardBorder },
  pidText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 9, color: C.textSecondary },
  processPkg: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textMuted },
  processMetrics: { flexDirection: "row", gap: 12, marginTop: 6 },
  metricCol: { gap: 2, flex: 1 },
  metricLabel: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 9, color: C.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  metricValue: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 10, color: C.textSecondary },
  stopBtn: { padding: 4, alignSelf: "center" },
  offlineCard: { alignItems: "center", gap: 10, paddingVertical: 40, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, marginBottom: 16 },
  offlineTitle: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 16, color: C.textSecondary },
  offlineSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textMuted, textAlign: "center", paddingHorizontal: 30 },
  emptyCard: { alignItems: "center", gap: 10, paddingVertical: 40, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, marginBottom: 16 },
  emptyTitle: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 16, color: C.textSecondary },
  emptySub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textMuted, textAlign: "center", paddingHorizontal: 30 },
  sysTable: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, overflow: "hidden" },
  sysHeader: { flexDirection: "row", paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.cardBorder, backgroundColor: C.surfaceElevated },
  sysHeaderText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 10, color: C.textSecondary, textTransform: "uppercase", letterSpacing: 0.5, width: 48, textAlign: "right" },
  sysRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.04)" },
  sysName: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: C.textSecondary, flex: 1 },
  sysCpu: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 11, color: C.text, width: 48, textAlign: "right" },
  sysMem: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 11, color: C.text, width: 48, textAlign: "right" },
});
