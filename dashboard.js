// Dashboard: auth guard + list events
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, collection, getDocs, query, orderBy, Timestamp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// UI refs
const yearEl = document.getElementById('year'); if (yearEl) yearEl.textContent = new Date().getFullYear();
const emailEl = document.getElementById('userEmail');
const signOutBtn = document.getElementById('signOut');
const grid = document.getElementById('grid');
const empty = document.getElementById('empty');
const loader = document.getElementById('loader');

signOutBtn?.addEventListener('click', async()=>{
  await signOut(auth);
  location.href = 'auth.html';
});

onAuthStateChanged(auth, async (user) => {
  if (!user){
    location.href = 'auth.html';
    return;
  }
  emailEl.textContent = user.email || '';

  // Load events
  await loadEvents();
});

async function loadEvents(){
  loader.hidden = false; empty.hidden = true; grid.hidden = true;
  grid.innerHTML = '';

  try{
    // Expected schema for each event:
    // { title: string, startAt: Timestamp, location?: string, coverUrl?: string, description?: string }
    const q = query(collection(db, 'events'), orderBy('startAt', 'asc'));
    const snap = await getDocs(q);
    const items = [];
    snap.forEach(doc => items.push({ id: doc.id, ...doc.data() }));

    if (!items.length){
      empty.hidden = false; grid.hidden = true;
    } else {
      for (const ev of items){
        grid.appendChild(renderEvent(ev));
      }
      grid.hidden = false; empty.hidden = true;
    }
  } catch(err){
    console.error('Erro a carregar eventos:', err);
    empty.hidden = false;
    empty.innerHTML = `<p>Não foi possível carregar eventos.</p>
      <p class="muted">Verifica as regras do Firestore. A coleção deve ser <code>events</code> com campos <code>title</code> (string) e <code>startAt</code> (Timestamp).</p>`;
  } finally {
    loader.hidden = true;
  }
}

function renderEvent(ev){
  const d = document.createElement('article');
  d.className = 'card';
  const url = ev.coverUrl || '';
  const date = toDate(ev.startAt);
  const dateStr = date ? date.toLocaleString(undefined, { dateStyle:'medium', timeStyle: 'short' }) : 'Sem data';
  const location = ev.location || 'Sem localização';

  d.innerHTML = `
    <img class="cover" alt="" src="${url}" onerror="this.style.display='none'">
    <div class="body">
      <div class="meta-row"><span>${dateStr}</span><span class="location">📍 ${location}</span></div>
      <div class="title">${escapeHtml(ev.title || 'Evento')}</div>
      ${ev.description ? `<p class="muted">${escapeHtml(String(ev.description)).slice(0,160)}</p>` : ''}
    </div>`;
  return d;
}

function toDate(ts){
  if (!ts) return null;
  if (ts instanceof Timestamp) return ts.toDate();
  if (ts.seconds) return new Date(ts.seconds * 1000);
  const d = new Date(ts);
  return isNaN(d.getTime()) ? null : d;
}
function escapeHtml(s){
  return s.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}
