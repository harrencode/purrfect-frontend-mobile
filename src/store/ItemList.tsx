import { X } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Button } from "../components/ui/Button";
import { useCart } from "./CartContext";

export type Product = {
  id: number | string;
  name: string;
  price: number;
  stock?: number | null;
  image_url?: string | null;
  description?: string | null;
};

type Props = {
  apiUrl: string;
};

export default function ItemList({ apiUrl }: Props) {
  const { addToCart } = useCart();

  const [items, setItems] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const PLACEHOLDER =
    "https://placehold.co/400x400?text=No+Image";

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(apiUrl);
        if (!res.ok) throw new Error(`Failed to fetch products (${res.status})`);
        const data = await res.json();

        setItems(Array.isArray(data) ? data : []);
      } catch (e: any) {
        console.warn(e);
        setItems([]);
        setError(e?.message || "Could not load products.");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [apiUrl]);

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Our Products</Text>

      {loading && (
        <View style={{ marginTop: 8, alignItems: "center" }}>
          <ActivityIndicator />
          <Text style={{ marginTop: 4, color: "#111827" }}>Loading products...</Text>
        </View>
      )}

      {!loading && !!error && (
        <Text style={{ marginTop: 8, color: "#b91c1c" }}>{error}</Text>
      )}

      {!loading && !error && items.length === 0 && (
        <Text style={{ marginTop: 8, color: "#111827" }}>
          No products available.
        </Text>
      )}

      {!loading && items.length > 0 && (
        <View style={styles.grid}>
          {items.map((item) => {
            const outOfStock = (item.stock ?? 0) === 0;

            return (
              <Pressable
                key={String(item.id)}
                style={[styles.card, outOfStock && { opacity: 0.7 }]}
                onPress={() => setSelected(item)}
              >
                {outOfStock && (
                  <View style={styles.outBadge}>
                    <Text style={styles.outBadgeText}>Out of stock</Text>
                  </View>
                )}

                <Image
                  source={{ uri: item.image_url || PLACEHOLDER }}
                  style={styles.cardImage}
                  resizeMode="cover"
                />

                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.cardPrice}>
                    Rs.{Number(item.price).toLocaleString()}
                  </Text>

                  {!outOfStock ? (
                    <Text style={styles.stockText}>
                      In stock: {item.stock ?? "—"}
                    </Text>
                  ) : (
                    <Text style={styles.stockTextOut}>Out of stock</Text>
                  )}

                  <Button
                    title="Add to Cart"
                    variant="primary"
                    onPress={() => addToCart(item)}
                    style={{ height: 36, marginTop: 6 }}
                  />
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Product Modal */}
      <Modal visible={!!selected} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Product Details</Text>
              <Pressable onPress={() => setSelected(null)}>
                <X size={18} color="#111827" />
              </Pressable>
            </View>

            <ScrollView>
              <Image
                source={{ uri: selected?.image_url || PLACEHOLDER }}
                style={styles.modalImage}
              />

              <Text style={styles.modalName}>{selected?.name}</Text>
              <Text style={styles.modalPrice}>
                Rs.{Number(selected?.price || 0).toLocaleString()}
              </Text>

              {!!selected?.description && (
                <Text style={styles.modalDesc}>{selected.description}</Text>
              )}

              <Text style={{ marginTop: 6, fontSize: 12, color: "#374151" }}>
                Stock: {selected?.stock ?? "—"}
              </Text>

              <Button
                title="Add to Cart"
                variant="primary"
                onPress={() => {
                  if (selected) addToCart(selected);
                  setSelected(null);
                }}
                style={{ height: 40, marginTop: 12 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 8,
    marginHorizontal: 12,
    padding: 12,
    borderRadius: 24,
    backgroundColor: "#fefce8",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
    textAlign: "center",
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  card: {
    width: "48%",
    backgroundColor: "#fff",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  outBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    zIndex: 2,
    backgroundColor: "#dc2626",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  outBadgeText: { fontSize: 10, fontWeight: "700", color: "#fff" },

  cardImage: { width: "100%", height: 120 },
  cardBody: { padding: 8 },
  cardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  cardPrice: {
    fontSize: 13,
    color: "#14532d",
    marginTop: 2,
    fontWeight: "700",
  },
  stockText: { fontSize: 11, color: "#6b7280", marginTop: 2 },
  stockTextOut: { fontSize: 11, color: "#b91c1c", marginTop: 2 },

  // modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 20,
    backgroundColor: "#fff",
    padding: 16,
  },
  modalHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
    alignItems: "center",
  },
  modalTitle: { fontSize: 16, fontWeight: "700", color: "#111827" },
  modalImage: { width: "100%", height: 200, borderRadius: 12 },
  modalName: { fontSize: 18, fontWeight: "800", marginTop: 8 },
  modalPrice: { fontSize: 16, fontWeight: "700", color: "#14532d", marginTop: 2 },
  modalDesc: { fontSize: 13, color: "#374151", marginTop: 6 },
});
