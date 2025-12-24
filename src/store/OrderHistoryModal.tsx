import { X } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { API_BASE_URL } from "../config/env";
import { useAuthContext } from "../context/AuthContext";

type OrderItem = {
  product_id?: number | string;
  name?: string;
  product_name?: string;
  quantity?: number;
};

type Order = {
  id: string;
  date?: string;
  total?: number;
  total_amount?: number;
  items?: OrderItem[];
};

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function OrderHistoryModal({ visible, onClose }: Props) {
  const { token } = useAuthContext();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;

    const fetchOrders = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(`${API_BASE_URL}/cart/recent`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Failed to fetch orders.");
        const data = await res.json();

        if (Array.isArray(data)) setOrders(data);
        else if (data?.orders && Array.isArray(data.orders)) setOrders(data.orders);
        else if (data && typeof data === "object") setOrders([data]);
        else setOrders([]);
      } catch (e: any) {
        console.warn(e);
        setOrders([]);
        setError(e?.message || "Failed to load orders.");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [visible, token]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Recent Orders</Text>
            <Pressable onPress={onClose}>
              <X size={18} color="#111827" />
            </Pressable>
          </View>

          {loading ? (
            <View style={{ marginTop: 12, alignItems: "center" }}>
              <ActivityIndicator />
              <Text style={{ marginTop: 6, color: "#6b7280" }}>
                Loading orders...
              </Text>
            </View>
          ) : error ? (
            <Text style={{ marginTop: 12, color: "#b91c1c", textAlign: "center" }}>
              {error}
            </Text>
          ) : orders.length === 0 ? (
            <Text style={{ marginTop: 12, color: "#6b7280", textAlign: "center" }}>
              No recent orders found.
            </Text>
          ) : (
            <ScrollView style={{ maxHeight: 420 }}>
              {orders.map((order) => {
                const total =
                  order.total ?? order.total_amount ?? 0;

                return (
                  <View key={String(order.id)} style={styles.orderCard}>
                    <View style={styles.orderTopRow}>
                      <Text style={styles.orderId}>
                        Order #{String(order.id).slice(0, 8)}
                      </Text>
                      <Text style={styles.orderDate}>
                        {order.date
                          ? new Date(order.date).toLocaleDateString()
                          : "Unknown date"}
                      </Text>
                    </View>

                    {Array.isArray(order.items) && order.items.length > 0 ? (
                      <View style={{ marginTop: 6 }}>
                        {order.items.map((i, idx) => (
                          <View key={String(i.product_id ?? idx)} style={styles.itemRow}>
                            <Text style={styles.itemText}>
                              {i.name || i.product_name || "Unnamed item"}
                            </Text>
                            <Text style={styles.itemText}>x{i.quantity ?? 1}</Text>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <Text style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
                        No items listed
                      </Text>
                    )}

                    <Text style={styles.totalLine}>
                      Total: Rs.{Number(total).toLocaleString()}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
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
    maxWidth: 440,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { fontSize: 16, fontWeight: "800", color: "#14532d" },

  orderCard: {
    marginTop: 10,
    backgroundColor: "#f9fafb",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  orderTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  orderId: { fontSize: 13, fontWeight: "700", color: "#111827" },
  orderDate: { fontSize: 12, color: "#6b7280" },

  itemRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 2 },
  itemText: { fontSize: 12, color: "#374151" },

  totalLine: {
    marginTop: 6,
    textAlign: "right",
    fontSize: 13,
    fontWeight: "800",
    color: "#14532d",
  },
});
