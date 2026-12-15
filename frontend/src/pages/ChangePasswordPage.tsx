import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";

export default function ChangePasswordPage() {
  const { user, changePassword } = useAuth();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError("");
    if (next !== confirm) { setError("The new passwords do not match."); return; }
    if (next.length < 12) { setError("Choose a new password with at least 12 characters."); return; }
    setBusy(true);
    try { const updated = await changePassword(current, next); navigate(updated.role === "customer" ? "/account" : "/ops", { replace: true }); }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : "Password could not be changed."); }
    finally { setBusy(false); }
  };
  return <main className="auth-layout"><section className="auth-form-wrap change-password-panel"><span className="eyebrow">ACCOUNT SECURITY</span><h2>Set a new password</h2><p className="muted">Welcome, {user?.name}. Your staff account needs a new password before you continue.</p><form className="form-stack" onSubmit={submit}><label>Temporary password<input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password"/></label><label>New password<input type="password" value={next} onChange={(e) => setNext(e.target.value)} minLength={12} maxLength={72} required autoComplete="new-password"/></label><label>Confirm new password<input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={12} maxLength={72} required autoComplete="new-password"/></label>{error && <div className="notice notice-error">{error}</div>}<button className="button button-dark button-wide" disabled={busy}>{busy ? "Updating…" : "Update password →"}</button></form><p className="auth-security">Use a unique password. Never share it with another team member.</p></section></main>;
}
