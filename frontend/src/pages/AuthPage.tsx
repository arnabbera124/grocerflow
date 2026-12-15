import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const user = isRegister ? await signUp({ name, email, phone, password }) : await signIn(email, password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(user.mustChangePassword ? "/change-password" : from || (user.role === "customer" ? "/account" : "/ops"), { replace: true });
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : "Something went wrong. Please try again."); }
    finally { setBusy(false); }
  };
  return <main className="auth-layout"><Link to="/" className="brand auth-brand"><span className="brand-mark">g</span><span>grocer<span className="brand-accent">flow</span><small>EVERYDAY, THOUGHTFULLY.</small></span></Link><section className="auth-panel"><div className="auth-aside"><span className="eyebrow">{isRegister ? "A GOOD PLACE TO BEGIN" : "WELCOME BACK"}</span><h1>{isRegister ? <>Make your<br/><em>everyday easier.</em></> : <>Good to see<br/><em>you again.</em></>}</h1><p>{isRegister ? "Create a customer account to shop, place orders and follow every delivery." : "Sign in to continue shopping or open your operations workspace."}</p><div className="auth-aside-stamp">GF <span>THOUGHTFUL<br/>BY DESIGN</span></div></div><div className="auth-form-wrap"><span className="eyebrow">{isRegister ? "CREATE ACCOUNT" : "YOUR GROCERFLOW ACCOUNT"}</span><h2>{isRegister ? "Join GrocerFlow" : "Sign in"}</h2><p className="muted">{isRegister ? "A few details and you're all set." : "Use your customer or staff account details."}</p><form className="form-stack" onSubmit={submit}>{isRegister && <label>Full name<input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} required placeholder="Your full name"/></label>}<label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" placeholder="you@example.com"/></label>{isRegister && <label>Phone number <small>Optional</small><input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={24} placeholder="Your phone number"/></label>}<label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={isRegister ? 8 : 1} maxLength={72} required autoComplete={isRegister ? "new-password" : "current-password"} placeholder={isRegister ? "At least 8 characters" : "Your password"}/></label>{error && <div className="notice notice-error">{error}</div>}<button className="button button-dark button-wide" disabled={busy}>{busy ? "Please wait…" : isRegister ? "Create customer account →" : "Sign in →"}</button></form><p className="auth-switch">{isRegister ? "Already shopping with us?" : "New to GrocerFlow?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create a customer account"}</Link></p><p className="auth-security">Staff accounts are created by a primary super admin or authorised admin. Public registration always creates a customer account.</p></div></section></main>;
}
