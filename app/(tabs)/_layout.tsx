import { Tabs } from "expo-router";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet, View } from "react-native";
import React from "react";
import { useTheme } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";

const isWeb = Platform.OS === "web";
const isIOS = Platform.OS === "ios";

export default function TabLayout() {
  const { colors, isDark } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.tabIconDefault,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: "transparent",
          borderTopWidth: 0,
          elevation: 0,
          height: isWeb ? 84 : 82,
          bottom: isWeb ? 0 : 6,
          left: 16,
          right: 16,
          borderRadius: 26,
          overflow: "hidden",
        },
        tabBarBackground: () => (
          <BlurView
            intensity={isIOS ? 70 : 60}
            tint={isDark ? "dark" : "light"}
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: 26,
                borderWidth: 1,
                borderColor: colors.glassBorder,
                overflow: "hidden",
                backgroundColor: isDark
                  ? "rgba(18,18,20,0.80)"
                  : "rgba(242,242,247,0.82)",
              },
            ]}
          />
        ),
        tabBarLabelStyle: {
          fontFamily: "SpaceGrotesk_600SemiBold",
          fontSize: 10,
          marginBottom: isWeb ? 10 : 4,
          letterSpacing: 0.1,
        },
        tabBarIconStyle: {
          marginTop: isWeb ? 8 : 4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Space",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="grid" size={size - 1} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="install"
        options={{
          title: "Clone",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="copy" size={size - 1} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="processes"
        options={{
          title: "Activity",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="pulse" size={size - 1} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="container"
        options={{
          title: "Settings",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="ellipsis-horizontal-circle" size={size - 1} color={color} />
          ),
        }}
      />
      <Tabs.Screen name="media" options={{ href: null }} />
      <Tabs.Screen name="sensors" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
