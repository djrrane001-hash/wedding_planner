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
    () => { $("#rows").innerHTML = `<tr><td colspan="4">Couldn't load planners. Check that your email is in the database rules.</td></tr>`; });
});
function render() {
  $("#rows").innerHTML = list.length ? list.map(w => `<tr data-id="${esc(w.id)}"><td>${esc(w.info?.couple || "")}</td>
    <td>${editId === w.id ? `<input type="date" class="sm" id="newDate" value="${esc(w.pin)}" aria-label="New wedding date" style="min-height:40px">` : esc(fmt(w.pin))}</td><td>${pct(w)}%</td>
    <td><div class="acts">${editId === w.id
      ? `<button class="sm" data-a="saveDate" type="button">Save date</button><button class="sm" data-a="cancelDate" type="button">Cancel</button>`
      : `<a class="sm" href="${esc(linkFor(w.id))}" target="_blank" rel="noopener">Open</a><button class="sm" data-a="copy" type="button">Copy link</button><button class="sm" data-a="word" type="button">Word doc</button>
    <button class="sm" data-a="date" type="button">Change date</button><button class="sm warn" data-a="del" type="button">${confirmId === w.id ? "Tap again to delete" : "Delete"}</button>`}</div>
    ${editId === w.id ? `<div class="hint" style="margin-top:6px">The couple will use this new date to open their planner. Their link stays the same.</div>` : ""}</td></tr>`).join("")
    : `<tr><td colspan="4">No planners yet. Create one above.</td></tr>`;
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
  if (b.dataset.a === "word") { const w = list.find(x => x.id === id); if (w) window.cvWord.download(w); }
  if (b.dataset.a === "copy") { try { await navigator.clipboard.writeText(linkFor(id)); b.textContent = "Copied"; } catch { b.textContent = linkFor(id); } }
  if (b.dataset.a === "del") { if (confirmId === id) { confirmId = null; await deleteDoc(doc(fs, "weddings", id)); } else { confirmId = id; render(); } }
});
$("#nf").addEventListener("submit", async e => {
  e.preventDefault();
  const id = newCode(), couple = $("#n-couple").value.trim(), date = $("#n-date").value;
  await setDoc(doc(fs, "weddings", id), { pin: date, created: serverTimestamp(), info: { couple, date }, party: {}, songs: {} });
  e.target.reset();
  const m = $("#made"); m.hidden = false;
  m.innerHTML = `Planner made for <b>${esc(couple)}</b>. Send them this link: <br><a href="${esc(linkFor(id))}" target="_blank" rel="noopener">${esc(linkFor(id))}</a><br>They'll open it with their wedding date (${esc(fmt(date))}).`;
});
