import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, getDoc, updateDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const fs = getFirestore(initializeApp(firebaseConfig));
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);

const DIN = ["Gospel", "Country", "New R&B", "Old school R&B", "80's", "90's", "Jazz", "Instrumental", "Up-tempo"];
const PAR = ["Gospel", "Country", "R&B", "80's", "90's", "2000's", "Reggae", "Hip-hop", "Pop", "Top 40", "Rock"];
const EV0 = ["Wedding ceremony", "Guests arrive at reception", "Bridal party introductions", "Couple's entrance", "First dance", "Father/daughter dance", "Mother/son dance", "Dinner / prayer", "Toasts", "Cake cutting", "Bouquet toss", "Garter removal", "Garter toss", "Dancing", "Last dance"];
const CER0 = ["Parents / grandparents walk", "Officiant / groom walk", "Bridal party entrance", "Bride entrance", "Recessional exit walk"];
const defEv = () => EV0.map(n => ({ id: uid(), name: n, time: "", song: "" }));
const defCer = () => CER0.map(n => ({ id: uid(), name: n, song: "" }));
const defPairs = () => Array.from({ length: 4 }, () => ({ id: uid(), b: "", bs: "", g: "", gs: "" }));

const st = { info: {}, party: {}, timeline: null, ceremony: null, songs: [] };
let ref = null;
const pend = {};      // field path -> value waiting to be written
let timer = null, saving = 0, chain = Promise.resolve();
const setStatus = t => { $("#status").textContent = t; };

/* ---------- saving ---------- */
function flush() {
  const data = { ...pend };
  for (const k in pend) delete pend[k];
  if (!Object.keys(data).length) return;
  saving++; setStatus("Saving…");
  chain = chain.then(() => updateDoc(ref, data)).then(() => {
    saving--; if (!saving) setStatus("All changes saved · " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
  }).catch(() => { saving--; setStatus("Couldn't save just now. Check your connection — your last change may not have stuck."); });
}
function put(path, value, delay = 600) {
  pend[path] = value; clearTimeout(timer); timer = setTimeout(flush, delay); hero();
}
function setField(group, k, v, delay) { st[group][k] = v; put(group + "." + k, v, delay); }
const clone = a => a.map(r => ({ ...r }));

/* ---------- simple fields ---------- */
document.querySelectorAll("[data-k]").forEach(el => el.addEventListener("input", () => setField("info", el.dataset.k, el.value)));
document.querySelectorAll("[data-p]").forEach(el => el.addEventListener("input", () => setField("party", el.dataset.p, el.value)));
function fillFields() {
  document.querySelectorAll("[data-k]").forEach(el => { if (el !== document.activeElement) el.value = st.info[el.dataset.k] ?? ""; });
  document.querySelectorAll("[data-p]").forEach(el => { if (el !== document.activeElement) el.value = st.party[el.dataset.p] ?? ""; });
}

/* ---------- genre chips ---------- */
function chips(id, list, key) {
  const sel = st.info[key] || [];
  $(id).innerHTML = list.map(g => `<button type="button" class="chip" aria-pressed="${sel.includes(g)}" data-g="${esc(g)}">${esc(g)}</button>`).join("");
}
function bindChips(id, key) {
  $(id).addEventListener("click", e => {
    const b = e.target.closest(".chip"); if (!b) return;
    const g = b.dataset.g, cur = [...(st.info[key] || [])], i = cur.indexOf(g);
    i < 0 ? cur.push(g) : cur.splice(i, 1);
    b.setAttribute("aria-pressed", i < 0); setField("info", key, cur, 0);
  });
}

/* ---------- row lists ---------- */
const inside = box => box.contains(document.activeElement);
const dirty = {};
const ctl = (i, n) => `<div class="ctl"><button class="ic" type="button" data-a="up" aria-label="Move up" ${i === 0 ? "disabled" : ""}>↑</button><button class="ic" type="button" data-a="dn" aria-label="Move down" ${i === n - 1 ? "disabled" : ""}>↓</button><button class="ic" type="button" data-a="rm" aria-label="Remove">×</button></div>`;
function renderPairs(force) {
  const box = $("#pairs"); if (!force && inside(box)) { dirty.pairs = 1; return; }
  const p = st.party.pairs || defPairs();
  box.innerHTML = p.map((r, i) => `<div class="row pair" data-i="${i}"><div class="num">${i + 1}</div>
   <div><input data-f="b" value="${esc(r.b)}" aria-label="Bridesmaid ${i + 1}" placeholder="Bridesmaid"><input class="say" data-f="bs" value="${esc(r.bs)}" placeholder="Say it like…" aria-label="Bridesmaid ${i + 1} pronunciation"></div>
   <div class="g"><input data-f="g" value="${esc(r.g)}" aria-label="Groomsman ${i + 1}" placeholder="Groomsman"><input class="say" data-f="gs" value="${esc(r.gs)}" placeholder="Say it like…" aria-label="Groomsman ${i + 1} pronunciation"></div>
   ${ctl(i, p.length)}</div>`).join("");
}
function renderRows(kind, force) {
  const box = $(kind === "timeline" ? "#evs" : "#cers"); if (!force && inside(box)) { dirty[kind] = 1; return; }
  const list = st[kind] || (kind === "timeline" ? defEv() : defCer());
  box.innerHTML = list.map((r, i) => `<div class="row ${kind === "timeline" ? "ev" : "cer"}" data-i="${i}"><div class="num">${i + 1}</div>
   <input data-f="name" value="${esc(r.name)}" aria-label="Moment ${i + 1}">
   ${kind === "timeline" ? `<input type="time" data-f="time" value="${esc(r.time)}" aria-label="Start time for ${esc(r.name)}">` : ""}
   <input data-f="song" value="${esc(r.song)}" placeholder="Artist – song" aria-label="Song for ${esc(r.name)}">
   ${ctl(i, list.length)}</div>`).join("");
}
function getList(kind) {
  if (kind === "pairs") { if (!st.party.pairs) st.party.pairs = defPairs(); return st.party.pairs; }
  if (!st[kind]) st[kind] = kind === "timeline" ? defEv() : defCer(); return st[kind];
}
function saveList(kind) {
  if (kind === "pairs") put("party.pairs", clone(st.party.pairs), 500);
  else put(kind, clone(st[kind]), 500);
}
const rerender = (kind, force) => kind === "pairs" ? renderPairs(force) : renderRows(kind, force);
function bindRows(kind, sel, addSel, blank) {
  const box = $(sel);
  box.addEventListener("input", e => {
    const f = e.target.dataset.f; if (!f) return;
    const i = +e.target.closest(".row").dataset.i, L = getList(kind);
    L[i] = { ...L[i], [f]: e.target.value }; saveList(kind);
  });
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const a = b.dataset.a, i = +b.closest(".row").dataset.i, L = getList(kind);
    let j = i;
    if (a === "rm") { L.splice(i, 1); j = Math.min(i, L.length - 1); }
    else { j = a === "up" ? i - 1 : i + 1; if (j < 0 || j >= L.length) return;[L[i], L[j]] = [L[j], L[i]]; }
    saveList(kind); rerender(kind, true);
    const nb = box.querySelector(`.row[data-i="${j}"] [data-a="${a}"]`); nb && !nb.disabled && nb.focus();
  });
  box.addEventListener("focusout", () => setTimeout(() => { if (dirty[kind] && !inside(box)) { dirty[kind] = 0; rerender(kind); } }, 0));
  $(addSel).addEventListener("click", () => {
    getList(kind).push({ id: uid(), ...blank }); saveList(kind); rerender(kind, true);
    const rows = box.querySelectorAll(".row"); rows[rows.length - 1]?.querySelector("input")?.focus();
  });
}

/* ---------- songs ---------- */
function saveSongs(delay = 600) { put("songs", clone(st.songs), delay); }
document.querySelectorAll("[data-list]").forEach(c => {
  c.insertAdjacentHTML("beforeend", `<form class="sf"><input name="a" placeholder="Artist" aria-label="Artist"><input name="t" placeholder="Song title or link" aria-label="Song title"><button class="btn" type="submit">Add</button></form><ul class="sl"></ul>`);
  const f = c.querySelector("form"), list = c.dataset.list, ul = c.querySelector("ul");
  f.addEventListener("submit", e => {
    e.preventDefault(); const a = f.a.value.trim(), t = f.t.value.trim(); if (!a && !t) return;
    st.songs.push({ id: uid(), list, artist: a, title: t }); f.reset(); f.a.focus(); saveSongs(0); renderSongs(true);
  });
  ul.addEventListener("input", e => {
    const li = e.target.closest("li"), k = e.target.dataset.f; if (!li || !k) return;
    const s = st.songs.find(x => x.id === li.dataset.id); if (s) { s[k] = e.target.value; saveSongs(); }
  });
  ul.addEventListener("click", e => {
    const b = e.target.closest("[data-a=rm]"); if (!b) return;
    st.songs = st.songs.filter(s => s.id !== b.closest("li").dataset.id); saveSongs(0); renderSongs(true);
  });
  ul.addEventListener("focusout", () => setTimeout(() => { if (dirty.songs && !inside(ul)) { dirty.songs = 0; renderSongs(); } }, 0));
});
function renderSongs(force) {
  document.querySelectorAll("[data-list]").forEach(c => {
    const ul = c.querySelector("ul"); if (!force && inside(ul)) { dirty.songs = 1; return; }
    const items = st.songs.filter(s => s.list === c.dataset.list);
    c.querySelector(".cnt").textContent = items.length ? items.length + (items.length === 1 ? " song" : " songs") : "";
    ul.innerHTML = items.length ? items.map(s => `<li data-id="${esc(s.id)}"><input data-f="artist" value="${esc(s.artist)}" aria-label="Artist"><input data-f="title" value="${esc(s.title)}" aria-label="Song"><button class="ic" type="button" data-a="rm" aria-label="Remove song">×</button></li>`).join("")
      : `<li class="empty" style="display:block">No songs yet.</li>`;
  });
}

/* ---------- header: name, countdown, progress ---------- */
function hero() {
  const i = st.info, p = st.party;
  $("#hName").textContent = i.couple?.trim() || "Your wedding plan";
  const meta = []; let d = null;
  if (i.date) { const [y, m, dd] = i.date.split("-").map(Number); d = new Date(y, m - 1, dd); meta.push(d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" })); }
  if (i.time) { const [h, mm] = i.time.split(":").map(Number); meta.push(new Date(2000, 0, 1, h, mm).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })); }
  if (i.location) meta.push(i.location);
  $("#hMeta").textContent = meta.length ? meta.join(" · ") : "Add your date and venue below to get started.";
  if (d) {
    const t = new Date(); t.setHours(0, 0, 0, 0); const n = Math.round((d - t) / 864e5);
    $("#hDays").textContent = n === 0 ? "Today" : String(Math.abs(n));
    $("#hDaysL").textContent = n > 1 ? "days to go" : n === 1 ? "day to go" : n === 0 ? "is the day" : "days since the wedding";
  } else { $("#hDays").textContent = "–"; $("#hDaysL").textContent = "days to go"; }
  const pairs = p.pairs || [], ev = st.timeline || [];
  const checks = [i.couple, i.date, i.time, i.location, i.coordinator, (i.dinnerGenres || []).length || i.dinnerOther, (i.partyGenres || []).length || i.partyOther,
    p.bParents || p.gParents, pairs.some(r => r.b || r.g), p.moh || p.bestMan, p.announce, ev.some(r => r.time), ev.some(r => r.song),
    st.songs.some(s => s.list === "dinner"), st.songs.some(s => s.list === "dance")];
  const pct = Math.round(100 * checks.filter(Boolean).length / checks.length);
  $("#hPct").textContent = pct + "%"; $("#hBar").style.width = pct + "%";
}
function renderAll() {
  fillFields(); chips("#g-dinner", DIN, "dinnerGenres"); chips("#g-party", PAR, "partyGenres");
  renderPairs(); renderRows("timeline"); renderRows("ceremony"); renderSongs(); hero();
}

/* ---------- printable day-of sheet ---------- */
function sheet() {
  const i = st.info, p = st.party, e = esc, ev = st.timeline || defEv(), ce = st.ceremony || [];
  const nm = (n, s) => e(n) + (s ? ` <em>(say: ${e(s)})</em>` : "");
  const songs = l => { const it = st.songs.filter(s => s.list === l); return it.length ? `<ol>${it.map(s => `<li>${e(s.artist)}${s.artist && s.title ? " – " : ""}${e(s.title)}</li>`).join("")}</ol>` : "<p>None</p>"; };
  return `<!doctype html><html><head><meta charset="utf-8"><title>${e(i.couple || "Wedding")} – day-of sheet</title><style>
body{font:12pt/1.4 Georgia,serif;color:#111;max-width:7.5in;margin:.4in auto}h1{margin:0}h2{border-bottom:2px solid #e8262c;color:#e8262c;margin-top:22px;font-size:15pt}
table{width:100%;border-collapse:collapse}td,th{border:1px solid #bbb;padding:5px 7px;text-align:left;vertical-align:top}th{background:#f3f3f3}em{color:#555}.cols{columns:2;column-gap:24px}
img{height:56px}@media print{h2{break-after:avoid}tr{break-inside:avoid}}</style></head><body>
<img src="${new URL("logo.png", location.href)}" onerror="this.remove()" alt="">
<p style="margin:0;color:#e8262c">Clean Vibes Entertainment · Wedding music planner</p><h1>${e(i.couple || "")}</h1>
<table style="margin-top:10px"><tr><th>Date &amp; time</th><td>${e(i.date || "")} ${e(i.time || "")}</td><th>Guests</th><td>${e(i.guests || "")}</td></tr>
<tr><th>Location</th><td colspan="3">${e(i.location || "")}</td></tr><tr><th>Coordinator</th><td colspan="3">${e(i.coordinator || "")} ${e(i.coordPhone || "")}</td></tr></table>
<h2>Music</h2><p><b>Dinner:</b> ${e([...(i.dinnerGenres || []), i.dinnerOther].filter(Boolean).join(", "))}<br><b>Party:</b> ${e([...(i.partyGenres || []), i.partyOther].filter(Boolean).join(", "))}</p>${i.notes ? `<p><b>Notes:</b> ${e(i.notes)}</p>` : ""}
<h2>Introductions (in order)</h2><table><tr><th>Bride side</th><th>Groom side</th></tr>
<tr><td>Grandparents: ${e(p.bGrand || "")}</td><td>Grandparents: ${e(p.gGrand || "")}</td></tr><tr><td>Parents: ${e(p.bParents || "")}</td><td>Parents: ${e(p.gParents || "")}</td></tr>
${(p.pairs || []).filter(r => r.b || r.g).map((r, k) => `<tr><td>${k + 1}. ${nm(r.b, r.bs)}</td><td>${nm(r.g, r.gs)}</td></tr>`).join("")}
<tr><td>Maid/matron of honor: ${nm(p.moh, p.mohSay)}</td><td>Best man: ${nm(p.bestMan, p.bestManSay)}</td></tr>
<tr><td colspan="2"><b>Announce the couple as:</b> ${e(p.announce || "")}</td></tr></table>
<h2>Reception order of events</h2><table><tr><th>#</th><th>Moment</th><th>Time</th><th>Artist / song</th></tr>${ev.map((r, k) => `<tr><td>${k + 1}</td><td>${e(r.name)}</td><td>${e(r.time)}</td><td>${e(r.song)}</td></tr>`).join("")}</table>
${ce.some(r => r.song) ? `<h2>Ceremony music</h2><table><tr><th>#</th><th>Moment</th><th>Artist / song</th></tr>${ce.map((r, k) => `<tr><td>${k + 1}</td><td>${e(r.name)}</td><td>${e(r.song)}</td></tr>`).join("")}</table>` : ""}
<h2>Dinner &amp; general songs</h2><div class="cols">${songs("dinner")}</div><h2>Dance requests</h2><div class="cols">${songs("dance")}</div><h2>Do not play</h2><div class="cols">${songs("dnp")}</div>
<script>window.onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`;
}
$("#dl").addEventListener("click", () => {
  const w = window.open("", "_blank");
  if (!w) { setStatus("Allow pop-ups for this site to print the day-of sheet."); return; }
  w.document.open(); w.document.write(sheet()); w.document.close();
});

$("#word").addEventListener("click", async () => {
  try { await window.cvWord.download(st); } catch { setStatus("Couldn't make the Word doc. Try again."); }
});

/* ---------- sign-in gate and live connection ---------- */
bindChips("#g-dinner", "dinnerGenres"); bindChips("#g-party", "partyGenres");
bindRows("pairs", "#pairs", "#addPair", { b: "", bs: "", g: "", gs: "" });
bindRows("timeline", "#evs", "#addEv", { name: "", time: "", song: "" });
bindRows("ceremony", "#cers", "#addCer", { name: "", song: "" });

const params = new URLSearchParams(location.search);
let code = (params.get("w") || "").trim();
if (code) $("#codeBox").hidden = true;
const okKey = c => "cv-ok-" + c;
const remembered = c => { try { return sessionStorage.getItem(okKey(c)) === "1"; } catch { return false; } };

async function open(c, pin) {
  const err = $("#gerr"); err.textContent = "";
  if (!/^[a-z0-9]{10,}$/i.test(c)) { err.textContent = "That planner code doesn't look right. Check the link from Clean Vibes."; return; }
  let snap;
  try { snap = await getDoc(doc(fs, "weddings", c)); }
  catch { err.textContent = "Couldn't reach your planner. Check your connection and try again."; return; }
  if (!snap.exists()) { err.textContent = "We couldn't find that planner. Check the link from Clean Vibes."; return; }
  if (pin !== null && snap.data().pin !== pin) { err.textContent = "That date doesn't match. Use your wedding date."; return; }
  try { sessionStorage.setItem(okKey(c), "1"); } catch { }
  if (!params.get("w")) history.replaceState(null, "", "?w=" + encodeURIComponent(c));
  start(c);
}
function start(c) {
  $("#gate").hidden = true; $("#planner").hidden = false;
  ref = doc(fs, "weddings", c);
  renderAll(); setStatus("Connecting…");
  onSnapshot(ref, s => {
    if (!s.exists()) { setStatus("This planner has been closed."); return; }
    if (s.metadata.hasPendingWrites) return;
    const d = s.data();
    st.info = { ...(d.info || {}) }; st.party = { ...(d.party || {}) };
    st.timeline = d.timeline ? clone(d.timeline) : null; st.ceremony = d.ceremony ? clone(d.ceremony) : null;
    st.songs = clone(d.songs || []);
    for (const k in pend) {           // keep edits not yet sent
      const [g, f] = k.split(".");
      if (f) st[g][f] = pend[k]; else st[g] = pend[k];
    }
    renderAll();
    if (!saving && !Object.keys(pend).length) setStatus("Up to date · changes save automatically");
  }, () => setStatus("Lost the connection. Reload the page to keep editing."));
}
$("#gf").addEventListener("submit", e => {
  e.preventDefault();
  const c = code || $("#g-code").value.trim();
  open(c, $("#g-pin").value);
});
if (code && remembered(code)) open(code, null);
