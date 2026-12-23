import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, getDoc, updateDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { NOTIFY } from "./notify-config.js";

const fs = getFirestore(initializeApp(firebaseConfig));
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const clone = v => JSON.parse(JSON.stringify(v));

const DIN = ["Gospel", "Country", "New R&B", "Old school R&B", "80's", "90's", "Jazz", "Instrumental", "Up-tempo"];
const CKT = ["Jazz", "Instrumental", "Acoustic", "Lounge", "Gospel", "Country", "New R&B", "Old school R&B", "80's", "90's", "Pop", "Up-tempo"];
const PAR = ["Gospel", "Country", "R&B", "80's", "90's", "2000's", "Reggae", "Hip-hop", "Pop", "Top 40", "Rock"];
const EV0 = ["Wedding ceremony", "Guests arrive at reception", "Bridal party introductions", "Couple's entrance", "First dance", "Father/daughter dance", "Mother/son dance", "Dinner / prayer", "Toasts", "Cake cutting", "Bouquet toss", "Garter removal", "Garter toss", "Dancing", "Last dance"];
const CER0 = ["Parents / grandparents walk", "Officiant / groom walk", "Bridal party entrance", "Bride entrance", "Recessional exit walk"];
const ROLES = {
  b: ["Bridesmaid", "Junior bridesmaid", "Flower girl"],
  g: ["Groomsman", "Ring bearer", "Ring security"],
  bh: ["Maid of honor", "Matron of honor"],
  gh: ["Best man"],
};

/* ---------- state ---------- */
const st = { info: {}, party: {}, timeline: null, ceremony: null, toasts: null, songs: {} };
const getP = p => p.split(".").reduce((o, k) => o?.[k], st);
function setP(p, v) { const ks = p.split("."), last = ks.pop(); let o = st; for (const k of ks) { if (!o[k] || typeof o[k] !== "object") o[k] = {}; o = o[k]; } o[last] = v; }

let ref = null;
const pend = {};
let timer = null, saving = 0, chain = Promise.resolve();
const setStatus = t => { $("#status").textContent = t; };
let songsLegacy = false;   // planners made by the first version stored songs as a list
let locked = false;   // the DJ can lock a planner; nothing can be changed until it is unlocked
function applyLock() {
  const bar = $("#lockbar"); if (bar) bar.hidden = !locked;
  document.querySelectorAll("#planner input, #planner select, #planner textarea, #planner button").forEach(el => { if (el.id !== "word") el.disabled = locked; });
  document.body.classList.toggle("locked", locked);
}
function flush() {
  if (locked) { for (const k in pend) delete pend[k]; return; }
  const data = { ...pend };
  if (songsLegacy && Object.keys(data).some(k => k.startsWith("songs."))) {
    for (const k of Object.keys(data)) if (k.startsWith("songs.")) delete data[k];
    data.songs = clone(st.songs); songsLegacy = false;
  }
  for (const k in pend) delete pend[k];
  if (!Object.keys(data).length) return;
  data.updated = serverTimestamp();   // lets the DJ see when the planner last changed
  saving++; setStatus("Saving…");
  chain = chain.then(() => updateDoc(ref, data)).then(() => {
    saving--; if (!saving) setStatus("All changes saved · " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
  }).catch(() => { saving--; setStatus("Couldn't save just now. Check your connection — your last change may not have stuck."); });
}
function put(path, value, delay = 600) { if (locked) return; setP(path, value); pend[path] = clone(value); clearTimeout(timer); timer = setTimeout(flush, delay); hero(); }

/* ---------- simple fields ---------- */
// Types as 555-555-5555: only digits are kept (10 at most) and the dashes fill in as they type.
function fmtPhone(v) {
  let d = String(v || "").replace(/\D/g, "");
  if (d[0] === "1") d = d.slice(1);   // drop a leading US country code
  d = d.slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
}
document.querySelectorAll("[data-k],[data-p]").forEach(el => el.addEventListener("input", () => {
  if (el.dataset.num) { const v = el.value.replace(/\D/g, "").slice(0, +el.dataset.num); if (v !== el.value) el.value = v; }
  if ("phone" in el.dataset) {
    const back = el.value.length < (el._last || "").length, v = back ? el.value : fmtPhone(el.value);
    if (v !== el.value) el.value = v; el._last = el.value;
  }
  el.dataset.k ? put("info." + el.dataset.k, el.value) : put("party." + el.dataset.p, el.value);
}));
function fillFields() {
  document.querySelectorAll("[data-k]").forEach(el => { if (el !== document.activeElement) el.value = "phone" in el.dataset ? fmtPhone(st.info[el.dataset.k]) : (st.info[el.dataset.k] ?? ""); });
  document.querySelectorAll("[data-p]").forEach(el => { if (el !== document.activeElement) el.value = st.party[el.dataset.p] ?? ""; });
}

document.querySelectorAll("[data-phone]").forEach(el => {
  const msg = document.createElement("div"); msg.className = "err"; msg.style.marginTop = "4px"; el.after(msg);
  const check = () => { const n = el.value.replace(/\D/g, "").length; msg.textContent = n && n < 10 ? "Phone numbers need all 10 digits, area code first." : ""; };
  el.addEventListener("blur", check); el.addEventListener("input", () => { if (msg.textContent) check(); });
});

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
    b.setAttribute("aria-pressed", i < 0); put("info." + key, cur, 0);
  });
}

/* ---------- yes / no questions: ceremony music, cocktail hour, cocktail song request (all default to No) ---------- */
const YN = [["#cerAsk", "ceremony", "#cerCard"], ["#tAsk", "toastOpen", "#tOpen"], ["#ckAsk", "cocktail", "#ckCard"], ["#ckSongAsk", "cocktailSongs", "#ckSongs"]];
function renderYN() {
  for (const [ask, key, target] of YN) {
    const v = st.info[key] || "no";
    document.querySelectorAll(ask + " .chip").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v));
    $(target).hidden = v !== "yes";
  }
}
for (const [ask, key] of YN) $(ask).addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; put("info." + key, b.dataset.v, 0); renderYN(); });

// Open toasts to guests: limit by number of guests or by minutes
function renderTBy() {
  const v = st.info.toastBy || "";
  document.querySelectorAll("#tByAsk .chip").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v));
  $("#tGuests").hidden = v !== "guests"; $("#tTime").hidden = v !== "time";
}
$("#tByAsk").addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; put("info.toastBy", b.dataset.v, 0); renderTBy(); });

/* ---------- role picker (dropdown + "Other" box) ---------- */
function rolePick(f, val, opts, label) {
  const v = val === "__other" ? "" : (val ?? opts[0]);
  return `<div class="combo"><input class="sm2" data-f="${f}" value="${esc(v)}" placeholder="Role" aria-label="${esc(label)} role"><select class="sm2" data-pick="${f}" aria-label="Choose a ${esc(label)} role"><option value="" selected></option>${opts.map(o => `<option>${esc(o)}</option>`).join("")}</select></div>`;
}
const inp = (f, v, ph, label, cls = "", type = "text") => `<input type="${type}" class="${cls}" data-f="${f}" value="${esc(v)}" placeholder="${esc(ph)}" aria-label="${esc(label)}">`;

/* ---------- list specs ---------- */
// (v3 family rows replaced in v4)
const famRowUnused = (who) => (r, i) => `<div class="pairc"><div><label class="mini">Bride's side</label>${inp("b", r.b, "Bride's " + who, "Bride's " + who + " " + (i + 1))}</div><div><label class="mini">Groom's side</label>${inp("g", r.g, "Groom's " + who, "Groom's " + who + " " + (i + 1))}</div></div>`;
const LISTS = {
  "party.family": {
    box: "#family", blank: () => ({ b: "", g: "" }),
    row: (r, i) => `<div class="pairc"><div><label class="mini">Bride's side</label>${inp("b", r.b, "Name and relationship", "Bride's side family " + (i + 1))}</div><div><label class="mini">Groom's side</label>${inp("g", r.g, "Name and relationship", "Groom's side family " + (i + 1))}</div></div>`,
  },
  "party.pairs": {
    box: "#pairs", def: () => Array.from({ length: 4 }, () => ({ id: uid(), bRole: "Bridesmaid", b: "", bs: "", gRole: "Groomsman", g: "", gs: "" })),
    blank: () => ({ bRole: "Bridesmaid", b: "", bs: "", gRole: "Groomsman", g: "", gs: "" }),
    row: (r, i) => `<div class="pairc"><div>${rolePick("bRole", r.bRole, ROLES.b, "Bride side " + (i + 1))}${inp("b", r.b, "Name", "Bride side name " + (i + 1))}${inp("bs", r.bs, "Say it like…", "Pronunciation", "say")}</div>
      <div>${rolePick("gRole", r.gRole, ROLES.g, "Groom side " + (i + 1))}${inp("g", r.g, "Name", "Groom side name " + (i + 1))}${inp("gs", r.gs, "Say it like…", "Pronunciation", "say")}</div></div>`,
  },
  "party.bHonor": {
    box: "#bHonor", def: () => [{ id: uid(), role: "Maid of honor", name: "", say: "" }, { id: uid(), role: "Matron of honor", name: "", say: "" }],
    blank: () => ({ role: "Maid of honor", name: "", say: "" }),
    row: (r, i) => `${rolePick("role", r.role, ROLES.bh, "Honor attendant " + (i + 1))}${inp("name", r.name, "Name", "Name")}${inp("say", r.say, "Say it like…", "Pronunciation", "say")}`,
  },
  "party.gHonor": {
    box: "#gHonor", def: () => [{ id: uid(), role: "Best man", name: "", say: "" }, { id: uid(), role: "Best man", name: "", say: "" }],
    blank: () => ({ role: "Best man", name: "", say: "" }),
    row: (r, i) => `${rolePick("role", r.role, ROLES.gh, "Best man " + (i + 1))}${inp("name", r.name, "Name", "Name")}${inp("say", r.say, "Say it like…", "Pronunciation", "say")}`,
  },
  "ceremony": {
    box: "#cers", def: () => CER0.map(n => ({ id: uid(), name: n, song: "", link: "", note: "" })),
    blank: () => ({ name: "", song: "", link: "", note: "" }),
    row: (r, i) => `${inp("name", r.name, "Moment", "Moment " + (i + 1))}<div class="ln">${inp("song", r.song, "Artist – song", "Song")}${inp("link", r.link, "YouTube link (optional)", "Song link", "lk")}</div>${inp("note", r.note, "Notes (optional)", "Notes", "nt")}`,
  },
  "timeline": {
    box: "#evs", def: () => EV0.map(n => ({ id: uid(), name: n, time: "", song: "", link: "", note: "" })),
    blank: () => ({ name: "", time: "", song: "", link: "", note: "" }),
    row: (r, i) => `<div class="ln t">${inp("name", r.name, "Moment", "Moment " + (i + 1))}${inp("time", r.time, "", "Start time", "", "time")}</div><div class="ln">${inp("song", r.song, "Artist – song", "Song")}${inp("link", r.link, "YouTube link (optional)", "Song link", "lk")}</div>${inp("note", r.note, "Notes (optional)", "Notes", "nt")}`,
  },
  "toasts": { box: "#toasts", min: 3, blank: () => ({ name: "" }), row: (r, i) => inp("name", r.name, "Name", "Toast speaker " + (i + 1)) },
};
for (const [l, n] of [["dinner", 10], ["dance", 10], ["dnp", 3], ["cocktail", 5]]) LISTS["songs." + l] = {
  noMove: true,   // song lists aren't ranked, so no up/down arrows
  box: "#s-" + l, min: n, cnt: "#cnt-" + l, blank: () => l === "dnp" ? { artist: "", title: "" } : { artist: "", title: "", link: "" },
  // The Do not play list has no YouTube link box.
  row: (r, i) => l === "dnp"
    ? `<div class="ln">${inp("artist", r.artist, "Artist", "Artist " + (i + 1), "sm2")}${inp("title", r.title, "Song title", "Song title " + (i + 1), "sm2")}</div>`
    : `<div class="ln s3">${inp("artist", r.artist, "Artist", "Artist " + (i + 1), "sm2")}${inp("title", r.title, "Song title", "Song title " + (i + 1), "sm2")}${inp("link", r.link, "YouTube link (optional)", "Link " + (i + 1), "sm2 lk")}</div>`,
};

/* ---------- generic list engine ---------- */
const inside = box => box.contains(document.activeElement);
const dirty = {};
const ctl = (i, n, ph, noMove) => `<div class="ctl">${noMove ? "" : `<button class="ic" type="button" data-a="up" aria-label="Move up" ${i === 0 || ph ? "disabled" : ""}>↑</button><button class="ic" type="button" data-a="dn" aria-label="Move down" ${i >= n - 1 || ph ? "disabled" : ""}>↓</button>`}<button class="ic" type="button" data-a="rm" aria-label="Remove" ${ph ? "disabled" : ""}>×</button></div>`;
function items(path) { const s = LISTS[path]; return getP(path) || (s.def ? s.def() : []); }
function own(path) { let L = getP(path); if (!L) { L = items(path); setP(path, L); } return L; }
function render(path, force) {
  const s = LISTS[path], box = $(s.box);
  if (!force && inside(box)) { dirty[path] = 1; return; }
  const L = items(path), n = Math.max(L.length, s.min || 0);
  let h = "";
  for (let i = 0; i < n; i++) { const ph = i >= L.length, r = ph ? s.blank() : L[i];
    h += `<div class="lrow${ph ? " ph" : ""}" data-i="${i}"><div class="num">${i + 1}</div><div class="rf">${s.row(r, i)}</div>${ctl(i, L.length, ph, s.noMove)}</div>`; }
  box.innerHTML = h;
  if (s.cnt) { const c = L.filter(r => r.artist || r.title || r.link).length; $(s.cnt).textContent = c ? c + (c === 1 ? " song" : " songs") : ""; }
}
function save(path) { put(path, own(path), 500); }
function bindList(path) {
  const s = LISTS[path], box = $(s.box);
  const rowAt = (i) => { const L = own(path); while (L.length <= i) L.push({ id: uid(), ...s.blank() }); return L; };
  box.addEventListener("input", e => {
    const el = e.target, f = el.dataset.f; if (!f) return;
    const i = +el.closest(".lrow").dataset.i, L = rowAt(i);
    L[i] = { ...L[i], [f]: el.value }; save(path);
    if (el.closest(".lrow").classList.contains("ph")) { el.closest(".lrow").classList.remove("ph"); el.closest(".lrow").querySelectorAll(".ic").forEach(b => b.disabled = false); }
    if (s.cnt) { const c = L.filter(r => r.artist || r.title || r.link).length; $(s.cnt).textContent = c ? c + (c === 1 ? " song" : " songs") : ""; }
  });
  box.addEventListener("change", e => {
    const el = e.target, f = el.dataset.pick; if (!f || !el.value) return;
    const i = +el.closest(".lrow").dataset.i, L = rowAt(i);
    L[i] = { ...L[i], [f]: el.value }; save(path);
    const field = el.parentElement.querySelector(`input[data-f="${f}"]`); field.value = el.value; el.value = "";
    el.closest(".lrow").classList.remove("ph"); field.focus();
  });
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-a]"); if (!b || b.disabled) return;
    const a = b.dataset.a, i = +b.closest(".lrow").dataset.i, L = own(path);
    let j = i;
    if (a === "rm") {
      L.splice(i, 1); j = Math.min(i, L.length - 1);
      // Removing a dinner or dance song row means they aren't doing it, so the percentage aims at one fewer.
      const m = /^songs\.(dinner|dance)$/.exec(path); if (m) put("info.cut_" + m[1], (st.info["cut_" + m[1]] || 0) + 1, 500);
    }
    else { j = a === "up" ? i - 1 : i + 1; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; }
    save(path); render(path, true);
    const nb = box.querySelector(`.lrow[data-i="${j}"] [data-a="${a}"]`); nb && !nb.disabled && nb.focus();
  });
  box.addEventListener("focusout", () => setTimeout(() => { if (dirty[path] && !inside(box)) { dirty[path] = 0; render(path); } }, 0));
  document.querySelector(`[data-add="${path}"]`)?.addEventListener("click", () => {
    const L = own(path), n = Math.max(L.length, s.min || 0);
    rowAt(n); save(path); render(path, true);
    box.querySelector(`.lrow[data-i="${n}"] input, .lrow[data-i="${n}"] select`)?.focus();
  });
}

/* ---------- header: name, countdown, progress ---------- */
// Empty time boxes show a small clock and the word "Time" on phones (see style.css), since iPhones leave them blank.
function markTimes() { document.querySelectorAll("input[type=time]").forEach(el => el.classList.toggle("empty", !el.value)); }
document.addEventListener("input", markTimes); document.addEventListener("change", markTimes);
function hero() {
  markTimes();
  const i = st.info;
  $("#hName").textContent = i.couple?.trim() || "Your wedding plan";
  const meta = []; let d = null;
  if (i.date) { const [y, m, dd] = i.date.split("-").map(Number); d = new Date(y, m - 1, dd); meta.push(d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" })); }
  const tm = v => { const [h, mm] = v.split(":").map(Number); return new Date(2000, 0, 1, h, mm).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
  if (i.time || i.endTime) meta.push([i.time && tm(i.time), i.endTime && tm(i.endTime)].filter(Boolean).join(" – "));
  if (i.location) meta.push(i.location);
  $("#hMeta").textContent = meta.length ? meta.join(" · ") : "Add your date and venue below to get started.";
  if (d) {
    const t = new Date(); t.setHours(0, 0, 0, 0); const n = Math.round((d - t) / 864e5);
    $("#hDays").textContent = n === 0 ? "Today" : String(Math.abs(n));
    $("#hDaysL").textContent = n > 1 ? "days to go" : n === 1 ? "day to go" : n === 0 ? "is the day" : "days since the wedding";
  } else { $("#hDays").textContent = "–"; $("#hDaysL").textContent = "days to go"; }
  const pct = window.cvWord ? window.cvWord.progress(st) : 0;
  $("#hPct").textContent = pct + "%"; $("#hBar").style.width = pct + "%";
}
function renderAll() {
  fillFields(); chips("#g-dinner", DIN, "dinnerGenres"); chips("#g-party", PAR, "partyGenres"); chips("#g-cock", CKT, "cocktailGenres"); renderYN(); renderTBy(); renderFin();
  for (const p in LISTS) render(p); hero(); applyLock();
}

/* ---------- reception times: tap an empty time to start 5 minutes after the last time above ---------- */
$("#evs").addEventListener("pointerdown", e => {
  const el = e.target;
  if (el.dataset.f !== "time" || el.value) return;
  const i = +el.closest(".lrow").dataset.i, L = own("timeline");
  let prev = "";
  for (let k = i - 1; k >= 0 && !prev; k--) prev = L[k]?.time || "";
  if (!prev) return;
  const [h, m] = prev.split(":").map(Number), t = (h * 60 + m + 5) % 1440;
  el.value = String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
  L[i] = { ...L[i], time: el.value }; save("timeline");
});

/* ---------- "We're finished" ---------- */
function renderFin() {
  const on = !!st.info.finished, b = $("#fin");
  b.textContent = on ? "Marked as finished ✓" : "We're finished";
  b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
  $("#finHint").textContent = on ? "Thank you! Your planner shows 100%. You can still make changes any time. Tap the button again to take the finished mark off." : "Done filling in everything you want to? Tap here and your planner will show 100%. You can still make changes after.";
}
// Emails the DJ (through Web3Forms, see notify-config.js). At most one email every 10 minutes per planner.
async function notifyDJ() {
  if (!NOTIFY.key) return;
  const last = +st.info.finishedEmailAt || 0; if (Date.now() - last < 10 * 60 * 1000) return;
  put("info.finishedEmailAt", Date.now(), 0);
  const link = new URL("./?w=" + curCode, location.href).href, couple = st.info.couple || "A couple";
  try {
    await fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: NOTIFY.key, subject: couple + " finished their wedding planner", from_name: "Clean Vibes Planner",
        message: couple + " tapped \"We're finished\" on their wedding planner.\n\nOpen their planner: " + link + "\n\nUse their wedding date to open it." }) });
  } catch { }
}
$("#fin").addEventListener("click", () => { const on = !st.info.finished; put("info.finished", on, 0); renderFin(); if (on) notifyDJ(); });
$("#word").addEventListener("click", async () => {
  try { await window.cvWord.download(st); } catch { setStatus("Couldn't make the Word doc. Try again."); }
});

/* ---------- sign-in gate and live connection ---------- */
bindChips("#g-dinner", "dinnerGenres"); bindChips("#g-party", "partyGenres"); bindChips("#g-cock", "cocktailGenres");
for (const p in LISTS) bindList(p);

const params = new URLSearchParams(location.search);
const code = (params.get("w") || "").trim();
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
let curCode = "";
function start(c) {
  curCode = c;
  $("#gate").hidden = true; $("#planner").hidden = false;
  ref = doc(fs, "weddings", c);
  renderAll(); setStatus("Connecting…");
  onSnapshot(ref, s => {
    if (!s.exists()) { setStatus("This planner has been closed."); return; }
    if (s.metadata.hasPendingWrites) return;
    const d = clone(s.data());
    locked = d.locked === true; if (locked) for (const k in pend) delete pend[k];
    st.info = d.info || {}; st.party = d.party || {};
    st.timeline = d.timeline || null; st.ceremony = d.ceremony || null;
    st.toasts = d.toasts || null;
    songsLegacy = Array.isArray(d.songs);
    st.songs = (d.songs && !songsLegacy) ? d.songs : {};
    const P = st.party;   // version 3 kept grandparents and parents as pair lists
    for (const [list, b, g] of [["grand", "bGrand", "gGrand"], ["parents", "bParents", "gParents"]]) {
      const r = (P[list] || [])[0]; if (r) { if (!P[b] && r.b) P[b] = r.b; if (!P[g] && r.g) P[g] = r.g; }
    }
    for (const k in pend) setP(k, clone(pend[k]));   // keep edits not yet sent
    renderAll();
    if (locked) setStatus("Locked · no changes can be made right now");
    else if (!saving && !Object.keys(pend).length) setStatus("Up to date · changes save automatically");
  }, () => setStatus("Lost the connection. Reload the page to keep editing."));
}
$("#gf").addEventListener("submit", e => {
  e.preventDefault();
  open(code || $("#g-code").value.trim(), $("#g-pin").value);
});
if (code && remembered(code)) open(code, null);
