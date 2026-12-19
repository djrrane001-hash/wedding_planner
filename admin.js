import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, doc, setDoc, deleteDoc, updateDoc, onSnapshot, query, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig), fs = getFirestore(app), auth = getAuth(app);
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const linkFor = id => new URL("./?w=" + id, location.href).href;
const newCode = () => { const a = "abcdefghjkmnpqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint8Array(14)); return [...r].map(x => a[x % a.length]).join(""); };
const fmt = d => { if (!d) return ""; const [y, m, dd] = d.split("-").map(Number); return new Date(y, m - 1, dd).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }); };
const pct = w => window.cvWord ? window.cvWord.progress(w) : 0;
let unsub = null, confirmId = null, editId = null, list = [];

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
    () => { $("#rows").innerHTML = `<tr><td colspan="5">Couldn't load planners. Check that your email is in the database rules.</td></tr>`; });
});
// "Active now" if the couple changed something in the last 5 minutes, otherwise the time of the last change.
function lastChange(w) {
  const t = w.updated?.toMillis?.(); if (!t) return `<span class="last">No changes yet</span>`;
  const ago = Date.now() - t;
  if (ago < 5 * 60 * 1000) return `<span class="last live">Active now</span>`;
  const d = new Date(t), today = new Date().toDateString() === d.toDateString();
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return `<span class="last">${today ? "Today" : d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })} · ${time}</span>`;
}
setInterval(() => { if (list.length && editId === null) render(); }, 30000);
function render() {
  $("#rows").innerHTML = list.length ? list.map(w => `<tr data-id="${esc(w.id)}"><td>${esc(w.info?.couple || "")}${w.locked ? `<span class="tag">Locked</span>` : ""}</td>
    <td>${editId === w.id ? `<input type="date" class="sm" id="newDate" value="${esc(w.pin)}" aria-label="New wedding date" style="min-height:40px">` : esc(fmt(w.pin))}</td><td>${pct(w)}%</td><td>${lastChange(w)}</td>
    <td><div class="acts">${editId === w.id
      ? `<button class="sm" data-a="saveDate" type="button">Save date</button><button class="sm" data-a="cancelDate" type="button">Cancel</button>`
      : `<a class="sm" href="${esc(linkFor(w.id))}" target="_blank" rel="noopener">Open</a><button class="sm" data-a="copy" type="button">Copy link</button><button class="sm" data-a="word" type="button">Word doc</button>
    <button class="sm" data-a="date" type="button">Change date</button><button class="sm" data-a="lock" type="button">${w.locked ? "Unlock" : "Lock"}</button><button class="sm warn" data-a="del" type="button">${confirmId === w.id ? "Tap again to delete" : "Delete"}</button>`}</div>
    ${editId === w.id ? `<div class="hint" style="margin-top:6px">The couple will use this new date to open their planner. Their link stays the same.</div>` : ""}</td></tr>`).join("")
    : `<tr><td colspan="5">No planners yet. Create one above.</td></tr>`;
}
$("#rows").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return; const id = b.closest("tr").dataset.id;
  if (b.dataset.a === "date") { editId = id; confirmId = null; render(); $("#newDate")?.focus(); return; }
  if (b.dataset.a === "cancelDate") { editId = null; render(); return; }
  if (b.dataset.a === "saveDate") {
    const d = $("#newDate").value; if (!d) return;
    b.disabled = true; b.textContent = "Saving…";
    try { await updateDoc(doc(fs, "weddings", id), { pin: d, "info.date": d }); editId = null; render(); }
    catch { b.disabled = false; b.textContent = "Couldn't save — try again"; }
    return;
  }
  if (b.dataset.a === "lock") {
    const w = list.find(x => x.id === id); b.disabled = true;
    try { await updateDoc(doc(fs, "weddings", id), { locked: !w.locked }); } catch { b.disabled = false; b.textContent = "Couldn't change — try again"; }
    return;
  }
  if (b.dataset.a === "word") { const w = list.find(x => x.id === id); if (w) window.cvWord.download(w); }
  if (b.dataset.a === "copy") { try { await navigator.clipboard.writeText(linkFor(id)); b.textContent = "Copied"; } catch { b.textContent = linkFor(id); } }
  if (b.dataset.a === "del") { if (confirmId === id) { confirmId = null; await deleteDoc(doc(fs, "weddings", id)); } else { confirmId = id; render(); } }
});
$("#nf").addEventListener("submit", async e => {
  e.preventDefault();
  const id = newCode(), couple = $("#n-couple").value.trim(), date = $("#n-date").value;
  await setDoc(doc(fs, "weddings", id), { pin: date, created: serverTimestamp(), info: { couple, date }, party: {}, songs: {}, locked: false });
  e.target.reset();
  const m = $("#made"); m.hidden = false;
  const long = d => { const [y, mo, dd] = d.split("-").map(Number); return new Date(y, mo - 1, dd).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }); };
  const msg = `Hi ${couple}!

Thank you for choosing Clean Vibes Entertainment for your DJ services! We've prepared your wedding music planner, where you can share your music picks, the order of events and your wedding party introductions with us. Here's your link:
${linkFor(id)}

To open it, use your wedding date (${long(date)}).

Feel free to share this link with your partner or your wedding coordinator. Anyone with the link can open the planner and make changes, as long as they enter your wedding date.

You can fill it in on your phone or computer, and everything saves as you type, so you can come back and make changes anytime. We'll go over it together before your big day. Reach out if you have any questions!

Clean Vibes Entertainment`;
  m.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:10px">
    <div>Planner made for <b>${esc(couple)}</b>. Copy this message and send it to them:</div>
    <button class="btn" id="copyMsg" type="button" style="min-height:44px;padding:10px 18px">Copy message</button></div>
    <div id="msgText" style="white-space:pre-wrap;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 14px;user-select:all;-webkit-user-select:all"></div>`;
  $("#msgText").textContent = msg;
  $("#copyMsg").addEventListener("click", async e => {
    try { await navigator.clipboard.writeText(msg); e.target.textContent = "Copied!"; }
    catch { const r = document.createRange(); r.selectNodeContents($("#msgText")); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); e.target.textContent = "Selected — press copy"; }
  });
});
