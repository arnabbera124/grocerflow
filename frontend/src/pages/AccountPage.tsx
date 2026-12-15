import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import SiteHeader from "../components/SiteHeader";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";
import { api, dateTime, money } from "../lib/api";
import type { Order } from "../types";

export default function AccountPage() {
  const { user } = useAuth();
  const location = useLocation();
  const justPlaced = (location.state as { justPlaced?: string } | null)?.justPlaced;
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => { api<{ orders: Order[] }>("/orders").then((result) => setOrders(result.orders)).catch((reason: Error) => setError(reason.message)).finally(() => setLoading(false)); }, []);
  const activeOrders = orders.filter((order) => !["delivered", "cancelled"].includes(order.status)).length;
  const deliveredOrders = orders.filter((order) => order.status === "delivered").length;
  return <><SiteHeader/><main className="page-container inner-page"><div className="page-title-row account-title"><div><span className="eyebrow">YOUR GROCERFLOW</span><h1>Hello, <em>{user?.name.split(" ")[0]}.</em></h1><p className="muted">Your orders and delivery updates, all in one place.</p></div><div className="account-badge">CUSTOMER ACCOUNT</div></div>{justPlaced && <div className="notice notice-success">Order {justPlaced} has been placed successfully. You can follow its progress below.</div>}<div className="customer-metric-grid"><article><small>All orders</small><strong>{orders.length}</strong><span>Your shopping history</span></article><article><small>In progress</small><strong>{activeOrders}</strong><span>Orders on their way</span></article><article><small>Delivered</small><strong>{deliveredOrders}</strong><span>Successfully completed</span></article></div>{error && <div className="notice notice-error">{error}</div>}<section className="account-section"><div className="section-subhead"><div><span className="eyebrow">ORDER HISTORY</span><h2>Your recent <em>orders.</em></h2></div><span className="muted">{orders.length} orders</span></div>{loading ? <div className="panel">Loading your orders…</div> : orders.length ? <div className="account-orders">{orders.map((order) => <article className="order-card" key={order.id}><div className="order-card-top"><div><small>{order.orderNumber} · {dateTime(order.createdAt)}</small><h3>{order.items.length} line items</h3></div><StatusPill status={order.status}/></div><div className="order-item-chips">{order.items.map((item) => <span key={item.productId}>{item.emoji} {item.name} × {item.quantity}</span>)}</div><div className="order-card-bottom"><span>Delivering to {order.address.city}, {order.address.state}</span><strong>{money(order.totalPaise)}</strong></div>{order.events?.length > 0 && <details className="order-timeline"><summary>Track order updates</summary>{order.events.map((event, index) => <p key={`${event.status}-${index}`}><b>{event.status.replaceAll("_", " ")}</b><span>{event.note}</span><small>{dateTime(event.at)}</small></p>)}</details>}</article>)}</div> : <div className="empty-state"><span>🛍️</span><h3>Your first order is waiting.</h3><p>Fill your basket with a few everyday favourites.</p><a href="/#shop" className="button button-dark">Start shopping</a></div>}</section></main></>;
}
