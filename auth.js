import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const segBtns = [...document.querySelectorAll('.seg-btn')];
const indicator = document.querySelector('.seg-indicator');
const panels = { signin: document.getElementById('signin'), signup: document.getElementById('signup'), reset: document.getElementById('reset') };
const moveIndicator = (i)=> indicator.style.transform = `translateX(${i*100}%)`;
const show = (id)=>{ segBtns.forEach((b,i)=>{ const a=b.dataset.tab===id; b.classList.toggle('active',a); if(a) moveIndicator(i); }); Object.entries(panels).forEach(([k,el])=> el.classList.toggle('active', k===id)); };
segBtns.forEach(btn => btn.addEventListener('click', ()=> show(btn.dataset.tab)));
show('signin');

// eye toggle
document.querySelectorAll('.eye').forEach(btn => btn.addEventListener('click', ()=>{
  const input = document.getElementById(btn.dataset.target);
  input.type = input.type === 'password' ? 'text' : 'password';
}));

// forgot link
document.querySelectorAll('[data-goto]').forEach(a => a.addEventListener('click', (e)=>{
  e.preventDefault();
  const id = a.getAttribute('data-goto');
  show(id);
}));

const statusEl = document.getElementById('authStatus');
const toastEl = document.getElementById('toast');
const toast = (msg, type='ok') => { toastEl.textContent = msg; toastEl.className=''; toastEl.classList.add(type==='err'?'err':'ok','show'); clearTimeout(toastEl._t); toastEl._t=setTimeout(()=>toastEl.classList.remove('show'),2200); };

async function safeSetDoc(ref,data){ try{ await setDoc(ref,data,{merge:true}); } catch(e){ console.warn('setDoc falhou', e); } }
function withLoading(btn, fn){ return async (e)=>{ e.preventDefault(); const b=btn; const prev=b.disabled; b.disabled=true; try{ await fn(); } finally{ b.disabled=prev; } }; }

// Sign in
(()=>{
  const form = panels.signin;
  const email = document.getElementById('inEmail');
  const pass  = document.getElementById('inPass');
  const err   = document.getElementById('inError');
  const btn   = form.querySelector('.spin-on-submit');
  form.addEventListener('submit', withLoading(btn, async ()=>{
    err.hidden=true;
    try{
      const cred = await signInWithEmailAndPassword(auth, email.value.trim(), pass.value.trim());
      if(!cred.user.emailVerified){ statusEl.textContent='Sessão iniciada (email não verificado).'; toast('Iniciaste sessão. Verifica o email ✉️'); }
      else{ statusEl.textContent=`Sessão iniciada: ${cred.user.email}`; toast('Bem‑vindo 👋'); await safeSetDoc(doc(db,'users',cred.user.uid),{ lastLoginAt: serverTimestamp() }); location.href = 'dashboard.html'; }
    }catch(e){ err.textContent=e.message; err.hidden=false; toast('Erro ao entrar','err'); }
  }));
})();

// Sign up
(()=>{
  const form = panels.signup;
  const email = document.getElementById('upEmail');
  const pass  = document.getElementById('upPass');
  const err   = document.getElementById('upError');
  const btn   = form.querySelector('.spin-on-submit');
  form.addEventListener('submit', withLoading(btn, async ()=>{
    err.hidden=true;
    try{
      const cred = await createUserWithEmailAndPassword(auth, email.value.trim(), pass.value.trim());
      await sendEmailVerification(cred.user);
      await safeSetDoc(doc(db,'users',cred.user.uid),{ email: cred.user.email, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      statusEl.textContent='Conta criada. Verifica o teu email para confirmar.';
      toast('Conta criada com sucesso ✨');
      document.getElementById('inEmail').value = email.value; document.getElementById('inPass').value=''; show('signin');
    }catch(e){ err.textContent=e.message; err.hidden=false; toast('Falha ao criar conta','err'); }
  }));
})();

// Reset
(()=>{
  const form = panels.reset;
  const email = document.getElementById('rsEmail');
  const err   = document.getElementById('rsError');
  const btn   = form.querySelector('.spin-on-submit');
  form.addEventListener('submit', withLoading(btn, async ()=>{
    err.hidden=true;
    try{ await sendPasswordResetEmail(auth, email.value.trim()); toast('Email de recuperação enviado ✉️'); show('signin'); }
    catch(e){ err.textContent=e.message; err.hidden=false; toast('Não foi possível enviar','err'); }
  }));
})();

onAuthStateChanged(auth, (user)=>{ statusEl.textContent = user ? `Sessão iniciada: ${user.email}${user.emailVerified ? '' : ' (não verificado)'}` : 'Não autenticado.'; });
