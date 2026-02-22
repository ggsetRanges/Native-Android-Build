import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform,
  FlatList, Modal, ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import Animated, {
  useSharedValue, useAnimatedStyle,
  withSequence, withTiming, withSpring, withRepeat,
  Easing, FadeIn, FadeOut,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/context/ThemeContext";
import { useSpace, ClonedApp } from "@/context/VMContext";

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
    <View style={[{
      width: size, height: size, borderRadius: size * 0.28,
      backgroundColor: color + "22", borderWidth: 1, borderColor: color + "44",
      alignItems: "center", justifyContent: "center",
    }]}>
      <Text style={{ color, fontSize: size * 0.42, fontFamily: "SpaceGrotesk_700Bold" }}>
        {label.charAt(0)}
      </Text>
    </View>
  );
}

function RunningRing({ active, color }: { active: boolean; color: string }) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);
  useEffect(() => {
    if (active) {
      scale.value = withRepeat(withSequence(
        withTiming(1.7, { duration: 1100, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 0 })
      ), -1, false);
      opacity.value = withRepeat(withSequence(
        withTiming(0.5, { duration: 150 }),
        withTiming(0, { duration: 950 })
      ), -1, false);
    } else {
      scale.value = withTiming(1);
      opacity.value = withTiming(0);
    }
  }, [active]);
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
    borderColor: color,
  }));
  if (!active) return null;
  return <Animated.View style={[styles.runningRing, ringStyle]} />;
}

// ─── Simulated App Content ─────────────────────────────────────────────────────

const WHATSAPP_CHATS = [
  { name: "Mom", msg: "Are you coming for dinner?", time: "9:41", unread: 2, avatar: "#25D366" },
  { name: "Team Alpha", msg: "Meeting rescheduled to 3pm", time: "9:38", unread: 5, avatar: "#128C7E" },
  { name: "Alex Johnson", msg: "Sounds good, see you then!", time: "9:20", unread: 0, avatar: "#075E54" },
  { name: "Sarah K.", msg: "Did you get the files?", time: "8:55", unread: 1, avatar: "#25D366" },
  { name: "David", msg: "Sounds great!", time: "8:30", unread: 0, avatar: "#128C7E" },
  { name: "Office Group", msg: "You: On my way", time: "Yesterday", unread: 0, avatar: "#075E54" },
];

const INSTAGRAM_POSTS = [
  { user: "traveler_joe", desc: "Golden hour in Bali — #travel", likes: "12.4K", time: "2h" },
  { user: "foodie_eats", desc: "Best ramen in town, no contest", likes: "8.7K", time: "4h" },
  { user: "tech_daily", desc: "New MacBook Pro just dropped!", likes: "34.1K", time: "6h" },
];

const TELEGRAM_CHANNELS = [
  { name: "Tech News", msg: "OpenAI releases new model update", time: "10:02", pin: true, color: "#5865F2" },
  { name: "Crypto Alerts", msg: "BTC up 3.2% in last hour", time: "9:58", pin: false, color: "#FFB347" },
  { name: "Dev Community", msg: "React Native 0.76 changelog...", time: "9:45", pin: false, color: "#0088CC" },
  { name: "Daily Digest", msg: "Good morning! Here's your briefing", time: "8:00", pin: true, color: "#34C759" },
];

function SimWhatsApp() {
  return (
    <View style={[styles.simContainer, { backgroundColor: "#111B21" }]}>
      <View style={[styles.simHeader, { backgroundColor: "#1F2C34" }]}>
        <Text style={[styles.simHeaderTitle, { color: "#fff" }]}>WhatsApp</Text>
        <View style={styles.simHeaderIcons}>
          <Ionicons name="camera-outline" size={20} color="#aaa" />
          <Ionicons name="search-outline" size={20} color="#aaa" />
          <Ionicons name="ellipsis-vertical" size={20} color="#aaa" />
        </View>
      </View>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {WHATSAPP_CHATS.map((chat, i) => (
          <View key={i} style={[styles.simChatRow, { borderBottomColor: "#2A3942" }]}>
            <View style={[styles.simChatAvatar, { backgroundColor: chat.avatar }]}>
              <Text style={styles.simChatAvatarText}>{chat.name.charAt(0)}</Text>
            </View>
            <View style={styles.simChatInfo}>
              <View style={styles.simChatTop}>
                <Text style={styles.simChatName}>{chat.name}</Text>
                <Text style={[styles.simChatTime, chat.unread > 0 && { color: "#25D366" }]}>{chat.time}</Text>
              </View>
              <View style={styles.simChatBottom}>
                <Text style={styles.simChatMsg} numberOfLines={1}>{chat.msg}</Text>
                {chat.unread > 0 && (
                  <View style={styles.simUnreadBadge}>
                    <Text style={styles.simUnreadText}>{chat.unread}</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={[styles.simFab, { backgroundColor: "#25D366" }]}>
        <Ionicons name="chatbubble-ellipses" size={22} color="#fff" />
      </View>
    </View>
  );
}

function SimInstagram() {
  return (
    <View style={[styles.simContainer, { backgroundColor: "#000" }]}>
      <View style={[styles.simHeader, { backgroundColor: "#000", borderBottomColor: "#222" }]}>
        <Text style={[styles.simHeaderTitle, { color: "#fff", fontStyle: "italic" }]}>Instagram</Text>
        <View style={styles.simHeaderIcons}>
          <Ionicons name="heart-outline" size={22} color="#fff" />
          <Ionicons name="paper-plane-outline" size={22} color="#fff" />
        </View>
      </View>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.simStoryRow}>
          {["Your story", "alex_k", "mia.j", "travel", "food_l", "tech"].map((s, i) => (
            <View key={i} style={styles.simStory}>
              <View style={[styles.simStoryCircle, i > 0 && { borderColor: "#E1306C" }]}>
                <Text style={{ color: "#fff", fontSize: 13, fontWeight: "700" }}>{s.charAt(0).toUpperCase()}</Text>
              </View>
              <Text style={styles.simStoryName} numberOfLines={1}>{s}</Text>
            </View>
          ))}
        </ScrollView>
        {INSTAGRAM_POSTS.map((post, i) => (
          <View key={i} style={[styles.simPost, { borderBottomColor: "#222" }]}>
            <View style={styles.simPostHeader}>
              <View style={[styles.simPostAvatar, { backgroundColor: "#E1306C" }]}>
                <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>{post.user.charAt(0).toUpperCase()}</Text>
              </View>
              <Text style={styles.simPostUser}>{post.user}</Text>
              <Ionicons name="ellipsis-horizontal" size={18} color="#aaa" style={{ marginLeft: "auto" }} />
            </View>
            <View style={[styles.simPostImage, { backgroundColor: `hsl(${i * 80 + 200}, 40%, 20%)` }]}>
              <Ionicons name="image-outline" size={40} color="#444" />
            </View>
            <View style={styles.simPostActions}>
              <Ionicons name="heart-outline" size={22} color="#fff" />
              <Ionicons name="chatbubble-outline" size={22} color="#fff" />
              <Ionicons name="paper-plane-outline" size={22} color="#fff" />
            </View>
            <Text style={styles.simPostLikes}>{post.likes} likes</Text>
            <Text style={styles.simPostCaption}>
              <Text style={{ fontWeight: "700" }}>{post.user}</Text> {post.desc}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function SimTelegram() {
  return (
    <View style={[styles.simContainer, { backgroundColor: "#17212B" }]}>
      <View style={[styles.simHeader, { backgroundColor: "#17212B" }]}>
        <Text style={[styles.simHeaderTitle, { color: "#fff" }]}>Telegram</Text>
        <View style={styles.simHeaderIcons}>
          <Ionicons name="search-outline" size={20} color="#aaa" />
          <Ionicons name="pencil-outline" size={20} color="#aaa" />
        </View>
      </View>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {TELEGRAM_CHANNELS.map((ch, i) => (
          <View key={i} style={[styles.simChatRow, { borderBottomColor: "#232E3C" }]}>
            <View style={[styles.simChatAvatar, { backgroundColor: ch.color }]}>
              <Text style={styles.simChatAvatarText}>{ch.name.charAt(0)}</Text>
            </View>
            <View style={styles.simChatInfo}>
              <View style={styles.simChatTop}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  {ch.pin && <Ionicons name="pin" size={11} color="#0088CC" />}
                  <Text style={styles.simChatName}>{ch.name}</Text>
                </View>
                <Text style={styles.simChatTime}>{ch.time}</Text>
              </View>
              <Text style={styles.simChatMsg} numberOfLines={1}>{ch.msg}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function SimGeneric({ clone }: { clone: ClonedApp }) {
  return (
    <View style={[styles.simContainer, { backgroundColor: "#0a0a0f", alignItems: "center", justifyContent: "center" }]}>
      <View style={[styles.simGenericIcon, { backgroundColor: clone.color + "20", borderColor: clone.color + "40" }]}>
        <Text style={{ fontSize: 48, color: clone.color, fontFamily: "SpaceGrotesk_700Bold" }}>{clone.sourceLabel.charAt(0)}</Text>
      </View>
      <Text style={styles.simGenericTitle}>{clone.sourceLabel}</Text>
      <Text style={styles.simGenericSub}>Running in Virtual Space</Text>
      <View style={styles.simGenericBadge}>
        <Ionicons name="shield-checkmark" size={12} color="#007AFF" />
        <Text style={styles.simGenericBadgeText}>Isolated · {clone.accountLabel} account</Text>
      </View>
    </View>
  );
}

function SimApp({ clone }: { clone: ClonedApp }) {
  if (clone.sourcePackage === "com.whatsapp") return <SimWhatsApp />;
  if (clone.sourcePackage === "com.instagram.android") return <SimInstagram />;
  if (clone.sourcePackage === "org.telegram.messenger") return <SimTelegram />;
  return <SimGeneric clone={clone} />;
}

// ─── Boot Screen ──────────────────────────────────────────────────────────────

const BOOT_STAGES = [
  "Connecting to Virtual Space...",
  "Loading isolated container...",
  "Launching app...",
];

function BootScreen({ clone, onReady }: { clone: ClonedApp; onReady: () => void }) {
  const [stage, setStage] = useState(0);
  const [done, setDone] = useState(false);
  const barProgress = useSharedValue(0);
  const dotOpacity = useSharedValue(1);

  useEffect(() => {
    dotOpacity.value = withRepeat(withSequence(
      withTiming(0.3, { duration: 450 }),
      withTiming(1, { duration: 450 })
    ), -1, false);
    barProgress.value = withTiming(0.28, { duration: 700 });
    const t1 = setTimeout(() => { setStage(1); barProgress.value = withTiming(0.62, { duration: 700 }); }, 800);
    const t2 = setTimeout(() => { setStage(2); barProgress.value = withTiming(0.88, { duration: 600 }); }, 1600);
    const t3 = setTimeout(() => { barProgress.value = withTiming(1, { duration: 300 }); setDone(true); }, 2300);
    const t4 = setTimeout(() => onReady(), 2750);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
  }, []);

  const barStyle = useAnimatedStyle(() => ({ width: `${barProgress.value * 100}%` as any }));
  const dotStyle = useAnimatedStyle(() => ({ opacity: dotOpacity.value }));

  return (
    <View style={[styles.bootScreen]}>
      <View style={[styles.bootIcon, { backgroundColor: clone.color + "18", borderColor: clone.color + "35" }]}>
        <Text style={{ fontSize: 52, color: clone.color, fontFamily: "SpaceGrotesk_700Bold" }}>
          {clone.sourceLabel.charAt(0)}
        </Text>
      </View>
      <Text style={styles.bootAppName}>{clone.sourceLabel}</Text>
      <View style={[styles.bootAccountPill, { borderColor: clone.color + "50" }]}>
        <Ionicons name="shield-checkmark" size={11} color={clone.color} />
        <Text style={[styles.bootAccountText, { color: clone.color }]}>
          {clone.accountLabel} · Virtual Space
        </Text>
      </View>
      <View style={styles.bootProgressWrap}>
        <View style={styles.bootProgressTrack}>
          <Animated.View style={[styles.bootProgressFill, { backgroundColor: clone.color }, barStyle]} />
        </View>
        <Animated.View style={[styles.bootStageRow, dotStyle]}>
          <View style={[styles.bootDot, { backgroundColor: done ? clone.color : "#007AFF" }]} />
          <Text style={styles.bootStageText}>{done ? "Ready" : BOOT_STAGES[stage]}</Text>
        </Animated.View>
      </View>
      <View style={styles.bootBadgeRow}>
        <View style={styles.bootBadge}>
          <Ionicons name="server-outline" size={11} color="rgba(235,235,245,0.40)" />
          <Text style={styles.bootBadgeText}>Data Isolated</Text>
        </View>
        <View style={styles.bootBadge}>
          <Ionicons name="people-outline" size={11} color="rgba(235,235,245,0.40)" />
          <Text style={styles.bootBadgeText}>Multi-Account</Text>
        </View>
        <View style={styles.bootBadge}>
          <Ionicons name="lock-closed-outline" size={11} color="rgba(235,235,245,0.40)" />
          <Text style={styles.bootBadgeText}>Sandboxed</Text>
        </View>
      </View>
    </View>
  );
}

// ─── Floating Badge ───────────────────────────────────────────────────────────

function FloatingSpaceBadge({ clone, onExit }: { clone: ClonedApp; onExit: () => void }) {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 74 : insets.top + 10;
  const [expanded, setExpanded] = useState(false);
  const width = useSharedValue(38);
  const opacity = useSharedValue(0.88);
  const collapseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const expand = useCallback(() => {
    setExpanded(true);
    width.value = withSpring(162, { damping: 20, stiffness: 220 });
    opacity.value = withTiming(1);
    if (collapseTimer.current) clearTimeout(collapseTimer.current);
    collapseTimer.current = setTimeout(() => {
      width.value = withSpring(38, { damping: 20, stiffness: 220 });
      opacity.value = withTiming(0.80);
      setExpanded(false);
    }, 3000);
  }, [width, opacity]);

  useEffect(() => {
    const t = setTimeout(expand, 450);
    return () => {
      clearTimeout(t);
      if (collapseTimer.current) clearTimeout(collapseTimer.current);
    };
  }, [expand]);

  const badgeStyle = useAnimatedStyle(() => ({ width: width.value, opacity: opacity.value }));

  return (
    <Animated.View style={[styles.floatingBadge, { top: topPad }, badgeStyle]}>
      <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
      <Pressable
        style={styles.floatingBadgeInner}
        onPress={() => { if (expanded) { onExit(); } else { expand(); } }}
      >
        <Ionicons name="shield-checkmark" size={14} color="#007AFF" />
        {expanded && (
          <Text style={styles.floatingBadgeText} numberOfLines={1}>Exit Space</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

function VirtualAppWindow({ clone, onClose }: { clone: ClonedApp; onClose: () => void }) {
  const [booted, setBooted] = useState(false);
  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.virtualWindow}>
        {!booted ? (
          <BootScreen clone={clone} onReady={() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setBooted(true);
          }} />
        ) : (
          <>
            <SimApp clone={clone} />
            <FloatingSpaceBadge clone={clone} onExit={onClose} />
          </>
        )}
      </View>
    </Modal>
  );
}

// ─── Clone Card ───────────────────────────────────────────────────────────────

function CloneCard({ clone, onPress, isDark, colors }: {
  clone: ClonedApp; onPress: () => void;
  isDark: boolean; colors: any;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const isRunning = clone.status === "running";

  const handlePress = () => {
    scale.value = withSequence(withTiming(0.93, { duration: 70 }), withSpring(1, { damping: 16 }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Animated.View style={[animStyle, { flex: 1, margin: 5 }]}>
      <Pressable
        style={[
          styles.cloneCard,
          {
            backgroundColor: colors.card,
            borderColor: isRunning ? clone.color + "40" : colors.cardBorder,
          },
        ]}
        onPress={handlePress}
      >
        <View style={styles.cloneCardTop}>
          <View style={{ position: "relative" }}>
            <RunningRing active={isRunning} color={clone.color} />
            <AppAvatar color={clone.color} label={clone.sourceLabel} />
          </View>
          <View style={styles.cloneCardBadges}>
            {clone.stealthMode && (
              <View style={[styles.stealthBadge, { backgroundColor: colors.surface }]}>
                <Ionicons name="eye-off" size={9} color={colors.textMuted} />
              </View>
            )}
            {isRunning && (
              <View style={[styles.runningBadge, { backgroundColor: colors.success + "22", borderColor: colors.success + "50" }]}>
                <View style={[styles.runningDot, { backgroundColor: colors.success }]} />
              </View>
            )}
          </View>
        </View>
        <Text style={[styles.cloneCardLabel, { color: colors.text }]} numberOfLines={1}>
          {clone.sourceLabel}
        </Text>
        <View style={[styles.accountPill, { borderColor: clone.color + "44", backgroundColor: clone.color + "12" }]}>
          <Text style={[styles.accountPillText, { color: clone.color }]} numberOfLines={1}>
            {clone.accountLabel}
          </Text>
        </View>
        <Text style={[styles.cloneCardMeta, { color: colors.textMuted }]}>
          {timeAgo(clone.lastOpened)}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

// ─── Modal Info Cell ──────────────────────────────────────────────────────────

function ModalInfoCell({ label, value, highlight, colors }: {
  label: string; value: string; highlight?: boolean; colors: any;
}) {
  return (
    <View style={[styles.infoCell, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      <Text style={[styles.infoCellLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.infoCellValue, { color: highlight ? colors.success : colors.text }]}>{value}</Text>
    </View>
  );
}

// ─── Clone Detail Modal ───────────────────────────────────────────────────────

function CloneDetailModal({
  clone, visible, onClose, onLaunch, onStop, onRemove, onStealthToggle, spaceEnabled, colors, isDark,
}: {
  clone: ClonedApp | null; visible: boolean; onClose: () => void;
  onLaunch: () => void; onStop: () => void; onRemove: () => void; onStealthToggle: () => void;
  spaceEnabled: boolean; colors: any; isDark: boolean;
}) {
  if (!clone) return null;
  const isRunning = clone.status === "running";

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.modalSheet, { borderColor: colors.glassBorder }]}>
          <BlurView
            intensity={isDark ? 75 : 85}
            tint={isDark ? "dark" : "light"}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.modalContent}>
            <View style={[styles.modalHandle, { backgroundColor: colors.textQuaternary }]} />
            <View style={styles.modalHeader}>
              <AppAvatar color={clone.color} label={clone.sourceLabel} size={56} />
              <View style={styles.modalHeaderInfo}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>{clone.sourceLabel}</Text>
                <View style={[styles.accountPill, { borderColor: clone.color + "50", backgroundColor: clone.color + "14", alignSelf: "flex-start" }]}>
                  <Text style={[styles.accountPillText, { color: clone.color }]}>{clone.accountLabel}</Text>
                </View>
                <Text style={[styles.modalPkg, { color: colors.textMuted }]} numberOfLines={1}>{clone.sourcePackage}</Text>
              </View>
              <Pressable style={[styles.modalClose, { backgroundColor: colors.card, borderColor: colors.cardBorder }]} onPress={onClose}>
                <Ionicons name="close" size={16} color={colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.modalInfoGrid}>
              <ModalInfoCell label="Status" value={isRunning ? "Running" : "Idle"} highlight={isRunning} colors={colors} />
              <ModalInfoCell label="Storage" value={`${clone.storageUsedMb.toFixed(1)} MB`} colors={colors} />
              <ModalInfoCell label="Account" value={`#${clone.accountNum}`} colors={colors} />
              <ModalInfoCell label="Opened" value={timeAgo(clone.lastOpened)} colors={colors} />
            </View>

            <View style={[styles.modalDivider, { backgroundColor: colors.separator }]} />

            <View style={styles.modalFeatureRow}>
              <Pressable style={styles.featureBtn} onPress={onStealthToggle}>
                <View style={[styles.featureBtnIcon, {
                  backgroundColor: clone.stealthMode ? colors.accentGlow : colors.card,
                  borderColor: clone.stealthMode ? colors.accent + "60" : colors.cardBorder,
                }]}>
                  <Ionicons name={clone.stealthMode ? "eye-off" : "eye-outline"} size={17} color={clone.stealthMode ? colors.accent : colors.textSecondary} />
                </View>
                <Text style={[styles.featureBtnText, { color: colors.textSecondary }]}>Stealth</Text>
                <Text style={[styles.featureBtnSub, { color: clone.stealthMode ? colors.accent : colors.textMuted }]}>
                  {clone.stealthMode ? "On" : "Off"}
                </Text>
              </Pressable>
              <View style={styles.featureBtn}>
                <View style={[styles.featureBtnIcon, {
                  backgroundColor: colors.success + "14",
                  borderColor: colors.success + "35",
                }]}>
                  <Ionicons name="shield-checkmark" size={17} color={colors.success} />
                </View>
                <Text style={[styles.featureBtnText, { color: colors.textSecondary }]}>Isolated</Text>
                <Text style={[styles.featureBtnSub, { color: colors.success }]}>Active</Text>
              </View>
              <View style={styles.featureBtn}>
                <View style={[styles.featureBtnIcon, {
                  backgroundColor: colors.card,
                  borderColor: colors.cardBorder,
                }]}>
                  <Ionicons name="server-outline" size={17} color={colors.textSecondary} />
                </View>
                <Text style={[styles.featureBtnText, { color: colors.textSecondary }]}>Storage</Text>
                <Text style={[styles.featureBtnSub, { color: colors.textMuted }]}>{clone.storageUsedMb.toFixed(0)} MB</Text>
              </View>
            </View>

            <View style={styles.modalActions}>
              {!spaceEnabled ? (
                <View style={[styles.modalWarning, { backgroundColor: colors.warning + "14", borderColor: colors.warning + "30" }]}>
                  <Ionicons name="warning-outline" size={13} color={colors.warning} />
                  <Text style={[styles.modalWarningText, { color: colors.warning }]}>Start Virtual Space to open apps</Text>
                </View>
              ) : isRunning ? (
                <>
                  <Pressable style={[styles.modalBtnLaunch, { backgroundColor: colors.accent }]} onPress={onLaunch}>
                    <Ionicons name="play-circle" size={17} color="#fff" />
                    <Text style={[styles.modalBtnText, { color: "#fff" }]}>Open in Virtual Space</Text>
                  </Pressable>
                  <Pressable style={[styles.modalBtnStop, { borderColor: colors.danger + "40", backgroundColor: colors.danger + "10" }]} onPress={onStop}>
                    <Ionicons name="stop-circle-outline" size={17} color={colors.danger} />
                    <Text style={[styles.modalBtnText, { color: colors.danger }]}>Force Stop</Text>
                  </Pressable>
                </>
              ) : (
                <Pressable style={[styles.modalBtnLaunch, { backgroundColor: colors.accent }]} onPress={onLaunch}>
                  <Ionicons name="play-circle" size={17} color="#fff" />
                  <Text style={[styles.modalBtnText, { color: "#fff" }]}>Open in Virtual Space</Text>
                </Pressable>
              )}
              <Pressable style={styles.modalBtnRemove} onPress={onRemove}>
                <Ionicons name="trash-outline" size={13} color={colors.danger} />
                <Text style={[styles.modalBtnText, { color: colors.danger, fontSize: 13 }]}>Remove Clone</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ─── Engine Off State ─────────────────────────────────────────────────────────

function EngineOffState({ onStart, colors, isDark }: { onStart: () => void; colors: any; isDark: boolean }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(withSequence(
      withTiming(1.08, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) })
    ), -1, true);
  }, []);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <View style={styles.engineOff}>
      <Animated.View style={[styles.engineOffOrb, pulseStyle, { borderColor: colors.cardBorder }]}>
        <BlurView intensity={isDark ? 60 : 50} tint={isDark ? "dark" : "light"} style={StyleSheet.absoluteFill} />
        <Ionicons name="layers-outline" size={38} color={colors.accent} />
      </Animated.View>
      <Text style={[styles.engineOffTitle, { color: colors.text }]}>Virtual Space</Text>
      <Text style={[styles.engineOffSub, { color: colors.textSecondary }]}>
        Start the engine to run{"\n"}cloned apps simultaneously
      </Text>
      <Pressable style={[styles.engineStartBtn, { backgroundColor: colors.accent }]} onPress={onStart}>
        <Ionicons name="power" size={16} color="#fff" />
        <Text style={styles.engineStartBtnText}>Start Virtual Space</Text>
      </Pressable>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function SpaceScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { colors, isDark } = useTheme();
  const {
    clones, launchClone, stopClone, removeClone, toggleStealth,
    spaceEnabled, setSpaceEnabled, runningClones,
  } = useSpace();

  const [selected, setSelected] = useState<ClonedApp | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [activeClone, setActiveClone] = useState<ClonedApp | null>(null);

  const handleLaunch = () => {
    if (!selected) return;
    setShowDetail(false);
    launchClone(selected.id);
    const launched = { ...selected, status: "running" as const };
    setTimeout(() => setActiveClone(launched), 80);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const headerOpacity = useSharedValue(0);
  useEffect(() => {
    headerOpacity.value = withTiming(1, { duration: 500 });
  }, []);
  const headerStyle = useAnimatedStyle(() => ({ opacity: headerOpacity.value }));

  return (
    <View style={[styles.container, { backgroundColor: colors.bg, paddingTop: topPad }]}>
      <Animated.View style={[styles.header, headerStyle]}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Virtual Space</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {spaceEnabled
              ? `${runningClones.length} running · ${clones.length} total`
              : "Engine stopped"}
          </Text>
        </View>
        <Pressable
          style={[
            styles.spacePowerBtn,
            {
              backgroundColor: spaceEnabled ? colors.success + "18" : colors.card,
              borderColor: spaceEnabled ? colors.success + "45" : colors.cardBorder,
            },
          ]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setSpaceEnabled(!spaceEnabled);
          }}
        >
          <View style={[styles.spacePowerDot, { backgroundColor: spaceEnabled ? colors.success : colors.textMuted }]} />
          <Text style={[styles.spacePowerText, { color: spaceEnabled ? colors.success : colors.textSecondary }]}>
            {spaceEnabled ? "On" : "Off"}
          </Text>
        </Pressable>
      </Animated.View>

      {clones.length === 0 ? (
        <EngineOffState onStart={() => setSpaceEnabled(true)} colors={colors} isDark={isDark} />
      ) : !spaceEnabled ? (
        <EngineOffState onStart={() => setSpaceEnabled(true)} colors={colors} isDark={isDark} />
      ) : (
        <FlatList
          data={clones}
          keyExtractor={(c) => c.id}
          numColumns={2}
          contentContainerStyle={[styles.grid, { paddingBottom: 120 }]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!clones.length}
          renderItem={({ item }) => (
            <CloneCard
              clone={item}
              isDark={isDark}
              colors={colors}
              onPress={() => {
                setSelected(item);
                setShowDetail(true);
              }}
            />
          )}
        />
      )}

      <CloneDetailModal
        clone={selected}
        visible={showDetail}
        colors={colors}
        isDark={isDark}
        onClose={() => setShowDetail(false)}
        onLaunch={handleLaunch}
        onStop={() => {
          const id = selected?.id;
          setShowDetail(false);
          if (id) stopClone(id);
        }}
        onRemove={() => {
          const id = selected?.id;
          setShowDetail(false);
          if (id) removeClone(id);
        }}
        onStealthToggle={() => { if (selected) toggleStealth(selected.id); }}
        spaceEnabled={spaceEnabled}
      />

      {activeClone && (
        <VirtualAppWindow
          clone={activeClone}
          onClose={() => { setActiveClone(null); if (selected) stopClone(selected.id); }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, marginTop: 8, marginBottom: 16,
  },
  title: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 28, letterSpacing: -0.6 },
  subtitle: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, marginTop: 2 },
  spacePowerBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderWidth: 1, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 8,
  },
  spacePowerDot: { width: 7, height: 7, borderRadius: 3.5 },
  spacePowerText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 13 },
  grid: { paddingHorizontal: 11, paddingTop: 4 },

  cloneCard: {
    flex: 1, borderRadius: 22, borderWidth: 1, padding: 14,
    overflow: "hidden",
  },
  cloneCardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  cloneCardBadges: { flexDirection: "row", gap: 4, alignItems: "center" },
  cloneCardLabel: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14, marginBottom: 5 },
  accountPill: {
    borderWidth: 1, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3,
    alignSelf: "flex-start", marginBottom: 6,
  },
  accountPillText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 10 },
  cloneCardMeta: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, marginTop: 1 },
  stealthBadge: {
    width: 18, height: 18, borderRadius: 6, alignItems: "center", justifyContent: "center",
  },
  runningBadge: {
    width: 18, height: 18, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center",
  },
  runningDot: { width: 6, height: 6, borderRadius: 3 },
  runningRing: {
    position: "absolute", width: 52, height: 52, borderRadius: 16, borderWidth: 1.5,
    top: 0, left: 0,
  },

  engineOff: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40, gap: 14 },
  engineOffOrb: {
    width: 100, height: 100, borderRadius: 34, borderWidth: 1,
    alignItems: "center", justifyContent: "center", overflow: "hidden", marginBottom: 8,
  },
  engineOffTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 22, letterSpacing: -0.4 },
  engineOffSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 14, textAlign: "center", lineHeight: 22 },
  engineStartBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 24, paddingVertical: 14, borderRadius: 16, marginTop: 6,
  },
  engineStartBtnText: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 15, color: "#fff" },

  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalSheet: {
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    borderWidth: 1, overflow: "hidden",
    minHeight: 480,
  },
  modalContent: { padding: 22 },
  modalHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 18 },
  modalHeader: { flexDirection: "row", gap: 14, alignItems: "flex-start", marginBottom: 20 },
  modalHeaderInfo: { flex: 1, gap: 5 },
  modalTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 20, letterSpacing: -0.3 },
  modalPkg: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11 },
  modalClose: {
    width: 30, height: 30, borderRadius: 10, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  modalInfoGrid: { flexDirection: "row", gap: 8, marginBottom: 16 },
  infoCell: {
    flex: 1, borderRadius: 14, borderWidth: 1, padding: 12, gap: 3,
    alignItems: "center",
  },
  infoCellLabel: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10 },
  infoCellValue: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 14 },
  modalDivider: { height: 1, marginBottom: 16 },
  modalFeatureRow: { flexDirection: "row", gap: 10, marginBottom: 18 },
  featureBtn: { flex: 1, alignItems: "center", gap: 6 },
  featureBtnIcon: {
    width: 48, height: 48, borderRadius: 15, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  featureBtnText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 11 },
  featureBtnSub: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 10 },
  modalActions: { gap: 9 },
  modalWarning: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: 1, borderRadius: 14, padding: 13,
  },
  modalWarningText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 13, flex: 1 },
  modalBtnLaunch: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 15, borderRadius: 16,
  },
  modalBtnStop: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 13, borderRadius: 16, borderWidth: 1,
  },
  modalBtnRemove: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 10,
  },
  modalBtnText: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 15 },

  floatingBadge: {
    position: "absolute", right: 14, height: 38, borderRadius: 19,
    overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.16)",
  },
  floatingBadgeInner: {
    flex: 1, flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 6, paddingHorizontal: 10,
  },
  floatingBadgeText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12, color: "#fff" },

  virtualWindow: { flex: 1, backgroundColor: "#000" },

  bootScreen: {
    flex: 1, backgroundColor: "#000", alignItems: "center", justifyContent: "center", gap: 10,
  },
  bootIcon: {
    width: 96, height: 96, borderRadius: 30, borderWidth: 1,
    alignItems: "center", justifyContent: "center", marginBottom: 8,
  },
  bootAppName: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 26, color: "#fff", letterSpacing: -0.4 },
  bootAccountPill: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5,
  },
  bootAccountText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12 },
  bootProgressWrap: { width: "72%", gap: 10, marginTop: 18 },
  bootProgressTrack: {
    height: 3, backgroundColor: "rgba(255,255,255,0.10)", borderRadius: 2, overflow: "hidden",
  },
  bootProgressFill: { height: 3, borderRadius: 2 },
  bootStageRow: { flexDirection: "row", alignItems: "center", gap: 7, justifyContent: "center" },
  bootDot: { width: 5, height: 5, borderRadius: 2.5 },
  bootStageText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: "rgba(235,235,245,0.55)" },
  bootBadgeRow: { flexDirection: "row", gap: 12, marginTop: 28 },
  bootBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.10)",
    borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5,
  },
  bootBadgeText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 10, color: "rgba(235,235,245,0.40)" },

  simContainer: { flex: 1 },
  simHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 14, paddingTop: 50, borderBottomWidth: 1,
  },
  simHeaderTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 18 },
  simHeaderIcons: { flexDirection: "row", gap: 16 },
  simChatRow: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16,
    paddingVertical: 12, borderBottomWidth: 1,
  },
  simChatAvatar: {
    width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center",
  },
  simChatAvatarText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  simChatInfo: { flex: 1, gap: 3 },
  simChatTop: { flexDirection: "row", justifyContent: "space-between" },
  simChatName: { color: "#fff", fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14 },
  simChatTime: { color: "#7a8799", fontFamily: "SpaceGrotesk_400Regular", fontSize: 11 },
  simChatBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  simChatMsg: { color: "#7a8799", fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, flex: 1 },
  simUnreadBadge: {
    backgroundColor: "#25D366", borderRadius: 10, minWidth: 20, height: 20,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 6,
  },
  simUnreadText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  simFab: {
    position: "absolute", right: 18, bottom: 24, width: 52, height: 52, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
  },
  simStoryRow: { paddingHorizontal: 12, paddingVertical: 10 },
  simStory: { alignItems: "center", gap: 5, marginRight: 14 },
  simStoryCircle: {
    width: 56, height: 56, borderRadius: 17, borderWidth: 2, borderColor: "#444",
    alignItems: "center", justifyContent: "center", backgroundColor: "#222",
  },
  simStoryName: { color: "#aaa", fontSize: 10, fontFamily: "SpaceGrotesk_400Regular", maxWidth: 56 },
  simPost: { borderBottomWidth: 1, paddingBottom: 12, marginBottom: 4 },
  simPostHeader: { flexDirection: "row", alignItems: "center", padding: 12, gap: 10 },
  simPostAvatar: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  simPostUser: { color: "#fff", fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 13, flex: 1 },
  simPostImage: { height: 240, alignItems: "center", justifyContent: "center" },
  simPostActions: { flexDirection: "row", gap: 16, padding: 12 },
  simPostLikes: { color: "#fff", fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 13, paddingHorizontal: 12 },
  simPostCaption: { color: "#fff", fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, paddingHorizontal: 12, paddingBottom: 4 },
  simGenericIcon: {
    width: 100, height: 100, borderRadius: 32, borderWidth: 1,
    alignItems: "center", justifyContent: "center", marginBottom: 10,
  },
  simGenericTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 22, color: "#fff", letterSpacing: -0.3 },
  simGenericSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13, color: "rgba(235,235,245,0.55)", marginBottom: 6 },
  simGenericBadge: { flexDirection: "row", alignItems: "center", gap: 6 },
  simGenericBadgeText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12, color: "rgba(235,235,245,0.55)" },
});
