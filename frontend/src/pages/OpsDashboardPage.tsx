import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api, money } from "../lib/api";
import type { Role } from "../types";

type Summary = { products: number; orders: number; customers: number; staff: number; revenuePaise: number; lowStock: number; pending: number };
const titles: Record<Role, string> = {
  super_admin: "Owner's overview", admin: "Store overview", distributor: "Your delivery desk",
  warehouse: "Warehouse overview", support: "Support overview", customer: "Your account",
};

export default function OpsDashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<{ summary: Summary }>("/dashboard/summary").then((result) => setSummary(result.summary)).catch((reason: Error) => setError(reason.message)); }, []);
  const isManagement = user?.role === "super_admin" || user?.role === "admin";
  return <>
    <div className="ops-page-heading"><div><span className="eyebrow">AT A GLANCE</span><h1>{titles[user?.role || "support"]}</h1><p>Welcome back, {user?.name}. Here's what needs your attention today.</p></div><div className="date-chip">{new Intl.DateTimeFormat("en-IN", { dateStyle: "full" }).format(new Date())}</div></div>
    {error && <div className="notice notice-error">{error}</div>}
    <div className="metric-grid">
      {(isManagement ? [
        { label: "Active products", value: summary?.products ?? "—", detail: "In the live catalogue", symbol: "▦" },
        { label: "Orders", value: summary?.orders ?? "—", detail: `${summary?.pending ?? 0} require action`, symbol: "▣" },
        { label: "Recorded sales", value: summary ? money(summary.revenuePaise) : "—", detail: "Excludes cancelled orders", symbol: "₹" },
        { label: "Low stock", value: summary?.lowStock ?? "—", detail: "At or below reorder level", symbol: "!" },
      ] : [
        { label: "Assigned orders", value: summary?.orders ?? "—", detail: `${summary?.pending ?? 0} open tasks`, symbol: "▣" },
        { label: "Open tasks", value: summary?.pending ?? "—", detail: "Orders awaiting completion", symbol: "◷" },
        { label: "Active products", value: summary?.products ?? "—", detail: "Live store catalogue", symbol: "▦" },
      ]).map((item) => <article className="metric-card" key={item.label}><span className="metric-symbol">{item.symbol}</span><small>{item.label}</small><strong>{item.value}</strong><span>{item.detail}</span></article>)}
    </div>
    <div className="ops-dashboard-grid"><section className="ops-panel feature-panel"><span className="eyebrow">YOUR WORKSPACE</span><h2>{isManagement ? "A clearer view of the whole store." : "Your next task, clearly in view."}</h2><p>{isManagement ? "Keep the catalogue, stock, people and customer orders moving together. The operational dashboards share the same live MongoDB records." : "Your access is focused on the work assigned to your role. Customer accounts and sensitive store settings stay outside this workspace."}</p><div className="feature-links">{isManagement && <Link to="/ops/products">Manage products ↗</Link>}<Link to="/ops/orders">Open orders ↗</Link>{isManagement && <Link to="/ops/team">Manage team ↗</Link>}</div></section><section className="ops-panel attention-panel"><span className="eyebrow">TODAY'S CHECKLIST</span><h3>Small things, handled well.</h3><div className="check-item"><span>01</span><div><b>{summary?.pending ?? "—"} open order tasks</b><small>Review the order queue and move work forward.</small></div></div><div className="check-item"><span>02</span><div><b>{summary?.lowStock ?? "—"} low-stock products</b><small>Replenish items before they run out.</small></div></div><div className="check-item"><span>03</span><div><b>{summary?.staff ?? "—"} active team accounts</b><small>Access is managed by authorised administrators.</small></div></div></section></div>
    <div className="role-note"><b>Access level: {user?.role.replaceAll("_", " ")}</b><span>Every API action is checked on the server. Hiding a menu item is not the security boundary.</span></div>
  </>;
}
