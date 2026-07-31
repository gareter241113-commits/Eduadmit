import React, { useState, useEffect, useCallback } from "react";
import {
    Home, CreditCard, Layers, Megaphone, MessageSquare, User, LogOut,
    Plus, Check, X, Trash2, Edit2, Video, FileText, ChevronRight, Users as UsersIcon,
    Calendar, Bell, Send, ArrowLeft, ShieldCheck, GraduationCap, Clock, IndianRupee,
    CheckCircle2, AlertCircle, Loader2, Eye, EyeOff
} from "lucide-react";

/* ============================================================
   EDUADMIT — Admission / Fees / Batches / Announcements / Query
   Dark, mobile-first (Android-ready) portal for Parents & Admin
   ============================================================ */

const USERS_KEY = "eduadmit-users";
const DATA_KEY = "eduadmit-data";
const PAYMENTS_KEY = "eduadmit-payments";
const QUERIES_KEY = "eduadmit-queries";
const SESSION_KEY = "eduadmit-session";

const uid = (p = "id") => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const todayISO = () => new Date().toISOString().slice(0, 10);
const fmtDate = (d) => {
    if (!d) return "—";
    try {
        return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    } catch { return d; }
};
const fmtMoney = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

async function safeGet(key, shared, fallback) {
    try {
        const r = await window.storage.get(key, shared);
        if (!r || r.value === undefined || r.value === null) return fallback;
        return JSON.parse(r.value);
    } catch {
        return fallback;
    }
}
async function safeSet(key, shared, value) {
    try {
        await window.storage.set(key, JSON.stringify(value), shared);
        return true;
    } catch {
        return false;
    }
}

/* ---------------- Root App ---------------- */
export default function App() {
    const [booted, setBooted] = useState(false);
    const [users, setUsers] = useState({ admins: [], parents: [] });
    const [data, setData] = useState({ feeStructures: [], batches: [], announcements: [] });
    const [payments, setPayments] = useState({});
    const [queries, setQueries] = useState([]);
    const [session, setSession] = useState(null); // {id, role}
    const [tab, setTab] = useState("home");
    const [toast, setToast] = useState(null);

    const showToast = useCallback((msg, kind = "ok") => {
        setToast({ msg, kind, id: Date.now() });
        setTimeout(() => setToast((t) => (t && t.msg === msg ? null : t)), 2600);
    }, []);

    useEffect(() => {
        (async () => {
            let u = await safeGet(USERS_KEY, true, null);
            if (!u) {
                u = {
                    admins: [{ id: uid("adm"), username: "admin", password: "admin123", name: "Principal Office" }],
                    parents: [
                        {
                            id: uid("par"), username: "parent", password: "parent123", name: "Rohit Sharma",
                            studentName: "Aarav Sharma", className: "Grade 8", batchId: null, phone: "9876543210"
                        }
                    ]
                };
                await safeSet(USERS_KEY, true, u);
            }
            let d = await safeGet(DATA_KEY, true, null);
            if (!d) {
                const batch1 = uid("bat"); const batch2 = uid("bat");
                d = {
                    batches: [
                        { id: batch1, name: "Grade 8 — Morning", className: "Grade 8", timing: "8:00 AM – 11:00 AM", teacher: "Mrs. Iyer", days: "Mon–Sat" },
                        { id: batch2, name: "Grade 8 — Science Lab", className: "Grade 8", timing: "2:00 PM – 3:30 PM", teacher: "Mr. Deshmukh", days: "Tue, Thu" }
                    ],
                    feeStructures: [
                        { id: uid("fee"), className: "Grade 8", title: "Tuition Fee — Term 1", amount: 18500, dueDate: "2026-08-15" },
                        { id: uid("fee"), className: "Grade 8", title: "Admission Fee", amount: 5000, dueDate: "2026-08-05" },
                        { id: uid("fee"), className: "Grade 8", title: "Lab & Activity Fee", amount: 2200, dueDate: "2026-09-01" }
                    ],
                    announcements: [
                        { id: uid("ann"), title: "Admissions open for Grade 8", body: "New batch admissions are now open. Contact the office for seat availability.", date: todayISO(), audience: "All" }
                    ]
                };
                u.parents[0].batchId = batch1;
                await safeSet(USERS_KEY, true, u);
                await safeSet(DATA_KEY, true, d);
            }
            const p = await safeGet(PAYMENTS_KEY, true, {});
            const q = await safeGet(QUERIES_KEY, true, []);
            const sess = await safeGet(SESSION_KEY, false, null);

            setUsers(u); setData(d); setPayments(p); setQueries(q); setSession(sess);
            setBooted(true);
        })();
    }, []);

    const persistUsers = async (next) => { setUsers(next); await safeSet(USERS_KEY, true, next); };
    const persistData = async (next) => { setData(next); await safeSet(DATA_KEY, true, next); };
    const persistPayments = async (next) => { setPayments(next); await safeSet(PAYMENTS_KEY, true, next); };
    const persistQueries = async (next) => { setQueries(next); await safeSet(QUERIES_KEY, true, next); };

    const login = async (role, username, password) => {
        const pool = role === "admin" ? users.admins : users.parents;
        const found = pool.find((x) => x.username.toLowerCase() === username.trim().toLowerCase() && x.password === password);
        if (!found) return { ok: false, msg: "Incorrect username or password." };
        const sess = { id: found.id, role };
        setSession(sess);
        await safeSet(SESSION_KEY, false, sess);
        setTab("home");
        return { ok: true };
    };

    const signup = async (form) => {
        if (users.parents.some((p) => p.username.toLowerCase() === form.username.toLowerCase())) {
            return { ok: false, msg: "That username is already taken." };
        }
        const newParent = { id: uid("par"), ...form };
        const next = { ...users, parents: [...users.parents, newParent] };
        await persistUsers(next);
        const sess = { id: newParent.id, role: "parent" };
        setSession(sess);
        await safeSet(SESSION_KEY, false, sess);
        setTab("home");
        return { ok: true };
    };

    const logout = async () => {
        setSession(null);
        await safeSet(SESSION_KEY, false, null);
    };

    if (!booted) {
        return (
            <Shell>
                <div className="ea-splash">
                    <div className="ea-splash-badge"><GraduationCap size={30} /></div>
                    <div className="ea-splash-title">EduAdmit</div>
                    <Loader2 className="ea-spin" size={18} />
                </div>
            </Shell>
        );
    }

    if (!session) {
        return (
            <Shell>
                <AuthScreen onLogin={login} onSignup={signup} classNames={[...new Set(data.feeStructures.map(f => f.className).concat(data.batches.map(b=>b.className)))]} />
            </Shell>
        );
    }

    const currentUser =
        session.role === "admin"
            ? users.admins.find((a) => a.id === session.id)
            : users.parents.find((p) => p.id === session.id);

    if (!currentUser) {
        // stale session
        logout();
        return null;
    }

    return (
        <Shell>
            <MainApp
                role={session.role}
                user={currentUser}
                users={users} setUsers={persistUsers}
                data={data} setData={persistData}
                payments={payments} setPayments={persistPayments}
                queries={queries} setQueries={persistQueries}
                tab={tab} setTab={setTab}
                onLogout={logout}
                showToast={showToast}
            />
            {toast && <Toast msg={toast.msg} kind={toast.kind} />}
        </Shell>
    );
}

/* ---------------- Shell + Styles ---------------- */
function Shell({ children }) {
    return (
        <div className="ea-root">
            <Styles />
            {children}
        </div>
    );
}

function Toast({ msg, kind }) {
    return (
        <div className={`ea-toast ea-toast-${kind}`}>
            {kind === "ok" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{msg}</span>
        </div>
    );
}

/* ---------------- Auth ---------------- */
function AuthScreen({ onLogin, onSignup }) {
    const [role, setRole] = useState("parent");
    const [mode, setMode] = useState("login"); // login | signup
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPw, setShowPw] = useState(false);
    const [err, setErr] = useState("");
    const [busy, setBusy] = useState(false);

    const [su, setSu] = useState({ name: "", studentName: "", className: "", phone: "", username: "", password: "" });

    const submitLogin = async (e) => {
        e.preventDefault();
        setErr(""); setBusy(true);
        const r = await onLogin(role, username, password);
        setBusy(false);
        if (!r.ok) setErr(r.msg);
    };

    const submitSignup = async (e) => {
        e.preventDefault();
        setErr("");
        if (!su.name || !su.studentName || !su.className || !su.username || !su.password) {
            setErr("Please fill in every field."); return;
        }
        setBusy(true);
        const r = await onSignup({ ...su, batchId: null });
        setBusy(false);
        if (!r.ok) setErr(r.msg);
    };

    return (
        <div className="ea-auth">
            <div className="ea-auth-hero">
                <div className="ea-splash-badge"><GraduationCap size={26} /></div>
                <div className="ea-auth-title">EduAdmit</div>
                <div className="ea-auth-sub">Admissions · Fees · Batches · Announcements · Queries</div>
            </div>

            <div className="ea-card ea-auth-card">
                <div className="ea-roletabs">
                    <button className={`ea-roletab ${role === "parent" ? "active" : ""}`} onClick={() => { setRole("parent"); setErr(""); }}>
                        <User size={16} /> Parent
                    </button>
                    <button className={`ea-roletab ${role === "admin" ? "active" : ""}`} onClick={() => { setRole("admin"); setMode("login"); setErr(""); }}>
                        <ShieldCheck size={16} /> Admin
                    </button>
                </div>

                {role === "parent" && (
                    <div className="ea-segment">
                        <button className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setErr(""); }}>Log in</button>
                        <button className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setErr(""); }}>Create account</button>
                    </div>
                )}

                {mode === "login" || role === "admin" ? (
                    <form onSubmit={submitLogin} className="ea-form">
                        <label className="ea-label">Username</label>
                        <input className="ea-input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder={role === "admin" ? "admin" : "parent"} autoCapitalize="none" />
                        <label className="ea-label">Password</label>
                        <div className="ea-pwwrap">
                            <input className="ea-input" type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                            <button type="button" className="ea-pweye" onClick={() => setShowPw((s) => !s)}>{showPw ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                        </div>
                        {err && <div className="ea-err"><AlertCircle size={14} /> {err}</div>}
                        <button className="ea-btn ea-btn-primary ea-btn-block" disabled={busy}>
                            {busy ? <Loader2 className="ea-spin" size={16} /> : <>Log in <ChevronRight size={16} /></>}
                        </button>
                        {role === "admin" && <div className="ea-hint">Demo admin: <b>admin</b> / <b>admin123</b></div>}
                        {role === "parent" && <div className="ea-hint">Demo parent: <b>parent</b> / <b>parent123</b></div>}
                    </form>
                ) : (
                    <form onSubmit={submitSignup} className="ea-form">
                        <label className="ea-label">Parent full name</label>
                        <input className="ea-input" value={su.name} onChange={(e) => setSu({ ...su, name: e.target.value })} placeholder="Your name" />
                        <label className="ea-label">Student name</label>
                        <input className="ea-input" value={su.studentName} onChange={(e) => setSu({ ...su, studentName: e.target.value })} placeholder="Child's name" />
                        <label className="ea-label">Class / Grade</label>
                        <input className="ea-input" value={su.className} onChange={(e) => setSu({ ...su, className: e.target.value })} placeholder="e.g. Grade 8" />
                        <label className="ea-label">Phone</label>
                        <input className="ea-input" value={su.phone} onChange={(e) => setSu({ ...su, phone: e.target.value })} placeholder="10-digit mobile" />
                        <label className="ea-label">Choose username</label>
                        <input className="ea-input" value={su.username} onChange={(e) => setSu({ ...su, username: e.target.value })} autoCapitalize="none" />
                        <label className="ea-label">Choose password</label>
                        <input className="ea-input" type="password" value={su.password} onChange={(e) => setSu({ ...su, password: e.target.value })} />
                        {err && <div className="ea-err"><AlertCircle size={14} /> {err}</div>}
                        <button className="ea-btn ea-btn-primary ea-btn-block" disabled={busy}>
                            {busy ? <Loader2 className="ea-spin" size={16} /> : <>Create account <ChevronRight size={16} /></>}
                        </button>
                    </form>
                )}
            </div>
            <div className="ea-auth-foot">Data in this demo is shared across everyone using this app screen.</div>
        </div>
    );
}

/* ---------------- Main App (post-login) ---------------- */
function MainApp(props) {
    const { role, user, tab, setTab, onLogout } = props;

    const parentTabs = [
        { id: "home", label: "Fees", icon: CreditCard },
        { id: "batches", label: "Batches", icon: Layers },
        { id: "announcements", label: "News", icon: Megaphone },
        { id: "query", label: "Queries", icon: MessageSquare },
        { id: "profile", label: "Profile", icon: User },
    ];
    const adminTabs = [
        { id: "home", label: "Overview", icon: Home },
        { id: "fees", label: "Fees", icon: CreditCard },
        { id: "batches", label: "Batches", icon: Layers },
        { id: "announcements", label: "News", icon: Megaphone },
        { id: "query", label: "Queries", icon: MessageSquare },
        { id: "users", label: "Users", icon: UsersIcon },
    ];
    const tabs = role === "admin" ? adminTabs : parentTabs;

    return (
        <div className="ea-app">
            <TopBar role={role} user={user} onLogout={onLogout} />
            <div className="ea-content">
                {role === "parent" && tab === "home" && <ParentFees {...props} />}
                {role === "parent" && tab === "batches" && <ParentBatches {...props} />}
                {role === "parent" && tab === "announcements" && <Announcements {...props} readonly />}
                {role === "parent" && tab === "query" && <ParentQueries {...props} />}
                {role === "parent" && tab === "profile" && <ParentProfile {...props} />}

                {role === "admin" && tab === "home" && <AdminOverview {...props} setTab={setTab} />}
                {role === "admin" && tab === "fees" && <AdminFees {...props} />}
                {role === "admin" && tab === "batches" && <AdminBatches {...props} />}
                {role === "admin" && tab === "announcements" && <Announcements {...props} readonly={false} />}
                {role === "admin" && tab === "query" && <AdminQueries {...props} />}
                {role === "admin" && tab === "users" && <AdminUsers {...props} />}
            </div>
            <BottomNav tabs={tabs} active={tab} onChange={setTab} />
        </div>
    );
}

function TopBar({ role, user, onLogout }) {
    return (
        <div className="ea-topbar">
            <div className="ea-topbar-left">
                <div className="ea-logo"><GraduationCap size={18} /></div>
                <div>
                    <div className="ea-topbar-title">EduAdmit</div>
                    <div className="ea-topbar-sub">{role === "admin" ? "Admin console" : "Parent portal"}</div>
                </div>
            </div>
            <div className="ea-topbar-right">
        <span className={`ea-chip ${role === "admin" ? "ea-chip-gold" : "ea-chip-teal"}`}>
          {role === "admin" ? <ShieldCheck size={12} /> : <User size={12} />} {user.name.split(" ")[0]}
        </span>
                <button className="ea-iconbtn" onClick={onLogout} title="Log out"><LogOut size={17} /></button>
            </div>
        </div>
    );
}

function BottomNav({ tabs, active, onChange }) {
    return (
        <div className="ea-bottomnav">
            {tabs.map((t) => {
                const Icon = t.icon;
                const isActive = active === t.id;
                return (
                    <button key={t.id} className={`ea-navbtn ${isActive ? "active" : ""}`} onClick={() => onChange(t.id)}>
                        <Icon size={20} strokeWidth={isActive ? 2.4 : 1.9} />
                        <span>{t.label}</span>
                    </button>
                );
            })}
        </div>
    );
}

/* ---------------- Section: Empty state ---------------- */
function Empty({ icon: Icon = FileText, title, sub }) {
    return (
        <div className="ea-empty">
            <Icon size={26} />
            <div className="ea-empty-title">{title}</div>
            {sub && <div className="ea-empty-sub">{sub}</div>}
        </div>
    );
}

/* ================= PARENT: FEES ================= */
function ParentFees({ user, data, payments, setPayments, showToast }) {
    const fees = data.feeStructures.filter((f) => f.className === user.className);
    const payKey = (feeId) => `${user.id}:${feeId}`;
    const isPaid = (feeId) => !!payments[payKey(feeId)]?.paid;

    const totalDue = fees.filter((f) => !isPaid(f.id)).reduce((s, f) => s + Number(f.amount), 0);
    const totalPaid = fees.filter((f) => isPaid(f.id)).reduce((s, f) => s + Number(f.amount), 0);

    const payNow = async (fee) => {
        const next = { ...payments, [payKey(fee.id)]: { paid: true, paidDate: todayISO() } };
        await setPayments(next);
        showToast(`${fee.title} marked as paid.`);
    };

    return (
        <div className="ea-stack">
            <div className="ea-card ea-idcard">
                <div className="ea-idcard-row">
                    <div>
                        <div className="ea-idcard-label">Amount due</div>
                        <div className="ea-idcard-amount">{fmtMoney(totalDue)}</div>
                    </div>
                    <div className="ea-idcard-badge">{user.className || "—"}</div>
                </div>
                <div className="ea-idcard-perf" />
                <div className="ea-idcard-foot">
                    <div><span className="ea-muted">Student</span><br />{user.studentName}</div>
                    <div><span className="ea-muted">Paid so far</span><br />{fmtMoney(totalPaid)}</div>
                </div>
            </div>

            <div className="ea-sectiontitle">Fee structure</div>
            {fees.length === 0 && <Empty title="No fees published yet" sub="Your school admin hasn't added fee items for your class." />}
            <div className="ea-stack">
                {fees.map((f) => {
                    const paid = isPaid(f.id);
                    return (
                        <div key={f.id} className="ea-card ea-feerow">
                            <div className={`ea-feeicon ${paid ? "ea-feeicon-ok" : "ea-feeicon-due"}`}>
                                <IndianRupee size={16} />
                            </div>
                            <div className="ea-feerow-mid">
                                <div className="ea-feerow-title">{f.title}</div>
                                <div className="ea-feerow-sub"><Clock size={12} /> Due {fmtDate(f.dueDate)}</div>
                            </div>
                            <div className="ea-feerow-right">
                                <div className="ea-feerow-amt">{fmtMoney(f.amount)}</div>
                                {paid ? (
                                    <span className="ea-tag ea-tag-ok"><Check size={12} /> Paid</span>
                                ) : (
                                    <button className="ea-btn ea-btn-primary ea-btn-sm" onClick={() => payNow(f)}>Pay now</button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

/* ================= PARENT: BATCHES ================= */
function ParentBatches({ user, data }) {
    const batches = data.batches.filter((b) => b.className === user.className);
    return (
        <div className="ea-stack">
            <div className="ea-sectiontitle">Batches for {user.className || "your class"}</div>
            {batches.length === 0 && <Empty icon={Layers} title="No batches yet" sub="Batch timings will appear here once scheduled." />}
            {batches.map((b) => (
                <div key={b.id} className="ea-card ea-batchcard">
                    <div className="ea-batchcard-top">
                        <div className="ea-batchcard-title">{b.name}</div>
                        {b.id === user.batchId && <span className="ea-tag ea-tag-gold">Your batch</span>}
                    </div>
                    <div className="ea-batchcard-grid">
                        <div><Clock size={13} /> {b.timing}</div>
                        <div><Calendar size={13} /> {b.days}</div>
                        <div><UsersIcon size={13} /> {b.teacher}</div>
                    </div>
                </div>
            ))}
        </div>
    );
}

/* ================= ANNOUNCEMENTS (shared view + admin manage) ================= */
function Announcements({ data, setData, readonly, showToast }) {
    const [form, setForm] = useState({ title: "", body: "", audience: "All" });
    const [editingId, setEditingId] = useState(null);

    const addOrUpdate = async () => {
        if (!form.title.trim() || !form.body.trim()) { showToast("Add a title and message.", "err"); return; }
        let next;
        if (editingId) {
            next = { ...data, announcements: data.announcements.map((a) => a.id === editingId ? { ...a, ...form } : a) };
        } else {
            next = { ...data, announcements: [{ id: uid("ann"), ...form, date: todayISO() }, ...data.announcements] };
        }
        await setData(next);
        setForm({ title: "", body: "", audience: "All" });
        setEditingId(null);
        showToast(editingId ? "Announcement updated." : "Announcement posted.");
    };

    const edit = (a) => { setForm({ title: a.title, body: a.body, audience: a.audience }); setEditingId(a.id); };
    const remove = async (id) => {
        await setData({ ...data, announcements: data.announcements.filter((a) => a.id !== id) });
        showToast("Announcement removed.");
    };

    const sorted = [...data.announcements].sort((a, b) => (a.date < b.date ? 1 : -1));

    return (
        <div className="ea-stack">
            {!readonly && (
                <div className="ea-card">
                    <div className="ea-sectiontitle" style={{ marginTop: 0 }}>{editingId ? "Edit announcement" : "Post an announcement"}</div>
                    <label className="ea-label">Title</label>
                    <input className="ea-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. PTM scheduled for Grade 8" />
                    <label className="ea-label">Message</label>
                    <textarea className="ea-input ea-textarea" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Details..." />
                    <label className="ea-label">Audience</label>
                    <input className="ea-input" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} placeholder="All / Grade 8 / etc." />
                    <div className="ea-row-gap">
                        <button className="ea-btn ea-btn-primary" onClick={addOrUpdate}>
                            <Plus size={15} /> {editingId ? "Save changes" : "Post"}
                        </button>
                        {editingId && <button className="ea-btn ea-btn-ghost" onClick={() => { setEditingId(null); setForm({ title: "", body: "", audience: "All" }); }}><X size={15} /> Cancel</button>}
                    </div>
                </div>
            )}

            <div className="ea-sectiontitle">{readonly ? "Latest announcements" : "All announcements"}</div>
            {sorted.length === 0 && <Empty icon={Megaphone} title="No announcements yet" />}
            {sorted.map((a) => (
                <div key={a.id} className="ea-card">
                    <div className="ea-batchcard-top">
                        <div className="ea-batchcard-title"><Bell size={14} style={{ marginRight: 6, verticalAlign: -2 }} />{a.title}</div>
                        <span className="ea-tag ea-tag-muted">{fmtDate(a.date)}</span>
                    </div>
                    <div className="ea-announcement-body">{a.body}</div>
                    <div className="ea-announcement-foot">
                        <span className="ea-tag ea-tag-teal">{a.audience}</span>
                        {!readonly && (
                            <div className="ea-row-gap">
                                <button className="ea-iconbtn" onClick={() => edit(a)}><Edit2 size={15} /></button>
                                <button className="ea-iconbtn ea-iconbtn-danger" onClick={() => remove(a.id)}><Trash2 size={15} /></button>
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}

/* ================= PARENT: QUERIES ================= */
function ParentQueries({ user, queries, setQueries, showToast }) {
    const [type, setType] = useState("text");
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [videoLink, setVideoLink] = useState("");

    const mine = queries.filter((q) => q.parentId === user.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    const submit = async () => {
        if (!subject.trim() || (type === "text" && !message.trim()) || (type === "video" && !videoLink.trim())) {
            showToast("Please fill in the required fields.", "err"); return;
        }
        const q = {
            id: uid("qry"), parentId: user.id, parentName: user.name, studentName: user.studentName,
            type, subject: subject.trim(), message: type === "text" ? message.trim() : "", videoLink: type === "video" ? videoLink.trim() : "",
            status: "open", reply: "", createdAt: new Date().toISOString(), repliedAt: null
        };
        await setQueries([q, ...queries]);
        setSubject(""); setMessage(""); setVideoLink("");
        showToast("Query sent to admin.");
    };

    return (
        <div className="ea-stack">
            <div className="ea-card">
                <div className="ea-sectiontitle" style={{ marginTop: 0 }}>Raise a query</div>
                <div className="ea-segment">
                    <button className={type === "text" ? "active" : ""} onClick={() => setType("text")}><FileText size={14} /> Written</button>
                    <button className={type === "video" ? "active" : ""} onClick={() => setType("video")}><Video size={14} /> Video</button>
                </div>
                <label className="ea-label">Subject</label>
                <input className="ea-input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Fee due date extension" />
                {type === "text" ? (
                    <>
                        <label className="ea-label">Your question</label>
                        <textarea className="ea-input ea-textarea" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Type your query in detail..." />
                    </>
                ) : (
                    <>
                        <label className="ea-label">Video link</label>
                        <input className="ea-input" value={videoLink} onChange={(e) => setVideoLink(e.target.value)} placeholder="Paste a YouTube / Drive / cloud video link" />
                        <div className="ea-hint">Record your question and paste the shareable link here — videos aren't uploaded directly in this demo.</div>
                    </>
                )}
                <button className="ea-btn ea-btn-primary ea-btn-block" onClick={submit}><Send size={15} /> Send query</button>
            </div>

            <div className="ea-sectiontitle">Your queries</div>
            {mine.length === 0 && <Empty icon={MessageSquare} title="No queries yet" sub="Questions you send will show up here with the admin's reply." />}
            {mine.map((q) => <QueryCard key={q.id} q={q} />)}
        </div>
    );
}

function QueryCard({ q, admin, onReply }) {
    const [replyText, setReplyText] = useState(q.reply || "");
    const [open, setOpen] = useState(false);
    return (
        <div className="ea-card">
            <div className="ea-batchcard-top">
                <div className="ea-batchcard-title">
                    {q.type === "video" ? <Video size={14} style={{ marginRight: 6, verticalAlign: -2 }} /> : <FileText size={14} style={{ marginRight: 6, verticalAlign: -2 }} />}
                    {q.subject}
                </div>
                <span className={`ea-tag ${q.status === "answered" ? "ea-tag-ok" : "ea-tag-due"}`}>{q.status === "answered" ? "Answered" : "Open"}</span>
            </div>
            {admin && <div className="ea-muted" style={{ fontSize: 12, marginBottom: 6 }}>{q.parentName} · {q.studentName}</div>}
            {q.type === "text" ? (
                <div className="ea-announcement-body">{q.message}</div>
            ) : (
                <a className="ea-videolink" href={q.videoLink} target="_blank" rel="noreferrer"><Video size={14} /> Watch video query</a>
            )}
            <div className="ea-muted" style={{ fontSize: 11, marginTop: 6 }}>{fmtDate(q.createdAt)}</div>

            {q.reply && (
                <div className="ea-reply">
                    <div className="ea-reply-label"><ShieldCheck size={12} /> Admin reply</div>
                    <div>{q.reply}</div>
                </div>
            )}

            {admin && (
                <div style={{ marginTop: 10 }}>
                    {!open ? (
                        <button className="ea-btn ea-btn-ghost ea-btn-sm" onClick={() => setOpen(true)}>
                            {q.reply ? "Edit reply" : "Reply"}
                        </button>
                    ) : (
                        <>
                            <textarea className="ea-input ea-textarea" value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Write a reply..." />
                            <div className="ea-row-gap">
                                <button className="ea-btn ea-btn-primary ea-btn-sm" onClick={() => { onReply(q.id, replyText); setOpen(false); }}><Check size={14} /> Send reply</button>
                                <button className="ea-btn ea-btn-ghost ea-btn-sm" onClick={() => setOpen(false)}>Cancel</button>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

/* ================= PARENT: PROFILE ================= */
function ParentProfile({ user }) {
    return (
        <div className="ea-stack">
            <div className="ea-card ea-profilecard">
                <div className="ea-avatar"><User size={26} /></div>
                <div className="ea-profilecard-name">{user.name}</div>
                <div className="ea-muted">@{user.username}</div>
            </div>
            <div className="ea-card">
                <Row label="Student" value={user.studentName} />
                <Row label="Class" value={user.className} />
                <Row label="Phone" value={user.phone} />
            </div>
        </div>
    );
}
function Row({ label, value }) {
    return (
        <div className="ea-inforow">
            <span className="ea-muted">{label}</span>
            <span>{value || "—"}</span>
        </div>
    );
}

/* ================= ADMIN: OVERVIEW ================= */
function AdminOverview({ users, data, payments, queries, setTab }) {
    const totalParents = users.parents.length;
    const totalDue = users.parents.reduce((sum, p) => {
        const fees = data.feeStructures.filter((f) => f.className === p.className);
        const due = fees.filter((f) => !payments[`${p.id}:${f.id}`]?.paid).reduce((s, f) => s + Number(f.amount), 0);
        return sum + due;
    }, 0);
    const openQueries = queries.filter((q) => q.status !== "answered").length;

    const stats = [
        { label: "Parents / students", value: totalParents, icon: UsersIcon, onClick: null },
        { label: "Total fees outstanding", value: fmtMoney(totalDue), icon: IndianRupee, onClick: () => setTab("fees") },
        { label: "Batches running", value: data.batches.length, icon: Layers, onClick: () => setTab("batches") },
        { label: "Open queries", value: openQueries, icon: MessageSquare, onClick: () => setTab("query") },
    ];

    return (
        <div className="ea-stack">
            <div className="ea-sectiontitle" style={{ marginTop: 0 }}>School overview</div>
            <div className="ea-statgrid">
                {stats.map((s) => {
                    const Icon = s.icon;
                    return (
                        <button key={s.label} className="ea-statcard" onClick={s.onClick || undefined} style={{ cursor: s.onClick ? "pointer" : "default" }}>
                            <div className="ea-statcard-icon"><Icon size={17} /></div>
                            <div className="ea-statcard-value">{s.value}</div>
                            <div className="ea-statcard-label">{s.label}</div>
                        </button>
                    );
                })}
            </div>

            <div className="ea-sectiontitle">Recent announcements</div>
            {data.announcements.slice(0, 2).map((a) => (
                <div key={a.id} className="ea-card">
                    <div className="ea-batchcard-title"><Bell size={13} style={{ marginRight: 6, verticalAlign: -2 }} />{a.title}</div>
                    <div className="ea-announcement-body">{a.body}</div>
                </div>
            ))}
            {data.announcements.length === 0 && <Empty icon={Megaphone} title="Nothing posted yet" />}
        </div>
    );
}

/* ================= ADMIN: FEES ================= */
function AdminFees({ users, data, setData, payments, setPayments, showToast }) {
    const [form, setForm] = useState({ className: "", title: "", amount: "", dueDate: "" });
    const [editingId, setEditingId] = useState(null);
    const [expandedClass, setExpandedClass] = useState(null);

    const classes = [...new Set(data.feeStructures.map((f) => f.className))];

    const addOrUpdate = async () => {
        if (!form.className.trim() || !form.title.trim() || !form.amount) { showToast("Fill class, title and amount.", "err"); return; }
        let next;
        if (editingId) {
            next = { ...data, feeStructures: data.feeStructures.map((f) => f.id === editingId ? { ...f, ...form, amount: Number(form.amount) } : f) };
        } else {
            next = { ...data, feeStructures: [{ id: uid("fee"), ...form, amount: Number(form.amount) }, ...data.feeStructures] };
        }
        await setData(next);
        setForm({ className: "", title: "", amount: "", dueDate: "" });
        setEditingId(null);
        showToast(editingId ? "Fee item updated." : "Fee item added.");
    };
    const edit = (f) => { setForm({ className: f.className, title: f.title, amount: String(f.amount), dueDate: f.dueDate }); setEditingId(f.id); };
    const remove = async (id) => { await setData({ ...data, feeStructures: data.feeStructures.filter((f) => f.id !== id) }); showToast("Fee item removed."); };

    const togglePaid = async (parentId, feeId, current) => {
        const key = `${parentId}:${feeId}`;
        const next = { ...payments, [key]: { paid: !current, paidDate: !current ? todayISO() : null } };
        await setPayments(next);
    };

    return (
        <div className="ea-stack">
            <div className="ea-card">
                <div className="ea-sectiontitle" style={{ marginTop: 0 }}>{editingId ? "Edit fee item" : "Add fee item"}</div>
                <label className="ea-label">Class / Grade</label>
                <input className="ea-input" value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} placeholder="e.g. Grade 8" />
                <label className="ea-label">Fee title</label>
                <input className="ea-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Tuition Fee — Term 2" />
                <label className="ea-label">Amount (₹)</label>
                <input className="ea-input" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0" />
                <label className="ea-label">Due date</label>
                <input className="ea-input" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
                <div className="ea-row-gap">
                    <button className="ea-btn ea-btn-primary" onClick={addOrUpdate}><Plus size={15} /> {editingId ? "Save changes" : "Add fee item"}</button>
                    {editingId && <button className="ea-btn ea-btn-ghost" onClick={() => { setEditingId(null); setForm({ className: "", title: "", amount: "", dueDate: "" }); }}><X size={15} /> Cancel</button>}
                </div>
            </div>

            <div className="ea-sectiontitle">Fee structure by class</div>
            {classes.length === 0 && <Empty icon={CreditCard} title="No fee items yet" />}
            {classes.map((c) => {
                const items = data.feeStructures.filter((f) => f.className === c);
                return (
                    <div key={c} className="ea-card">
                        <div className="ea-batchcard-title" style={{ marginBottom: 8 }}>{c}</div>
                        {items.map((f) => (
                            <div key={f.id} className="ea-feerow ea-feerow-flat">
                                <div className="ea-feerow-mid">
                                    <div className="ea-feerow-title">{f.title}</div>
                                    <div className="ea-feerow-sub"><Clock size={12} /> Due {fmtDate(f.dueDate)}</div>
                                </div>
                                <div className="ea-feerow-right">
                                    <div className="ea-feerow-amt">{fmtMoney(f.amount)}</div>
                                    <div className="ea-row-gap">
                                        <button className="ea-iconbtn" onClick={() => edit(f)}><Edit2 size={14} /></button>
                                        <button className="ea-iconbtn ea-iconbtn-danger" onClick={() => remove(f.id)}><Trash2 size={14} /></button>
                                    </div>
                                </div>
                            </div>
                        ))}
                        <button className="ea-btn ea-btn-ghost ea-btn-sm" style={{ marginTop: 6 }} onClick={() => setExpandedClass(expandedClass === c ? null : c)}>
                            {expandedClass === c ? "Hide" : "View"} student payment status <ChevronRight size={14} />
                        </button>
                        {expandedClass === c && (
                            <div className="ea-stack" style={{ marginTop: 8 }}>
                                {users.parents.filter((p) => p.className === c).map((p) => (
                                    <div key={p.id} className="ea-paystudent">
                                        <div className="ea-paystudent-name">{p.studentName} <span className="ea-muted">({p.name})</span></div>
                                        <div className="ea-paystudent-fees">
                                            {items.map((f) => {
                                                const paid = !!payments[`${p.id}:${f.id}`]?.paid;
                                                return (
                                                    <button key={f.id} className={`ea-tag ea-tag-clickable ${paid ? "ea-tag-ok" : "ea-tag-due"}`} onClick={() => togglePaid(p.id, f.id, paid)}>
                                                        {paid ? <Check size={11} /> : <X size={11} />} {f.title}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                                {users.parents.filter((p) => p.className === c).length === 0 && <div className="ea-muted" style={{ fontSize: 13 }}>No students registered in this class yet.</div>}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

/* ================= ADMIN: BATCHES ================= */
function AdminBatches({ data, setData, showToast }) {
    const [form, setForm] = useState({ name: "", className: "", timing: "", days: "", teacher: "" });
    const [editingId, setEditingId] = useState(null);

    const addOrUpdate = async () => {
        if (!form.name.trim() || !form.className.trim()) { showToast("Add a batch name and class.", "err"); return; }
        let next;
        if (editingId) {
            next = { ...data, batches: data.batches.map((b) => b.id === editingId ? { ...b, ...form } : b) };
        } else {
            next = { ...data, batches: [{ id: uid("bat"), ...form }, ...data.batches] };
        }
        await setData(next);
        setForm({ name: "", className: "", timing: "", days: "", teacher: "" });
        setEditingId(null);
        showToast(editingId ? "Batch updated." : "Batch created.");
    };
    const edit = (b) => { setForm({ name: b.name, className: b.className, timing: b.timing, days: b.days, teacher: b.teacher }); setEditingId(b.id); };
    const remove = async (id) => { await setData({ ...data, batches: data.batches.filter((b) => b.id !== id) }); showToast("Batch removed."); };

    return (
        <div className="ea-stack">
            <div className="ea-card">
                <div className="ea-sectiontitle" style={{ marginTop: 0 }}>{editingId ? "Edit batch" : "Create batch"}</div>
                <label className="ea-label">Batch name</label>
                <input className="ea-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Grade 8 — Morning" />
                <label className="ea-label">Class / Grade</label>
                <input className="ea-input" value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} placeholder="e.g. Grade 8" />
                <label className="ea-label">Timing</label>
                <input className="ea-input" value={form.timing} onChange={(e) => setForm({ ...form, timing: e.target.value })} placeholder="e.g. 8:00 AM – 11:00 AM" />
                <label className="ea-label">Days</label>
                <input className="ea-input" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} placeholder="e.g. Mon–Sat" />
                <label className="ea-label">Teacher</label>
                <input className="ea-input" value={form.teacher} onChange={(e) => setForm({ ...form, teacher: e.target.value })} placeholder="e.g. Mrs. Iyer" />
                <div className="ea-row-gap">
                    <button className="ea-btn ea-btn-primary" onClick={addOrUpdate}><Plus size={15} /> {editingId ? "Save changes" : "Create batch"}</button>
                    {editingId && <button className="ea-btn ea-btn-ghost" onClick={() => { setEditingId(null); setForm({ name: "", className: "", timing: "", days: "", teacher: "" }); }}><X size={15} /> Cancel</button>}
                </div>
            </div>

            <div className="ea-sectiontitle">All batches</div>
            {data.batches.length === 0 && <Empty icon={Layers} title="No batches yet" />}
            {data.batches.map((b) => (
                <div key={b.id} className="ea-card ea-batchcard">
                    <div className="ea-batchcard-top">
                        <div className="ea-batchcard-title">{b.name}</div>
                        <span className="ea-tag ea-tag-muted">{b.className}</span>
                    </div>
                    <div className="ea-batchcard-grid">
                        <div><Clock size={13} /> {b.timing || "—"}</div>
                        <div><Calendar size={13} /> {b.days || "—"}</div>
                        <div><UsersIcon size={13} /> {b.teacher || "—"}</div>
                    </div>
                    <div className="ea-row-gap" style={{ marginTop: 10 }}>
                        <button className="ea-btn ea-btn-ghost ea-btn-sm" onClick={() => edit(b)}><Edit2 size={14} /> Edit</button>
                        <button className="ea-btn ea-btn-ghost ea-btn-sm" onClick={() => remove(b.id)}><Trash2 size={14} /> Delete</button>
                    </div>
                </div>
            ))}
        </div>
    );
}

/* ================= ADMIN: QUERIES ================= */
function AdminQueries({ queries, setQueries, showToast }) {
    const [filter, setFilter] = useState("all");
    const reply = async (id, replyText) => {
        if (!replyText.trim()) { showToast("Write a reply first.", "err"); return; }
        const next = queries.map((q) => q.id === id ? { ...q, reply: replyText.trim(), status: "answered", repliedAt: new Date().toISOString() } : q);
        await setQueries(next);
        showToast("Reply sent.");
    };
    const list = queries
        .filter((q) => filter === "all" ? true : filter === "open" ? q.status !== "answered" : q.status === "answered")
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    return (
        <div className="ea-stack">
            <div className="ea-segment">
                <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>All</button>
                <button className={filter === "open" ? "active" : ""} onClick={() => setFilter("open")}>Open</button>
                <button className={filter === "answered" ? "active" : ""} onClick={() => setFilter("answered")}>Answered</button>
            </div>
            {list.length === 0 && <Empty icon={MessageSquare} title="No queries here" />}
            {list.map((q) => <QueryCard key={q.id} q={q} admin onReply={reply} />)}
        </div>
    );
}

/* ================= ADMIN: USERS (create username/password) ================= */
function AdminUsers({ users, setUsers, showToast }) {
    const blankForm = { name: "", studentName: "", className: "", phone: "", username: "", password: "" };
    const [form, setForm] = useState(blankForm);
    const [showPw, setShowPw] = useState(false);
    const [err, setErr] = useState("");
    const [resetId, setResetId] = useState(null);
    const [resetPw, setResetPw] = useState("");

    const usernameTaken = (name, excludeId) =>
        users.parents.some((p) => p.username.toLowerCase() === name.trim().toLowerCase() && p.id !== excludeId) ||
        users.admins.some((a) => a.username.toLowerCase() === name.trim().toLowerCase());

    const createParent = async () => {
        setErr("");
        if (!form.name.trim() || !form.studentName.trim() || !form.className.trim() || !form.username.trim() || !form.password.trim()) {
            setErr("Fill in every field to create the login."); return;
        }
        if (form.password.length < 4) { setErr("Password should be at least 4 characters."); return; }
        if (usernameTaken(form.username, null)) { setErr("That username is already in use."); return; }
        const newParent = { id: uid("par"), ...form, batchId: null };
        await setUsers({ ...users, parents: [...users.parents, newParent] });
        setForm(blankForm);
        showToast(`Login created for ${newParent.studentName}.`);
    };

    const removeParent = async (id) => {
        await setUsers({ ...users, parents: users.parents.filter((p) => p.id !== id) });
        showToast("Account removed.");
    };

    const saveReset = async (id) => {
        if (resetPw.trim().length < 4) { showToast("Password should be at least 4 characters.", "err"); return; }
        await setUsers({ ...users, parents: users.parents.map((p) => p.id === id ? { ...p, password: resetPw.trim() } : p) });
        setResetId(null); setResetPw("");
        showToast("Password updated.");
    };

    return (
        <div className="ea-stack">
            <div className="ea-card">
                <div className="ea-sectiontitle" style={{ marginTop: 0 }}>Create username &amp; password</div>
                <div className="ea-hint" style={{ marginTop: 0, textAlign: "left" }}>Set up portal access for a parent — they'll log in with the username and password you choose here.</div>
                <label className="ea-label">Parent full name</label>
                <input className="ea-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Parent's name" />
                <label className="ea-label">Student name</label>
                <input className="ea-input" value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} placeholder="Child's name" />
                <label className="ea-label">Class / Grade</label>
                <input className="ea-input" value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} placeholder="e.g. Grade 8" />
                <label className="ea-label">Phone</label>
                <input className="ea-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10-digit mobile" />
                <label className="ea-label">Username</label>
                <input className="ea-input" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} autoCapitalize="none" placeholder="Choose a login username" />
                <label className="ea-label">Password</label>
                <div className="ea-pwwrap">
                    <input className="ea-input" type={showPw ? "text" : "password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Choose a login password" />
                    <button type="button" className="ea-pweye" onClick={() => setShowPw((s) => !s)}>{showPw ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                </div>
                {err && <div className="ea-err"><AlertCircle size={14} /> {err}</div>}
                <button className="ea-btn ea-btn-primary ea-btn-block" onClick={createParent}><Plus size={15} /> Create login</button>
            </div>

            <div className="ea-sectiontitle">Existing parent logins ({users.parents.length})</div>
            {users.parents.length === 0 && <Empty icon={UsersIcon} title="No parent accounts yet" />}
            {users.parents.map((p) => (
                <div key={p.id} className="ea-card">
                    <div className="ea-batchcard-top">
                        <div className="ea-batchcard-title">{p.studentName}</div>
                        <span className="ea-tag ea-tag-muted">{p.className || "—"}</span>
                    </div>
                    <div className="ea-inforow"><span className="ea-muted">Parent</span><span>{p.name}</span></div>
                    <div className="ea-inforow"><span className="ea-muted">Username</span><span>{p.username}</span></div>
                    <div className="ea-inforow"><span className="ea-muted">Phone</span><span>{p.phone || "—"}</span></div>

                    {resetId === p.id ? (
                        <div style={{ marginTop: 10 }}>
                            <label className="ea-label" style={{ marginTop: 0 }}>New password</label>
                            <input className="ea-input" type="text" value={resetPw} onChange={(e) => setResetPw(e.target.value)} placeholder="New password" />
                            <div className="ea-row-gap">
                                <button className="ea-btn ea-btn-primary ea-btn-sm" onClick={() => saveReset(p.id)}><Check size={14} /> Save password</button>
                                <button className="ea-btn ea-btn-ghost ea-btn-sm" onClick={() => { setResetId(null); setResetPw(""); }}>Cancel</button>
                            </div>
                        </div>
                    ) : (
                        <div className="ea-row-gap">
                            <button className="ea-btn ea-btn-ghost ea-btn-sm" onClick={() => { setResetId(p.id); setResetPw(""); }}><Edit2 size={14} /> Reset password</button>
                            <button className="ea-btn ea-btn-ghost ea-btn-sm" onClick={() => removeParent(p.id)}><Trash2 size={14} /> Remove account</button>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

/* ---------------- Styles ---------------- */
function Styles() {
    return (
        <style>{`
      .ea-root{
        --bg:#0A0D12; --surface:#12161F; --surface2:#1B212C; --surface3:#232A37;
        --border:#262E3B; --text:#E7ECF3; --muted:#8A94A6;
        --gold:#E8A33D; --gold-soft:#3A2E1C;
        --teal:#2FD4C0; --teal-soft:#123531;
        --red:#F0616A; --red-soft:#3A1E22;
        --shadow: 0 10px 30px rgba(0,0,0,0.35);
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        background: var(--bg);
        color: var(--text);
        min-height: 100vh;
        width: 100%;
        display:flex;
        justify-content:center;
      }
      .ea-root *{ box-sizing:border-box; }
      .ea-root button{ font-family:inherit; }
      .ea-root input, .ea-root textarea{ font-family:inherit; }

      .ea-splash{ min-height:100vh; width:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; }
      .ea-splash-badge{ width:56px;height:56px;border-radius:16px;background:linear-gradient(145deg, var(--gold), #C97F1E); display:flex;align-items:center;justify-content:center;color:#1a1206; box-shadow: var(--shadow);}
      .ea-splash-title{ font-family:'Space Grotesk', 'Inter', sans-serif; font-weight:700; font-size:22px; letter-spacing:.3px;}
      .ea-spin{ animation: ea-rotate 0.9s linear infinite; color: var(--gold); }
      @keyframes ea-rotate{ to{ transform:rotate(360deg);} }

      .ea-auth{ width:100%; max-width:430px; min-height:100vh; padding:32px 20px 40px; display:flex; flex-direction:column; }
      .ea-auth-hero{ display:flex; flex-direction:column; align-items:center; text-align:center; gap:8px; margin-bottom:22px; }
      .ea-auth-title{ font-family:'Space Grotesk', sans-serif; font-size:26px; font-weight:700; margin-top:4px; }
      .ea-auth-sub{ color:var(--muted); font-size:12.5px; letter-spacing:.2px; }
      .ea-auth-card{ margin-top:4px; }
      .ea-auth-foot{ text-align:center; color:var(--muted); font-size:11.5px; margin-top:18px; }

      .ea-card{ background:var(--surface); border:1px solid var(--border); border-radius:16px; padding:16px; }
      .ea-stack{ display:flex; flex-direction:column; gap:12px; padding: 14px 14px 90px; width:100%; max-width:430px; }

      .ea-roletabs{ display:flex; gap:8px; margin-bottom:14px; }
      .ea-roletab{ flex:1; display:flex; align-items:center; justify-content:center; gap:6px; padding:10px; border-radius:11px; border:1px solid var(--border); background:var(--surface2); color:var(--muted); font-size:13px; font-weight:600; cursor:pointer; transition:.15s; }
      .ea-roletab.active{ background: var(--gold-soft); border-color: var(--gold); color: var(--gold); }

      .ea-segment{ display:flex; background:var(--surface2); border-radius:10px; padding:3px; margin-bottom:14px; border:1px solid var(--border); }
      .ea-segment button{ flex:1; border:none; background:transparent; color:var(--muted); padding:8px 6px; border-radius:8px; font-size:12.5px; font-weight:600; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:5px; }
      .ea-segment button.active{ background:var(--surface3); color:var(--text); }

      .ea-form{ display:flex; flex-direction:column; }
      .ea-label{ font-size:12px; color:var(--muted); margin: 10px 0 6px; font-weight:600; letter-spacing:.2px; }
      .ea-input{ width:100%; background:var(--surface2); border:1px solid var(--border); color:var(--text); padding:11px 12px; border-radius:10px; font-size:14.5px; outline:none; transition:.15s; }
      .ea-input:focus{ border-color: var(--gold); box-shadow: 0 0 0 3px rgba(232,163,61,0.15); }
      .ea-textarea{ min-height:88px; resize:vertical; }
      .ea-pwwrap{ position:relative; }
      .ea-pweye{ position:absolute; right:10px; top:50%; transform:translateY(-50%); background:none; border:none; color:var(--muted); cursor:pointer; padding:4px; }

      .ea-err{ display:flex; align-items:center; gap:6px; color:var(--red); font-size:12.5px; margin-top:10px; }
      .ea-hint{ color:var(--muted); font-size:11.5px; margin-top:10px; text-align:center; line-height:1.5; }

      .ea-btn{ display:inline-flex; align-items:center; justify-content:center; gap:6px; border-radius:11px; padding:11px 16px; font-size:14px; font-weight:600; cursor:pointer; border:1px solid transparent; transition:.15s; }
      .ea-btn:active{ transform: scale(0.98); }
      .ea-btn-primary{ background: linear-gradient(145deg, var(--gold), #C97F1E); color:#1a1206; margin-top:16px; }
      .ea-btn-primary:disabled{ opacity:.7; }
      .ea-btn-block{ width:100%; }
      .ea-btn-ghost{ background:var(--surface2); color:var(--text); border-color:var(--border); }
      .ea-btn-sm{ padding:7px 12px; font-size:12.5px; margin-top:0; }
      .ea-row-gap{ display:flex; gap:8px; margin-top:12px; flex-wrap:wrap; }

      .ea-app{ width:100%; max-width:430px; min-height:100vh; display:flex; flex-direction:column; position:relative; }
      .ea-topbar{ display:flex; align-items:center; justify-content:space-between; padding:14px 16px; border-bottom:1px solid var(--border); background: rgba(18,22,31,0.9); backdrop-filter: blur(6px); position:sticky; top:0; z-index:10; }
      .ea-topbar-left{ display:flex; align-items:center; gap:10px; }
      .ea-logo{ width:34px; height:34px; border-radius:10px; background:linear-gradient(145deg, var(--gold), #C97F1E); display:flex; align-items:center; justify-content:center; color:#1a1206; }
      .ea-topbar-title{ font-family:'Space Grotesk', sans-serif; font-weight:700; font-size:15px; line-height:1.1; }
      .ea-topbar-sub{ color:var(--muted); font-size:11px; }
      .ea-topbar-right{ display:flex; align-items:center; gap:8px; }
      .ea-chip{ display:flex; align-items:center; gap:4px; font-size:11.5px; font-weight:600; padding:5px 9px; border-radius:20px; }
      .ea-chip-gold{ background:var(--gold-soft); color:var(--gold); }
      .ea-chip-teal{ background:var(--teal-soft); color:var(--teal); }
      .ea-iconbtn{ background:var(--surface2); border:1px solid var(--border); color:var(--text); width:34px; height:34px; border-radius:10px; display:flex; align-items:center; justify-content:center; cursor:pointer; }
      .ea-iconbtn-danger:hover, .ea-iconbtn-danger{ color: var(--red); }

      .ea-content{ flex:1; display:flex; justify-content:center; overflow-y:auto; }

      .ea-bottomnav{ position:sticky; bottom:0; left:0; right:0; display:flex; background: rgba(18,22,31,0.96); backdrop-filter: blur(8px); border-top:1px solid var(--border); padding:6px 4px calc(6px + env(safe-area-inset-bottom)); }
      .ea-navbtn{ flex:1; display:flex; flex-direction:column; align-items:center; gap:3px; background:none; border:none; color:var(--muted); padding:7px 2px; border-radius:10px; cursor:pointer; font-size:10.5px; font-weight:600; }
      .ea-navbtn.active{ color: var(--gold); }

      .ea-sectiontitle{ font-family:'Space Grotesk', sans-serif; font-weight:700; font-size:14.5px; margin: 4px 2px 2px; letter-spacing:.2px; }
      .ea-muted{ color:var(--muted); }

      .ea-idcard{ background: linear-gradient(160deg, #1B212C 0%, #171B24 100%); border:1px solid var(--border); position:relative; overflow:hidden; }
      .ea-idcard-row{ display:flex; align-items:flex-start; justify-content:space-between; }
      .ea-idcard-label{ color:var(--muted); font-size:11.5px; text-transform:uppercase; letter-spacing:.6px; }
      .ea-idcard-amount{ font-family:'Space Grotesk', sans-serif; font-size:30px; font-weight:700; color:var(--gold); margin-top:4px; }
      .ea-idcard-badge{ background:var(--surface3); border:1px solid var(--border); padding:5px 10px; border-radius:20px; font-size:11.5px; font-weight:700; }
      .ea-idcard-perf{ border-top:2px dashed var(--border); margin:16px -16px; }
      .ea-idcard-foot{ display:flex; justify-content:space-between; font-size:13px; }

      .ea-feerow{ display:flex; align-items:center; gap:11px; }
      .ea-feerow-flat{ padding:10px 0; border-bottom:1px solid var(--border); }
      .ea-feerow-flat:last-child{ border-bottom:none; }
      .ea-feeicon{ width:34px; height:34px; border-radius:10px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
      .ea-feeicon-due{ background:var(--red-soft); color:var(--red); }
      .ea-feeicon-ok{ background:var(--teal-soft); color:var(--teal); }
      .ea-feerow-mid{ flex:1; min-width:0; }
      .ea-feerow-title{ font-weight:600; font-size:13.5px; }
      .ea-feerow-sub{ color:var(--muted); font-size:11.5px; display:flex; align-items:center; gap:4px; margin-top:2px; }
      .ea-feerow-right{ display:flex; flex-direction:column; align-items:flex-end; gap:6px; }
      .ea-feerow-amt{ font-family:'Space Grotesk', sans-serif; font-weight:700; font-size:14px; }

      .ea-tag{ display:inline-flex; align-items:center; gap:4px; font-size:10.5px; font-weight:700; padding:4px 8px; border-radius:20px; white-space:nowrap; }
      .ea-tag-ok{ background:var(--teal-soft); color:var(--teal); }
      .ea-tag-due{ background:var(--red-soft); color:var(--red); }
      .ea-tag-gold{ background:var(--gold-soft); color:var(--gold); }
      .ea-tag-teal{ background:var(--teal-soft); color:var(--teal); }
      .ea-tag-muted{ background:var(--surface3); color:var(--muted); }
      .ea-tag-clickable{ border:none; cursor:pointer; }

      .ea-batchcard-top{ display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px;}
      .ea-batchcard-title{ font-weight:700; font-size:14px; }
      .ea-batchcard-grid{ display:flex; flex-direction:column; gap:6px; color:var(--muted); font-size:12.5px; }
      .ea-batchcard-grid div{ display:flex; align-items:center; gap:6px; }

      .ea-announcement-body{ font-size:13.5px; line-height:1.55; color:#C9D1DE; }
      .ea-announcement-foot{ display:flex; align-items:center; justify-content:space-between; margin-top:10px; }

      .ea-videolink{ display:inline-flex; align-items:center; gap:6px; color:var(--teal); font-size:13px; font-weight:600; text-decoration:none; }
      .ea-reply{ margin-top:10px; background:var(--surface2); border:1px solid var(--border); border-radius:10px; padding:10px; font-size:13px; line-height:1.5; }
      .ea-reply-label{ display:flex; align-items:center; gap:5px; color:var(--gold); font-size:11px; font-weight:700; margin-bottom:4px; text-transform:uppercase; letter-spacing:.3px; }

      .ea-profilecard{ display:flex; flex-direction:column; align-items:center; text-align:center; gap:4px; padding:24px 16px; }
      .ea-avatar{ width:56px; height:56px; border-radius:50%; background:var(--surface3); display:flex; align-items:center; justify-content:center; margin-bottom:6px; color:var(--gold); }
      .ea-profilecard-name{ font-weight:700; font-size:16px; }
      .ea-inforow{ display:flex; justify-content:space-between; padding:9px 0; border-bottom:1px solid var(--border); font-size:13.5px; }
      .ea-inforow:last-child{ border-bottom:none; }

      .ea-statgrid{ display:grid; grid-template-columns:1fr 1fr; gap:10px; }
      .ea-statcard{ background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:14px; text-align:left; color:var(--text); }
      .ea-statcard-icon{ width:30px;height:30px;border-radius:9px; background:var(--gold-soft); color:var(--gold); display:flex; align-items:center; justify-content:center; margin-bottom:10px; }
      .ea-statcard-value{ font-family:'Space Grotesk', sans-serif; font-weight:700; font-size:19px; }
      .ea-statcard-label{ color:var(--muted); font-size:11.5px; margin-top:2px; }

      .ea-paystudent{ background:var(--surface2); border:1px solid var(--border); border-radius:10px; padding:10px; }
      .ea-paystudent-name{ font-weight:600; font-size:12.5px; margin-bottom:7px; }
      .ea-paystudent-fees{ display:flex; flex-wrap:wrap; gap:6px; }

      .ea-empty{ display:flex; flex-direction:column; align-items:center; text-align:center; gap:6px; padding:34px 16px; color:var(--muted); }
      .ea-empty-title{ font-weight:600; font-size:13.5px; color:var(--text); }
      .ea-empty-sub{ font-size:12px; max-width:260px; }

      .ea-toast{ position:fixed; bottom:78px; left:50%; transform:translateX(-50%); background:var(--surface3); border:1px solid var(--border); color:var(--text); padding:10px 16px; border-radius:30px; font-size:13px; display:flex; align-items:center; gap:8px; box-shadow:var(--shadow); z-index:50; }
      .ea-toast-ok svg{ color:var(--teal); }
      .ea-toast-err svg{ color:var(--red); }

      @media (min-width:431px){
        .ea-root{ background: #05070A; }
        .ea-app, .ea-auth{ box-shadow: 0 0 60px rgba(0,0,0,0.5); }
      }
    `}</style>
    );
}