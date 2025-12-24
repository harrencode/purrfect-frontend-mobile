import { Minus, Plus, Trash2, X } from "lucide-react-native";
import React, { useState } from "react";
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Button } from "../components/ui/Button";
import { API_BASE_URL } from "../config/env";
import { useAuthContext } from "../context/AuthContext";
import { useCart } from "./CartContext";

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function CartModal({ visible, onClose }: Props) {
  const { cart, removeFromCart, setQuantity, clearCart, total } = useCart();
  const { token } = useAuthContext();
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    if (!token) return alert("Login first to checkout.");

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/cart/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          buyer_name: "Guest User",
          items: cart.map((i) => ({
            product_id: i.id,
            quantity: i.quantity,
          })),
        }),
      });

      if (!res.ok) throw new Error("Checkout failed.");
      const data = await res.json();

      clearCart();

      if (data?.whatsapp_url) {
        Linking.openURL(data.whatsapp_url);
      } else {
        alert("Checkout success (no WhatsApp URL returned).");
      }
      onClose();
    } catch (e: any) {
      console.warn(e);
      alert(e?.message || "Checkout failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Your Cart</Text>
            <Pressable onPress={onClose}>
              <X size={18} color="#111827" />
            </Pressable>
          </View>

          {cart.length === 0 ? (
            <Text style={{ textAlign: "center", color: "#6b7280", marginTop: 12 }}>
              Your cart is empty.
            </Text>
          ) : (
            <>
              <ScrollView style={{ maxHeight: 320 }}>
                {cart.map((item) => {
                  const max = item.stock ?? Infinity;
                  const atMax = item.quantity >= max;

                  return (
                    <View key={String(item.id)} style={styles.row}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemName}>{item.name}</Text>
                        <Text style={styles.stockLine}>
                          In stock: {item.stock ?? "—"}
                        </Text>

                        <View style={styles.qtyRow}>
                          <Pressable
                            onPress={() => {
                              if (item.quantity <= 1) removeFromCart(item.id);
                              else setQuantity(item.id, item.quantity - 1);
                            }}
                            style={styles.qtyBtn}
                          >
                            <Minus size={14} color="#111827" />
                          </Pressable>

                          <Text style={styles.qtyText}>{item.quantity}</Text>

                          <Pressable
                            onPress={() =>
                              !atMax && setQuantity(item.id, item.quantity + 1)
                            }
                            style={[
                              styles.qtyBtn,
                              atMax && { opacity: 0.4 },
                            ]}
                          >
                            <Plus size={14} color="#111827" />
                          </Pressable>
                        </View>
                      </View>

                      <View style={styles.rightCol}>
                        <Text style={styles.price}>
                          Rs.{Number(item.price * item.quantity).toLocaleString()}
                        </Text>
                        <Pressable onPress={() => removeFromCart(item.id)}>
                          <Trash2 size={18} color="#ef4444" />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>

              <Text style={styles.total}>Total: Rs.{total.toLocaleString()}</Text>

              <View style={styles.footerRow}>
                <Button
                  title="Close"
                  variant="ghost"
                  onPress={onClose}
                  style={{ flex: 1, height: 40 }}
                />
                <View style={{ width: 8 }} />
                <Button
                  title={loading ? "Processing..." : "Checkout"}
                  variant="primary"
                  onPress={loading ? () => {} : handleCheckout}
                  style={[
                    { flex: 1, height: 40 },
                    loading && { opacity: 0.6 },
                  ]}
                />
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { fontSize: 16, fontWeight: "800", color: "#111827" },

  row: {
    flexDirection: "row",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    gap: 8,
  },
  itemName: { fontSize: 14, fontWeight: "700", color: "#111827" },
  stockLine: { fontSize: 11, color: "#6b7280", marginTop: 2 },

  qtyRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: "#e5e7eb",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: { fontSize: 13, fontWeight: "700", width: 22, textAlign: "center" },

  rightCol: { alignItems: "flex-end", justifyContent: "space-between" },
  price: { fontSize: 13, fontWeight: "700", color: "#111827" },

  total: {
    marginTop: 10,
    textAlign: "right",
    fontSize: 14,
    fontWeight: "800",
    color: "#14532d",
  },
  footerRow: { flexDirection: "row", marginTop: 12 },
});
