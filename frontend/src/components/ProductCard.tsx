import { useCart } from "../context/CartContext";
import type { Product } from "../types";
import { money } from "../lib/api";

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const unavailable = product.stock <= 0;
  return <article className="product-card">
    <div className={`product-art art-${product.category.toLowerCase().replace(/[^a-z]/g, "")}`}>
      <span className="product-category">{product.category}</span>
      <span className="product-emoji">{product.emoji}</span>
      {product.stock <= product.lowStockThreshold && product.stock > 0 && <span className="low-stock-pill">Low stock</span>}
    </div>
    <div className="product-info">
      <div className="product-heading"><h3>{product.name}</h3><span className="product-unit">{product.unit}</span></div>
      <p>{product.description}</p>
      <div className="product-buy-row"><strong>{money(product.pricePaise)}</strong><button className="add-button" disabled={unavailable} onClick={() => add(product)}>{unavailable ? "Sold out" : "+ Add"}</button></div>
    </div>
  </article>;
}
