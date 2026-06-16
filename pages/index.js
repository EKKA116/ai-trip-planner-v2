/**
 * pages/index.js
 * ===============
 * Travel Planner — Sectioned Results UI
 * Each section of the AI response is displayed as its own card
 * with an individual print button.
 */

import { useState, useRef } from "react";
import Head from "next/head";

// ── Interest options ──────────────────────────────────────────
const INTEREST_OPTIONS = [
  { id: "nature",      label: "Nature",      icon: "🌿" },
  { id: "photography", label: "Photography", icon: "📸" },
  { id: "food",        label: "Food",        icon: "🍜" },
  { id: "adventure",   label: "Adventure",   icon: "🧗" },
  { id: "culture",     label: "Culture",     icon: "🏛️" },
  { id: "shopping",    label: "Shopping",    icon: "🛍️" },
  { id: "beaches",     label: "Beaches",     icon: "🏖️" },
  { id: "history",     label: "History",     icon: "📜" },
];

// ── Section config: heading keyword → icon + accent color ─────
const SECTION_CONFIG = [
  { key: "overview",       icon: "🗺️", color: "#6366f1" },
  { key: "transport",      icon: "✈️", color: "#0ea5e9" },
  { key: "hotel",          icon: "🏨", color: "#8b5cf6" },
  { key: "food",           icon: "🍽️", color: "#f59e0b" },
  { key: "itinerary",      icon: "📅", color: "#10b981" },
  { key: "day",            icon: "📅", color: "#10b981" },
  { key: "interest",       icon: "⭐", color: "#ec4899" },
  { key: "recommendation", icon: "⭐", color: "#ec4899" },
  { key: "emergency",      icon: "🆘", color: "#ef4444" },
  { key: "budget",         icon: "💰", color: "#f97316" },
];

function getSectionConfig(heading) {
  const h = heading.toLowerCase();
  return SECTION_CONFIG.find((s) => h.includes(s.key)) || { icon: "📌", color: "#64748b" };
}

// ── Parse AI response into sections split by ## headings ──────
function parseSections(text) {
  if (!text) return [];
  const parts = text.split(/(?=##\s)/g).filter(Boolean);
  return parts.map((part) => {
    const lines = part.trim().split("\n");
    const heading = lines[0].replace(/^##\s*\d+\.\s*/, "").replace(/^##\s*/, "").trim();
    const content = lines.slice(1).join("\n").trim();
    return { heading, content };
  });
}

// ── Render markdown-like content into React elements ──────────
function renderLines(content) {
  const lines = content.split("\n");
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) { i++; continue; }

    if (line.startsWith("### ") || line.startsWith("#### ")) {
      const text = line.replace(/^#+\s*/, "");
      elements.push(<p key={i} className="sub-heading">{text}</p>);
    } else if (line === "---") {
      elements.push(<hr key={i} className="inner-divider" />);
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      // Collect consecutive bullet items into one <ul>
      const items = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith("- ") || lines[i].trim().startsWith("* "))
      ) {
        items.push(lines[i].trim().replace(/^[-*]\s/, ""));
        i++;
      }
      elements.push(
        <ul key={"ul-" + i} className="content-ul">
          {items.map((item, j) => (
            <li key={j} dangerouslySetInnerHTML={{ __html: boldify(item) }} />
          ))}
        </ul>
      );
      continue;
    } else {
      elements.push(
        <p key={i} dangerouslySetInnerHTML={{ __html: boldify(line) }} />
      );
    }
    i++;
  }
  return elements;
}

// Replace **text** → <strong>text</strong>
function boldify(str) {
  return str.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
}

// ── Print a single section in a new popup window ─────────────
function printSection(heading, content, tripMeta) {
  const win = window.open("", "_blank", "width=800,height=600");
  const htmlContent = content
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/^##.*\n?/gm, "")
    .replace(/^### (.+)/gm, '<p class="sub">$1</p>')
    .replace(/^- (.+)/gm, "<li>$1</li>")
    .replace(/(<li>[\s\S]*?<\/li>)/g, "<ul>$1</ul>")
    .replace(/<\/ul>\s*<ul>/g, "")
    .replace(/\n/g, "<br>");

  win.document.write(`
    <!DOCTYPE html><html><head>
      <title>${heading} — WanderAI</title>
      <style>
        body{font-family:Georgia,serif;padding:40px;max-width:680px;margin:0 auto;color:#111;line-height:1.7}
        h1{font-size:22px;margin-bottom:4px}
        .meta{color:#666;font-size:13px;margin-bottom:24px;border-bottom:1px solid #eee;padding-bottom:16px}
        p{font-size:15px;margin:8px 0}
        ul{padding-left:20px;margin:8px 0}
        li{font-size:15px;margin:4px 0}
        strong{font-weight:600}
        .sub{font-weight:600;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:#555;margin-top:16px}
        @media print{body{padding:20px}}
      </style>
    </head><body>
      <h1>${heading}</h1>
      <p class="meta">WanderAI &nbsp;|&nbsp; ${tripMeta}</p>
      ${htmlContent}
    </body></html>
  `);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); }, 400);
}

// ─────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────
export default function Home() {
  const [form, setForm] = useState({
    budget: "", members: "", source: "", destination: "",
    startDate: "", duration: "", interests: [],
  });
  const [loading, setLoading]     = useState(false);
  const [sections, setSections]   = useState([]);
  const [tripMeta, setTripMeta]   = useState("");
  const [error, setError]         = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const resultsRef = useRef(null);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function toggleInterest(id) {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(id)
        ? prev.interests.filter((i) => i !== id)
        : [...prev.interests, id],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSections([]);

    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to generate plan.");

      const parsed = parseSections(data.plan);
      setSections(parsed);
      setActiveTab(0);
      setTripMeta(
        `${form.source} → ${form.destination}  |  ${form.startDate}  |  ${form.duration}  |  ` +
        `${form.members} traveller(s)  |  ₹${Number(form.budget).toLocaleString("en-IN")}`
      );

      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setSections([]);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const hasPlan = sections.length > 0;
  const activeSection = sections[activeTab];
  const activeCfg = activeSection ? getSectionConfig(activeSection.heading) : null;

  return (
    <>
      <Head>
        <title>WanderAI — AI Travel Planner</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet" />
      </Head>

      <div className="app">

        {/* ══ HEADER ══════════════════════════════════════════ */}
        <header className="header">
          <div className="header-inner">
            <div className="logo">
              <span>✈️</span>
              <span className="logo-text">WanderAI</span>
            </div>
            {hasPlan && (
              <button className="btn-ghost" onClick={handleReset}>+ New Trip</button>
            )}
          </div>
        </header>

        <main className="main">

          {/* ══ FORM ══════════════════════════════════════════ */}
          {!hasPlan && (
            <div className="form-wrapper">
              <div className="hero">
                <div className="hero-pill">✨ AI-Powered</div>
                <h1 className="hero-title">Plan Your Perfect Trip</h1>
                <p className="hero-sub">Fill in your details and get a complete itinerary, hotels, food guide, and budget breakdown in seconds.</p>
              </div>

              <div className="card">
                <form onSubmit={handleSubmit} noValidate>

                  <div className="field-group">
                    <p className="group-label">📍 Where are you going?</p>
                    <div className="row2">
                      <div className="field">
                        <label>From</label>
                        <input type="text" name="source" placeholder="e.g. Hyderabad" value={form.source} onChange={handleChange} required />
                      </div>
                      <div className="field">
                        <label>To</label>
                        <input type="text" name="destination" placeholder="e.g. Goa" value={form.destination} onChange={handleChange} required />
                      </div>
                    </div>
                  </div>

                  <div className="field-group">
                    <p className="group-label">📅 When are you travelling?</p>
                    <div className="row2">
                      <div className="field">
                        <label>Start Date</label>
                        <input type="date" name="startDate" value={form.startDate} onChange={handleChange} min={new Date().toISOString().split("T")[0]} required />
                      </div>
                      <div className="field">
                        <label>Duration</label>
                        <input type="text" name="duration" placeholder="e.g. 5 days" value={form.duration} onChange={handleChange} required />
                      </div>
                    </div>
                  </div>

                  <div className="field-group">
                    <p className="group-label">💰 Budget & Group</p>
                    <div className="row2">
                      <div className="field">
                        <label>Total Budget (₹)</label>
                        <input type="number" name="budget" placeholder="e.g. 50000" value={form.budget} onChange={handleChange} min="1" required />
                      </div>
                      <div className="field">
                        <label>No. of Travellers</label>
                        <input type="number" name="members" placeholder="e.g. 2" value={form.members} onChange={handleChange} min="1" required />
                      </div>
                    </div>
                  </div>

                  <div className="field-group">
                    <p className="group-label">✨ Your Interests <span className="optional">(optional)</span></p>
                    <div className="chips-wrap">
                      {INTEREST_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={"chip" + (form.interests.includes(opt.id) ? " chip-on" : "")}
                          onClick={() => toggleInterest(opt.id)}
                        >
                          {opt.icon} {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {error && <div className="err-box">⚠️ {error}</div>}

                  <button type="submit" className="btn-submit" disabled={loading}>
                    {loading
                      ? <><span className="spin" /> Generating your plan...</>
                      : "✈️  Generate My Travel Plan"
                    }
                  </button>
                </form>
              </div>

              {loading && (
                <div className="card loading-card">
                  <div className="plane">✈️</div>
                  <p className="loading-msg">Our AI is crafting your perfect trip...</p>
                  <div className="loading-chips">
                    {["🔍 Researching", "🏨 Hotels", "📅 Itinerary", "💰 Budget"].map((s, i) => (
                      <span key={i} className="lchip" style={{ animationDelay: i * 0.25 + "s" }}>{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══ RESULTS ═══════════════════════════════════════ */}
          {hasPlan && (
            <div className="results" ref={resultsRef}>

              {/* Trip summary bar */}
              <div className="trip-bar card">
                <div>
                  <h2 className="trip-title">{form.source} → {form.destination}</h2>
                  <p className="trip-meta">
                    {form.startDate} · {form.duration} · {form.members} traveller{form.members > 1 ? "s" : ""} · ₹{Number(form.budget).toLocaleString("en-IN")}
                  </p>
                  {form.interests.length > 0 && (
                    <div className="trip-tags">
                      {form.interests.map((id) => {
                        const o = INTEREST_OPTIONS.find((x) => x.id === id);
                        return <span key={id} className="trip-tag">{o?.icon} {o?.label}</span>;
                      })}
                    </div>
                  )}
                </div>
                <div className="trip-actions">
                  <button className="btn-outline" onClick={() => window.print()}>🖨️ Print All</button>
                  <button className="btn-outline" onClick={handleReset}>+ New Trip</button>
                </div>
              </div>

              {/* Tab bar */}
              <div className="tab-scroll">
                <div className="tab-bar">
                  {sections.map((sec, idx) => {
                    const cfg = getSectionConfig(sec.heading);
                    return (
                      <button
                        key={idx}
                        className={"tab-btn" + (activeTab === idx ? " tab-active" : "")}
                        style={{ "--tc": cfg.color }}
                        onClick={() => setActiveTab(idx)}
                      >
                        {cfg.icon} {sec.heading.replace(/^\d+\.\s*/, "")}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active section card */}
              {activeSection && (
                <div className="sec-card card" style={{ "--accent": activeCfg.color }}>
                  <div className="sec-head">
                    <div className="sec-title-row">
                      <span className="sec-icon">{activeCfg.icon}</span>
                      <h3 className="sec-title">{activeSection.heading.replace(/^\d+\.\s*/, "")}</h3>
                    </div>
                    <button
                      className="btn-print"
                      onClick={() => printSection(activeSection.heading, activeSection.content, tripMeta)}
                    >
                      🖨️ Print this section
                    </button>
                  </div>

                  <div className="sec-body">
                    {renderLines(activeSection.content)}
                  </div>

                  <div className="sec-nav">
                    <button className="btn-nav" disabled={activeTab === 0} onClick={() => setActiveTab((t) => t - 1)}>← Prev</button>
                    <span className="nav-count">{activeTab + 1} / {sections.length}</span>
                    <button className="btn-nav" disabled={activeTab === sections.length - 1} onClick={() => setActiveTab((t) => t + 1)}>Next →</button>
                  </div>
                </div>
              )}

              {/* All sections overview grid */}
              <div className="overview">
                <p className="overview-label">All Sections</p>
                <div className="overview-grid">
                  {sections.map((sec, idx) => {
                    const cfg = getSectionConfig(sec.heading);
                    return (
                      <div
                        key={idx}
                        className={"ov-card" + (activeTab === idx ? " ov-active" : "")}
                        style={{ "--tc": cfg.color }}
                      >
                        <button
                          className="ov-main"
                          onClick={() => {
                            setActiveTab(idx);
                            resultsRef.current?.scrollIntoView({ behavior: "smooth" });
                          }}
                        >
                          <span className="ov-icon">{cfg.icon}</span>
                          <span className="ov-name">{sec.heading.replace(/^\d+\.\s*/, "")}</span>
                        </button>
                        <button
                          className="ov-print"
                          title="Print"
                          onClick={() => printSection(sec.heading, sec.content, tripMeta)}
                        >
                          🖨️
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}
        </main>

        <footer className="footer">Built with Next.js + OpenRouter AI · WanderAI</footer>
      </div>

      {/* ══════════════ ALL STYLES ══════════════════════════ */}
      <style jsx global>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html { scroll-behavior: smooth; }
        body {
          font-family: 'DM Sans', system-ui, sans-serif;
          background: #f5f4f0;
          color: #1a1a1a;
          -webkit-font-smoothing: antialiased;
        }
        input, button, select { font-family: inherit; }
      `}</style>

      <style jsx>{`
        .app { min-height: 100vh; display: flex; flex-direction: column; }

        /* Header */
        .header { background:#fff; border-bottom:1px solid #e8e5de; position:sticky; top:0; z-index:100; }
        .header-inner { max-width:960px; margin:0 auto; padding:14px 20px; display:flex; align-items:center; justify-content:space-between; }
        .logo { display:flex; align-items:center; gap:10px; font-size:1.4rem; }
        .logo-text { font-family:'Playfair Display',Georgia,serif; font-size:1.4rem; font-weight:700; letter-spacing:-0.02em; }
        .btn-ghost { background:none; border:1.5px solid #d5d2ca; border-radius:8px; color:#666; cursor:pointer; font-size:.875rem; font-weight:500; padding:8px 16px; transition:all .15s; }
        .btn-ghost:hover { border-color:#1a1a1a; color:#1a1a1a; }

        /* Main */
        .main { flex:1; max-width:960px; margin:0 auto; padding:36px 20px 72px; width:100%; }

        /* Form wrapper */
        .form-wrapper { max-width:660px; margin:0 auto; }
        .hero { text-align:center; margin-bottom:28px; }
        .hero-pill { display:inline-block; background:#fff8ec; border:1px solid #f0d090; border-radius:100px; color:#92600a; font-size:.72rem; font-weight:600; letter-spacing:.08em; padding:5px 14px; margin-bottom:14px; text-transform:uppercase; }
        .hero-title { font-family:'Playfair Display',Georgia,serif; font-size:clamp(1.9rem,5vw,2.8rem); font-weight:700; color:#1a1a1a; margin-bottom:10px; letter-spacing:-.02em; }
        .hero-sub { color:#666; font-size:.96rem; line-height:1.6; }

        /* Card */
        .card { background:#fff; border:1px solid #e8e5de; border-radius:16px; padding:28px; }

        /* Form internals */
        .field-group { margin-bottom:22px; }
        .group-label { font-size:.78rem; font-weight:600; color:#999; letter-spacing:.06em; text-transform:uppercase; margin-bottom:10px; }
        .optional { font-weight:400; text-transform:none; letter-spacing:0; color:#bbb; }
        .row2 { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
        .field { display:flex; flex-direction:column; gap:6px; }
        label { font-size:.82rem; font-weight:500; color:#666; }

        input[type="text"],
        input[type="number"],
        input[type="date"] {
          background:#faf9f7; border:1.5px solid #e0ddd6; border-radius:10px;
          color:#1a1a1a; font-size:.95rem; outline:none; padding:11px 14px;
          transition:border-color .15s, box-shadow .15s; width:100%; color-scheme:light;
        }
        input:focus { border-color:#f59e0b; box-shadow:0 0 0 3px rgba(245,158,11,.12); }
        input::placeholder { color:#bbb; }

        /* Interest chips */
        .chips-wrap { display:flex; flex-wrap:wrap; gap:8px; }
        .chip { background:#faf9f7; border:1.5px solid #e0ddd6; border-radius:100px; color:#666; cursor:pointer; font-size:.84rem; padding:7px 14px; transition:all .15s; }
        .chip:hover { border-color:#f59e0b; color:#1a1a1a; }
        .chip-on { background:#fff8ec; border-color:#f59e0b; color:#92600a; font-weight:500; }

        /* Error */
        .err-box { background:#fff5f5; border:1px solid #fecaca; border-radius:10px; color:#b91c1c; font-size:.9rem; margin-bottom:16px; padding:12px 16px; }

        /* Submit button */
        .btn-submit { background:#1a1a1a; border:none; border-radius:12px; color:#fff; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:8px; font-size:1rem; font-weight:600; margin-top:4px; padding:15px; transition:all .15s; width:100%; }
        .btn-submit:hover:not(:disabled) { background:#333; transform:translateY(-1px); }
        .btn-submit:disabled { opacity:.6; cursor:not-allowed; }

        /* Spinner */
        .spin { width:16px; height:16px; border:2px solid rgba(255,255,255,.3); border-top-color:#fff; border-radius:50%; display:inline-block; animation:spin .7s linear infinite; }
        @keyframes spin { to { transform:rotate(360deg); } }

        /* Loading card */
        .loading-card { margin-top:16px; text-align:center; padding:40px 28px; }
        .plane { font-size:2.4rem; display:inline-block; animation:fly 1.8s ease-in-out infinite alternate; }
        @keyframes fly { from{transform:translateX(-16px) rotate(-4deg)} to{transform:translateX(16px) rotate(4deg)} }
        .loading-msg { color:#666; margin:14px 0 20px; }
        .loading-chips { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; }
        .lchip { background:#f3f2ef; border-radius:100px; color:#888; font-size:.82rem; padding:5px 14px; animation:pulse 1.5s ease-in-out infinite; }
        @keyframes pulse { 0%,100%{opacity:.35} 50%{opacity:1} }

        /* ── RESULTS ─────────────────────────── */
        .results { width:100%; }

        /* Trip bar */
        .trip-bar { display:flex; align-items:flex-start; justify-content:space-between; gap:16px; margin-bottom:20px; flex-wrap:wrap; }
        .trip-title { font-family:'Playfair Display',Georgia,serif; font-size:1.45rem; font-weight:700; letter-spacing:-.02em; margin-bottom:4px; }
        .trip-meta { color:#666; font-size:.87rem; margin-bottom:10px; }
        .trip-tags { display:flex; flex-wrap:wrap; gap:6px; }
        .trip-tag { background:#fff8ec; border:1px solid #f0d090; border-radius:100px; color:#92600a; font-size:.77rem; padding:3px 10px; }
        .trip-actions { display:flex; gap:8px; flex-shrink:0; flex-wrap:wrap; }
        .btn-outline { background:none; border:1.5px solid #d5d2ca; border-radius:8px; color:#666; cursor:pointer; font-size:.84rem; font-weight:500; padding:8px 14px; transition:all .15s; white-space:nowrap; }
        .btn-outline:hover { border-color:#1a1a1a; color:#1a1a1a; }

        /* Tab bar */
        .tab-scroll { overflow-x:auto; margin-bottom:14px; scrollbar-width:none; -webkit-overflow-scrolling:touch; }
        .tab-scroll::-webkit-scrollbar { display:none; }
        .tab-bar { display:flex; gap:6px; min-width:max-content; padding:2px 0; }
        .tab-btn { background:#fff; border:1.5px solid #e0ddd6; border-radius:10px; color:#666; cursor:pointer; font-size:.82rem; font-weight:500; padding:8px 14px; transition:all .15s; white-space:nowrap; }
        .tab-btn:hover { border-color:var(--tc); color:#1a1a1a; }
        .tab-active { border-color:var(--tc); border-width:2px; color:#1a1a1a; font-weight:600; box-shadow:0 2px 8px rgba(0,0,0,.06); }

        /* Section card */
        .sec-card { border-top:4px solid var(--accent); padding:0; overflow:hidden; margin-bottom:20px; }

        .sec-head { display:flex; align-items:center; justify-content:space-between; padding:20px 28px 16px; border-bottom:1px solid #f0ede8; gap:12px; flex-wrap:wrap; }
        .sec-title-row { display:flex; align-items:center; gap:12px; }
        .sec-icon { font-size:1.5rem; }
        .sec-title { font-family:'Playfair Display',Georgia,serif; font-size:1.2rem; font-weight:700; letter-spacing:-.01em; }

        .btn-print { background:#f8f7f4; border:1.5px solid #e0ddd6; border-radius:8px; color:#666; cursor:pointer; font-size:.82rem; font-weight:500; padding:7px 13px; transition:all .15s; white-space:nowrap; flex-shrink:0; }
        .btn-print:hover { border-color:#1a1a1a; color:#1a1a1a; background:#fff; }

        /* Section body content */
        .sec-body { padding:24px 28px; line-height:1.75; }
        .sec-body :global(p) { color:#444; font-size:.94rem; margin:8px 0; }
        .sec-body :global(.sub-heading) { color:#1a1a1a; font-size:.8rem; font-weight:600; letter-spacing:.06em; margin:18px 0 8px; text-transform:uppercase; }
        .sec-body :global(.content-ul) { list-style:none; margin:8px 0; padding:0; }
        .sec-body :global(.content-ul li) { color:#444; font-size:.92rem; padding:6px 0 6px 22px; position:relative; border-bottom:1px solid #f5f3f0; }
        .sec-body :global(.content-ul li:last-child) { border-bottom:none; }
        .sec-body :global(.content-ul li::before) { content:"→"; position:absolute; left:0; color:var(--accent); font-size:.85rem; }
        .sec-body :global(strong) { color:#1a1a1a; font-weight:600; }
        .sec-body :global(.inner-divider) { border:none; border-top:1px solid #f0ede8; margin:12px 0; }

        /* Prev/Next */
        .sec-nav { display:flex; align-items:center; justify-content:space-between; padding:14px 28px; border-top:1px solid #f0ede8; background:#faf9f7; }
        .btn-nav { background:none; border:1.5px solid #e0ddd6; border-radius:8px; color:#555; cursor:pointer; font-size:.84rem; font-weight:500; padding:7px 16px; transition:all .15s; }
        .btn-nav:hover:not(:disabled) { border-color:#1a1a1a; color:#1a1a1a; }
        .btn-nav:disabled { opacity:.3; cursor:not-allowed; }
        .nav-count { font-size:.82rem; color:#aaa; }

        /* Overview grid */
        .overview { margin-top:4px; }
        .overview-label { font-size:.74rem; font-weight:600; color:#bbb; letter-spacing:.08em; text-transform:uppercase; margin-bottom:10px; }
        .overview-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(175px,1fr)); gap:8px; }

        .ov-card { background:#fff; border:1.5px solid #e8e5de; border-radius:12px; display:flex; align-items:center; overflow:hidden; transition:border-color .15s; }
        .ov-card:hover { border-color:var(--tc); }
        .ov-active { border-color:var(--tc); border-width:2px; }
        .ov-main { background:none; border:none; cursor:pointer; display:flex; align-items:center; gap:8px; flex:1; font-size:.82rem; font-weight:500; padding:11px 12px; text-align:left; color:#444; min-width:0; }
        .ov-active .ov-main { color:#1a1a1a; font-weight:600; }
        .ov-icon { font-size:1rem; flex-shrink:0; }
        .ov-name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .ov-print { background:none; border:none; border-left:1px solid #f0ede8; color:#bbb; cursor:pointer; font-size:.9rem; padding:11px 10px; transition:all .15s; flex-shrink:0; }
        .ov-print:hover { background:#f8f7f4; color:#555; }

        /* Footer */
        .footer { text-align:center; padding:22px 20px; color:#bbb; font-size:.82rem; border-top:1px solid #e8e5de; background:#fff; }

        /* Print */
        @media print {
          .header,.trip-actions,.tab-scroll,.sec-nav,.overview,.btn-print,.footer,.hero { display:none !important; }
          .sec-card { box-shadow:none; border:1px solid #ddd; page-break-inside:avoid; }
          body { background:white !important; }
        }

        /* Mobile */
        @media (max-width:600px) {
          .card { padding:20px; }
          .row2 { grid-template-columns:1fr; }
          .trip-bar { padding:18px 20px; }
          .trip-title { font-size:1.15rem; }
          .sec-head { padding:16px 18px 14px; }
          .sec-body { padding:18px 18px; }
          .sec-nav { padding:12px 18px; }
          .overview-grid { grid-template-columns:1fr 1fr; }
        }
      `}</style>
    </>
  );
}