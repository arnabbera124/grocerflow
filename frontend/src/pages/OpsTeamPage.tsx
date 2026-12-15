import { useEffect, useState, type FormEvent } from "react";
import { api, dateTime } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { Role, User } from "../types";

export default function OpsTeamPage() {
  const { user } = useAuth();
  const [members, setMembers] = useState<User[]>([]);
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "distributor" as Role, temporaryPassword: "" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const isRoot = user?.role === "super_admin";
  const roleOptions: Role[] = isRoot ? ["admin", "distributor", "warehouse", "support"] : ["distributor", "warehouse", "support"];
  const load = async () => { const result = await api<{ users: User[] }>("/team"); setMembers(result.users); };
  useEffect(() => { load().catch((reason: Error) => setError(reason.message)); }, []);
  const create = async (event: FormEvent) => {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      await api("/team", { method: "POST", body: JSON.stringify(form) });
      setMessage(`${form.name} has been added as ${form.role.replaceAll("_", " ")}. Share the temporary password privately. They must change it on first sign-in.`);
      setForm({ name: "", email: "", phone: "", role: roleOptions[0], temporaryPassword: "" });
      await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Staff account could not be created."); }
    finally { setBusy(false); }
  };
  const changeActive = async (member: User) => {
    try { await api(`/team/${member.id}/active`, { method: "PATCH", body: JSON.stringify({ active: !member.active }) }); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Staff access could not be updated."); }
  };
  return <>
    <div className="ops-page-heading"><div><span className="eyebrow">PEOPLE & PERMISSIONS</span><h1>Build your team.</h1><p>{isRoot ? "As a primary super admin, you can add admins and all operational staff." : "Create distributor, warehouse and support accounts for day-to-day operations."}</p></div><span className="date-chip">{members.length} staff accounts</span></div>
    <div className="notice notice-info"><b>Role boundary:</b> {isRoot ? "Only the two bootstrap primary super-admin accounts are root owners. You can create additional admins, but you cannot create another primary super admin from this screen." : "Admins can create distributor, warehouse and support users. Admin access and primary super-admin accounts remain protected."}</div>
    <section className="ops-panel"><div className="panel-heading"><div><span className="eyebrow">NEW TEAM MEMBER</span><h2>Create a staff account</h2></div></div><form className="ops-form-grid" onSubmit={create}><label>Full name<input required minLength={2} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}/></label><label>Work email<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}/></label><label>Phone <small>Optional</small><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}/></label><label>Role<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>{roleOptions.map((role) => <option key={role} value={role}>{role.replaceAll("_", " ")}</option>)}</select></label><label className="span-all">Temporary password<input required type="password" minLength={12} maxLength={72} value={form.temporaryPassword} onChange={(e) => setForm({ ...form, temporaryPassword: e.target.value })} autoComplete="new-password"/><small>At least 12 characters. The new staff member must change it at first login.</small></label><div className="span-all form-actions"><button className="button button-dark" disabled={busy}>{busy ? "Creating account…" : "Create staff account →"}</button></div></form>{error && <div className="notice notice-error top-gap">{error}</div>}{message && <div className="notice notice-success top-gap">{message}</div>}</section>
    <section className="ops-panel"><div className="panel-heading"><div><span className="eyebrow">ACCESS DIRECTORY</span><h2>Team accounts</h2></div></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Team member</th><th>Role</th><th>Created</th><th>Last login</th><th>Access</th><th>Action</th></tr></thead><tbody>{members.map((member) => <tr key={member.id}><td><strong>{member.name}</strong><small className="block-muted">{member.email}</small></td><td><span className="role-chip">{member.role.replaceAll("_", " ")}</span></td><td>{member.createdAt ? dateTime(member.createdAt) : "—"}</td><td>{member.lastLoginAt ? dateTime(member.lastLoginAt) : "Not signed in"}</td><td><span className={`status-pill ${member.active ? "status-delivered" : "status-cancelled"}`}>{member.active ? "Active" : "Disabled"}</span>{member.mustChangePassword && <small className="block-muted">Password update required</small>}</td><td>{member.isPrimarySuperAdmin ? <span className="muted">Protected owner</span> : <button className={`button button-tiny ${member.active ? "button-danger" : "button-quiet"}`} onClick={() => changeActive(member)}>{member.active ? "Disable" : "Reactivate"}</button>}</td></tr>)}{members.length === 0 && <tr><td className="empty-cell" colSpan={6}>No staff accounts yet.</td></tr>}</tbody></table></div></section>
  </>;
}
