import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot, query, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig), fs = getFirestore(app), auth = getAuth(app);
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const linkFor = id => new URL("./?w=" + id, location.href).href;
const newCode = () => { const a = "abcdefghjkmnpqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint8Array(14)); return [...r].map(x => a[x % a.length]).join(""); };
const fmt = d => { if (!d) return ""; const [y, m, dd] = d.split("-").map(Number); return new Date(y, m - 1, dd).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }); };
function pct(w) {
  const i = w.info || {}, p = w.party || {}, ev = w.timeline || [], s = w.songs || [];
  const c = [i.couple, i.date, i.time, i.location, i.coordinator, (i.dinnerGenres || []).length || i.dinnerOther, (i.partyGenres || []).length || i.partyOther,
    p.bParents || p.gParents, (p.pairs || []).some(r => r.b || r.g), p.moh || p.bestMan, p.announce, ev.some(r => r.time), ev.some(r => r.song),
    s.some(x => x.list === "dinner"), s.some(x => x.list === "dance")];
  return Math.round(100 * c.filter(Boolean).length / c.length);
}
let unsub = null, confirmId = null, list = [];

$("#lf").addEventListener("submit", async e => {
  e.preventDefault(); $("#lerr").textContent = "";
  try { await signInWithEmailAndPassword(auth, $("#l-email").value, $("#l-pw").value); }
  catch { $("#lerr").textContent = "That email and password didn't work."; }
});
$("#out").addEventListener("click", () => signOut(auth));
onAuthStateChanged(auth, u => {
  $("#login").hidden = !!u; $("#admin").hidden = !u;
  if (unsub) { unsub(); unsub = null; }
  if (u) unsub = onSnapshot(query(collection(fs, "weddings"), orderBy("pin")), s => { list = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); },
    () => { $("#rows").innerHTML = `<tr><td colspan="4">Couldn't load planners. Check that your email is in the database rules.</td></tr>`; });
});
function render() {
  $("#rows").innerHTML = list.length ? list.map(w => `<tr data-id="${esc(w.id)}"><td>${esc(w.info?.couple || "")}</td><td>${esc(fmt(w.pin))}</td><td>${pct(w)}%</td>
    <td><div class="acts"><a class="sm" href="${esc(linkFor(w.id))}" target="_blank" rel="noopener">Open</a><button class="sm" data-a="copy" type="button">Copy link</button><button class="sm" data-a="word" type="button">Word doc</button>
    <button class="sm warn" data-a="del" type="button">${confirmId === w.id ? "Tap again to delete" : "Delete"}</button></div></td></tr>`).join("")
    : `<tr><td colspan="4">No planners yet. Create one above.</td></tr>`;
}
$("#rows").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return; const id = b.closest("tr").dataset.id;
  if (b.dataset.a === "word") { const w = list.find(x => x.id === id); if (w) window.cvWord.download(w); }
  if (b.dataset.a === "copy") { try { await navigator.clipboard.writeText(linkFor(id)); b.textContent = "Copied"; } catch { b.textContent = linkFor(id); } }
  if (b.dataset.a === "del") { if (confirmId === id) { confirmId = null; await deleteDoc(doc(fs, "weddings", id)); } else { confirmId = id; render(); } }
});
$("#nf").addEventListener("submit", async e => {
  e.preventDefault();
  const id = newCode(), couple = $("#n-couple").value.trim(), date = $("#n-date").value;
  await setDoc(doc(fs, "weddings", id), { pin: date, created: serverTimestamp(), info: { couple, date }, party: {}, songs: [] });
  e.target.reset();
  const m = $("#made"); m.hidden = false;
  m.innerHTML = `Planner made for <b>${esc(couple)}</b>. Send them this link: <br><a href="${esc(linkFor(id))}" target="_blank" rel="noopener">${esc(linkFor(id))}</a><br>They'll open it with their wedding date (${esc(fmt(date))}).`;
});
