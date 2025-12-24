import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

const TABS = [
  {
    key: "home",
    href: "/home",
    icon: "home-outline",
    activeIcon: "home",
  },
  {
    key: "map",
    href: "/map",
    icon: "map-outline",
    activeIcon: "map",
  },
  {
    key: "leaderboard",
    href: "/leaderboard",
    icon: "trophy-outline",
    activeIcon: "trophy",
  },
  {
    key: "about",
    href: "/about",
    icon: "information-circle-outline",
    activeIcon: "information-circle",
  },
];

export function BottomNavBar() {
  const router = useRouter();
  const pathname = usePathname() || "";

  // Normalize root path to /home
  const currentPath = pathname === "/" ? "/home" : pathname;

  return (
    <View style={styles.container}>
      {TABS.map((tab) => {
        const isActive =
          currentPath === tab.href ||
          currentPath.startsWith(`${tab.href}/`);

        return (
          <Pressable
            key={tab.key}
            onPress={() => router.push(tab.href as any)}
            style={({ pressed }) => [
              styles.tabButton,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Ionicons
              name={(isActive ? tab.activeIcon : tab.icon) as any}
              size={24}
              color={isActive ? "#f97316" : "#9ca3af"}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 12,
    backgroundColor: "#020617", // slate-950
    borderTopWidth: 1,
    borderTopColor: "rgba(148,163,184,0.35)",
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
