import { useEffect, useState, type FormEvent } from "react";
import { api, money, ApiError } from "../lib/api";
import type { Product } from "../types";

const blank = { sku: "", name: "", description: "", category: "Fruits", emoji: "🥑", unit: "1 kg", price: "", stock: "0", lowStockThreshold: "10" };
export default function OpsProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [draft, setDraft] = useState({ ...blank });
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const load = async () => { const result = await api<{ products: Product[] }>("/products/manage"); setProducts(result.products); };
  useEffect(() => { load().catch((reason: Error) => setError(reason.message)); }, []);
  const openEdit = (product: Product) => { setEditing(product.id); setDraft({ sku: product.sku, name: product.name, description: product.description, category: product.category, emoji: product.emoji, unit: product.unit, price: String(product.price), stock: String(product.stock), lowStockThreshold: String(product.lowStockThreshold) }); };
  const reset = () => { setEditing(null); setDraft({ ...blank }); setError(""); };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    const { stock: openingStock, ...sharedFields } = draft;
    const payload = editing
      ? { ...sharedFields, price: Number(draft.price), lowStockThreshold: Number(draft.lowStockThreshold) }
      : { ...sharedFields, price: Number(draft.price), stock: Number(openingStock), lowStockThreshold: Number(draft.lowStockThreshold) };
    try {
      await api(editing ? `/products/${editing}` : "/products", { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) });
      await load(); reset();
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : "Product could not be saved."); }
    finally { setBusy(false); }
  };
  const archive = async (product: Product) => {
    if (!window.confirm(`Archive ${product.name}? It will disappear from the customer shop but order history is retained.`)) return;
    try { await api(`/products/${product.id}`, { method: "DELETE" }); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not archive product."); }
  };
  const filtered = products.filter((item) => `${item.name} ${item.sku} ${item.category}`.toLowerCase().includes(search.toLowerCase()));
  return <>
    <div className="ops-page-heading"><div><span className="eyebrow">CATALOGUE MANAGEMENT</span><h1>Products, thoughtfully picked.</h1><p>Add, edit and archive products that customers see in the storefront.</p></div><button className="button button-dark" onClick={() => { reset(); document.getElementById("product-form")?.scrollIntoView({ behavior: "smooth" }); }}>＋ Add product</button></div>
    {error && <div className="notice notice-error">{error}</div>}
    <section className="ops-panel product-editor" id="product-form"><div className="panel-heading"><div><span className="eyebrow">{editing ? "UPDATE CATALOGUE ITEM" : "NEW CATALOGUE ITEM"}</span><h2>{editing ? "Edit product" : "Add a product"}</h2></div>{editing && <button className="button button-quiet" onClick={reset}>Cancel edit</button>}</div><form className="ops-form-grid" onSubmit={submit}><label>Product name<input required minLength={2} maxLength={100} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })}/></label><label>SKU / code<input required maxLength={32} value={draft.sku} onChange={(e) => setDraft({ ...draft, sku: e.target.value.toUpperCase() })}/></label><label>Category<input required value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}/></label><label>Unit / pack size<input required value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })}/></label><label>Price (₹)<input type="number" min="0.01" step="0.01" required value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })}/></label>{!editing && <label>Opening stock<input type="number" min="0" step="1" required value={draft.stock} onChange={(e) => setDraft({ ...draft, stock: e.target.value })}/></label>}<label>Low-stock threshold<input type="number" min="0" step="1" value={draft.lowStockThreshold} onChange={(e) => setDraft({ ...draft, lowStockThreshold: e.target.value })}/></label><label>Emoji<input maxLength={12} value={draft.emoji} onChange={(e) => setDraft({ ...draft, emoji: e.target.value })}/></label><label className="span-all">Description<textarea required rows={2} maxLength={1200} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })}/></label><div className="span-all form-actions"><button className="button button-dark" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Create product"}</button><span className="muted">{editing ? "Use Inventory to change live stock and keep an audit trail." : "Initial stock is recorded when the product is created."}</span></div></form></section>
    <section className="ops-panel"><div className="panel-heading"><div><span className="eyebrow">LIVE CATALOGUE</span><h2>All products <span className="count-chip">{products.length}</span></h2></div><input className="compact-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search catalogue…"/></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((product) => <tr key={product.id}><td><span className="table-product"><b>{product.emoji}</b><span><strong>{product.name}</strong><small>{product.unit}</small></span></span></td><td>{product.sku}</td><td>{product.category}</td><td>{money(product.pricePaise)}</td><td>{product.stock}</td><td><span className={`status-pill ${product.active ? "status-delivered" : "status-cancelled"}`}>{product.active ? "Active" : "Archived"}</span></td><td><div className="row-actions"><button className="button button-quiet button-tiny" onClick={() => openEdit(product)}>Edit</button>{product.active && <button className="button button-danger button-tiny" onClick={() => archive(product)}>Archive</button>}</div></td></tr>)}{filtered.length === 0 && <tr><td colSpan={7} className="empty-cell">No products found.</td></tr>}</tbody></table></div></section>
  </>;
}
