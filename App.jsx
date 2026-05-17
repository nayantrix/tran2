import { useState, useEffect, useRef, useMemo } from "react";

// ─── Storage ─────────────────────────────────────────────────────────────────
const KEY = "fpt_v3";
const empty = () => ({ projects: [], expenses: [], payments: [], transactions: [] });
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || empty(); } catch { return empty(); } };
const save = (d) => localStorage.setItem(KEY, JSON.stringify(d));
const uid = () => Math.random().toString(36).slice(2, 9);
const toDay = () => new Date().toISOString().slice(0, 10);

const money = (n) => "৳ " + Math.round(n || 0).toLocaleString("en-US");
const fDate = (d) => d ? new Date(d + "T00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

function useCounter(target, duration = 900) {
  const [val, setVal] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const start = prev.current;
    const diff = target - start;
    if (diff === 0) return;
    const t0 = performance.now();
    let raf;
    const step = (now) => {
      const p = Math.min((now - t0) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(start + diff * ease));
      if (p < 1) raf = requestAnimationFrame(step);
      else prev.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

// ─── Status config ────────────────────────────────────────────────────────────
const STATUS = {
  Pending:   { bg: "rgba(251,191,36,0.12)", color: "#FBD144", dot: "#FBD144", border: "rgba(251,191,36,0.3)" },
  Ongoing:   { bg: "rgba(0,212,255,0.1)",   color: "#00D4FF", dot: "#00D4FF", border: "rgba(0,212,255,0.3)" },
  Completed: { bg: "rgba(0,255,136,0.1)",   color: "#00FF88", dot: "#00FF88", border: "rgba(0,255,136,0.3)" },
  Paid:      { bg: "rgba(180,100,255,0.12)",color: "#B464FF", dot: "#B464FF", border: "rgba(180,100,255,0.3)" },
  Yes:       { bg: "rgba(0,255,136,0.1)",   color: "#00FF88", dot: "#00FF88", border: "rgba(0,255,136,0.3)" },
  No:        { bg: "rgba(255,60,90,0.1)",   color: "#FF3C5A", dot: "#FF3C5A", border: "rgba(255,60,90,0.3)" },
};

const Pill = ({ label }) => {
  const s = STATUS[label] || { bg: "rgba(255,255,255,0.05)", color: "#888", dot: "#555", border: "rgba(255,255,255,0.1)" };
  return (
    <span style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 4, padding: "2px 10px", fontSize: 11, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "'Space Mono', monospace", letterSpacing: ".04em" }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: s.dot, boxShadow: `0 0 6px ${s.dot}`, flexShrink: 0 }} />
      {label}
    </span>
  );
};

// ─── Global CSS ───────────────────────────────────────────────────────────────
const G = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Rajdhani:wght@400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: 'Rajdhani', sans-serif;
    background: #050810;
    color: #C8D8F0;
    font-size: 15px;
    line-height: 1.5;
  }

  input, select, textarea, button { font-family: 'Rajdhani', sans-serif; font-size: 14px; outline: none; }

  ::-webkit-scrollbar { width: 3px; height: 3px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(0,212,255,0.3); border-radius: 2px; }

  table { border-collapse: collapse; width: 100%; }
  th {
    font-family: 'Space Mono', monospace;
    font-size: 10px;
    font-weight: 700;
    color: rgba(0,212,255,0.5);
    text-transform: uppercase;
    letter-spacing: .12em;
    padding: 10px 14px;
    text-align: left;
    border-bottom: 1px solid rgba(0,212,255,0.1);
    white-space: nowrap;
  }
  td {
    padding: 11px 14px;
    border-bottom: 1px solid rgba(255,255,255,0.03);
    color: #A8BCD4;
    vertical-align: middle;
    white-space: nowrap;
  }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: rgba(0,212,255,0.03); }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes scanline {
    0% { transform: translateY(-100%); }
    100% { transform: translateY(100vh); }
  }
  @keyframes pulse-border {
    0%, 100% { border-color: rgba(0,212,255,0.2); box-shadow: 0 0 0 rgba(0,212,255,0); }
    50% { border-color: rgba(0,212,255,0.5); box-shadow: 0 0 20px rgba(0,212,255,0.1); }
  }
  @keyframes glow-text {
    0%, 100% { text-shadow: 0 0 10px rgba(0,212,255,0.4); }
    50% { text-shadow: 0 0 20px rgba(0,212,255,0.8), 0 0 40px rgba(0,212,255,0.3); }
  }
  @keyframes flicker {
    0%, 95%, 100% { opacity: 1; }
    96% { opacity: 0.8; }
    97% { opacity: 1; }
    98% { opacity: 0.9; }
  }

  .fu { animation: fadeUp .3s ease both; }

  .scanline-overlay {
    position: fixed; inset: 0; pointer-events: none; z-index: 9999;
    background: repeating-linear-gradient(
      0deg,
      transparent,
      transparent 2px,
      rgba(0,0,0,0.03) 2px,
      rgba(0,0,0,0.03) 4px
    );
  }

  .holo-card {
    background: rgba(5,12,28,0.85);
    border: 1px solid rgba(0,212,255,0.15);
    border-radius: 4px;
    backdrop-filter: blur(10px);
    position: relative;
    overflow: hidden;
    transition: border-color .25s, box-shadow .25s;
  }
  .holo-card::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(0,212,255,0.6), transparent);
  }
  .holo-card:hover {
    border-color: rgba(0,212,255,0.35);
    box-shadow: 0 0 30px rgba(0,212,255,0.06), inset 0 0 30px rgba(0,212,255,0.02);
  }

  .corner-tag {
    position: absolute;
    width: 10px; height: 10px;
    border-color: rgba(0,212,255,0.5);
    border-style: solid;
  }
  .corner-tag.tl { top: -1px; left: -1px; border-width: 2px 0 0 2px; }
  .corner-tag.tr { top: -1px; right: -1px; border-width: 2px 2px 0 0; }
  .corner-tag.bl { bottom: -1px; left: -1px; border-width: 0 0 2px 2px; }
  .corner-tag.br { bottom: -1px; right: -1px; border-width: 0 2px 2px 0; }

  .nav-btn {
    padding: 7px 14px;
    border: none;
    background: transparent;
    color: rgba(150,175,210,0.6);
    font-family: 'Space Mono', monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: .1em;
    text-transform: uppercase;
    cursor: pointer;
    border-bottom: 2px solid transparent;
    transition: all .2s;
    white-space: nowrap;
  }
  .nav-btn:hover { color: #00D4FF; background: rgba(0,212,255,0.05); }
  .nav-btn.active {
    color: #00D4FF;
    border-bottom-color: #00D4FF;
    background: rgba(0,212,255,0.08);
    text-shadow: 0 0 10px rgba(0,212,255,0.6);
  }

  .cyber-input {
    width: 100%;
    background: rgba(0,10,30,0.8);
    border: 1px solid rgba(0,212,255,0.2);
    border-radius: 3px;
    padding: 9px 12px;
    color: #C8D8F0;
    font-family: 'Rajdhani', sans-serif;
    font-size: 14px;
    font-weight: 500;
    margin-top: 5px;
    transition: border-color .2s, box-shadow .2s;
  }
  .cyber-input:focus {
    border-color: rgba(0,212,255,0.6);
    box-shadow: 0 0 15px rgba(0,212,255,0.1), inset 0 0 10px rgba(0,212,255,0.03);
  }
  .cyber-input option { background: #050810; }

  .field-label {
    font-family: 'Space Mono', monospace;
    font-size: 10px;
    font-weight: 700;
    color: rgba(0,212,255,0.5);
    text-transform: uppercase;
    letter-spacing: .1em;
  }

  /* Grid bg */
  body::before {
    content: '';
    position: fixed;
    inset: 0;
    background-image:
      linear-gradient(rgba(0,212,255,0.025) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,212,255,0.025) 1px, transparent 1px);
    background-size: 40px 40px;
    pointer-events: none;
    z-index: 0;
  }
`;

// ─── Corner decorations ───────────────────────────────────────────────────────
const Corners = () => (
  <>
    <span className="corner-tag tl" />
    <span className="corner-tag tr" />
    <span className="corner-tag bl" />
    <span className="corner-tag br" />
  </>
);

// ─── Card ─────────────────────────────────────────────────────────────────────
const Card = ({ children, style = {} }) => (
  <div className="holo-card" style={{ position: "relative", ...style }}>
    <Corners />
    {children}
  </div>
);

// ─── Button ───────────────────────────────────────────────────────────────────
const Btn = ({ children, onClick, variant = "primary", sm, style = {}, disabled }) => {
  const v = {
    primary: {
      background: "linear-gradient(135deg, rgba(0,212,255,0.15), rgba(0,100,200,0.1))",
      color: "#00D4FF",
      border: "1px solid rgba(0,212,255,0.4)",
      boxShadow: "0 0 15px rgba(0,212,255,0.1)",
    },
    ghost: {
      background: "transparent",
      color: "rgba(150,175,210,0.7)",
      border: "1px solid rgba(255,255,255,0.1)",
    },
    danger: {
      background: "rgba(255,60,90,0.08)",
      color: "#FF3C5A",
      border: "1px solid rgba(255,60,90,0.3)",
    },
    green: {
      background: "rgba(0,255,136,0.08)",
      color: "#00FF88",
      border: "1px solid rgba(0,255,136,0.3)",
    },
  };
  return (
    <button onClick={onClick} disabled={disabled} style={{
      ...v[variant],
      borderRadius: 3,
      padding: sm ? "4px 10px" : "8px 18px",
      fontSize: sm ? 10 : 12,
      fontWeight: 700,
      fontFamily: "'Space Mono', monospace",
      letterSpacing: ".06em",
      cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? .4 : 1,
      transition: "all .2s",
      textTransform: "uppercase",
      ...style,
    }}>
      {children}
    </button>
  );
};

// ─── Field ────────────────────────────────────────────────────────────────────
const Field = ({ label, value, onChange, type = "text", options, placeholder, required }) => (
  <div style={{ marginBottom: 14 }}>
    <label className="field-label">
      {label}{required && <span style={{ color: "#FF3C5A" }}> *</span>}
    </label>
    {options
      ? <select value={value} onChange={e => onChange(e.target.value)} className="cyber-input">
          <option value="">— select —</option>
          {options.map(o => <option key={o}>{o}</option>)}
        </select>
      : type === "textarea"
      ? <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="cyber-input" style={{ resize: "vertical", minHeight: 64 }} />
      : <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="cyber-input" />
    }
  </div>
);

// ─── Modal ────────────────────────────────────────────────────────────────────
const Modal = ({ title, onClose, children }) => (
  <div style={{ position: "fixed", inset: 0, background: "rgba(0,5,20,0.85)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, backdropFilter: "blur(4px)" }}
    onClick={e => e.target === e.currentTarget && onClose()}>
    <div className="holo-card fu" style={{ width: "100%", maxWidth: 540, maxHeight: "90vh", overflow: "auto", padding: 28 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h3 style={{ fontFamily: "'Space Mono', monospace", fontSize: 13, fontWeight: 700, color: "#00D4FF", textTransform: "uppercase", letterSpacing: ".1em", textShadow: "0 0 10px rgba(0,212,255,0.5)" }}>{title}</h3>
        <Btn onClick={onClose} variant="ghost" sm>✕</Btn>
      </div>
      {children}
    </div>
  </div>
);

// ─── StatCard ─────────────────────────────────────────────────────────────────
function StatCard({ label, rawValue, prefix = "৳ ", suffix = "", color = "#00D4FF", icon, sub }) {
  const animated = useCounter(Math.round(rawValue || 0));
  return (
    <div className="holo-card" style={{ padding: "18px 20px", position: "relative", overflow: "hidden" }}>
      <Corners />
      <div style={{ position: "absolute", top: 0, right: 0, width: 60, height: 60, background: `radial-gradient(circle at top right, ${color}18, transparent 70%)`, pointerEvents: "none" }} />
      <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 9, fontWeight: 700, color: "rgba(0,212,255,0.45)", textTransform: "uppercase", letterSpacing: ".12em", marginBottom: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span>{label}</span>
        {icon && <span style={{ fontSize: 16 }}>{icon}</span>}
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, color, fontFamily: "'Space Mono', monospace", fontVariantNumeric: "tabular-nums", letterSpacing: "-.5px", textShadow: `0 0 15px ${color}60` }}>
        {prefix}{animated.toLocaleString("en-US")}{suffix}
      </div>
      {sub && <div style={{ fontSize: 11, color: "rgba(150,175,210,0.4)", marginTop: 4, fontFamily: "'Space Mono', monospace" }}>{sub}</div>}
    </div>
  );
}

// ─── Search / Filter ──────────────────────────────────────────────────────────
const Search = ({ value, onChange }) => (
  <div style={{ position: "relative", flex: 1, minWidth: 160, maxWidth: 260 }}>
    <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "rgba(0,212,255,0.4)", fontSize: 13 }}>⌕</span>
    <input value={value} onChange={e => onChange(e.target.value)} placeholder="Search…" className="cyber-input" style={{ paddingLeft: 30, marginTop: 0 }} />
  </div>
);

const FilterSelect = ({ value, onChange, options, all = "All" }) => (
  <select value={value} onChange={e => onChange(e.target.value)} className="cyber-input" style={{ width: "auto", marginTop: 0 }}>
    <option value="">{all}</option>
    {options.map(o => <option key={o}>{o}</option>)}
  </select>
);

const SectionHeader = ({ title, action }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 10 }}>
    <div>
      <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "rgba(0,212,255,0.4)", letterSpacing: ".2em", textTransform: "uppercase", marginBottom: 4 }}>// module</div>
      <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: 22, fontWeight: 700, color: "#E8F4FF", letterSpacing: ".02em" }}>{title}</h2>
    </div>
    {action}
  </div>
);

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function Dashboard({ data }) {
  const { projects, expenses, payments, transactions } = data;

  const totalIncome  = payments.reduce((s, p) => s + +(p.amount || 0), 0);
  const totalExp     = expenses.reduce((s, e) => s + +(e.amount || 0), 0);
  const myExp        = expenses.filter(e => e.paidBy === "Me").reduce((s, e) => s + +(e.amount || 0), 0);
  const pendingReimb = expenses.filter(e => e.reimbursable === "Yes" && e.reimbursed === "No").reduce((s, e) => s + +(e.amount || 0), 0);
  const active       = projects.filter(p => p.status === "Ongoing").length;

  const friendOwes = transactions.filter(t => t.settled === "No" && t.whoOwes === "Friend").reduce((s, t) => s + +(t.amount || 0), 0);
  const iOwe       = transactions.filter(t => t.settled === "No" && t.whoOwes === "Me").reduce((s, t) => s + +(t.amount || 0), 0);

  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return { label: d.toLocaleString("en", { month: "short" }).toUpperCase(), y: d.getFullYear(), m: d.getMonth() };
  });
  const mInc = months.map(m => payments.filter(p => { const d = new Date(p.date); return d.getFullYear() === m.y && d.getMonth() === m.m; }).reduce((s, p) => s + +(p.amount || 0), 0));
  const mExp = months.map(m => expenses.filter(e => { const d = new Date(e.date); return d.getFullYear() === m.y && d.getMonth() === m.m; }).reduce((s, e) => s + +(e.amount || 0), 0));
  const maxBar = Math.max(...mInc, ...mExp, 1);

  return (
    <div className="fu">
      <SectionHeader title="System Overview" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 10, marginBottom: 16 }}>
        <StatCard label="Total Income"    rawValue={totalIncome}            color="#00FF88" />
        <StatCard label="Total Expenses"  rawValue={totalExp}               color="#FF3C5A" />
        <StatCard label="Net Earnings"    rawValue={totalIncome - totalExp} color={totalIncome >= totalExp ? "#00FF88" : "#FF3C5A"} />
        <StatCard label="Pending Reimb."  rawValue={pendingReimb}           color="#FBD144" />
        <StatCard label="Active Projects" rawValue={active}                 color="#00D4FF" prefix="" suffix=" running" />
        <StatCard label="My Expenses"     rawValue={myExp}                  color="#B464FF" />
      </div>

      {/* Partner balance */}
      <Card style={{ padding: 20, marginBottom: 12 }}>
        <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 9, color: "rgba(0,212,255,0.4)", letterSpacing: ".15em", textTransform: "uppercase", marginBottom: 14 }}>// partner_balance</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10 }}>
          {[
            { label: "Friend owes me", val: friendOwes, color: "#00FF88" },
            { label: "I owe friend",   val: iOwe,       color: "#FF3C5A" },
            { label: "Net I receive",  val: friendOwes - iOwe, color: friendOwes >= iOwe ? "#00FF88" : "#FF3C5A" },
          ].map(({ label, val, color }) => (
            <div key={label} style={{ background: "rgba(0,10,30,0.6)", border: "1px solid rgba(0,212,255,0.1)", borderRadius: 3, padding: "14px 16px" }}>
              <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 9, color: "rgba(0,212,255,0.4)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".1em" }}>{label}</div>
              <AnimMoney value={val} color={color} />
            </div>
          ))}
        </div>
      </Card>

      {/* Chart */}
      <Card style={{ padding: 20 }}>
        <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 9, color: "rgba(0,212,255,0.4)", letterSpacing: ".15em", textTransform: "uppercase", marginBottom: 16 }}>// monthly_overview</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 120 }}>
          {months.map((m, i) => (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <div style={{ display: "flex", gap: 3, alignItems: "flex-end", height: 90 }}>
                <div style={{ width: 14, height: Math.max(3, (mInc[i] / maxBar) * 90), background: "linear-gradient(0deg, #00FF88, rgba(0,255,136,0.3))", borderRadius: "2px 2px 0 0", boxShadow: "0 0 8px rgba(0,255,136,0.4)", transition: "height .6s ease" }} title={money(mInc[i])} />
                <div style={{ width: 14, height: Math.max(3, (mExp[i] / maxBar) * 90), background: "linear-gradient(0deg, #FF3C5A, rgba(255,60,90,0.3))", borderRadius: "2px 2px 0 0", boxShadow: "0 0 8px rgba(255,60,90,0.4)", transition: "height .6s ease" }} title={money(mExp[i])} />
              </div>
              <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 9, color: "rgba(0,212,255,0.4)", letterSpacing: ".06em" }}>{m.label}</span>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
          <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "#00FF88", display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 10, height: 3, background: "#00FF88", borderRadius: 1, boxShadow: "0 0 5px #00FF88" }} />INCOME</span>
          <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "#FF3C5A", display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 10, height: 3, background: "#FF3C5A", borderRadius: 1, boxShadow: "0 0 5px #FF3C5A" }} />EXPENSES</span>
        </div>
      </Card>
    </div>
  );
}

function AnimMoney({ value, color }) {
  const n = useCounter(Math.round(value || 0));
  return <div style={{ fontSize: 18, fontWeight: 700, color, fontFamily: "'Space Mono', monospace", textShadow: `0 0 12px ${color}70` }}>৳ {n.toLocaleString("en-US")}</div>;
}

// ─── PROJECTS ─────────────────────────────────────────────────────────────────
const blankProject = () => ({ id: uid(), name: "", client: "", startDate: toDay(), endDate: "", status: "Pending", budget: "", expectedPayment: "", finalPayment: "", notes: "" });

function Projects({ data, setData }) {
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState("");
  const [fStat, setFStat] = useState("");

  const saveItem = item => {
    setData(d => {
      const arr = modal.mode === "add" ? [...d.projects, item] : d.projects.map(p => p.id === item.id ? item : p);
      return { ...d, projects: arr };
    });
    setModal(null);
  };
  const del = id => { if (confirm("Delete project?")) setData(d => ({ ...d, projects: d.projects.filter(p => p.id !== id) })); };

  const rows = data.projects
    .filter(p => !search || (p.name + p.client).toLowerCase().includes(search.toLowerCase()))
    .filter(p => !fStat || p.status === fStat);

  const totals = { budget: rows.reduce((s, p) => s + +(p.budget || 0), 0), received: rows.reduce((s, p) => s + +(p.finalPayment || 0), 0) };

  return (
    <div className="fu">
      <SectionHeader title="Projects" action={<Btn onClick={() => setModal({ mode: "add", item: blankProject() })}>+ New Project</Btn>} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 10, marginBottom: 16 }}>
        <StatCard label="Total Budget"   rawValue={totals.budget}   color="#00D4FF" />
        <StatCard label="Total Received" rawValue={totals.received} color="#00FF88" />
        <StatCard label="Projects"       rawValue={rows.length}     prefix="" suffix=" total" color="#B464FF" />
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <Search value={search} onChange={setSearch} />
        <FilterSelect value={fStat} onChange={setFStat} options={["Pending", "Ongoing", "Completed", "Paid"]} all="All status" />
      </div>
      <Card>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>Project</th><th>Client</th><th>Start</th><th>End</th><th>Status</th><th>Budget</th><th>Expected</th><th>Received</th><th>P / L</th><th></th></tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={10} style={{ textAlign: "center", color: "rgba(0,212,255,0.3)", padding: 40, fontFamily: "'Space Mono', monospace", fontSize: 11 }}>// no projects — add one above</td></tr>}
              {rows.map(p => {
                const pl = +(p.finalPayment || 0) - +(p.budget || 0);
                return (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 700, color: "#E8F4FF" }}>{p.name || "—"}</td>
                    <td style={{ color: "rgba(150,175,210,0.6)" }}>{p.client || "—"}</td>
                    <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "rgba(150,175,210,0.5)" }}>{fDate(p.startDate)}</td>
                    <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "rgba(150,175,210,0.5)" }}>{fDate(p.endDate)}</td>
                    <td><Pill label={p.status} /></td>
                    <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 12 }}>{money(p.budget)}</td>
                    <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 12, color: "rgba(150,175,210,0.5)" }}>{money(p.expectedPayment)}</td>
                    <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 12 }}>{money(p.finalPayment)}</td>
                    <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 12, fontWeight: 700, color: pl >= 0 ? "#00FF88" : "#FF3C5A", textShadow: `0 0 8px ${pl >= 0 ? "rgba(0,255,136,0.4)" : "rgba(255,60,90,0.4)"}` }}>{pl >= 0 ? "+" : ""}{money(pl)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <Btn sm variant="ghost" onClick={() => setModal({ mode: "edit", item: { ...p } })}>Edit</Btn>
                        <Btn sm variant="danger" onClick={() => del(p.id)}>Del</Btn>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      {modal && <Modal title={modal.mode === "add" ? "// new_project" : "// edit_project"} onClose={() => setModal(null)}><ProjectForm item={modal.item} onSave={saveItem} onClose={() => setModal(null)} /></Modal>}
    </div>
  );
}

function ProjectForm({ item, onSave, onClose }) {
  const [f, setF] = useState(item);
  const s = k => v => setF(x => ({ ...x, [k]: v }));
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
        <div style={{ gridColumn: "1/-1" }}><Field label="Project name" value={f.name} onChange={s("name")} required /></div>
        <Field label="Client" value={f.client} onChange={s("client")} />
        <Field label="Status" value={f.status} onChange={s("status")} options={["Pending", "Ongoing", "Completed", "Paid"]} />
        <Field label="Start date" value={f.startDate} onChange={s("startDate")} type="date" />
        <Field label="End date" value={f.endDate} onChange={s("endDate")} type="date" />
        <Field label="Budget (৳)" value={f.budget} onChange={s("budget")} type="number" />
        <Field label="Expected payment (৳)" value={f.expectedPayment} onChange={s("expectedPayment")} type="number" />
        <div style={{ gridColumn: "1/-1" }}><Field label="Final payment received (৳)" value={f.finalPayment} onChange={s("finalPayment")} type="number" /></div>
      </div>
      <Field label="Notes" value={f.notes} onChange={s("notes")} type="textarea" />
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn onClick={() => onSave(f)} disabled={!f.name}>Save</Btn>
      </div>
    </>
  );
}

// ─── EXPENSES ─────────────────────────────────────────────────────────────────
const EXP_TYPES = ["Transport", "Food", "Equipment", "Materials", "Software", "Internet", "Miscellaneous"];
const blankExp = () => ({ id: uid(), date: toDay(), project: "", type: "", paidBy: "Me", amount: "", reimbursable: "Yes", reimbursed: "No", receiptLink: "", notes: "" });

function Expenses({ data, setData }) {
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState("");
  const [fProject, setFProject] = useState("");
  const [fPaid, setFPaid] = useState("");

  const saveItem = item => {
    setData(d => {
      const arr = modal.mode === "add" ? [...d.expenses, item] : d.expenses.map(e => e.id === item.id ? item : e);
      return { ...d, expenses: arr };
    });
    setModal(null);
  };
  const del = id => { if (confirm("Delete expense?")) setData(d => ({ ...d, expenses: d.expenses.filter(e => e.id !== id) })); };

  const rows = [...data.expenses]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .filter(e => !search || (e.project + e.type + e.notes).toLowerCase().includes(search.toLowerCase()))
    .filter(e => !fProject || e.project === fProject)
    .filter(e => !fPaid || e.paidBy === fPaid);

  const total   = rows.reduce((s, e) => s + +(e.amount || 0), 0);
  const pending = rows.filter(e => e.reimbursable === "Yes" && e.reimbursed === "No").reduce((s, e) => s + +(e.amount || 0), 0);
  const pNames  = [...new Set(data.projects.map(p => p.name))];

  return (
    <div className="fu">
      <SectionHeader title="Expenses" action={<Btn onClick={() => setModal({ mode: "add", item: blankExp() })}>+ Add Expense</Btn>} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 10, marginBottom: 16 }}>
        <StatCard label="Total shown"    rawValue={total}   color="#FF3C5A" />
        <StatCard label="Pending reimb." rawValue={pending} color="#FBD144" />
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <Search value={search} onChange={setSearch} />
        <FilterSelect value={fProject} onChange={setFProject} options={pNames} all="All projects" />
        <FilterSelect value={fPaid} onChange={setFPaid} options={["Me", "Friend", "Company"]} all="All payers" />
      </div>
      <Card>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>Date</th><th>Project</th><th>Type</th><th>Paid by</th><th>Amount</th><th>Reimbursable</th><th>Reimbursed</th><th>Notes</th><th></th></tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={9} style={{ textAlign: "center", color: "rgba(0,212,255,0.3)", padding: 40, fontFamily: "'Space Mono', monospace", fontSize: 11 }}>// no expenses yet</td></tr>}
              {rows.map(e => (
                <tr key={e.id}>
                  <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "rgba(150,175,210,0.5)" }}>{fDate(e.date)}</td>
                  <td style={{ color: "#C8D8F0" }}>{e.project || "—"}</td>
                  <td><Pill label={e.type || "—"} /></td>
                  <td style={{ fontWeight: 600, color: "#E8F4FF" }}>{e.paidBy}</td>
                  <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 12, fontWeight: 700, color: "#FF3C5A" }}>{money(e.amount)}</td>
                  <td><Pill label={e.reimbursable || "No"} /></td>
                  <td><Pill label={e.reimbursed || "No"} /></td>
                  <td style={{ color: "rgba(150,175,210,0.4)", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis" }}>{e.notes}</td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <Btn sm variant="ghost" onClick={() => setModal({ mode: "edit", item: { ...e } })}>Edit</Btn>
                      <Btn sm variant="danger" onClick={() => del(e.id)}>Del</Btn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {modal && <Modal title={modal.mode === "add" ? "// new_expense" : "// edit_expense"} onClose={() => setModal(null)}><ExpenseForm item={modal.item} projectNames={pNames} onSave={saveItem} onClose={() => setModal(null)} /></Modal>}
    </div>
  );
}

function ExpenseForm({ item, projectNames, onSave, onClose }) {
  const [f, setF] = useState(item);
  const s = k => v => setF(x => ({ ...x, [k]: v }));
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
        <Field label="Date" value={f.date} onChange={s("date")} type="date" />
        <Field label="Project" value={f.project} onChange={s("project")} options={projectNames} />
        <Field label="Type" value={f.type} onChange={s("type")} options={EXP_TYPES} />
        <Field label="Paid by" value={f.paidBy} onChange={s("paidBy")} options={["Me", "Friend", "Company"]} />
        <Field label="Amount (৳)" value={f.amount} onChange={s("amount")} type="number" required />
        <Field label="Reimbursable?" value={f.reimbursable} onChange={s("reimbursable")} options={["Yes", "No"]} />
        <Field label="Reimbursed yet?" value={f.reimbursed} onChange={s("reimbursed")} options={["Yes", "No"]} />
        <Field label="Receipt / link" value={f.receiptLink} onChange={s("receiptLink")} placeholder="https://…" />
      </div>
      <Field label="Notes" value={f.notes} onChange={s("notes")} type="textarea" />
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn onClick={() => onSave(f)} disabled={!f.amount}>Save</Btn>
      </div>
    </>
  );
}

// ─── COMPANY PAYMENTS ─────────────────────────────────────────────────────────
const PAY_COVERS = ["Salary", "Transport", "Equipment Cost", "Bonus", "Reimbursement", "Other"];
const blankPay = () => ({ id: uid(), date: toDay(), project: "", amount: "", method: "", covers: "", pendingBalance: "", notes: "" });

function Payments({ data, setData }) {
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState("");

  const saveItem = item => {
    setData(d => {
      const arr = modal.mode === "add" ? [...d.payments, item] : d.payments.map(p => p.id === item.id ? item : p);
      return { ...d, payments: arr };
    });
    setModal(null);
  };
  const del = id => { if (confirm("Delete payment?")) setData(d => ({ ...d, payments: d.payments.filter(p => p.id !== id) })); };

  const rows = [...data.payments].sort((a, b) => new Date(b.date) - new Date(a.date))
    .filter(p => !search || (p.project + p.covers + p.notes).toLowerCase().includes(search.toLowerCase()));

  const total = rows.reduce((s, p) => s + +(p.amount || 0), 0);

  return (
    <div className="fu">
      <SectionHeader title="Company Payments" action={<Btn onClick={() => setModal({ mode: "add", item: blankPay() })}>+ Add Payment</Btn>} />
      <div style={{ marginBottom: 16 }}>
        <StatCard label="Total received" rawValue={total} color="#00FF88" />
      </div>
      <Search value={search} onChange={setSearch} />
      <Card style={{ marginTop: 12 }}>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>Date</th><th>Project</th><th>Amount</th><th>Method</th><th>Covers</th><th>Pending bal.</th><th>Notes</th><th></th></tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={8} style={{ textAlign: "center", color: "rgba(0,212,255,0.3)", padding: 40, fontFamily: "'Space Mono', monospace", fontSize: 11 }}>// no payments yet</td></tr>}
              {rows.map(p => (
                <tr key={p.id}>
                  <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "rgba(150,175,210,0.5)" }}>{fDate(p.date)}</td>
                  <td style={{ color: "#C8D8F0" }}>{p.project || "—"}</td>
                  <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 12, fontWeight: 700, color: "#00FF88", textShadow: "0 0 8px rgba(0,255,136,0.4)" }}>{money(p.amount)}</td>
                  <td style={{ color: "rgba(150,175,210,0.6)" }}>{p.method || "—"}</td>
                  <td><Pill label={p.covers || "—"} /></td>
                  <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 12, color: +(p.pendingBalance) > 0 ? "#FBD144" : "rgba(150,175,210,0.3)" }}>{money(p.pendingBalance)}</td>
                  <td style={{ color: "rgba(150,175,210,0.4)", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis" }}>{p.notes}</td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <Btn sm variant="ghost" onClick={() => setModal({ mode: "edit", item: { ...p } })}>Edit</Btn>
                      <Btn sm variant="danger" onClick={() => del(p.id)}>Del</Btn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {modal && <Modal title={modal.mode === "add" ? "// new_payment" : "// edit_payment"} onClose={() => setModal(null)}><PaymentForm item={modal.item} projectNames={data.projects.map(p => p.name)} onSave={saveItem} onClose={() => setModal(null)} /></Modal>}
    </div>
  );
}

function PaymentForm({ item, projectNames, onSave, onClose }) {
  const [f, setF] = useState(item);
  const s = k => v => setF(x => ({ ...x, [k]: v }));
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
        <Field label="Date" value={f.date} onChange={s("date")} type="date" />
        <Field label="Project" value={f.project} onChange={s("project")} options={projectNames} />
        <Field label="Amount (৳)" value={f.amount} onChange={s("amount")} type="number" required />
        <Field label="Method" value={f.method} onChange={s("method")} placeholder="bKash, Bank, Cash…" />
        <Field label="Covers" value={f.covers} onChange={s("covers")} options={PAY_COVERS} />
        <Field label="Pending balance (৳)" value={f.pendingBalance} onChange={s("pendingBalance")} type="number" />
      </div>
      <Field label="Notes" value={f.notes} onChange={s("notes")} type="textarea" />
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn onClick={() => onSave(f)} disabled={!f.amount}>Save</Btn>
      </div>
    </>
  );
}

// ─── PARTNER TRANSACTIONS ─────────────────────────────────────────────────────
const blankTx = () => ({ id: uid(), date: toDay(), whoPaid: "Me", whoOwes: "Friend", amount: "", reason: "", project: "", settled: "No", settlementDate: "", notes: "" });

function Transactions({ data, setData }) {
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState("");

  const saveItem = item => {
    setData(d => {
      const arr = modal.mode === "add" ? [...d.transactions, item] : d.transactions.map(t => t.id === item.id ? item : t);
      return { ...d, transactions: arr };
    });
    setModal(null);
  };
  const del = id => { if (confirm("Delete?")) setData(d => ({ ...d, transactions: d.transactions.filter(t => t.id !== id) })); };

  const rows = [...data.transactions].sort((a, b) => new Date(b.date) - new Date(a.date))
    .filter(t => !search || (t.reason + t.project).toLowerCase().includes(search.toLowerCase()));

  const unsettled  = rows.filter(t => t.settled === "No");
  const friendOwes = unsettled.filter(t => t.whoOwes === "Friend").reduce((s, t) => s + +(t.amount || 0), 0);
  const iOwe       = unsettled.filter(t => t.whoOwes === "Me").reduce((s, t) => s + +(t.amount || 0), 0);

  return (
    <div className="fu">
      <SectionHeader title="Partner Transactions" action={<Btn onClick={() => setModal({ mode: "add", item: blankTx() })}>+ Add Transaction</Btn>} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 10, marginBottom: 16 }}>
        <StatCard label="Friend owes me" rawValue={friendOwes}          color="#00FF88" />
        <StatCard label="I owe friend"   rawValue={iOwe}                color="#FF3C5A" />
        <StatCard label="Net I receive"  rawValue={friendOwes - iOwe}   color={friendOwes >= iOwe ? "#00FF88" : "#FF3C5A"} />
      </div>
      <Search value={search} onChange={setSearch} />
      <Card style={{ marginTop: 12 }}>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>Date</th><th>Who paid</th><th>Who owes</th><th>Amount</th><th>Reason</th><th>Project</th><th>Settled</th><th>Settlement date</th><th></th></tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={9} style={{ textAlign: "center", color: "rgba(0,212,255,0.3)", padding: 40, fontFamily: "'Space Mono', monospace", fontSize: 11 }}>// no transactions yet</td></tr>}
              {rows.map(t => (
                <tr key={t.id}>
                  <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "rgba(150,175,210,0.5)" }}>{fDate(t.date)}</td>
                  <td style={{ fontWeight: 600, color: "#E8F4FF" }}>{t.whoPaid}</td>
                  <td style={{ fontWeight: 600, color: "#E8F4FF" }}>{t.whoOwes}</td>
                  <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 12, fontWeight: 700, color: "#00D4FF" }}>{money(t.amount)}</td>
                  <td style={{ color: "#C8D8F0" }}>{t.reason || "—"}</td>
                  <td style={{ color: "rgba(150,175,210,0.5)" }}>{t.project || "—"}</td>
                  <td><Pill label={t.settled || "No"} /></td>
                  <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "rgba(150,175,210,0.4)" }}>{fDate(t.settlementDate)}</td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <Btn sm variant="ghost" onClick={() => setModal({ mode: "edit", item: { ...t } })}>Edit</Btn>
                      <Btn sm variant="danger" onClick={() => del(t.id)}>Del</Btn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {modal && <Modal title={modal.mode === "add" ? "// new_transaction" : "// edit_transaction"} onClose={() => setModal(null)}><TxForm item={modal.item} projectNames={data.projects.map(p => p.name)} onSave={saveItem} onClose={() => setModal(null)} /></Modal>}
    </div>
  );
}

function TxForm({ item, projectNames, onSave, onClose }) {
  const [f, setF] = useState(item);
  const s = k => v => setF(x => ({ ...x, [k]: v }));
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
        <Field label="Date" value={f.date} onChange={s("date")} type="date" />
        <Field label="Amount (৳)" value={f.amount} onChange={s("amount")} type="number" required />
        <Field label="Who paid" value={f.whoPaid} onChange={s("whoPaid")} options={["Me", "Friend"]} />
        <Field label="Who owes" value={f.whoOwes} onChange={s("whoOwes")} options={["Me", "Friend"]} />
        <Field label="Reason" value={f.reason} onChange={s("reason")} placeholder="Split cost, advance…" />
        <Field label="Project" value={f.project} onChange={s("project")} options={projectNames} />
        <Field label="Settled?" value={f.settled} onChange={s("settled")} options={["No", "Yes"]} />
        <Field label="Settlement date" value={f.settlementDate} onChange={s("settlementDate")} type="date" />
      </div>
      <Field label="Notes" value={f.notes} onChange={s("notes")} type="textarea" />
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn onClick={() => onSave(f)} disabled={!f.amount}>Save</Btn>
      </div>
    </>
  );
}

// ─── TIMELINE ────────────────────────────────────────────────────────────────
function Timeline({ data }) {
  const events = useMemo(() => {
    const list = [];
    data.projects.forEach(p => {
      if (p.startDate) list.push({ date: p.startDate, icon: "🚀", label: `Project started: ${p.name}`, sub: p.client, color: "#00D4FF" });
      if (p.endDate && p.status !== "Pending") list.push({ date: p.endDate, icon: "✅", label: `Project completed: ${p.name}`, sub: p.client, color: "#00FF88" });
    });
    data.expenses.forEach(e => list.push({ date: e.date, icon: "💸", label: `Expense — ${e.type} — ${money(e.amount)}`, sub: `${e.paidBy} · ${e.project}`, color: "#FF3C5A" }));
    data.payments.forEach(p => list.push({ date: p.date, icon: "💰", label: `Payment received — ${money(p.amount)}`, sub: `${p.covers} · ${p.project}`, color: "#00FF88" }));
    data.transactions.forEach(t => list.push({ date: t.date, icon: "🤝", label: `${t.whoPaid} paid ${money(t.amount)}, ${t.whoOwes} owes`, sub: t.reason, color: "#B464FF" }));
    return list.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [data]);

  return (
    <div className="fu">
      <SectionHeader title="Timeline" />
      {events.length === 0 && (
        <Card style={{ padding: 60, textAlign: "center" }}>
          <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "rgba(0,212,255,0.3)" }}>// no activity yet — start adding projects and transactions</div>
        </Card>
      )}
      <div style={{ position: "relative", paddingLeft: 36 }}>
        <div style={{ position: "absolute", left: 14, top: 8, bottom: 8, width: 1, background: "linear-gradient(180deg, rgba(0,212,255,0.5), rgba(0,212,255,0.1))" }} />
        {events.map((ev, i) => (
          <div key={i} style={{ position: "relative", marginBottom: 10 }}>
            <div style={{ position: "absolute", left: -26, top: 12, width: 24, height: 24, borderRadius: "50%", background: `${ev.color}15`, border: `1px solid ${ev.color}60`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, boxShadow: `0 0 10px ${ev.color}30` }}>{ev.icon}</div>
            <Card style={{ padding: "12px 16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontWeight: 600, fontSize: 14, color: "#E8F4FF" }}>{ev.label}</span>
                <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "rgba(0,212,255,0.4)", flexShrink: 0 }}>{fDate(ev.date)}</span>
              </div>
              {ev.sub && <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "rgba(150,175,210,0.4)", marginTop: 4 }}>{ev.sub}</div>}
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── SUMMARY ─────────────────────────────────────────────────────────────────
function Summary({ data }) {
  const { projects, expenses, payments, transactions } = data;
  const totalIncome = payments.reduce((s, p) => s + +(p.amount || 0), 0);
  const totalExp    = expenses.reduce((s, e) => s + +(e.amount || 0), 0);
  const myExp       = expenses.filter(e => e.paidBy === "Me").reduce((s, e) => s + +(e.amount || 0), 0);
  const friendExp   = expenses.filter(e => e.paidBy === "Friend").reduce((s, e) => s + +(e.amount || 0), 0);
  const pendReimb   = expenses.filter(e => e.reimbursable === "Yes" && e.reimbursed === "No").reduce((s, e) => s + +(e.amount || 0), 0);

  const csv = (rows, cols, name) => {
    const body = [cols.join(","), ...rows.map(r => cols.map(c => `"${(r[c] ?? "").toString().replace(/"/g, '""')}"`).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" }));
    a.download = name; a.click();
  };

  return (
    <div className="fu">
      <SectionHeader title="Summary & Export" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 10, marginBottom: 20 }}>
        <StatCard label="Total income"    rawValue={totalIncome}            color="#00FF88" />
        <StatCard label="Total expenses"  rawValue={totalExp}               color="#FF3C5A" />
        <StatCard label="Net earnings"    rawValue={totalIncome - totalExp} color={totalIncome >= totalExp ? "#00FF88" : "#FF3C5A"} />
        <StatCard label="My expenses"     rawValue={myExp}                  color="#00D4FF" />
        <StatCard label="Friend expenses" rawValue={friendExp}              color="#B464FF" />
        <StatCard label="Pending reimb."  rawValue={pendReimb}              color="#FBD144" />
      </div>

      <Card style={{ marginBottom: 16 }}>
        <div style={{ padding: "14px 16px", borderBottom: "1px solid rgba(0,212,255,0.08)", fontFamily: "'Space Mono', monospace", fontSize: 9, color: "rgba(0,212,255,0.4)", textTransform: "uppercase", letterSpacing: ".15em" }}>// project_pl</div>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>Project</th><th>Client</th><th>Budget</th><th>Expected</th><th>Received</th><th>P / L</th><th>Status</th></tr></thead>
            <tbody>
              {projects.length === 0 && <tr><td colSpan={7} style={{ textAlign: "center", color: "rgba(0,212,255,0.3)", padding: 30, fontFamily: "'Space Mono', monospace", fontSize: 11 }}>—</td></tr>}
              {projects.map(p => {
                const pl = +(p.finalPayment || 0) - +(p.budget || 0);
                return (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 700, color: "#E8F4FF" }}>{p.name}</td>
                    <td style={{ color: "rgba(150,175,210,0.6)" }}>{p.client}</td>
                    <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 12 }}>{money(p.budget)}</td>
                    <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 12, color: "rgba(150,175,210,0.5)" }}>{money(p.expectedPayment)}</td>
                    <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 12 }}>{money(p.finalPayment)}</td>
                    <td style={{ fontFamily: "'Space Mono', monospace", fontSize: 12, fontWeight: 700, color: pl >= 0 ? "#00FF88" : "#FF3C5A", textShadow: `0 0 8px ${pl >= 0 ? "rgba(0,255,136,0.4)" : "rgba(255,60,90,0.4)"}` }}>{pl >= 0 ? "+" : ""}{money(pl)}</td>
                    <td><Pill label={p.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card style={{ padding: 20 }}>
        <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 9, color: "rgba(0,212,255,0.4)", marginBottom: 14, textTransform: "uppercase", letterSpacing: ".15em" }}>// export_csv</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Btn variant="green" onClick={() => csv(projects, ["name","client","startDate","endDate","status","budget","expectedPayment","finalPayment","notes"], "projects.csv")}>Projects</Btn>
          <Btn variant="green" onClick={() => csv(expenses, ["date","project","type","paidBy","amount","reimbursable","reimbursed","receiptLink","notes"], "expenses.csv")}>Expenses</Btn>
          <Btn variant="green" onClick={() => csv(payments, ["date","project","amount","method","covers","pendingBalance","notes"], "payments.csv")}>Payments</Btn>
          <Btn variant="green" onClick={() => csv(transactions, ["date","whoPaid","whoOwes","amount","reason","project","settled","settlementDate","notes"], "transactions.csv")}>Transactions</Btn>
        </div>
      </Card>
    </div>
  );
}

// ─── NAV ─────────────────────────────────────────────────────────────────────
const TABS = [
  { id: "dashboard",    label: "Dashboard" },
  { id: "projects",     label: "Projects" },
  { id: "expenses",     label: "Expenses" },
  { id: "payments",     label: "Payments" },
  { id: "transactions", label: "Partners" },
  { id: "timeline",     label: "Timeline" },
  { id: "summary",      label: "Summary" },
];

// ─── ROOT ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [data, setDataRaw] = useState(load);
  const [tab, setTab] = useState("dashboard");

  const setData = updater => {
    setDataRaw(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      save(next); return next;
    });
  };

  const counts = { P: data.projects.length, E: data.expenses.length, $: data.payments.length, T: data.transactions.length };
  const countColors = { P: "#00D4FF", E: "#FF3C5A", $: "#00FF88", T: "#B464FF" };

  return (
    <>
      <style>{G}</style>
      <div className="scanline-overlay" />
      <div style={{ minHeight: "100vh", position: "relative", zIndex: 1 }}>
        <header style={{
          background: "rgba(5,8,16,0.95)",
          borderBottom: "1px solid rgba(0,212,255,0.15)",
          position: "sticky", top: 0, zIndex: 100,
          backdropFilter: "blur(10px)",
          boxShadow: "0 0 30px rgba(0,212,255,0.05)",
        }}>
          {/* top accent line */}
          <div style={{ height: 2, background: "linear-gradient(90deg, transparent, #00D4FF, #B464FF, transparent)" }} />
          <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 20px", display: "flex", alignItems: "center", height: 52, gap: 8 }}>
            {/* Logo */}
            <div style={{ marginRight: 12, flexShrink: 0 }}>
              <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 13, fontWeight: 700, color: "#00D4FF", letterSpacing: ".08em", textShadow: "0 0 15px rgba(0,212,255,0.7)", lineHeight: 1 }}>FIN<span style={{ color: "#B464FF" }}>TRACK</span></div>
              <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 8, color: "rgba(0,212,255,0.35)", letterSpacing: ".2em" }}>v3.0.0</div>
            </div>

            <nav style={{ display: "flex", flex: 1, overflowX: "auto" }}>
              {TABS.map(t => (
                <button key={t.id} className={`nav-btn${tab === t.id ? " active" : ""}`} onClick={() => setTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </nav>

            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
              {Object.entries(counts).map(([k, v]) => (
                <span key={k} style={{
                  fontFamily: "'Space Mono', monospace",
                  fontSize: 10, fontWeight: 700,
                  color: countColors[k],
                  background: countColors[k] + "18",
                  border: `1px solid ${countColors[k]}30`,
                  borderRadius: 3,
                  padding: "2px 7px",
                }}>
                  {k}:{v}
                </span>
              ))}
            </div>

            <Btn variant="danger" sm onClick={() => { if (confirm("Reset ALL data? This cannot be undone.")) { const d = empty(); save(d); setDataRaw(d); } }} style={{ marginLeft: 4, flexShrink: 0 }}>
              Reset
            </Btn>
          </div>
        </header>

        <main style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 20px" }}>
          {tab === "dashboard"    && <Dashboard    data={data} />}
          {tab === "projects"     && <Projects     data={data} setData={setData} />}
          {tab === "expenses"     && <Expenses     data={data} setData={setData} />}
          {tab === "payments"     && <Payments     data={data} setData={setData} />}
          {tab === "transactions" && <Transactions data={data} setData={setData} />}
          {tab === "timeline"     && <Timeline     data={data} />}
          {tab === "summary"      && <Summary      data={data} />}
        </main>
      </div>
    </>
  );
}
