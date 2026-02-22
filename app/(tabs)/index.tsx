import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform,
  FlatList, Modal, ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue, useAnimatedStyle,
  withSequence, withTiming, withSpring, withRepeat,
  Easing, FadeIn, FadeOut,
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
    } else { scale.value = withTiming(1); opacity.value = withTiming(0); }
  }, [active]);
  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }], opacity: opacity.value }));
  if (!active) return null;
  return <Animated.View style={[styles.runningRing, ringStyle]} />;
}

// ─── Simulated App Content ────────────────────────────────────────────────────

const WHATSAPP_CHATS = [
  { name: "Mom", msg: "Are you coming for dinner?", time: "9:41", unread: 2, avatar: "#25D366" },
  { name: "Team Alpha", msg: "Meeting rescheduled to 3pm", time: "9:38", unread: 5, avatar: "#128C7E" },
  { name: "Alex Johnson", msg: "Sounds good, see you then!", time: "9:20", unread: 0, avatar: "#075E54" },
  { name: "Sarah K.", msg: "Did you get the files?", time: "8:55", unread: 1, avatar: "#25D366" },
  { name: "David", msg: "👍", time: "8:30", unread: 0, avatar: "#128C7E" },
  { name: "Office Group", msg: "You: On my way", time: "Yesterday", unread: 0, avatar: "#075E54" },
];

const INSTAGRAM_POSTS = [
  { user: "traveler_joe", desc: "Golden hour in Bali 🌅 #travel", likes: "12.4K", time: "2h" },
  { user: "foodie_eats", desc: "Best ramen in town, no contest 🍜", likes: "8.7K", time: "4h" },
  { user: "tech_daily", desc: "New MacBook Pro just dropped!", likes: "34.1K", time: "6h" },
];

const TELEGRAM_CHANNELS = [
  { name: "Tech News", msg: "OpenAI releases new model update", time: "10:02", pin: true, color: "#5865F2" },
  { name: "Crypto Alerts", msg: "BTC up 3.2% in last hour", time: "9:58", pin: false, color: "#FFB347" },
  { name: "Dev Community", msg: "React Native 0.76 changelog...", time: "9:45", pin: false, color: "#0088CC" },
  { name: "Daily Digest", msg: "Good morning! Here's your briefing", time: "8:00", pin: true, color: "#00E676" },
  { name: "Sports Updates", msg: "Champions League results 🏆", time: "Yesterday", pin: false, color: "#E1306C" },
];

function SimWhatsApp({ clone }: { clone: ClonedApp }) {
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

function SimInstagram({ clone }: { clone: ClonedApp }) {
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
            <Text style={styles.simPostCaption}><Text style={{ fontWeight: "700" }}>{post.user}</Text> {post.desc}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function SimTelegram({ clone }: { clone: ClonedApp }) {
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
    <View style={[styles.simContainer, { backgroundColor: "#0d1117", alignItems: "center", justifyContent: "center" }]}>
      <View style={[styles.simGenericIcon, { backgroundColor: clone.color + "20", borderColor: clone.color + "40" }]}>
        <Text style={{ fontSize: 48, color: clone.color, fontWeight: "700" }}>{clone.sourceLabel.charAt(0)}</Text>
      </View>
      <Text style={styles.simGenericTitle}>{clone.sourceLabel}</Text>
      <Text style={styles.simGenericSub}>Running in Virtual Space</Text>
      <View style={styles.simGenericBadge}>
        <Ionicons name="shield-checkmark" size={12} color={C.accent} />
        <Text style={styles.simGenericBadgeText}>Isolated · {clone.accountLabel} account</Text>
      </View>
    </View>
  );
}

function SimApp({ clone }: { clone: ClonedApp }) {
  if (clone.sourcePackage === "com.whatsapp") return <SimWhatsApp clone={clone} />;
  if (clone.sourcePackage === "com.instagram.android") return <SimInstagram clone={clone} />;
  if (clone.sourcePackage === "org.telegram.messenger") return <SimTelegram clone={clone} />;
  return <SimGeneric clone={clone} />;
}

// ─── Boot Sequence ────────────────────────────────────────────────────────────

const BOOT_STAGES = [
  "Connecting to Virtual Space...",
  "Loading isolated container...",
  "Launching app...",
];

function BootScreen({ clone, onReady }: { clone: ClonedApp; onReady: () => void }) {
  const [stage, setStage] = useState(0);
  const [done, setDone] = useState(false);
  const barWidth = useSharedValue(0);
  const dotOpacity = useSharedValue(1);

  useEffect(() => {
    dotOpacity.value = withRepeat(withSequence(withTiming(0.3, { duration: 400 }), withTiming(1, { duration: 400 })), -1, false);
    barWidth.value = withTiming(30, { duration: 700 });
    const t1 = setTimeout(() => { setStage(1); barWidth.value = withTiming(65, { duration: 700 }); }, 800);
    const t2 = setTimeout(() => { setStage(2); barWidth.value = withTiming(90, { duration: 600 }); }, 1600);
    const t3 = setTimeout(() => { barWidth.value = withTiming(100, { duration: 300 }); setDone(true); }, 2300);
    const t4 = setTimeout(() => onReady(), 2700);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
  }, []);

  const barStyle = useAnimatedStyle(() => ({ width: `${barWidth.value}%` }));
  const dotStyle = useAnimatedStyle(() => ({ opacity: dotOpacity.value }));

  return (
    <View style={[styles.bootScreen, { backgroundColor: "#080b10" }]}>
      <View style={[styles.bootIcon, { backgroundColor: clone.color + "20", borderColor: clone.color + "40" }]}>
        <Text style={{ fontSize: 52, color: clone.color, fontWeight: "800" }}>{clone.sourceLabel.charAt(0)}</Text>
      </View>
      <Text style={styles.bootAppName}>{clone.sourceLabel}</Text>
      <View style={[styles.bootAccountPill, { borderColor: clone.color + "60" }]}>
        <Ionicons name="shield-checkmark" size={11} color={clone.color} />
        <Text style={[styles.bootAccountText, { color: clone.color }]}>{clone.accountLabel} · Virtual Space</Text>
      </View>

      <View style={styles.bootProgressWrap}>
        <View style={styles.bootProgressTrack}>
          <Animated.View style={[styles.bootProgressFill, { backgroundColor: clone.color }, barStyle]} />
        </View>
        <Animated.View style={[styles.bootStageRow, dotStyle]}>
          <View style={[styles.bootDot, { backgroundColor: done ? clone.color : C.accent }]} />
          <Text style={styles.bootStageText}>{done ? "Ready" : BOOT_STAGES[stage]}</Text>
        </Animated.View>
      </View>

      <View style={styles.bootBadgeRow}>
        <View style={styles.bootBadge}><Ionicons name="server-outline" size={11} color={C.textMuted} /><Text style={styles.bootBadgeText}>Data Isolated</Text></View>
        <View style={styles.bootBadge}><Ionicons name="people-outline" size={11} color={C.textMuted} /><Text style={styles.bootBadgeText}>Multi-Account</Text></View>
        <View style={styles.bootBadge}><Ionicons name="lock-closed-outline" size={11} color={C.textMuted} /><Text style={styles.bootBadgeText}>Sandboxed</Text></View>
      </View>
    </View>
  );
}

// ─── Virtual App Window ───────────────────────────────────────────────────────

function VirtualAppWindow({ clone, onClose }: { clone: ClonedApp; onClose: () => void }) {
  const [booted, setBooted] = useState(false);
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.virtualWindow, { paddingTop: topPad }]}>
        {/* VirtuSpace chrome bar */}
        <View style={[styles.vsBar, { borderBottomColor: clone.color + "40" }]}>
          <Pressable style={styles.vsBarBack} onPress={onClose}>
            <Ionicons name="chevron-down" size={20} color={C.textSecondary} />
          </Pressable>
          <View style={styles.vsBarCenter}>
            <View style={[styles.vsBarDot, { backgroundColor: clone.color }]} />
            <Text style={styles.vsBarApp}>{clone.sourceLabel}</Text>
            <View style={[styles.vsBarAccount, { borderColor: clone.color + "60" }]}>
              <Text style={[styles.vsBarAccountText, { color: clone.color }]}>{clone.accountLabel}</Text>
            </View>
          </View>
          <View style={styles.vsBarRight}>
            <Ionicons name="shield-checkmark" size={14} color={C.accent} />
          </View>
        </View>

        {/* App content */}
        <View style={{ flex: 1 }}>
          {!booted ? (
            <BootScreen clone={clone} onReady={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); setBooted(true); }} />
          ) : (
            <SimApp clone={clone} />
          )}
        </View>

        {/* Bottom bar */}
        <View style={[styles.vsBottomBar, { paddingBottom: botPad + 8, borderTopColor: clone.color + "30" }]}>
          <View style={styles.vsBottomInfo}>
            <Ionicons name="lock-closed" size={11} color={C.textMuted} />
            <Text style={styles.vsBottomText}>Running in isolated Virtual Space · Data cannot cross to main profile</Text>
          </View>
          <Pressable style={[styles.vsExitBtn, { borderColor: C.danger + "60" }]} onPress={onClose}>
            <Ionicons name="exit-outline" size={14} color={C.danger} />
            <Text style={styles.vsExitText}>Exit Space</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// ─── Clone Card ───────────────────────────────────────────────────────────────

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
            <View style={styles.stealthBadge}><Ionicons name="eye-off" size={9} color={C.textMuted} /></View>
          )}
          {isRunning && (
            <View style={styles.runningBadge}><View style={styles.runningDot} /></View>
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

// ─── Detail Modal ─────────────────────────────────────────────────────────────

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
            <ModalInfoCell label="Status" value={isRunning ? "Running" : "Idle"} highlight={isRunning} />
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
            <View style={styles.featureBtn}>
              <View style={[styles.featureBtnIcon, { backgroundColor: "rgba(0,230,118,0.08)", borderColor: "rgba(0,230,118,0.2)" }]}>
                <Ionicons name="shield-checkmark" size={18} color={C.success} />
              </View>
              <Text style={styles.featureBtnText}>Isolated</Text>
              <Text style={[styles.featureBtnSub, { color: C.success }]}>Active</Text>
            </View>
            <View style={styles.featureBtn}>
              <View style={styles.featureBtnIcon}>
                <Ionicons name="server-outline" size={18} color={C.textSecondary} />
              </View>
              <Text style={styles.featureBtnText}>Storage</Text>
              <Text style={styles.featureBtnSub}>{clone.storageUsedMb.toFixed(0)} MB</Text>
            </View>
          </View>

          <View style={styles.modalActions}>
            {!spaceEnabled ? (
              <View style={styles.modalWarning}>
                <Ionicons name="warning-outline" size={13} color={C.warning} />
                <Text style={styles.modalWarningText}>Start Virtual Space to open apps</Text>
              </View>
            ) : isRunning ? (
              <>
                <Pressable style={styles.modalBtnLaunch} onPress={onLaunch}>
                  <Ionicons name="play-circle" size={18} color={C.bg} />
                  <Text style={[styles.modalBtnText, { color: C.bg }]}>Open in Virtual Space</Text>
                </Pressable>
                <Pressable style={styles.modalBtnStop} onPress={onStop}>
                  <Ionicons name="stop-circle-outline" size={18} color={C.danger} />
                  <Text style={[styles.modalBtnText, { color: C.danger }]}>Force Stop</Text>
                </Pressable>
              </>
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

// ─── Empty States ─────────────────────────────────────────────────────────────

function EngineOffState({ onStart }: { onStart: () => void }) {
  const pulse = useSharedValue(1);
  useEffect(() => { pulse.value = withRepeat(withSequence(withTiming(1.06, { duration: 1200 }), withTiming(1, { duration: 1200 })), -1, false); }, []);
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

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function SpaceScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { spaceEnabled, setSpaceEnabled, clones, launchClone, stopClone, removeClone, toggleStealth, runningClones } = useSpace();
  const [selected, setSelected] = useState<ClonedApp | null>(null);
  const [launchingClone, setLaunchingClone] = useState<ClonedApp | null>(null);

  const btnScale = useSharedValue(1);
  const btnStyle = useAnimatedStyle(() => ({ transform: [{ scale: btnScale.value }] }));

  const handleToggle = () => {
    btnScale.value = withSequence(withTiming(0.93, { duration: 70 }), withSpring(1));
    Haptics.impactAsync(spaceEnabled ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy);
    setSpaceEnabled(!spaceEnabled);
  };

  const handleLaunch = () => {
    if (!selected) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    launchClone(selected.id);
    const target = clones.find(c => c.id === selected.id) ?? selected;
    setSelected(null);
    setLaunchingClone({ ...target, status: "running", lastOpened: Date.now() });
  };

  const handleStop = () => {
    if (!selected) return;
    stopClone(selected.id);
    setSelected(null);
  };

  const handleRemove = (clone: ClonedApp) => {
    setSelected(null);
    setTimeout(() => {
      removeClone(clone.id);
    }, 300);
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
        onRemove={() => selected && handleRemove(selected)}
        onStealthToggle={() => { if (selected) { toggleStealth(selected.id); setSelected(null); } }}
        spaceEnabled={spaceEnabled}
      />

      {launchingClone && (
        <VirtualAppWindow
          clone={launchingClone}
          onClose={() => { stopClone(launchingClone.id); setLaunchingClone(null); }}
        />
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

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
  cloneCard: { flex: 1, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.cardBorder, overflow: "hidden" },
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

  // Engine off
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

  // Detail modal
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "flex-end" },
  modalSheet: { backgroundColor: C.surfaceElevated, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderTopColor: C.cardBorder, paddingBottom: 34 },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: C.textMuted, alignSelf: "center", marginTop: 12, marginBottom: 4 },
  modalHeader: { flexDirection: "row", alignItems: "flex-start", gap: 14, paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: C.cardBorder },
  modalHeaderInfo: { flex: 1, gap: 5 },
  modalTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 20, color: C.text },
  modalPkg: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textMuted },
  modalClose: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.card, alignItems: "center", justifyContent: "center" },
  modalInfoGrid: { flexDirection: "row", paddingHorizontal: 20, paddingVertical: 16 },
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

  // Boot screen
  bootScreen: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 40 },
  bootIcon: { width: 96, height: 96, borderRadius: 26, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  bootAppName: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 24, color: "#fff", letterSpacing: -0.5 },
  bootAccountPill: { flexDirection: "row", alignItems: "center", gap: 5, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  bootAccountText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 12 },
  bootProgressWrap: { width: "100%", gap: 10, marginTop: 8 },
  bootProgressTrack: { height: 4, backgroundColor: "#1a2030", borderRadius: 2, overflow: "hidden" },
  bootProgressFill: { height: 4, borderRadius: 2 },
  bootStageRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  bootDot: { width: 7, height: 7, borderRadius: 3.5 },
  bootStageText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: C.textSecondary },
  bootBadgeRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  bootBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#111720", borderRadius: 8, borderWidth: 1, borderColor: "#1e2a35", paddingHorizontal: 8, paddingVertical: 5 },
  bootBadgeText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textMuted },

  // Virtual window chrome
  virtualWindow: { flex: 1, backgroundColor: "#080b10" },
  vsBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, backgroundColor: "#0d1117" },
  vsBarBack: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  vsBarCenter: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  vsBarDot: { width: 7, height: 7, borderRadius: 3.5 },
  vsBarApp: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 13, color: C.text },
  vsBarAccount: { borderWidth: 1, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 2 },
  vsBarAccountText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 10 },
  vsBarRight: { width: 36, alignItems: "center" },
  vsBottomBar: { paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1, backgroundColor: "#0d1117", gap: 8 },
  vsBottomInfo: { flexDirection: "row", alignItems: "center", gap: 6 },
  vsBottomText: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 10, color: C.textMuted, flex: 1 },
  vsExitBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderWidth: 1, borderRadius: 12, paddingVertical: 11 },
  vsExitText: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 13, color: C.danger },

  // Simulated app UI
  simContainer: { flex: 1 },
  simHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  simHeaderTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 18 },
  simHeaderIcons: { flexDirection: "row", gap: 16 },
  simChatRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  simChatAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  simChatAvatarText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  simChatInfo: { flex: 1, gap: 4 },
  simChatTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  simChatName: { fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 14, color: "#fff" },
  simChatTime: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 11, color: "#888" },
  simChatBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  simChatMsg: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 12, color: "#888", flex: 1 },
  simUnreadBadge: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#25D366", alignItems: "center", justifyContent: "center" },
  simUnreadText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  simFab: { position: "absolute", bottom: 20, right: 20, width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", elevation: 4 },
  simStoryRow: { paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#222" },
  simStory: { alignItems: "center", marginRight: 14, width: 58 },
  simStoryCircle: { width: 54, height: 54, borderRadius: 27, borderWidth: 2, borderColor: "#333", backgroundColor: "#222", alignItems: "center", justifyContent: "center", marginBottom: 5 },
  simStoryName: { color: "#aaa", fontSize: 10, textAlign: "center", width: 58 },
  simPost: { borderBottomWidth: StyleSheet.hairlineWidth },
  simPostHeader: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12 },
  simPostAvatar: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  simPostUser: { color: "#fff", fontSize: 13, fontWeight: "600" },
  simPostImage: { height: 240, alignItems: "center", justifyContent: "center" },
  simPostActions: { flexDirection: "row", gap: 16, paddingHorizontal: 14, paddingVertical: 10 },
  simPostLikes: { color: "#fff", fontSize: 13, fontWeight: "600", paddingHorizontal: 14 },
  simPostCaption: { color: "#ccc", fontSize: 13, paddingHorizontal: 14, paddingBottom: 14 },
  simGenericIcon: { width: 100, height: 100, borderRadius: 28, borderWidth: 1.5, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  simGenericTitle: { fontFamily: "SpaceGrotesk_700Bold", fontSize: 22, color: C.text },
  simGenericSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 14, color: C.textSecondary },
  simGenericBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: C.accentGlow, borderRadius: 10, borderWidth: 1, borderColor: "rgba(0,212,255,0.2)", paddingHorizontal: 12, paddingVertical: 7, marginTop: 8 },
  simGenericBadgeText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 12, color: C.accent },
});
