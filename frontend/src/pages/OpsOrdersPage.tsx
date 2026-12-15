import { useEffect, useState } from "react";
import { api, dateTime, money } from "../lib/api";
import type { Order, OrderStatus, Role, User } from "../types";
import { useAuth } from "../context/AuthContext";
import StatusPill from "../components/StatusPill";

const allStatuses: OrderStatus[] = ["placed", "confirmed", "packing", "ready_for_dispatch", "out_for_delivery", "delivered", "cancelled"];
function allowedNext(role: Role, order: Order): OrderStatus[] {
  if (role === "super_admin" || role === "admin") {
    const map: Record<OrderStatus, OrderStatus[]> = { placed: ["confirmed", "cancelled"], confirmed: ["packing", "cancelled"], packing: ["ready_for_dispatch", "cancelled"], ready_for_dispatch: ["out_for_delivery", "cancelled"], out_for_delivery: ["delivered"], delivered: [], cancelled: [] };
    return map[order.status];
  }
  if (role === "warehouse") return order.status === "confirmed" ? ["packing"] : order.status === "packing" ? ["ready_for_dispatch"] : [];
  if (role === "distributor") return order.status === "ready_for_dispatch" ? ["out_for_delivery"] : order.status === "out_for_delivery" ? ["delivered"] : [];
  return [];
}
export default function OpsOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [distributors, setDistributors] = useState<User[]>([]);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const canAssign = user?.role === "super_admin" || user?.role === "admin";
  const readOnly = user?.role === "support";
  const load = async () => {
    const result = await api<{ orders: Order[] }>("/orders");
    setOrders(result.orders);
    if (canAssign) {
      const team = await api<{ users: User[] }>("/team");
      setDistributors(team.users.filter((member) => member.role === "distributor" && member.active));
    }
  };
  useEffect(() => { load().catch((reason: Error) => setError(reason.message)); }, []);
  const updateStatus = async (order: Order, status: OrderStatus) => {
    setError("");
    try { await api(`/orders/${order.id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Status update failed."); }
  };
  const assign = async (order: Order, distributorId: string) => {
    if (!distributorId) return;
    setError("");
    try { await api(`/orders/${order.id}/assign`, { method: "PATCH", body: JSON.stringify({ distributorId }) }); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Assignment failed."); }
  };
  const visible = orders.filter((order) => filter === "all" || order.status === filter);
  return <>
    <div className="ops-page-heading"><div><span className="eyebrow">FULFILMENT & DELIVERY</span><h1>{user?.role === "distributor" ? "Your delivery route." : "Orders, moving forward."}</h1><p>{user?.role === "distributor" ? "Only orders assigned to your distributor account appear here." : "Keep every order visible, assigned and moving through the right steps."}</p></div><select className="filter-select" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All statuses</option>{allStatuses.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></div>
    {error && <div className="notice notice-error">{error}</div>}
    <div className="order-stack">{visible.length ? visible.map((order) => {
      const customer = typeof order.customer === "object" ? order.customer : null;
      const assigned = typeof order.assignedDistributor === "object" ? order.assignedDistributor : null;
      const next = allowedNext(user?.role || "support", order);
      return <article className="ops-order-card" key={order.id}><div className="ops-order-header"><div><span className="eyebrow">{order.orderNumber}</span><h3>{customer?.name || "Customer"}</h3><small>{customer?.email || ""} · {dateTime(order.createdAt)}</small></div><div className="order-value"><strong>{money(order.totalPaise)}</strong><StatusPill status={order.status}/></div></div><div className="ops-order-body"><div className="ops-order-items">{order.items.map((item) => <span key={item.productId}>{item.emoji} {item.name} × {item.quantity}</span>)}</div><div className="delivery-address"><b>Delivery address</b><span>{order.address.fullName} · {order.address.phone}</span><span>{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ""}, {order.address.city}, {order.address.state} — {order.address.postalCode}</span>{order.address.notes && <small>Note: {order.address.notes}</small>}</div></div><div className="ops-order-footer"><div className="order-assignment">{canAssign ? <label>Assigned distributor<select value={assigned?.id || (typeof order.assignedDistributor === "string" ? order.assignedDistributor : "")} onChange={(e) => assign(order, e.target.value)}><option value="">Not assigned</option>{distributors.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label> : assigned ? <span>Distributor: <b>{assigned.name}</b></span> : <span>Awaiting distributor assignment</span>}</div>{!readOnly && next.length > 0 && <label>Move to<select value="" onChange={(e) => { if (e.target.value) updateStatus(order, e.target.value as OrderStatus); }}><option value="">Choose next step…</option>{next.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></label>}</div></article>;
    }) : <div className="empty-state"><span>▣</span><h3>No orders in this view.</h3><p>New orders will appear here as customers place them.</p></div>}</div>
  </>;
}
