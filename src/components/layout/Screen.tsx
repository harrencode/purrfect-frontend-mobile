import React, { ReactNode } from "react";
import {
  Platform,
  SafeAreaView,
  StatusBar,
  StyleProp,
  View,
  ViewStyle,
} from "react-native";

type ScreenProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  backgroundColor?: string;
};

export function Screen({
  children,
  style,
  backgroundColor = "#020617",
}: ScreenProps) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor }}>
      <View
        style={[
          {
            flex: 1,
            paddingTop: Platform.OS === "android"
              ? StatusBar.currentHeight || 0
              : 0,
            paddingHorizontal: 16,
          },
          style,
        ]}
      >
        {children}
      </View>
    </SafeAreaView>
  );
}
