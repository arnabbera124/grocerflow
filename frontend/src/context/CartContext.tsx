import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { Product } from "../types";

export interface CartLine { product: Product; quantity: number }
type CartContextValue = {
  lines: CartLine[];
  count: number;
  subtotalPaise: number;
  add: (product: Product) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};
const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "grocerflow_cart_v3";
function readCart(): CartLine[] {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(readCart);
  const persist = useCallback((next: CartLine[]) => {
    setLines(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);
  const add = useCallback((product: Product) => {
    setLines((current) => {
      const found = current.find((line) => line.product.id === product.id);
      const next = found
        ? current.map((line) => line.product.id === product.id ? { ...line, product, quantity: Math.min(product.stock, line.quantity + 1) } : line)
        : [...current, { product, quantity: 1 }];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);
  const setQuantity = useCallback((productId: string, quantity: number) => {
    setLines((current) => {
      const next = quantity <= 0 ? current.filter((line) => line.product.id !== productId) : current.map((line) => line.product.id === productId ? { ...line, quantity: Math.min(line.product.stock, quantity) } : line);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);
  const remove = useCallback((productId: string) => setQuantity(productId, 0), [setQuantity]);
  const clear = useCallback(() => persist([]), [persist]);
  const value = useMemo(() => ({
    lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotalPaise: lines.reduce((sum, line) => sum + line.product.pricePaise * line.quantity, 0),
    add, setQuantity, remove, clear,
  }), [lines, add, setQuantity, remove, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}
