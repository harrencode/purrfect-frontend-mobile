
// // app/_layout.tsx
// import { Slot, usePathname } from "expo-router";
// import React from "react";
// import { View } from "react-native";
// import { AppNavbar } from "../src/components/layout/AppNavbar";
// import { BottomNavBar } from "../src/components/layout/BottomNavBar";
// import { AuthProvider } from "../src/context/AuthContext";

// export default function RootLayout() {
//   const pathname = usePathname() || "";

//   const hideChrome =
//     pathname === "/signin" ||
//     pathname === "/signup" ||
//     pathname === "/"; // optional if "/" is just a redirect

//   return (
//     <AuthProvider>
//       <View style={{ flex: 1, backgroundColor: "#020617" }}>
//         {!hideChrome && <AppNavbar />}
//         <View style={{ flex: 1 }}>
//           <Slot />
//         </View>
//         {!hideChrome && <BottomNavBar />}
//       </View>
//     </AuthProvider>
//   );
// }


// app/_layout.tsx
import { Slot, usePathname } from "expo-router";
import React from "react";
import { StatusBar, View } from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";

import { AppNavbar } from "../src/components/layout/AppNavbar";
import { BottomNavBar } from "../src/components/layout/BottomNavBar";
import { AuthProvider } from "../src/context/AuthContext";

export default function RootLayout() {
  const pathname = usePathname() || "";

  const hideChrome =
    pathname === "/signin" ||
    pathname === "/signup" ||
    pathname === "/"; // if "/" is your redirect

  return (
    <SafeAreaProvider>
      <AuthProvider>
        {/* SafeAreaView protects from status bar + bottom gesture/nav area */}
        <SafeAreaView
          style={{ flex: 1, backgroundColor: "#020617" }}
          edges={["top", "bottom"]}
        >
          {/* StatusBar styling */}
          <StatusBar barStyle="light-content" backgroundColor="#020617" />

          {/* Top navbar */}
          {!hideChrome && <AppNavbar />}

          {/* Page content */}
          <View style={{ flex: 1 }}>
            <Slot />
          </View>

          {/* Bottom nav bar */}
          {!hideChrome && <BottomNavBar />}
        </SafeAreaView>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
