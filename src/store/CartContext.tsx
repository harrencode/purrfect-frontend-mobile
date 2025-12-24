import React, { createContext, useContext, useMemo, useState } from "react";
import type { Product } from "./ItemList";

export type CartItem = Product & { quantity: number };

type CartContextType = {
  cart: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (id: Product["id"]) => void;
  setQuantity: (id: Product["id"], qty: number) => void;
  clearCart: () => void;
  total: number;
};

const CartContext = createContext<CartContextType | null>(null);

export const CartProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>([]);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      const max = product.stock ?? Infinity;

      if (max === 0) return prev;

      if (existing) {
        if (existing.quantity >= max) return prev;
        return prev.map((i) =>
          i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }

      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (id: Product["id"]) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const setQuantity = (id: Product["id"], qty: number) => {
    setCart((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const max = i.stock ?? Infinity;
        const next = Math.min(Math.max(qty, 1), max);
        return { ...i, quantity: next };
      })
    );
  };

  const clearCart = () => setCart([]);

  const total = useMemo(
    () => cart.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [cart]
  );

  return (
    <CartContext.Provider
      value={{ cart, addToCart, removeFromCart, setQuantity, clearCart, total }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
};
