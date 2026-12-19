// Anexos de cada mensagem. Os arquivos ficam guardados no aparelho (IndexedDB), não na internet.
const PIC = (url, name) => ({ url, name, type: 'image/png' });
const DEFAULTS = {
  e4: [PIC('foto-redondo.png', 'Redondo'), PIC('foto-retangular.png', 'Retangular')],
  modelos: [PIC('foto-redondo.png', 'Redondo'), PIC('foto-retangular.png', 'Retangular'), PIC('modelo-redondo.png', 'Com Wi-Fi')],
};
export const MAX = 60e6;
let cache = new Map(), conn = null, prefix = '';
const ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = mode => conn.transaction('anexos', mode).objectStore('anexos');
const view = i => ({ ...i, src: i.url || URL.createObjectURL(i.blob) });
export async function open(demo) {
  prefix = demo ? 'exemplo:' : '';
  const r = indexedDB.open('cvia-anexos', 1); r.onupgradeneeded = () => r.result.createObjectStore('anexos'); conn = await ask(r);
  const s = tx('readonly'), [keys, vals] = await Promise.all([ask(s.getAllKeys()), ask(s.getAll())]);
  keys.forEach((k, i) => cache.set(k, vals[i].map(view)));
}
const id = (p, k) => `${prefix}${p}:${k}`;
export const list = (p, k) => cache.get(id(p, k)) || (p === 'nfc' ? DEFAULTS[k] || [] : []).map(view);
async function save(p, k, items) {
  if (!conn) throw Error('Este navegador não deixou guardar o anexo. Verifique se não está em aba anônima.');
  await ask(tx('readwrite').put(items.map(({ src, ...i }) => i), id(p, k))); cache.set(id(p, k), items);
}
export async function add(p, k, files) {
  const big = files.find(f => f.size > MAX); if (big) throw Error(`“${big.name}” passa de 60 MB. Use um arquivo menor.`);
  await save(p, k, [...list(p, k), ...files.map(f => view({ name: f.name, type: f.type || 'application/octet-stream', blob: f }))]);
  navigator.storage?.persist?.();
}
export const remove = (p, k, i) => save(p, k, list(p, k).filter((_, n) => n !== i));
export const toFile = async a => { const b = a.blob || await (await fetch(a.url)).blob(); return new File([b], a.blob ? a.name : a.url.replace('foto-', 'adesivo-'), { type: a.type }); };
