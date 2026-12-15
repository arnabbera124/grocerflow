import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function SiteHeader() {
  const { user, signOut } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const isStaff = user && user.role !== "customer";
  const logout = () => { signOut(); navigate("/"); };
  return <header className="site-header">
    <div className="header-inner">
      <Link to="/" className="brand"><span className="brand-mark">g</span><span>grocer<span className="brand-accent">flow</span><small>EVERYDAY, THOUGHTFULLY.</small></span></Link>
      <nav className="main-nav">
        <NavLink to="/" end>Shop</NavLink>
        {user?.role === "customer" && <NavLink to="/account">My account</NavLink>}
        {isStaff && <Link className="staff-link" to="/ops">Operations workspace ↗</Link>}
      </nav>
      <div className="header-actions">
        <Link className="cart-link" to="/cart">Cart <span>{count}</span></Link>
        {user ? <><span className="header-user">Hi, {user.name.split(" ")[0]}</span><button className="text-button" onClick={logout}>Sign out</button></> : <Link className="button button-small button-dark" to="/login">Sign in</Link>}
      </div>
    </div>
  </header>;
}
