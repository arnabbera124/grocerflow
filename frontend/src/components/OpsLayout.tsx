import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { Role } from "../types";

const roleLabel: Record<Role, string> = {
  super_admin: "Primary super admin", admin: "Store administrator", distributor: "Distributor",
  warehouse: "Warehouse team", support: "Customer support", customer: "Customer",
};

export default function OpsLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const isManagement = user?.role === "super_admin" || user?.role === "admin";
  const logout = () => { signOut(); navigate("/"); };
  return <div className="ops-shell">
    <aside className="ops-sidebar">
      <NavLink to="/ops" end className="ops-brand"><span className="ops-brand-mark">g</span><span>grocer<span>flow</span><small>OPERATIONS</small></span></NavLink>
      <div className="ops-user-card"><span className="avatar">{user?.name.slice(0, 1).toUpperCase()}</span><div><b>{user?.name}</b><small>{roleLabel[user?.role || "support"]}</small></div></div>
      <span className="nav-caption">WORKSPACE</span>
      <nav className="ops-nav">
        <NavLink to="/ops" end>◫ <span>Overview</span></NavLink>
        {isManagement && <NavLink to="/ops/products">▦ <span>Product catalogue</span></NavLink>}
        {(isManagement || user?.role === "warehouse") && <NavLink to="/ops/inventory">▤ <span>Inventory</span></NavLink>}
        <NavLink to="/ops/orders">▣ <span>{user?.role === "distributor" ? "My deliveries" : "Orders"}</span></NavLink>
        {isManagement && <NavLink to="/ops/team">♙ <span>Team & access</span></NavLink>}
      </nav>
      <div className="sidebar-bottom"><div className="secure-label">● <span>SECURE WORKSPACE</span></div><button onClick={logout} className="sidebar-logout">↗ Sign out</button><NavLink to="/" className="back-to-store">← Back to storefront</NavLink></div>
    </aside>
    <main className="ops-main"><header className="ops-topbar"><div><span className="eyebrow">GROCERFLOW / OPERATIONS</span><p>Good work starts with a clear view.</p></div><div className="ops-top-user"><span className="avatar avatar-small">{user?.name.slice(0, 1).toUpperCase()}</span><span>{user?.name}</span></div></header><div className="ops-content"><Outlet/></div></main>
  </div>;
}
