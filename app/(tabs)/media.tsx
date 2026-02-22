import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Alert,
  FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useVM, MediaItem } from "@/context/VMContext";
import * as Crypto from "expo-crypto";

const C = Colors.dark;

function MediaCard({ item, onInject, onRemove }: { item: MediaItem; onInject: () => void; onRemove: () => void }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePress = () => {
    scale.value = withSequence(withTiming(0.96, { duration: 70 }), withTiming(1, { duration: 100 }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onInject();
  };

  return (
    <Animated.View style={[styles.mediaCard, animStyle, item.injecting && styles.mediaCardActive]}>
      <View style={styles.mediaThumb}>
        <Ionicons
          name={item.type === "video" ? "film" : "image"}
          size={28}
          color={item.injecting ? C.accent : C.textSecondary}
        />
        {item.injecting && (
          <View style={styles.injectingBadge}>
            <Text style={styles.injectingBadgeText}>LIVE</Text>
          </View>
        )}
      </View>
      <View style={styles.mediaInfo}>
        <Text style={styles.mediaName} numberOfLines={1}>{item.name}</Text>
        <View style={styles.mediaMetaRow}>
          <View style={[styles.typePill, { borderColor: item.type === "video" ? C.accent : C.success }]}>
            <Text style={[styles.typePillText, { color: item.type === "video" ? C.accent : C.success }]}>
              {item.type === "video" ? "VIDEO" : "PHOTO"}
            </Text>
          </View>
          {item.injecting && (
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.livePillText}>Injecting</Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.mediaActions}>
        <Pressable
          style={[styles.injectBtn, item.injecting && styles.injectBtnActive]}
          onPress={handlePress}
        >
          <Ionicons
            name={item.injecting ? "stop-circle" : "play-circle"}
            size={22}
            color={item.injecting ? C.danger : C.accent}
          />
        </Pressable>
        <Pressable style={styles.removeBtn} onPress={onRemove}>
          <Ionicons name="trash-outline" size={18} color={C.textMuted} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

function EmptyState() {
  return (
    <View style={styles.empty}>
      <Ionicons name="film-outline" size={48} color={C.textMuted} />
      <Text style={styles.emptyTitle}>No media added</Text>
      <Text style={styles.emptySub}>Import videos or photos to inject into the virtual camera stream</Text>
    </View>
  );
}

export default function MediaScreen() {
  const insets = useSafeAreaInsets();
  const { mediaItems, addMediaItem, removeMediaItem, setInjecting, isRunning } = useVM();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const handleImport = async (type: "video" | "photo") => {
    try {
      let result;
      if (type === "video") {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Videos,
          allowsEditing: false,
          quality: 1,
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: false,
          quality: 1,
        });
      }

      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        const name = asset.fileName ?? (type === "video" ? "video.mp4" : "photo.jpg");
        const newItem: MediaItem = {
          id: Crypto.randomUUID(),
          name,
          type,
          uri: asset.uri,
          duration: asset.duration ?? undefined,
          injecting: false,
        };
        addMediaItem(newItem);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (e) {
      Alert.alert("Import Failed", "Could not import media file.");
    }
  };

  const handleInject = (item: MediaItem) => {
    if (!isRunning) {
      Alert.alert("Engine Offline", "Start the VM engine from the Dashboard before injecting media.");
      return;
    }
    setInjecting(item.id, !item.injecting);
    if (!item.injecting) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleRemove = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    removeMediaItem(id);
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Media Injector</Text>
          <Text style={styles.subtitle}>Virtual camera source management</Text>
        </View>
        <View style={[styles.countBadge, mediaItems.length > 0 && styles.countBadgeActive]}>
          <Text style={[styles.countText, mediaItems.length > 0 && { color: C.accent }]}>
            {mediaItems.length}
          </Text>
        </View>
      </View>

      <View style={styles.importRow}>
        <Pressable style={styles.importBtn} onPress={() => handleImport("video")}>
          <Ionicons name="videocam-outline" size={18} color={C.accent} />
          <Text style={styles.importBtnText}>Import Video</Text>
        </Pressable>
        <Pressable style={[styles.importBtn, styles.importBtnPhoto]} onPress={() => handleImport("photo")}>
          <Ionicons name="image-outline" size={18} color={C.success} />
          <Text style={[styles.importBtnText, { color: C.success }]}>Import Photo</Text>
        </Pressable>
      </View>

      {!isRunning && mediaItems.length > 0 && (
        <View style={styles.warningBanner}>
          <Ionicons name="warning-outline" size={14} color={C.warning} />
          <Text style={styles.warningText}>Launch the engine from Dashboard to activate injection</Text>
        </View>
      )}

      {mediaItems.length === 0 ? (
        <EmptyState />
      ) : (
        <FlatList
          data={mediaItems}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <MediaCard
              item={item}
              onInject={() => handleInject(item)}
              onRemove={() => handleRemove(item.id)}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!mediaItems.length}
        />
      )}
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
    marginBottom: 16,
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
  countBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.cardBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  countBadgeActive: { borderColor: C.accent, backgroundColor: C.accentGlow },
  countText: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 16,
    color: C.textSecondary,
  },
  importRow: { flexDirection: "row", gap: 10, paddingHorizontal: 18, marginBottom: 14 },
  importBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: C.accentGlow,
    borderWidth: 1,
    borderColor: "rgba(0,212,255,0.25)",
  },
  importBtnPhoto: {
    backgroundColor: "rgba(0,230,118,0.08)",
    borderColor: "rgba(0,230,118,0.25)",
  },
  importBtnText: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 13,
    color: C.accent,
  },
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginHorizontal: 18,
    marginBottom: 12,
    backgroundColor: "rgba(255,179,71,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,179,71,0.2)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  warningText: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 12,
    color: C.warning,
    flex: 1,
  },
  listContent: { paddingHorizontal: 18, paddingBottom: 120, gap: 10 },
  mediaCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 14,
    gap: 12,
  },
  mediaCardActive: {
    borderColor: "rgba(0,212,255,0.4)",
    backgroundColor: "rgba(0,212,255,0.05)",
  },
  mediaThumb: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: C.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.cardBorder,
  },
  injectingBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: C.danger,
    borderRadius: 4,
    paddingHorizontal: 3,
    paddingVertical: 1,
  },
  injectingBadgeText: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 7,
    color: "#fff",
    letterSpacing: 0.5,
  },
  mediaInfo: { flex: 1, gap: 6 },
  mediaName: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 14,
    color: C.text,
  },
  mediaMetaRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  typePill: {
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  typePillText: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 9,
    letterSpacing: 0.5,
  },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,71,87,0.12)",
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  liveDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: C.danger },
  livePillText: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 9,
    color: C.danger,
  },
  mediaActions: { flexDirection: "row", alignItems: "center", gap: 4 },
  injectBtn: { padding: 6 },
  injectBtnActive: {},
  removeBtn: { padding: 6 },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    gap: 10,
  },
  emptyTitle: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 18,
    color: C.textSecondary,
  },
  emptySub: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 13,
    color: C.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
});
