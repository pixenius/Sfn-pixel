"use strict";
// Phase 6 — Contact Sheet Artifact Builder
// Redesigned as a prepress proof instrument: dark, dense, monospace-ruled.
const fs   = require("fs");
const path = require("path");

const dataPath = path.join(__dirname, "phase6-data.json");
const outPath  = path.join(__dirname, "phase6-artifact.html");

const { results, capturedAt } = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const captureDate = (capturedAt ?? "").substring(0, 10);

function escHtml(s) {
  return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

// --- Splits bar chart --------------------------------------------------------
function splitsHtml(splits, accentName) {
  if (!splits || splits.length === 0) return "<span class='muted'>—</span>";
  const maxVal = Math.max(...splits.map(s => s.value), 1);
  return splits.map(s => {
    const pct  = Math.max(2, (s.value / maxVal) * 100);
    const isDom = s.value === maxVal && s.value > 0;
    const isAcc = s.hue === accentName && accentName;
    const cls  = ["bar-col", isDom && "bar-dom", isAcc && "bar-acc"].filter(Boolean).join(" ");
    const label = s.hue.substring(0, 3).toUpperCase();
    return `<span class="${cls}" title="${s.hue}: ${s.value}"><span class="bar-fill" style="height:${pct.toFixed(1)}%"></span><span class="bar-val">${s.value}</span><span class="bar-label">${label}</span></span>`;
  }).join("");
}

// --- Plate filter chain label ------------------------------------------------
function filterChain(meta) {
  const m = (meta ?? "").match(/filters=([^\n]*)/);
  if (!m) return "";
  return `<span class='chain'>${escHtml(m[1].trim())}</span>`;
}

function blendLabel(meta) {
  const m = (meta ?? "").match(/blend=([^\n]*)/);
  if (!m) return "";
  const v = m[1].trim();
  return `<span class='blend ${v === "linear-burn" ? "blend-burn" : "blend-normal"}'>${escHtml(v)}</span>`;
}

function visLabel(meta) {
  const m = (meta ?? "").match(/visible=([^\n]*)/);
  if (!m) return "";
  return m[1].trim() === "true" ? "" : `<span class='badge-hidden'>hidden</span>`;
}

// --- Plate card --------------------------------------------------------------
function plateHtml(p) {
  const img = p.dataUrl
    ? `<img class="plate-img" src="${p.dataUrl}" alt="${escHtml(p.name)}" />`
    : `<div class="plate-img plate-img-missing">no render</div>`;
  return `
    <figure class="plate-card">
      ${img}
      <figcaption>
        <span class="plate-name">${escHtml(p.name)}</span>
        ${visLabel(p.meta)}
        <div class="plate-chain">${filterChain(p.meta)} ${blendLabel(p.meta)}</div>
      </figcaption>
    </figure>`;
}

// --- Scenario block ----------------------------------------------------------
function scenarioHtml(s, idx) {
  const isHighlight = !!s.highlight;
  const accentName = (s.plates ?? []).find(p =>
    !["WhiteBase","Gray","Gray1","Gray2","Black","White"].includes(p.name)
  )?.name ?? null;

  const splits    = splitsHtml(s.splits ?? [], accentName);
  const domHue    = (s.splits ?? []).reduce((best, cur) => cur.value > best.value ? cur : best, { hue: "—", value: -1 });
  const accentOk  = !accentName || accentName === domHue.hue;
  const accentBadge = accentName
    ? `<span class='accent-badge ${accentOk ? "accent-ok" : "accent-warn"}'>accent: ${escHtml(accentName)} ${accentOk ? "✓" : `≠ dominant (${escHtml(domHue.hue)})`}</span>`
    : "";

  const plateCards = (s.plates ?? []).map(plateHtml).join("\n");

  const expectedBanner = isHighlight ? `
    <div class="expected-banner">
      <span class="expected-icon">⚑</span>
      <span class="expected-text">${escHtml(s.expectedNote ?? "")}</span>
    </div>` : "";

  const modeTag = s.mode ? `<span class="mode-tag">${escHtml(s.mode)}</span>` : "";
  const desatTag = s.desaturate ? `<span class="mode-tag desat-tag">+desaturate</span>` : "";

  return `
  <section class="scenario ${isHighlight ? "scenario-crit" : ""}" id="s${idx}">
    <header class="scenario-head">
      <span class="scenario-num">PROOF ${String(idx + 1).padStart(2,"0")}</span>
      <span class="scenario-label">${escHtml(s.label)}</span>
      <span class="scenario-tags">${modeTag}${desatTag}</span>
      <span class="plate-count">${s.plates?.length ?? 0} plates</span>
    </header>
    ${expectedBanner}
    <div class="scenario-body">

      <div class="col-source">
        <div class="col-eyebrow">SOURCE</div>
        ${s.sourceDataUrl ? `<img class="source-img" src="${s.sourceDataUrl}" alt="source fixture" />` : `<div class="source-missing">—</div>`}
        <pre class="hist-pre">${escHtml(s.histText ?? "")}</pre>
      </div>

      <div class="col-splits">
        <div class="col-eyebrow">12-HUE SPLITS ${accentBadge}</div>
        <div class="splits-chart">${splits}</div>
      </div>

      <div class="col-plates">
        <div class="col-eyebrow">PLATES</div>
        <div class="plates-strip">${plateCards}</div>
      </div>

    </div>
  </section>`;
}

// --- TOC --------------------------------------------------------------------
function tocHtml() {
  return results.map((s, i) => {
    const flag = s.highlight ? "⚑ " : "";
    return `<a class="toc-link ${s.highlight ? "toc-crit" : ""}" href="#s${i}">${flag}${escHtml(s.label)}</a>`;
  }).join("\n");
}

// --- CSS --------------------------------------------------------------------
const css = `
/* ── Reset ───────────────────────────────────────────────────── */
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
img{display:block;max-width:100%}

/* ── Tokens ──────────────────────────────────────────────────── */
:root{
  --bg:       #0d0d10;
  --bg2:      #131317;
  --bg3:      #1c1c22;
  --border:   #2a2a34;
  --border2:  #3c3c48;
  --fg:       #d0d0da;
  --muted:    #666680;
  --amber:    #c8a020;
  --amber-lt: #e0b840;
  --amber-dim:#2e2500;
  --red:      #e05050;
  --red-dim:  #2c1010;
  --green:    #50b870;
  --mono: 'Courier New','Lucida Console',monospace;
  --sans: system-ui,-apple-system,'Segoe UI',sans-serif;
}

body{
  background:var(--bg);
  color:var(--fg);
  font-family:var(--sans);
  font-size:12px;
  line-height:1.55;
}

/* ── Page chrome ─────────────────────────────────────────────── */
.page-header{
  display:flex;align-items:baseline;justify-content:space-between;
  flex-wrap:wrap;gap:.5rem;
  padding:.75rem 1.25rem;
  border-bottom:1px solid var(--border);
  background:var(--bg2);
}
.page-title{
  font-family:var(--mono);
  font-size:.85rem;
  color:var(--amber-lt);
  letter-spacing:.08em;
  text-transform:uppercase;
}
.page-meta{
  font-family:var(--mono);
  font-size:.65rem;
  color:var(--muted);
  letter-spacing:.06em;
}

.disclaimer{
  padding:.625rem 1.25rem;
  background:var(--amber-dim);
  border-bottom:1px solid var(--amber);
  font-size:.7rem;
  color:#d4b050;
  line-height:1.45;
}
.disclaimer strong{color:var(--amber-lt);}

/* ── TOC ─────────────────────────────────────────────────────── */
.toc{
  display:flex;flex-wrap:wrap;gap:.25rem .75rem;
  padding:.5rem 1.25rem;
  border-bottom:1px solid var(--border);
  background:var(--bg2);
}
.toc-link{
  font-family:var(--mono);
  font-size:.6rem;
  color:var(--muted);
  text-decoration:none;
  letter-spacing:.04em;
}
.toc-link:hover{color:var(--amber-lt);}
.toc-crit{color:var(--amber)!important;}

/* ── Scenario ────────────────────────────────────────────────── */
.scenario{
  border-bottom:1px solid var(--border);
}
.scenario-crit{
  border-left:3px solid var(--amber);
}
.scenario-head{
  display:flex;align-items:center;flex-wrap:wrap;gap:.5rem;
  padding:.5rem 1.25rem;
  background:var(--bg2);
  border-bottom:1px solid var(--border);
  font-family:var(--mono);
  font-size:.65rem;
  letter-spacing:.06em;
}
.scenario-num{color:var(--muted);}
.scenario-label{
  flex:1;
  font-size:.75rem;
  color:var(--fg);
  letter-spacing:.03em;
}
.scenario-tags{display:flex;gap:.25rem;}
.mode-tag{
  background:var(--bg3);
  border:1px solid var(--border2);
  border-radius:2px;
  padding:0 .35rem;
  font-size:.6rem;
  color:var(--muted);
}
.desat-tag{color:var(--amber);border-color:var(--amber-dim);}
.plate-count{
  font-size:.6rem;
  color:var(--muted);
}

.expected-banner{
  display:flex;align-items:flex-start;gap:.5rem;
  padding:.45rem 1.25rem;
  background:var(--amber-dim);
  border-bottom:1px solid var(--amber);
  font-size:.7rem;
  color:#d4b050;
}
.expected-icon{color:var(--amber-lt);font-size:.85rem;line-height:1;}
.expected-text{line-height:1.4;}

.scenario-body{
  display:flex;
  gap:0;
  overflow-x:auto;
}
.col-source,.col-splits,.col-plates{
  padding:.625rem 1rem;
  border-right:1px solid var(--border);
}
.col-source{min-width:140px;max-width:180px;flex-shrink:0;}
.col-splits{min-width:260px;flex-shrink:0;}
.col-plates{flex:1;overflow-x:auto;}
.col-eyebrow{
  font-family:var(--mono);
  font-size:.55rem;
  letter-spacing:.1em;
  color:var(--muted);
  text-transform:uppercase;
  margin-bottom:.4rem;
}

/* ── Source ──────────────────────────────────────────────────── */
.source-img{
  width:120px;height:120px;
  object-fit:contain;
  image-rendering:pixelated;
  background:#fff;
  border:1px solid var(--border2);
  margin-bottom:.4rem;
}
.source-missing{
  width:120px;height:120px;
  background:var(--bg3);
  display:flex;align-items:center;justify-content:center;
  color:var(--muted);font-size:.65rem;
  margin-bottom:.4rem;
}
.hist-pre{
  font-family:var(--mono);
  font-size:.55rem;
  color:var(--muted);
  white-space:pre;
  overflow-x:auto;
  line-height:1.4;
}

/* ── Splits chart ────────────────────────────────────────────── */
.splits-chart{
  display:flex;
  align-items:flex-end;
  gap:3px;
  height:72px;
  padding-bottom:0;
}
.bar-col{
  display:flex;flex-direction:column;align-items:center;
  width:18px;flex-shrink:0;
  gap:1px;
  font-family:var(--mono);
  font-size:.48rem;
  color:var(--muted);
}
.bar-fill{
  width:14px;
  background:var(--border2);
  min-height:2px;
  transition:height .15s;
}
.bar-dom .bar-fill{background:var(--amber);}
.bar-acc .bar-fill{background:var(--amber-lt);}
.bar-dom,.bar-acc{color:var(--amber-lt);}
.bar-val{font-variant-numeric:tabular-nums;}
.bar-label{font-size:.44rem;letter-spacing:.04em;color:var(--muted);}
.bar-dom .bar-label{color:var(--amber);}

.accent-badge{
  font-family:var(--mono);
  font-size:.55rem;
  margin-left:.5rem;
  padding:0 .3rem;
  border-radius:2px;
  vertical-align:middle;
}
.accent-ok{background:#0d2a14;color:var(--green);}
.accent-warn{background:var(--red-dim);color:var(--red);}

/* ── Plates strip ────────────────────────────────────────────── */
.plates-strip{
  display:flex;
  flex-wrap:wrap;
  gap:.625rem;
}
.plate-card{
  display:flex;flex-direction:column;
  width:110px;flex-shrink:0;
}
.plate-img{
  width:110px;height:110px;
  object-fit:contain;
  image-rendering:pixelated;
  background:#f8f8f8;
  border:1px solid var(--border2);
  /* checkerboard for transparent areas */
  background-image:
    linear-gradient(45deg,#ccc 25%,transparent 25%),
    linear-gradient(-45deg,#ccc 25%,transparent 25%),
    linear-gradient(45deg,transparent 75%,#ccc 75%),
    linear-gradient(-45deg,transparent 75%,#ccc 75%);
  background-size:10px 10px;
  background-position:0 0,0 5px,5px -5px,-5px 0px;
}
.plate-img-missing{
  display:flex;align-items:center;justify-content:center;
  background:var(--bg3);color:var(--muted);font-size:.6rem;
}
figcaption{
  margin-top:.3rem;
  font-family:var(--mono);
  font-size:.6rem;
  color:var(--fg);
  line-height:1.35;
}
.plate-name{
  display:block;
  font-size:.65rem;
  font-weight:600;
  color:var(--amber-lt);
  letter-spacing:.03em;
}
.plate-chain{
  color:var(--muted);
  font-size:.52rem;
  margin-top:.15rem;
  display:flex;flex-wrap:wrap;gap:.2rem;align-items:center;
}
.chain{word-break:break-all;}
.blend{
  border-radius:2px;
  padding:0 .2rem;
  font-size:.5rem;
  flex-shrink:0;
}
.blend-burn{background:#1a0d22;color:#c084fc;}
.blend-normal{background:var(--bg3);color:var(--muted);}
.badge-hidden{
  font-size:.48rem;
  background:#141a0a;
  border:1px solid #3a4f1a;
  color:#8aaa50;
  border-radius:2px;
  padding:0 .25rem;
  margin-left:.25rem;
  vertical-align:middle;
}

/* ── Utilities ───────────────────────────────────────────────── */
.muted{color:var(--muted);}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`;

// --- Assemble ---------------------------------------------------------------
const html = `<title>Phase 6 Contact Sheet — Algorithmic Goldens Review</title>
<style>${css}</style>

<div class="page-header">
  <span class="page-title">SFN INK-SUITE / PHASE 6 / EXTENSION MODE PROOF SHEET</span>
  <span class="page-meta">Canvas 2D reference renders &bull; ${captureDate} &bull; ${results.length} scenarios</span>
</div>

<div class="disclaimer">
  <strong>⚠ Algorithmic goldens — Canvas 2D reference math, NOT WebGL output.</strong>
  Renders use TypeScript reference implementations (luminanceRef / bandInkRef), proven by unit tests.
  GPU behavior (LUMINANCE_FRAG / TONE_BAND_FRAG on real hardware; house-style UB on transparent pixels)
  is unconfirmed until Phase 8. Approving a row means <strong>"correct plate logic and math"</strong> — not pixel-for-pixel GPU parity.
</div>

<nav class="toc">${tocHtml()}</nav>

<main>
${results.map((s, i) => scenarioHtml(s, i)).join("\n")}
</main>`;

fs.writeFileSync(outPath, html, "utf8");
console.log(`Written: ${outPath} (${(fs.statSync(outPath).size / 1024).toFixed(0)} KB)`);
