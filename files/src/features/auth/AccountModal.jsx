import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, Cloud, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, UserRound, X } from "lucide-react";
import { enabled, login, logout, register, whoAmI } from "../sync/syncEngine.js";
import "./account-modal.css";

export default function AccountModal({ open, onClose, onOpenSync, initialMode = "login" }) {
  const headingId = useId();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [account, setAccount] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const previousFocus = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    previousFocus.current = document.activeElement;
    setError("");
    setMessage("");
    setPassword("");
    setMode(initialMode);
    let active = true;
    if (enabled()) {
      whoAmI().then(user => { if (active) setAccount(user); }).catch(() => { if (active) setAccount(null); });
    } else {
      setAccount(null);
    }
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => closeRef.current?.focus());
    function keyboard(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key !== "Tab") return;
      const nodes = dialogRef.current?.querySelectorAll('button:not([disabled]),input:not([disabled]),a[href]');
      if (!nodes?.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    window.addEventListener("keydown", keyboard);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      document.body.style.overflow = oldOverflow;
      window.removeEventListener("keydown", keyboard);
      previousFocus.current?.focus?.();
    };
  }, [open, onClose]);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "register") {
        await register(email.trim(), password);
        setPassword("");
        setMode("login");
        setMessage("Akun berhasil dibuat. Silakan masuk menggunakan akun tersebut.");
      } else {
        const user = await login(email.trim(), password);
        setAccount(user);
        setPassword("");
        setMessage("Login berhasil. Sinkronisasi akun sudah diaktifkan.");
      }
    } catch (err) {
      setError(err.message || "Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await logout();
      setAccount(null);
      setMode("login");
      setPassword("");
      setMessage("Akun terputus. Data lokal CCFS tetap tersimpan.");
    } catch (err) {
      setError(err.message || "Logout gagal.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;
  return (
    <div className="ccfs-auth-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={dialogRef} className="ccfs-auth-dialog" role="dialog" aria-modal="true" aria-labelledby={headingId}>
        <button ref={closeRef} className="ccfs-auth-close" aria-label="Close account dialog" type="button" onClick={onClose}><X size={19}/></button>
        <div className="ccfs-auth-brand"><span className="ccfs-auth-symbol"><Cloud size={23}/></span><span>CCFS <small>PERSONAL COMMAND CENTER</small></span></div>
        {account ? (
          <div className="ccfs-auth-body">
            <div className="ccfs-auth-avatar"><UserRound size={28}/></div>
            <span className="ccfs-auth-kicker">ACCOUNT CONNECTED</span>
            <h2 id={headingId}>Welcome back</h2>
            <p className="ccfs-auth-email">{account.email}</p>
            <div className="ccfs-auth-connected"><CheckCircle2 size={17}/> Account sync enabled <span>· Data lokal tetap tersedia</span></div>
            <button className="ccfs-auth-primary" type="button" onClick={onOpenSync}>Open Sync Center <ArrowRight size={17}/></button>
            <button className="ccfs-auth-link ccfs-auth-signout" disabled={busy} onClick={signOut} type="button">{busy ? "Memproses…" : "Sign out"}</button>
          </div>
        ) : (
          <div className="ccfs-auth-body">
            <span className="ccfs-auth-kicker">SECURE ACCOUNT ACCESS</span>
            <h2 id={headingId}>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
            <p className="ccfs-auth-subtitle">{mode === "login" ? "Sign in to synchronize your CCFS workspace." : "Create an account for optional backup and synchronization."}</p>
            <form onSubmit={submit} className="ccfs-auth-form">
              <label htmlFor="ccfs-auth-email">Email address</label>
              <div className="ccfs-auth-field"><Mail size={18}/><input id="ccfs-auth-email" type="email" value={email} autoComplete="email" maxLength={254} required placeholder="you@example.com" onChange={event=>setEmail(event.target.value)}/></div>
              <label htmlFor="ccfs-auth-password">Password {mode === "register" ? "(6+ characters)" : ""}</label>
              <div className="ccfs-auth-field"><LockKeyhole size={18}/><input id="ccfs-auth-password" type={visible ? "text" : "password"} value={password} minLength={mode === "register" ? 6 : undefined} maxLength={200} required autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="Enter your password" onChange={event=>setPassword(event.target.value)}/><button type="button" className="ccfs-auth-eye" aria-label={visible ? "Hide password" : "Show password"} onClick={()=>setVisible(v=>!v)}>{visible ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
              <button disabled={busy} className="ccfs-auth-primary" type="submit">{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}<ArrowRight size={17}/></button>
            </form>
            <div className="ccfs-auth-switch">{mode === "login" ? "Don't have an account?" : "Already have an account?"} <button className="ccfs-auth-link" type="button" onClick={()=>{setMode(m=>m==="login"?"register":"login");setError("");setMessage("");setPassword("");}}>{mode === "login" ? "Register" : "Sign in"}</button></div>
          </div>
        )}
        {message && <p className="ccfs-auth-notice" role="status">{message}</p>}
        {error && <p className="ccfs-auth-error" role="alert">{error}</p>}
        <div className="ccfs-auth-footer"><ShieldCheck size={15}/><span>Local-first · Your workspace remains available offline</span></div>
      </section>
    </div>
  );
}
