import { Store } from "lucide-react-native";
import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { Screen } from "../src/components/layout/Screen";
import { Button } from "../src/components/ui/Button";
import { API_BASE_URL } from "../src/config/env";
import { CartProvider } from "../src/store/CartContext";

import CartModal from "../src/store/CartModal";
import ItemList from "../src/store/ItemList";
import OrderHistoryModal from "../src/store/OrderHistoryModal";

export default function StoreScreen() {
  const [showCart, setShowCart] = useState(false);
  const [showOrders, setShowOrders] = useState(false);

  return (
    <CartProvider>
      <Screen>
        <ScrollView contentContainerStyle={{ paddingVertical: 16, paddingBottom: 32 }}>
          {/* Hero */}
          <View style={styles.hero}>
            <View style={styles.heroIconWrapper}>
              <Store size={48} color="#14532d" />
            </View>

            <View style={styles.heroTextCol}>
              <Text style={styles.heroTitle}>
                From Collars to Cuddles — We’ve Got It All 🐶
              </Text>
              <Text style={styles.heroSubtitle}>
                Style, Comfort, and Wag — Accessories They’ll Love.
                {"\n"}For Pets Who Deserve the Best.
              </Text>

              <View style={styles.heroButtonsRow}>
                <Button
                  title="View Cart"
                  variant="primary"
                  onPress={() => setShowCart(true)}
                  style={{ flex: 1, height: 44 }}
                  // your Button doesn't support leftIcon, so just text
                />
                <View style={{ width: 8 }} />
                <Button
                  title="Order History"
                  variant="ghost"
                  onPress={() => setShowOrders(true)}
                  style={{ flex: 1, height: 44 }}
                />
              </View>
            </View>
          </View>

          {/* Product List */}
          <ItemList apiUrl={`${API_BASE_URL}/products/`} />
        </ScrollView>

        {/* Modals */}
        <CartModal visible={showCart} onClose={() => setShowCart(false)} />
        <OrderHistoryModal visible={showOrders} onClose={() => setShowOrders(false)} />
      </Screen>
    </CartProvider>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginHorizontal: 12,
    marginBottom: 16,
    padding: 16,
    borderRadius: 24,
    backgroundColor: "#fef08a",
    flexDirection: "row",
    gap: 12,
  },
  heroIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroTextCol: { flex: 1 },
  heroTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#14532d",
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 13,
    color: "#374151",
  },
  heroButtonsRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
  },
});
