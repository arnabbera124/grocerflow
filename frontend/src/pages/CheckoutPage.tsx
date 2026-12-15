import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import SiteHeader from "../components/SiteHeader";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { api, money, ApiError } from "../lib/api";
import type { Address, Order } from "../types";

export default function CheckoutPage() {
  const { user } = useAuth();
  const { lines, subtotalPaise, clear } = useCart();
  const navigate = useNavigate();
  const [address, setAddress] = useState<Address>({ fullName: user?.name || "", phone: user?.phone || "", line1: "", line2: "", city: "", state: "", postalCode: "", notes: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const delivery = subtotalPaise >= 49900 ? 0 : 4900;
  const update = (field: keyof Address, value: string) => setAddress((current) => ({ ...current, [field]: value }));
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const result = await api<{ order: Order }>("/orders", { method: "POST", body: JSON.stringify({ items: lines.map((line) => ({ productId: line.product.id, quantity: line.quantity })), address }) });
      clear(); navigate("/account", { replace: true, state: { justPlaced: result.order.orderNumber } });
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : "Your order could not be placed."); }
    finally { setBusy(false); }
  };
  return <><SiteHeader/><main className="page-container inner-page"><div className="breadcrumb"><Link to="/cart">Your basket</Link><span>/</span> Checkout</div><div className="page-title-row"><div><span className="eyebrow">ALMOST AT YOUR DOOR</span><h1>Delivery <em>details.</em></h1></div></div>{lines.length ? <div className="checkout-layout"><form className="panel form-stack checkout-form" onSubmit={submit}><h2>Where should we bring it?</h2><div className="form-grid"><label>Recipient name<input required value={address.fullName} onChange={(e) => update("fullName", e.target.value)}/></label><label>Phone number<input required value={address.phone} onChange={(e) => update("phone", e.target.value)} maxLength={24}/></label><label className="span-two">Address line 1<input required value={address.line1} onChange={(e) => update("line1", e.target.value)} placeholder="House / flat, street and area"/></label><label className="span-two">Address line 2 <small>Optional</small><input value={address.line2} onChange={(e) => update("line2", e.target.value)} placeholder="Landmark or apartment"/></label><label>City<input required value={address.city} onChange={(e) => update("city", e.target.value)}/></label><label>State<input required value={address.state} onChange={(e) => update("state", e.target.value)}/></label><label>Postal code<input required value={address.postalCode} onChange={(e) => update("postalCode", e.target.value)} maxLength={12}/></label><label className="span-two">Delivery notes <small>Optional</small><textarea value={address.notes} onChange={(e) => update("notes", e.target.value)} rows={2} placeholder="Anything the delivery team should know?"/></label></div>{error && <div className="notice notice-error">{error}</div>}<button className="button button-dark button-wide" disabled={busy}>{busy ? "Placing your order…" : "Place order · " + money(subtotalPaise + delivery)}</button><p className="micro-note">Demo checkout only. No payment is collected by this project.</p></form><aside className="summary-card"><span className="eyebrow">YOUR ORDER</span><h2>In your <em>basket.</em></h2>{lines.map(({ product, quantity }) => <div className="summary-row" key={product.id}><span>{product.emoji} {product.name} × {quantity}</span><strong>{money(product.pricePaise * quantity)}</strong></div>)}<div className="summary-row"><span>Delivery</span><strong>{delivery ? money(delivery) : "Free"}</strong></div><div className="summary-total"><span>Total</span><strong>{money(subtotalPaise + delivery)}</strong></div></aside></div> : <div className="empty-state"><span>🧺</span><h2>Your basket is empty.</h2><Link to="/" className="button button-dark">Back to shop</Link></div>}</main></>;
}
