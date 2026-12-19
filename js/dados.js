// Acesso aos dados. Modo normal: mesmo Firebase e mesma coleção "leads" da Central antiga. Modo exemplo: só memória.
const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
export const newId = x => x.overtureId ? 'ov-' + x.overtureId.replace(/[^\w-]/g, '') : x.osmId ? 'osm-' + x.osmId.replace(/\W/g, '-') : 'm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export async function connect(demo) { return demo ? demoStore() : firebaseStore(); }

async function firebaseStore() {
  const V = 'https://www.gstatic.com/firebasejs/12.6.0/';
  const [{ auth, db }, A, F] = await Promise.all([import('../firebase-config.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-firestore.js')]);
  // Sem internet o Firebase espera para sempre; aqui a tela avisa em 12 s em vez de travar.
  const wait = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(Error('tempo'), { code: 'unavailable' })), 12000))]);
  return {
    demo: false,
    onUser: cb => A.onAuthStateChanged(auth, cb),
    signIn: (e, p) => A.signInWithEmailAndPassword(auth, e, p),
    signOut: () => A.signOut(auth),
    watch: (cb, fail) => F.onSnapshot(F.collection(db, 'leads'), s => cb(s.docs.map(d => ({ ...d.data(), id: d.id }))), fail),
    create: (id, data) => wait(F.setDoc(F.doc(db, 'leads', id), { ...clean(data), createdAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() }, { merge: true })),
    update: (id, data) => wait(F.setDoc(F.doc(db, 'leads', id), { ...clean(data), updatedAt: F.serverTimestamp() }, { merge: true })),
    remove: id => wait(F.deleteDoc(F.doc(db, 'leads', id))),
    config: async () => (await F.getDoc(F.doc(db, 'config', 'prospection'))).data()?.v8 || null,
    saveConfig: v8 => wait(F.setDoc(F.doc(db, 'config', 'prospection'), { v8 }, { merge: true })),
  };
}

function demoStore() {
  let rows = [], cfg = null, cb = () => {};
  const emit = () => cb(rows.map(x => ({ ...x })));
  const put = async (id, d) => { const i = rows.findIndex(x => x.id === id); if (i < 0) rows.push({ ...clean(d), id, createdAt: { seconds: Date.now() / 1e3 } }); else rows[i] = { ...rows[i], ...clean(d) }; emit(); };
  return {
    demo: true, onUser: f => f({ uid: 'exemplo', email: 'Modo exemplo' }), signIn: async () => {}, signOut: async () => { location.href = location.pathname; },
    watch: f => { cb = f; emit(); return () => {}; }, create: put, update: put,
    remove: async id => { rows = rows.filter(x => x.id !== id); emit(); }, config: async () => cfg, saveConfig: async v => { cfg = v; },
  };
}
