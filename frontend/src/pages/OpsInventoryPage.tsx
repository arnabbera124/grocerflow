import { useEffect, useState } from "react";
import { api, money } from "../lib/api";
import type { InventoryMovement, Product } from "../types";
import { useAuth } from "../context/AuthContext";

export default function OpsInventoryPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const canEdit = user?.role === "super_admin" || user?.role === "admin" || user?.role === "warehouse";
  const load = async () => { const result = await api<{ products: Product[]; movements: InventoryMovement[] }>("/inventory"); setProducts(result.products); setMovements(result.movements); };
  useEffect(() => { load().catch((reason: Error) => setError(reason.message)); }, []);
  const save = async (product: Product) => {
    setError(""); setSaved(""); setBusy(product.id);
    try {
      await api(`/inventory/${product.id}`, { method: "PATCH", body: JSON.stringify({ stock: Number(quantities[product.id] ?? product.stock), reason: reasons[product.id] || "Manual stock correction" }) });
      await load(); setSaved(`${product.name} stock updated and movement recorded.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Stock could not be updated."); }
    finally { setBusy(null); }
  };
  return <>
    <div className="ops-page-heading"><div><span className="eyebrow">STOCK & REPLENISHMENT</span><h1>Inventory, in good shape.</h1><p>Monitor stock, correct quantities and keep a traceable movement history.</p></div><div className="date-chip">{products.filter((p) => p.active && p.stock <= p.lowStockThreshold).length} items need attention</div></div>
    {error && <div className="notice notice-error">{error}</div>}{saved && <div className="notice notice-success">{saved}</div>}
    <section className="ops-panel"><div className="panel-heading"><div><span className="eyebrow">CURRENT STOCK</span><h2>Stock overview</h2></div><span className="count-chip">{products.length} products</span></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Product</th><th>Unit price</th><th>Available</th><th>Stock health</th>{canEdit && <th>Adjust quantity</th>}</tr></thead><tbody>{products.map((product) => <tr key={product.id}><td><span className="table-product"><b>{product.emoji}</b><span><strong>{product.name}</strong><small>{product.sku}</small></span></span></td><td>{money(product.pricePaise)}</td><td><strong>{product.stock}</strong> <small>{product.unit}</small></td><td><span className={`status-pill ${product.stock <= product.lowStockThreshold ? "status-cancelled" : "status-delivered"}`}>{product.stock <= product.lowStockThreshold ? "Reorder" : "Healthy"}</span></td>{canEdit && <td><div className="stock-edit"><input aria-label={`New stock for ${product.name}`} type="number" min="0" step="1" value={quantities[product.id] ?? String(product.stock)} onChange={(e) => setQuantities({ ...quantities, [product.id]: e.target.value })}/><input aria-label={`Reason for ${product.name}`} value={reasons[product.id] ?? ""} onChange={(e) => setReasons({ ...reasons, [product.id]: e.target.value })} placeholder="Reason (optional)"/><button className="button button-quiet button-tiny" disabled={busy === product.id} onClick={() => save(product)}>{busy === product.id ? "Saving" : "Save"}</button></div></td>}</tr>)}</tbody></table></div></section>
    <section className="ops-panel"><div className="panel-heading"><div><span className="eyebrow">AUDIT TRAIL</span><h2>Recent stock movements</h2></div></div>{movements.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Product</th><th>Change</th><th>Before</th><th>After</th><th>Reason</th><th>Updated by</th></tr></thead><tbody>{movements.map((movement) => <tr key={movement.id}><td><strong>{movement.productName}</strong><small className="block-muted">{movement.sku}</small></td><td className={movement.change < 0 ? "danger-text" : "success-text"}>{movement.change > 0 ? "+" : ""}{movement.change}</td><td>{movement.before}</td><td>{movement.after}</td><td>{movement.reason}</td><td>{movement.actor}</td></tr>)}</tbody></table></div> : <div className="empty-cell">No stock movements recorded yet.</div>}</section>
  </>;
}
