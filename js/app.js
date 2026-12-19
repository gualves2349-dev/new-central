import * as R from './regras.js';
import { connect, newId } from './dados.js';
import { KINDS, TEXTS, VARIANTS, SENDABLE, FIELDS as TAGS, script, fill, variantFor, results, segmentText, STEPS, chained, byStep, stepsDone, suggest, objections, nextStep } from './roteiros.js';
import * as AX from './anexos.js';

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const phone = () => matchMedia('(max-width:900px)').matches, touch = matchMedia('(pointer:coarse)').matches;
// Fora de localhost/https o navegador não libera a área de transferência moderna.
async function copy(text) { try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); } }
const demo = new URLSearchParams(location.search).has('exemplo');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* cheio ou bloqueado */ } } };
const PEND = demo ? 'cvia-enviando-exemplo' : 'cvia-enviando';
const CFG = demo ? 'cvia8-exemplo' : 'cvia8-config';

let db, user = null, stopWatch = null, loaded = false, filling = false, aiReady = false;
let all = [], raw = [], base = [], removed = 0, baseInfo = '', baseError = '';
let settings = { ...structuredClone(R.DEFAULTS), ...store.get(CFG, {}) };
const ui = { view: 'hoje', tab: 'fila', focus: null, script: null, status: 'todos', q: '', seg: 'todos', show: 50, sel: new Set(),
  bq: '', bseg: 'todos', bphone: true, bnew: true, bunits: false, bshow: 50, bsel: new Set(), rkind: 'e1', busy: false, sent: null, list: false, pick: {}, cards: [], open: new Set(), eseg: 'Restaurantes', dirty: false, hold: null, just: null, undo: null, back: false, attSent: false };
let profile = localStorage.getItem('cvia-profile') === 'agenda' ? 'agenda' : 'nfc';
const today = () => R.dayKey();
const mine = () => all.filter(x => R.leadProfile(x) === profile);
const byId = id => all.find(x => x.id === id);
const nice = k => { if (!k) return ''; const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }); };
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

/* ---------- avisos ---------- */
let toastTimer, toastY = null;
// Ao rolar a tela o aviso some, para nunca ficar por cima de um botão.
addEventListener('scroll', () => { if (toastY !== null && Math.abs(scrollY - toastY) > 40) { toastY = null; $('#toast').classList.remove('on'); } }, { passive: true });
function toast(msg, undo) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button class="link">Desfazer</button>' : ''}`; t.classList.add('on'); toastY = null; setTimeout(() => { toastY = scrollY; }, 350);
  if (undo) t.querySelector('button').onclick = () => { t.classList.remove('on'); undo(); };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), undo ? 6000 : 3500);
}
function explain(e) {
  console.error(e);
  return { 'permission-denied': 'O Firebase recusou a gravação. Confira se você entrou com a conta de administrador.', unavailable: 'Sem conexão com o Firebase. Confira a internet.',
    'auth/invalid-credential': 'E-mail ou senha não conferem.', 'auth/too-many-requests': 'O Firebase bloqueou novas tentativas por um tempo. Aguarde alguns minutos.', 'auth/network-request-failed': 'Sem internet para entrar. Confira a conexão.' }[e?.code] || e?.message || 'Algo deu errado. Tente de novo.';
}
async function guard(fn) { try { return await fn(); } catch (e) { toast(explain(e)); return false; } }

/* ---------- dados ---------- */
async function loadBase() {
  try {
    let r = await fetch('api/base').catch(() => null);
    if (!r?.ok || !/json/.test(r.headers.get('content-type') || '')) { ui.online = true; r = await fetch('base.json'); } // versão publicada na internet
    if (!r.ok) throw Error('Base não encontrada.');
    const d = await r.json(); raw = d.rows; baseError = '';
    baseInfo = d.updatedAt ? new Date(d.updatedAt).toLocaleDateString('pt-BR') : 'sem data';
  } catch (e) { baseError = 'Não consegui ler a base de empresas. Confira se a janela do servidor está aberta.'; console.error(e); }
  prep();
}
function prep() { const p = R.prepareBase(raw, profile); base = p.rows; removed = p.removed; }
const asLead = x => ({ name: x.name, segment: x.segment, phone: x.phone || '', contact: x.phone || '', whatsapp: x.whatsapp || '', website: x.website || '', instagram: x.instagram || '', address: x.address || '',
  city: x.city || 'Joinville', neighborhood: x.neighborhood || '', lat: x.lat ?? null, lon: x.lon ?? null, units: x.units || 1, status: 'Novo', tablesEstimated: null, menuOpportunity: 'unknown',
  source: x.source || 'manual', osmId: x.osmId || null, overtureId: x.overtureId || null });
async function enqueue(items) {
  for (const x of items) x.isLead || byId(x.id) ? await db.update(x.id, { queueDate: today(), lat: x.lat ?? null, lon: x.lon ?? null, units: x.units || 1 }) : await db.create(newId(x), { ...asLead(x), queueDate: today() });
}
/** Mantém a fila viva: quando todos foram contatados e a meta não veio, puxa mais um lote. */
async function topUp(force = 0) {
  if (filling || !loaded) return;
  const r = R.refill(mine(), settings, today());
  if (!force && r.reason === 'inicio') return;
  const n = force || r.add; if (!n) return;
  filling = true;
  try {
    const next = R.pickNext({ leads: mine(), base, settings, today: today(), profile, n });
    if (!next.length) return void (force && toast('Não sobrou empresa com telefone nesta base. Atualize a base em Buscar empresas.'));
    await enqueue(next);
    toast(r.reason === 'inicio' ? `Lista de hoje pronta com ${plural(next.length, 'empresa', 'empresas')}.` : `Mais ${plural(next.length, 'empresa entrou', 'empresas entraram')} na fila.`);
  } catch (e) { toast(explain(e)); } finally { filling = false; render(); }
}
async function saveSettings(patch) {
  settings = { ...settings, ...patch }; store.set(CFG, settings);
  try { await db.saveConfig(settings); } catch (e) { toast('Salvo neste navegador. ' + explain(e)); return; }
  toast('Configurações salvas.');
}

/* ---------- resultado do contato ---------- */
const OUT = [['enviado', 'Mensagem enviada', '1'], ['semwhatsapp', 'Não tem WhatsApp', '2'], ['semresposta', 'Não atendeu', '3'], ['aguardando', 'Pediu para voltar depois', '4'], ['aceitou', 'Teve interesse', '5'], ['fechou', 'Fechou venda', '6'], ['seminteresse', 'Recusou', '7'], ['contatoerrado', 'Contato não é da empresa', '8']];
/** Mostra a mudança na hora e grava em seguida. Se o Firebase recusar, volta como estava. */
function write(id, patch, before) {
  const apply = p => { all = all.map(y => y.id === id ? { ...y, ...p } : y); render(); };
  apply(patch);
  return db.update(id, patch).then(() => true, e => {
    if (e?.code === 'unavailable') { toast('Sem conexão. Deixe a Central aberta até a internet voltar para salvar.'); return true; }
    apply(before); toast(explain(e)); return false;
  });
}
async function register(id, kind, extra) {
  const x = byId(id); if (!x || ui.busy) return;
  const used = ui.sent === id ? ui.sentKind : ui.focus === id && ui.view === 'hoje' ? ui.script || kindFor(x) : null, step = kind === 'enviado' && STEPS[used] ? used : null;
  const patch = R.outcome(x, kind, today(), { ...extra, kind: ui.sent === id ? ui.sentKind : undefined });
  if (step) { patch.stepsDone = [...new Set([...stepsDone(x), step])]; if (x.lastContactOn === today()) patch.attempts = Number(x.attempts) || 1; if (!x.waVariant && !x.contactedOn) patch.waVariant = 'etapas'; }
  // guarda qual versão foi enviada, para comparar a conversão
  if (kind === 'enviado' && !step && !x.waVariant && (ui.sent !== id || ui.sentKind === 'whatsapp') && !x.contactedOn) patch.waVariant = ui.sent === id ? ui.sentVariant : variant(x);
  const before = Object.fromEntries(Object.keys(patch).map(k => [k, x[k] ?? (k === 'status' ? 'Novo' : null)]));
  const pending = queue().filter(y => !R.handled(y, today()) && y.id !== id);
  ui.busy = true; setTimeout(() => { ui.busy = false; }, 350); // evita que um toque duplo marque a empresa seguinte
  if (ui.sent === id) store.set(PEND, null); ui.sent = null; ui.script = null; ui.attSent = false;
  const nextK = step && chained(x, step), stay = !!nextK && extra?.stay === true, inQueue = ui.view === 'hoje' && ui.tab === 'fila', next = inQueue && !stay ? pending[0] : null;
  ui.hold = stay ? id : null; ui.just = stay ? step : null;
  // A empresa sai da fila assim que o envio é confirmado. Para seguir com ela, a tela passa para Feitos hoje e depois volta.
  if (stay) { ui.back = ui.back || inQueue; Object.assign(ui, { tab: 'feitos', focus: id, script: nextK }); }
  else if (ui.view === 'hoje') { if (ui.back) { ui.back = false; Object.assign(ui, { tab: 'fila', focus: pending[0]?.id || null }); } else ui.focus = inQueue ? next?.id || null : ui.tab === 'feitos' ? id : null; }
  const wasTab = extra?.tab || (inQueue ? 'fila' : null);
  const undo = () => { Object.assign(ui, { back: false, tab: wasTab || ui.tab, focus: id, hold: id, script: step, just: null }); write(id, before, patch); };
  ui.undo = stay ? undo : null;
  write(id, patch, before); if (phone() && ui.view === 'hoje') scrollTo(0, 0);
  if (!stay) toast(kind === 'enviado' && inQueue ? `${R.shortName(x.name)} saiu da fila.${next ? ` Agora: ${R.shortName(next.name)}.` : ''}` : `${R.shortName(x.name)}: ${OUT.find(o => o[0] === kind)[1].toLowerCase()}.`, undo);
  topUp();
}
function askSale(id) {
  const x = byId(id), q = Number(x.quantity) || 10;
  if (profile === 'agenda') return register(id, 'fechou');
  openDialog(`<form method="dialog" id="f"><h2>Venda para ${esc(x.name)}</h2>
    <label>Quantidade de adesivos<input name="qty" type="number" min="1" max="10000" value="${q}" required></label><div id="calc" class="calc"></div>
    <label>Valor fechado (R$)<input name="val" type="number" min="0" step="0.01"></label>
    <div class="row end"><button class="btn" value="x" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Registrar venda</button></div></form>`, d => {
    const f = d.querySelector('form'), calc = () => { const n = Number(f.qty.value); if (!(n > 0)) return; const c = R.quote(n, settings.prices); f.val.value = c.total; d.querySelector('#calc').innerHTML = quoteHtml(n, c); };
    f.qty.oninput = calc; calc();
    return () => register(id, 'fechou', { quantity: Number(f.qty.value), value: Number(f.val.value) });
  });
}
function askDate(id, kind) {
  openDialog(`<form method="dialog"><h2>${kind === 'aceitou' ? 'Quando é o próximo passo?' : 'Quando voltar a falar?'}</h2><label>Data<input name="date" type="date" min="${today()}" value="${R.addDays(today(), kind === 'aceitou' ? 1 : 2)}" required></label>
    <div class="row end"><button class="btn" value="x" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Salvar</button></div></form>`, d => () => register(id, kind, { date: d.querySelector('input').value }));
}
const quoteHtml = (n, c) => `<b>${n} × ${R.brl(c.unit)} = ${R.brl(c.total)}</b>${c.up ? `<span>Ofereça ${c.up.qty}: sai por ${R.brl(c.up.total)}, ${c.up.total < c.total ? 'menos que isso' : 'o mesmo valor'}.</span>` : ''}`;
function openDialog(html, setup, cls = '') {
  const d = $('#dlg'); d.className = cls; d.innerHTML = html; const done = setup?.(d);
  d.onclose = () => { d.onclose = null; if (d.returnValue === 'ok') done?.(); d.innerHTML = ''; }; d.returnValue = ''; d.showModal();
}

/* ---------- telas ---------- */
const VIEWS = [['hoje', 'Hoje'], ['clientes', 'Clientes'], ['buscar', 'Buscar empresas'], ['pedidos', 'Pedidos'], ['roteiros', 'Resultados'], ['config', 'Configurações']];
const queue = () => R.inQueue(mine(), today()).sort((a, b) => (a.lat && b.lat ? 0 : 0) || R.evaluate(b, profile).score - R.evaluate(a, profile).score);
const tierTag = x => { const e = R.evaluate(x, profile); return `<span class="tier ${e.tier === 'Alta' ? 'hi' : e.tier === 'Média' ? 'mid' : 'lo'}" title="${esc(e.why.join(' · '))}">${e.tier}</span>`; };
const SLUG = { Novo: 'novo', 'Contato pendente': 'pend', 'Contato realizado': 'feito', 'Aguardando retorno': 'espera', Interessado: 'sim', Proposta: 'sim', Fechado: 'ok', 'Sem interesse': 'nao', Descartado: 'nao' };
const LABEL = { 'Sem interesse': 'Recusou', 'Contato pendente': 'Não atendeu' };
const label = s => LABEL[s] || s;
const badge = x => x.wrongContact ? '<span class="st nowa">Contato errado</span>' : x.noWhatsapp64 && R.statusOf(x) === 'Novo' ? '<span class="st nowa">Sem WhatsApp</span>' : `<span class="st ${SLUG[R.statusOf(x)]}">${esc(label(R.statusOf(x)))}</span>`;

function render() {
  if (!user) return;
  const due = R.dueReturns(mine(), today()).length, open = mine().filter(isOrder).length;
  $('#nav').innerHTML = VIEWS.filter(v => v[0] !== 'pedidos' || profile === 'nfc').map(([k, l]) => `<button data-go="${k}" ${ui.view === k ? 'aria-current="page"' : ''}>${ICON[k]}<span>${l}</span>${k === 'hoje' && due ? `<em>${due}</em>` : k === 'pedidos' && open ? `<em>${open}</em>` : ''}</button>`).join('');
  const M = [['hoje', 'Hoje'], ['clientes', 'Clientes'], ['buscar', 'Buscar'], ...(profile === 'nfc' ? [['pedidos', 'Pedidos']] : []), ['mais', 'Mais']], cur = ['roteiros', 'config'].includes(ui.view) ? 'mais' : ui.view;
  $('#tabbar').innerHTML = M.map(([k, l]) => `<button data-go="${k}" ${cur === k ? 'aria-current="page"' : ''}>${ICON[k]}<span>${l}</span>${k === 'hoje' && due ? `<em>${due}</em>` : k === 'pedidos' && open ? `<em>${open}</em>` : ''}</button>`).join('');
  document.body.dataset.view = ui.view;
  $('#profile').value = profile; $('#who').textContent = demo ? 'Modo exemplo: nada é salvo' : user.email || '';
  const a = document.activeElement, keep = a?.id && $('#view').contains(a) ? [a.id, a.selectionStart] : null;
  $('#view').innerHTML = ({ hoje: viewToday, clientes: viewClients, buscar: viewSearch, pedidos: viewOrders, roteiros: viewScripts, config: viewConfig, mais: viewMore })[ui.view]();
  if (keep) { const n = document.getElementById(keep[0]); n?.focus(); try { n?.setSelectionRange(keep[1], keep[1]); } catch { /* campo sem cursor */ } }
}

const svg = p => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICON = { hoje: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>'), clientes: svg('<path d="M4 6h16M4 12h16M4 18h10"/>'), buscar: svg('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'), pedidos: svg('<path d="M5 4h14v16H5zM9 9h6M9 13h6"/>'), roteiros: svg('<path d="M5 20V11M12 20V4M19 20v-6"/>'), config: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>'), mais: svg('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>') };
const themeNow = () => { try { return localStorage.getItem('cvia-tema') || 'auto'; } catch { return 'auto'; } };
const themePick = () => `<div class="theme" role="group" aria-label="Aparência">${[['light', 'Claro'], ['dark', 'Escuro'], ['auto', 'Automático']].map(([k, l]) => `<button type="button" data-theme-set="${k}" aria-pressed="${themeNow() === k}">${l}</button>`).join('')}</div>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-theme-set]'); if (!b) return; try { localStorage.setItem('cvia-tema', b.dataset.themeSet); } catch { /* sem armazenamento */ } window.applyTheme(b.dataset.themeSet); document.querySelectorAll('[data-theme-set]').forEach(x => x.setAttribute('aria-pressed', x.dataset.themeSet === b.dataset.themeSet)); });
function viewMore() {
  return `<header class="top"><h1>Mais</h1></header><div class="menu"><button class="card" data-go="roteiros"><span class="cn">Resultados</span><span class="cs">Quantos chegaram em cada etapa</span></button><button class="card" data-go="config"><span class="cn">Configurações</span><span class="cs">Mensagens, exemplos, preços e meta</span></button><div class="box"><span class="cn">Aparência</span>${themePick()}</div><button class="card ${profile === 'nfc' ? 'desk' : ''}" data-act="profile"><span class="cn">Trocar para ${profile === 'nfc' ? 'SimpliAgenda' : 'Adesivos NFC + QR Code'}</span><span class="cs">Perfil comercial atual: ${profile === 'nfc' ? 'Adesivos NFC + QR Code' : 'SimpliAgenda'}</span></button><button class="card" data-act="logout"><span class="cn">Sair</span><span class="cs">${esc(demo ? 'Modo exemplo' : user.email || '')}</span></button></div><p class="hint">Versão ${esc(localStorage.getItem('cvia-versao') || 'local')}</p>`;
}
function viewToday() {
  const s = R.dayStats(mine(), settings, today()), q = queue(), pend = q.filter(x => !R.handled(x, today())), done = q.filter(x => R.handled(x, today())), due = R.dueReturns(mine(), today());
  const slots = Array.from({ length: Math.max(settings.goal, s.closed) }, (_, i) => `<i class="slot ${i < s.closed ? 'on' : ''}"></i>`).join('');
  const date = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const list = ui.tab === 'fila' ? pend : ui.tab === 'retornos' ? due : done;
  const held = byId(ui.hold); if (held && !list.includes(held)) list.unshift(held);
  if (!list.some(x => x.id === ui.focus)) ui.focus = list[0]?.id || null;
  const msg = s.closed >= settings.goal ? 'Meta batida. O que vier agora é extra.' : s.accepted >= settings.goal ? `${plural(s.accepted, 'interessado', 'interessados')} hoje. Agora é mandar modelos e valores.` : `Faltam ${plural(settings.goal - s.closed, 'venda', 'vendas')} para a meta. Sem interessados suficientes, entram mais ${settings.batch} na fila.`;
  ui.cards = list.map(x => x.id);
  let body;
  if (!loaded) body = '<div class="empty"><p>Carregando seus clientes…</p></div>';
  else if (!q.length && !list.length && ui.tab === 'fila') body = `<div class="empty"><h2>Monte a lista de hoje</h2><p>Escolho ${settings.batch} empresas com telefone, próximas umas das outras e com mais chance de usar vários adesivos.</p>${baseError ? `<p class="err">${esc(baseError)}</p>` : ''}<button class="btn gold" data-act="start">Montar lista de hoje</button></div>`;
  else if (!list.length) body = ui.tab === 'fila' ? endOfQueue(s) : `<div class="empty"><p>${ui.tab === 'retornos' ? 'Nenhum retorno marcado para hoje.' : 'Nenhum contato registrado hoje ainda.'}</p></div>`;
  else body = `<div class="work ${ui.list ? 'showlist' : ''}"><ol class="list">${list.map(card).join('')}</ol>${focus(byId(ui.focus))}</div>`;
  return `<div class="hero"><header class="goal"><div><p class="date">${esc(date)}</p><h1>${s.closed} de ${settings.goal} vendas hoje</h1><p>${msg}</p></div><div class="slots" role="img" aria-label="${s.closed} de ${settings.goal} vendas">${slots}</div></header>
  <dl class="stats"><div><dt>Na fila</dt><dd>${pend.length}</dd></div><div><dt>Contatados</dt><dd>${s.contacted}<small> de até ${settings.cap}</small></dd></div><div><dt>Interessados</dt><dd>${s.accepted}</dd></div><div><dt>Vendas</dt><dd>${s.closed}</dd></div>${profile === 'nfc' ? `<div><dt>Valor vendido</dt><dd>${R.brl(s.revenue)}</dd></div>` : ''}</dl></div>
  <div class="bar"><div class="tabs">${[['fila', 'Fila', pend.length], ['retornos', 'Retornos', due.length], ['feitos', 'Feitos hoje', done.length]].map(([k, l, n]) => `<button data-tab="${k}" aria-pressed="${ui.tab === k}">${l} <b>${n}</b></button>`).join('')}</div>
  <div class="row">${list.length ? '<button class="btn" data-act="route">Abrir rota no mapa</button>' : ''}${q.length ? `<button class="btn" data-act="more">Trazer mais ${settings.batch}</button>` : ''}</div></div>${body}${week()}`;
}
const endOfQueue = s => s.accepted >= settings.goal
  ? '<div class="empty"><h2>Fila concluída</h2><p>Você já tem interessados suficientes para a meta. Cuide das propostas e visitas.</p></div>'
  : s.contacted >= settings.cap ? `<div class="empty"><h2>Limite do dia atingido</h2><p>Você já abordou ${s.contacted} empresas hoje. Parar aqui ajuda a proteger seu WhatsApp. Se for só ligar ou visitar, pode trazer mais.</p></div>`
  : '<div class="empty"><h2>Lote concluído</h2><p>Ainda não há interessados suficientes para a meta.</p><button class="btn gold" data-act="more">Trazer mais empresas</button></div>';
const card = x => `<li><button class="card" data-focus="${esc(x.id)}" ${x.id === ui.focus ? 'aria-current="true"' : ''}><span class="cn">${esc(x.name)}</span>${tierTag(x)}<span class="cs">${esc(x.segment)}${x.units > 1 ? ` · ${x.units} unidades` : ''}${x.address ? ` · ${esc(x.address)}` : ''}</span>${R.statusOf(x) !== 'Novo' || x.noWhatsapp64 ? `<span class="cb">${badge(x)}${ui.tab === 'feitos' && byStep(settings, profile) && stepsDone(x).length && nextStep(x) && !R.ENDED.has(R.statusOf(x)) ? `<span class="st next">Próxima: ${STEPS[nextStep(x)].toLowerCase()}</span>` : x.nextFollowUp ? `<small>retorno ${nice(x.nextFollowUp)}</small>` : ''}</span>` : ''}</button></li>`;

const variant = x => ui.pick[x.id] || variantFor(x);
const kindFor = x => suggest(x, R.statusOf(x), ui.tab, byStep(settings, profile));
const attKey = (x, kind) => kind === 'whatsapp' ? variant(x) : kind;
const thumb = a => a.type.startsWith('image/') ? `<img src="${esc(a.src)}" alt="" loading="lazy">` : a.type.startsWith('video/') ? `<video src="${esc(a.src)}#t=0.1" muted playsinline preload="metadata"></video>` : '<span class="doc">Arquivo</span>';
/** Anexos de uma mensagem: no cartão do cliente servem para enviar; em Configurações, para trocar. */
function attBox(k, edit) {
  const l = AX.list(profile, k); if (!l.length && !edit) return ''; // anexar é só em Configurações
  const want = k === 'e3' ? 'Anexar vídeo' : k === 'e4' ? 'Anexar fotos' : 'Anexar arquivo';
  return `<div class="photo atts" data-k="${k}" data-ed="${edit ? 1 : ''}">${l.length || edit ? `<b>${edit ? 'Anexos desta mensagem' : 'Anexos'}</b>` : ''}${l.length ? `<p>${edit ? 'Vão junto com esta mensagem para todos os clientes.' : touch ? 'Envie o texto primeiro. Depois toque em Enviar anexos e escolha a mesma conversa, que estará no topo.' : 'Depois de abrir o WhatsApp, a Central mostra como enviar.'}</p><div class="pics">${l.map((a, i) => `<div class="pic"><button type="button" data-act="att1" data-i="${i}">${thumb(a)}<span>${esc(a.name)}</span></button>${edit ? `<button type="button" class="link" data-act="attdel" data-i="${i}">Remover</button>` : ''}</div>`).join('')}</div>` : ''}
  <div class="row">${l.length && !edit && touch ? `<button type="button" class="btn" data-act="attall">Enviar anexos (${l.length})</button>` : ''}${edit || !l.length ? `<label class="btn sm file">${want}<input type="file" data-att multiple accept="${k === 'e3' ? 'video/*' : 'image/*,video/*,application/pdf'}"></label>` : ''}</div>${edit ? '<p class="hint">O arquivo fica guardado só neste aparelho. Para usar no celular e no computador, anexe nos dois.</p>' + (k === 'e3' ? '<p class="hint">Quer que o vídeo vá sozinho, sem anexar? Publique no Instagram ou no YouTube e cole o link no texto desta etapa.</p>' : '') : ''}</div>`;
}
const redrawAtt = () => document.querySelectorAll('.atts').forEach(d => { d.outerHTML = attBox(d.dataset.k, !!d.dataset.ed); });
/** A área de transferência só aceita PNG; outros formatos são convertidos. */
async function toPng(f) { if (f.type === 'image/png') return f; const b = await createImageBitmap(f), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); return new Promise(r => c.toBlob(r, 'image/png')); }
/** No computador o WhatsApp abre só com o texto: mostra na hora como mandar o anexo. */
function askAttach(x, l) {
  const img = a => a.type.startsWith('image/'), some = l.some(img), files = l.some(a => !img(a));
  openDialog(`<form method="dialog"><h2>Falta enviar ${l.length > 1 ? 'os anexos' : 'o anexo'}</h2><p>O WhatsApp abre a conversa só com o texto. Envie o texto e depois:</p>
    <div class="attlist">${l.map((a, i) => `<div>${thumb(a)}<span>${esc(a.name)}</span><button type="button" class="btn" data-n="${i}">${img(a) ? 'Copiar foto' : a.type.startsWith('video/') ? 'Baixar vídeo' : 'Baixar arquivo'}</button></div>`).join('')}</div>
    <ul class="howto">${some ? '<li><b>Foto:</b> clique em Copiar foto, volte à conversa e cole com Ctrl+V.</li>' : ''}${files ? '<li><b>Vídeo ou arquivo:</b> clique em Baixar. Depois arraste o arquivo da pasta Downloads para dentro da conversa, ou use o botão de anexar do WhatsApp.</li>' : ''}</ul>
    <div class="row end"><button class="btn" value="x">Ainda não enviei</button><button class="btn gold" value="ok">Enviei tudo</button></div></form>`, d => {
    d.querySelectorAll('[data-n]').forEach(b => b.onclick = async () => { if (await shareAtt([l[b.dataset.n]])) b.textContent = img(l[b.dataset.n]) ? 'Copiada ✓' : 'Baixado ✓'; });
    return () => register(x.id, 'enviado');
  });
}
async function shareAtt(items) {
  try {
    const files = await Promise.all(items.map(AX.toFile));
    if (touch && navigator.canShare?.({ files })) { await navigator.share({ files }); ui.attSent = true; return true; }
    if (!touch && files.length === 1 && files[0].type.startsWith('image/')) { await navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(files[0]) })]); toast('Foto copiada. Cole na conversa com Ctrl+V.'); return true; }
    for (const f of files) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    toast(files.length > 1 ? 'Arquivos baixados. Anexe na conversa pelo clipe.' : 'Arquivo baixado. Arraste da pasta Downloads para a conversa.'); return true;
  } catch (e) { if (e.name !== 'AbortError') { console.error(e); toast('Não consegui abrir o compartilhamento. Tente um arquivo de cada vez.'); } }
  return false;
}
const messageFor = (x, kind) => fill(script(settings, profile, kind === 'whatsapp' ? variant(x) : kind), x, settings);
const waNumber = x => R.leadPhone({ phone: x.whatsapp, contact: x.phone || x.contact });
const objList = (text, tel) => `<div class="objs"><p class="hint">Toque no que o cliente disse para ver a resposta.</p>${objections(text).map(g => `${g.title ? `<h3>${esc(g.title)}</h3>` : ''}${g.items.map(i => `<details name="obj"><summary>${esc(i.q)}</summary><div><p class="ans">${waHtml(i.a)}</p><div class="row"><button type="button" class="btn wa" data-act="objsend" ${tel ? '' : 'disabled'}>Enviar no WhatsApp</button><button type="button" class="btn" data-act="objcopy">Copiar</button></div><textarea hidden>${esc(i.a)}</textarea></div></details>`).join('')}`).join('')}</div>`;
function focus(x) {
  if (!x) return '';
  const tel = R.leadPhone(x), e = R.evaluate(x, profile), kind = ui.script || kindFor(x);
  const vk = variant(x), text = messageFor(x, kind), at = ui.cards.indexOf(x.id);
  const g = [x.name, x.city || 'Joinville', 'telefone WhatsApp'].join(' ');
  return `<article class="focus ${ui.sent === x.id ? 'sent' : ''}" aria-label="Contato atual"><div class="pager"><button class="btn sm" data-act="prev" ${at > 0 ? '' : 'disabled'} aria-label="Anterior">‹</button><button class="link" data-act="list">${at + 1} de ${ui.cards.length} · ver lista</button><button class="btn sm" data-act="next" ${at < ui.cards.length - 1 ? '' : 'disabled'} aria-label="Próxima">›</button></div><div class="fmain"><div class="fh"><div><h2>${esc(x.name)}<button class="pen" data-act="rename" aria-label="Alterar nome" title="Alterar nome">${svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>')}</button></h2><p>${esc(x.segment)}${x.address ? ` · ${esc(x.address)}` : ''}</p></div>${tierTag(x)}</div>
  <ul class="why">${e.why.slice(1).map(w => `<li>${esc(w)}</li>`).join('')}${x.attempts ? `<li>${plural(x.attempts, 'contato anterior', 'contatos anteriores')}</li>` : ''}</ul>
  ${x.notes ? `<p class="notes">${esc(x.notes)}</p>` : ''}
  ${ui.just && ui.hold === x.id ? `<div class="just" role="status"><p><b>${STEPS[ui.just]} ${ui.just === 'e3' ? 'enviado' : 'enviada'}.</b> Agora mande ${ui.just === 'e1' ? 'a pergunta' : 'as fotos'} para esta mesma empresa.</p><div class="row"><button class="btn sm" data-act="later">Deixar para depois</button><button class="link" data-act="undo">Desfazer</button></div></div>` : ''}
  <div class="tel"><strong>${esc(R.fmtPhone(tel) || 'Sem telefone')}</strong>${tel ? `<button class="link" data-act="copytel">Copiar</button>` : ''}</div>
  ${byStep(settings, profile) ? `<ol class="steps">${Object.entries(STEPS).map(([k, l], i) => `<li><button data-script="${k}" aria-pressed="${kind === k}" ${stepsDone(x).includes(k) ? `class="ok" disabled title="Já enviada para esta empresa"` : ''}><i>${stepsDone(x).includes(k) ? '✓' : i + 1}</i>${l}</button></li>`).join('')}</ol>${kind === 'e3' && R.statusOf(x) !== 'Interessado' ? '<p class="hint">Mande o vídeo depois que a pessoa responder.</p>' : ''}${STEPS[kind] ? '' : `<h3 class="mob">${KINDS[kind]}</h3>`}<label class="vr desk">Outra mensagem<select id="other"><option value="">Seguir as etapas</option>${Object.entries(KINDS).filter(([k]) => !['whatsapp', 'modelos'].includes(k)).map(([k, l]) => `<option value="${k}" ${kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : `<div class="tabs sm">${Object.entries(KINDS).map(([k, l]) => `<button data-script="${k}" aria-pressed="${kind === k}">${l}</button>`).join('')}</div>`}
  ${kind === 'whatsapp' ? `<label class="vr">Versão da mensagem<select id="variant">${Object.entries(VARIANTS).map(([k, l]) => `<option value="${k}" ${k === vk ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
  ${kind === 'objecoes' ? objList(text, tel) : `<textarea id="msg" aria-label="Roteiro: ${KINDS[kind] || STEPS[kind]}" rows="${phone() ? 9 : 12}">${esc(text)}</textarea>
  <div class="row act"><button class="btn wa" data-act="wa" ${tel ? '' : 'disabled'}>Abrir no WhatsApp <kbd>W</kbd></button>${tel ? `<a class="btn call" href="tel:+55${tel}">Ligar</a>` : ''}<button class="btn" data-act="copymsg">Copiar texto</button>${aiReady ? '<button class="btn" data-act="ai">Escrever com IA</button>' : ''}</div>`}
  ${SENDABLE.has(kind) ? attBox(attKey(x, kind)) : ''}
  </div><div class="fside desk"><h3>Como foi?</h3><div class="outs">${OUT.map(([k, l, n]) => `<button class="out o-${k}" data-out="${k}"><kbd>${n}</kbd>${l}</button>`).join('')}</div>
  <p class="links"><button class="link" data-act="client">Já é meu cliente</button><button class="link" data-act="discard">Não serve, trocar por outra</button></p>
  <p class="links">${tel ? `<a href="https://wa.me/55${waNumber(x) || tel}" data-wame target="_blank" rel="noopener">Não abriu? Usar o WhatsApp Web</a>` : ''}<a href="https://www.google.com/search?q=${encodeURIComponent(g)}" target="_blank" rel="noopener">Procurar no Google</a>${x.address || x.lat ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([x.name, x.address, 'Joinville'].filter(Boolean).join(', '))}" target="_blank" rel="noopener">Ver no mapa</a>` : ''}${/^https?:/i.test(x.website || '') ? `<a href="${esc(x.website)}" target="_blank" rel="noopener">Site</a>` : ''}<button class="link" data-edit="${esc(x.id)}">Editar dados</button></p></div></article>`;
}
function week() {
  const days = Array.from({ length: 7 }, (_, i) => R.addDays(today(), -i)), l = mine(), c = (k, d) => l.filter(x => x[k] === d).length;
  if (!l.some(x => x.contactedOn >= days[6])) return '';
  const t = k => days.reduce((s, d) => s + c(k, d), 0), tc = t('contactedOn'), ta = t('acceptedOn'), tv = t('closedOn');
  return `<section class="week"><h2>Últimos 7 dias</h2><p>${plural(tc, 'empresa abordada', 'empresas abordadas')}, ${plural(ta, 'interessado', 'interessados')} e ${plural(tv, 'venda', 'vendas')}.${tc ? ` De cada 10 abordagens, ${(ta / tc * 10).toFixed(1).replace('.', ',').replace(',0', '')} tiveram interesse.` : ''}</p>
  <div class="scroll"><table><thead><tr><th>Dia</th><th class="n">Novos contatos</th><th class="n">Interessados</th><th class="n">Vendas</th></tr></thead><tbody>${days.map(d => `<tr><td>${d === today() ? 'Hoje' : nice(d)}</td><td class="n">${c('contactedOn', d)}</td><td class="n">${c('acceptedOn', d)}</td><td class="n">${c('closedOn', d)}</td></tr>`).join('')}</tbody></table></div></section>`;
}

const match = (x, q) => !q || [x.name, x.address, x.phone, x.contact, x.neighborhood, x.notes].some(v => R.norm(v).includes(R.norm(q)));
const FILTERS = [['todos', 'Todos', () => true], ['Novo', 'Novos', x => R.statusOf(x) === 'Novo' && !x.noWhatsapp64], ['semwa', 'Sem WhatsApp', x => !!x.noWhatsapp64], ['errado', 'Contato errado', x => !!x.wrongContact], ...['Contato realizado', 'Contato pendente', 'Aguardando retorno', 'Interessado', 'Proposta', 'Fechado', 'Sem interesse', 'Descartado'].map(s => [s, label(s), x => R.statusOf(x) === s])];
function clientRows() { const f = FILTERS.find(f => f[0] === ui.status)[2]; return mine().filter(x => f(x) && match(x, ui.q) && (ui.seg === 'todos' || x.segment === ui.seg)).sort((a, b) => R.evaluate(b, profile).score - R.evaluate(a, profile).score); }
const segs = () => profile === 'agenda' ? R.AGENDA_SEGMENTS : R.NFC_SEGMENTS;
const segSelect = (id, v) => `<select id="${id}" aria-label="Segmento"><option value="todos">Todos os segmentos</option>${segs().map(s => `<option ${v === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>`;
function viewClients() {
  const rows = clientRows(), n = ui.sel.size;
  return `<header class="top"><div><h1>Clientes</h1><p>${plural(mine().length, 'empresa cadastrada', 'empresas cadastradas')}</p></div><div class="row"><button class="btn desk" data-act="export">Baixar planilha</button><button class="btn gold" data-act="new">Adicionar empresa</button></div></header>
  <div class="chips">${FILTERS.map(([k, l, f]) => `<button data-status="${k}" aria-pressed="${ui.status === k}">${l} <b>${mine().filter(f).length}</b></button>`).join('')}</div>
  <div class="bar"><input id="q" type="search" placeholder="Buscar por nome, rua ou telefone" aria-label="Buscar clientes" value="${esc(ui.q)}">${segSelect('seg', ui.seg)}</div>
  ${n ? `<div class="batch"><b>${plural(n, 'selecionado', 'selecionados')}</b><button class="btn" data-act="seltoday">Pôr na fila de hoje</button><select id="batchStatus" aria-label="Mudar status"><option value="">Mudar status para…</option>${R.STATUSES.map(s => `<option value="${s}">${label(s)}</option>`).join('')}</select><button class="btn danger" data-act="seldel">Excluir</button><button class="link" data-act="selnone">Limpar seleção</button></div>` : ''}
  ${rows.length ? `<div class="scroll"><table class="tbl"><thead><tr><th><input type="checkbox" data-act="selall" aria-label="Selecionar todos os exibidos"></th><th>Empresa</th><th>Contato</th><th>Status</th><th>Prioridade</th><th></th></tr></thead><tbody>${rows.slice(0, ui.show).map(x => `<tr><td><input type="checkbox" data-sel="${esc(x.id)}" ${ui.sel.has(x.id) ? 'checked' : ''} aria-label="Selecionar ${esc(x.name)}"></td><td><b>${esc(x.name)}</b><small>${esc(x.segment || '')}${x.units > 1 ? ` · ${x.units} unidades` : ''}${x.address ? ` · ${esc(x.address)}` : ''}</small></td><td class="nw">${esc(R.fmtPhone(R.leadPhone(x)) || '—')}</td><td>${badge(x)}${x.nextFollowUp && !R.ENDED.has(R.statusOf(x)) ? `<small>retorno ${nice(x.nextFollowUp)}</small>` : ''}</td><td>${tierTag(x)}</td><td class="nw"><button class="btn sm" data-edit="${esc(x.id)}">Abrir</button></td></tr>`).join('')}</tbody></table></div>${rows.length > ui.show ? `<button class="btn more" data-act="cmore">Mostrar mais (${rows.length - ui.show})</button>` : ''}` : `<div class="empty"><p>${mine().length ? 'Nenhuma empresa com esse filtro.' : 'Nenhuma empresa ainda. Monte a lista de hoje ou busque na base.'}</p></div>`}`;
}

const keyOf = x => newIdCached(x); const idCache = new WeakMap();
function newIdCached(x) { if (!idCache.has(x)) idCache.set(x, x.overtureId || x.osmId ? newId(x) : 'n-' + R.norm(x.name + ' ' + (x.address || ''))); return idCache.get(x); }
let extra = [];
let scored = { key: null, rows: [] };
function baseRows() {
  const key = [base, extra, all, profile];
  if (!scored.key || key.some((v, i) => v !== scored.key[i])) {
    const names = new Map(); for (const l of mine()) { const k = R.norm(l.name); names.set(k, [...(names.get(k) || []), l]); } const ids = new Set(mine().map(l => l.overtureId || l.osmId).filter(Boolean));
    scored = { key, rows: [...extra, ...base].map(x => ({ x, e: R.evaluate(x, profile), has: ids.has(x.overtureId || x.osmId) || (names.get(R.norm(x.name)) || []).some(l => R.sameBusiness(l, x)) })).sort((a, b) => (b.x.source === 'csv') - (a.x.source === 'csv') || b.e.score - a.e.score) };
  }
  return scored.rows.filter(({ x, has }) => (!ui.bphone || R.leadPhone(x)) && (!ui.bnew || !has) && (!ui.bunits || x.units > 1) && (ui.bseg === 'todos' || x.segment === ui.bseg) && match(x, ui.bq));
}
function viewSearch() {
  const rows = baseRows(), n = ui.bsel.size;
  return `<header class="top"><div><h1>Buscar empresas</h1><p>${baseError ? esc(baseError) : `${base.length.toLocaleString('pt-BR')} empresas de Joinville e região. Base de ${baseInfo}; ${removed.toLocaleString('pt-BR')} registros errados ou repetidos foram retirados.`}</p></div><div class="row"><label class="btn file">Importar planilha CSV<input type="file" id="csv" accept=".csv,text/csv"></label><button class="btn" data-act="refresh" ${ui.online ? 'hidden' : ''} ${ui.refreshing ? 'disabled' : ''}>${ui.refreshing ? 'Atualizando…' : 'Atualizar base'}</button></div></header>
  <div class="bar"><input id="bq" type="search" placeholder="Nome ou rua" aria-label="Buscar na base" value="${esc(ui.bq)}">${segSelect('bseg', ui.bseg)}<label class="ck"><input type="checkbox" id="bphone" ${ui.bphone ? 'checked' : ''}>Com telefone</label><label class="ck"><input type="checkbox" id="bnew" ${ui.bnew ? 'checked' : ''}>Ocultar já cadastradas</label><label class="ck"><input type="checkbox" id="bunits" ${ui.bunits ? 'checked' : ''}>Com filiais</label></div>
  ${n ? `<div class="batch"><b>${plural(n, 'selecionada', 'selecionadas')}</b><button class="btn gold" data-act="btoday">Pôr na fila de hoje</button><button class="btn" data-act="badd">Só cadastrar</button><button class="link" data-act="bnone">Limpar seleção</button></div>` : `<p class="hint">${plural(rows.length, 'empresa encontrada', 'empresas encontradas')}, da maior prioridade para a menor.</p>`}
  ${rows.length ? `<div class="scroll"><table class="tbl"><thead><tr><th></th><th>Empresa</th><th>Telefone</th><th>Prioridade</th><th>Por quê</th></tr></thead><tbody>${rows.slice(0, ui.bshow).map(({ x, e, has }) => `<tr><td><input type="checkbox" data-bsel="${esc(keyOf(x))}" ${ui.bsel.has(keyOf(x)) ? 'checked' : ''} ${has ? 'disabled' : ''} aria-label="Selecionar ${esc(x.name)}"></td><td><b>${esc(x.name)}</b><small>${esc(x.segment)}${x.address ? ` · ${esc(x.address)}` : ''}${has ? ' · já cadastrada' : ''}</small></td><td class="nw">${esc(R.fmtPhone(R.leadPhone(x)) || '—')}</td><td>${tierTag(x)}</td><td class="mut">${esc(e.why.slice(1).join(' · '))}</td></tr>`).join('')}</tbody></table></div>${rows.length > ui.bshow ? `<button class="btn more" data-act="bmore">Mostrar mais 50</button>` : ''}` : '<div class="empty"><p>Nada encontrado com esses filtros.</p></div>'}
  <p class="hint">Fontes: Overture Maps e © colaboradores do OpenStreetMap (ODbL). Telefones podem estar desatualizados.</p>`;
}

const PROD = [['links', 'Links do cliente recebidos'], ['pagina', 'Página de links montada'], ['ok', 'Cliente deu o ok'], ['arte', 'Arte do adesivo pronta'], ['impressao', 'Impresso'], ['gravacao', 'Tags gravadas e bloqueadas'], ['entregue', 'Entregue']];
const isOrder = x => R.statusOf(x) === 'Fechado' && x.closedOn && !x.production?.entregue;
function viewOrders() {
  const o = mine().filter(x => R.statusOf(x) === 'Fechado' && x.closedOn), open = o.filter(isOrder), done = o.filter(x => !isOrder(x));
  return `<header class="top"><div><h1>Pedidos</h1><p>Da venda até a entrega, para não esquecer nenhuma etapa.</p></div></header>${open.length ? `<div class="orders">${open.map(x => { const q = Number(x.quantity) || 0, t = Math.min(Number(x.tagsDone) || 0, q || 1e9); return `<article class="order"><h2>${esc(x.name)}</h2><p>${q ? plural(q, 'adesivo', 'adesivos') : 'Quantidade não informada'}${x.closedValue ? ` · ${R.brl(x.closedValue)}` : ''}</p><ul>${PROD.map(([k, l]) => `<li><label class="ck"><input type="checkbox" data-step="${k}" data-id="${esc(x.id)}" ${x.production?.[k] ? 'checked' : ''}>${l}</label></li>`).join('')}</ul>${q ? `<div class="tags"><span>Tags gravadas: <b>${t}</b> de ${q}</span><button class="btn sm" data-tag="-1" data-id="${esc(x.id)}" ${t ? '' : 'disabled'} aria-label="Tirar uma tag">−</button><button class="btn sm" data-tag="1" data-id="${esc(x.id)}" ${t < q ? '' : 'disabled'} aria-label="Somar uma tag">+</button></div>` : ''}</article>`; }).join('')}</div>` : '<div class="empty"><p>Nenhum pedido em andamento. Quando você marcar “Fechou venda”, ele aparece aqui.</p></div>'}${done.length ? `<p class="hint">${plural(done.length, 'pedido entregue', 'pedidos entregues')}.</p>` : ''}`;
}
const waHtml = t => esc(t).replace(/\*([^*\n]+)\*/g, '<b>$1</b>');
const EX = () => ({ name: 'Cantina Exemplo', segment: segs()[0] });
const others = () => Object.entries(KINDS).filter(([k]) => profile === 'agenda' ? k !== 'whatsapp' : !['whatsapp', 'modelos'].includes(k));
const firsts = () => profile === 'nfc' ? Object.entries(STEPS).map(([k, l], i) => [k, `Etapa ${i + 1}`, l]) : Object.entries(VARIANTS).map(([k, l]) => [k, l.split(' · ')[0], l.split(' · ')[1]]);
const WHEN = { e1: 'Primeiro contato. Diz quem você é e o que oferece.', e2: 'Vai logo depois da apresentação, para a pessoa responder.', e3: 'Mande quando a pessoa responder.', e4: 'Mande depois do vídeo, para ela escolher o formato.', proposta: 'Mande quando a pessoa pedir os valores.', previa: 'Mande quando a pessoa topar e quiser ver a arte.', retorno: 'Mande para quem não respondeu.', ligacao: 'Roteiro para falar ao telefone.', visita: 'Passo a passo para a visita.', objecoes: 'Para editar: a objeção fica entre aspas e a resposta logo abaixo. O nome do grupo fica entre colchetes.' };
const editor2 = () => {
  const F = firsts(), O = others(); if (![...F, ...O].some(([k]) => k === ui.rkind)) ui.rkind = F[0][0];
  const k = ui.rkind, t = script(settings, profile, k), mineText = t !== TEXTS[profile][k];
  return `<ol class="steps n${F.length}">${F.map(([i, n, l]) => `<li><button type="button" data-rkind="${i}" aria-pressed="${k === i}"><i>${n}</i>${l}</button></li>`).join('')}</ol>
  <label class="vr">Outras mensagens<select id="rother"><option value="">Escolher…</option>${O.map(([i, l]) => `<option value="${i}" ${k === i ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  ${WHEN[k] && profile === 'nfc' ? `<p class="hint">${WHEN[k]}</p>` : ''}
  <div class="two"><div><h3>Como o cliente recebe</h3><pre id="rprev">${waHtml(fill(t, EX(), settings))}</pre></div><div>${SENDABLE.has(k) || VARIANTS[k] ? attBox(k, true) : ''}
  <details class="edit" data-sec="edit" ${ui.open.has('edit') ? 'open' : ''}><summary>Editar o texto${mineText ? ' (alterado por você)' : ''}</summary><label>Texto<textarea id="rtext" rows="14">${esc(t)}</textarea></label>
  <p class="hint">O que está entre chaves a Central troca sozinha para cada empresa. Toque para incluir no texto:</p><div class="vars">${TAGS.map(([f, l]) => `<button type="button" data-act="addvar" data-f="${f}">${l}<small>{${f}}</small></button>`).join('')}</div>
  <div class="row"><button type="button" class="btn gold" data-act="rsave">Salvar mensagem</button><button type="button" class="btn" data-act="rreset">Voltar ao texto sugerido</button></div></details></div></div>`;
};
function viewScripts() {
  if (profile === 'nfc') {
    const l = mine(), n = k => l.filter(x => stepsDone(x).includes(k)).length, any = n('e1'), ok = l.filter(x => stepsDone(x).length && x.acceptedOn).length, sold = l.filter(x => stepsDone(x).length && x.closedOn).length;
    return `<header class="top"><div><h1>Resultados</h1><p>Quantas empresas chegaram em cada etapa.</p></div></header>
    ${any ? `<ul class="funnel">${[...Object.entries(STEPS).map(([k, v], i) => [`Etapa ${i + 1}: ${v}`, n(k)]), ['Tiveram interesse', ok, 1], ['Fecharam venda', sold, 1]].map(([a, v, w]) => `<li class="${w ? 'win' : ''}"><span>${a}</span><i style="--w:${Math.min(100, Math.round(v / any * 100))}%"></i><b>${v}</b></li>`).join('')}</ul>` : '<div class="empty"><p>Os números aparecem depois do primeiro envio.</p></div>'}<p class="links"><button class="link" data-go="config">Editar mensagens em Configurações</button></p>`;
  }
  const res = results(mine()), any = res.some(r => r.sent);
  return `<header class="top"><div><h1>Roteiros</h1><p>A primeira mensagem tem três versões. A Central alterna entre elas e mostra qual traz mais interessados.</p></div></header>
  ${any ? `<div class="scroll vres"><table><thead><tr><th>Versão</th><th class="n">Enviadas</th><th class="n">Interessados</th><th class="n">Vendas</th></tr></thead><tbody>${res.filter(r => VARIANTS[r.k]).map(r => `<tr><td>${VARIANTS[r.k]}</td><td class="n">${r.sent}</td><td class="n">${r.ok}</td><td class="n">${r.sold}</td></tr>`).join('')}</tbody></table></div>` : ''}
  ${editor2()}`;
}
const sec = (id, title, sub, html) => `<details class="sec${['msg', 'ex'].includes(id) ? ' big' : ''}" data-sec="${id}" ${ui.open.has(id) ? 'open' : ''}><summary><b>${title}</b><span>${sub}</span></summary><div class="in">${html}</div></details>`;
const exPreview = () => fill(script(settings, profile, 'e1') + '\n\n' + script(settings, profile, 'e2'), { name: 'Exemplo', segment: ui.eseg }, { ...settings, segments: { ...settings.segments, [ui.eseg]: { needs: $('#eneeds')?.value ?? segmentText(settings, ui.eseg, 'needs'), examples: $('#eexamples')?.value ?? segmentText(settings, ui.eseg, 'examples') } } });
function viewConfig() {
  const nfc = profile === 'nfc';
  document.querySelectorAll('details[data-sec]').forEach(d => d.open ? ui.open.add(d.dataset.sec) : ui.open.delete(d.dataset.sec));
  return `<header class="top"><h1>Configurações</h1></header><div class="cfg">
  ${sec('msg', 'Mensagens e anexos', nfc ? 'Etapas 1 a 4: texto, vídeo e fotos' : 'Texto e arquivos de cada mensagem', editor2())}
  ${nfc ? sec('ex', 'Exemplos por segmento', 'O que muda na mensagem para restaurante, loja, padaria…', `<div id="ex"><label>Segmento<select id="eseg">${R.NFC_SEGMENTS.map(v => `<option ${v === ui.eseg ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>Quando o cliente precisa…<textarea id="eneeds" rows="3">${esc(segmentText(settings, ui.eseg, 'needs'))}</textarea></label><label>A página pode reunir…<textarea id="eexamples" rows="4">${esc(segmentText(settings, ui.eseg, 'examples'))}</textarea></label>
    <div class="row"><button type="button" class="btn gold" data-act="esave">Salvar exemplos</button><button type="button" class="btn" data-act="ereset">Voltar ao sugerido</button></div></div><div><h3>Como ficam as etapas 1 e 2</h3><pre id="eprev">${waHtml(exPreview())}</pre></div>`) : ''}
  <form id="cfg">
  ${sec('eu', 'Como você se apresenta', 'Nome, negócio e Instagram', `<div class="grid"><label>Seu nome<input name="me" maxlength="60" autocomplete="given-name" value="${esc(settings.me || 'Gustavo')}"></label><label>Nome do negócio<input name="brand" maxlength="60" value="${esc(settings.brand || 'NFC QR Code')}"></label><label>Instagram<input name="instagram" maxlength="120" autocapitalize="none" placeholder="@seuperfil" value="${esc(settings.instagram ?? 'adesivo_nfcqrcode')}"></label></div><p class="hint">O Instagram entra na mensagem de Modelos. Sem ele, a frase não aparece.</p><div class="row"><button class="btn gold">Salvar</button></div>`)}
  ${sec('meta', 'Meta do dia', `${settings.goal} vendas, lotes de ${settings.batch}`, `<div class="grid"><label>Vendas por dia<input name="goal" type="number" min="1" max="50" value="${settings.goal}"></label><label>Empresas por lote<input name="batch" type="number" min="1" max="20" value="${settings.batch}"></label><label>Máximo de abordagens por dia<input name="cap" type="number" min="1" max="100" value="${settings.cap}"></label></div><p class="hint">Quando você terminar o lote sem bater a meta de interessados, entra outro, até o máximo do dia.</p><div class="row"><button class="btn gold">Salvar</button></div>`)}
  ${nfc ? sec('preco', 'Preços', settings.prices.map(p => R.brl(p.price)).join(' / ') + ' por adesivo', `<div class="prices">${settings.prices.map((p, i) => `<div class="grid"><label>A partir de<input name="min${i}" type="number" min="1" value="${p.min}" ${i ? '' : 'readonly'}></label><label>Valor unitário (R$)<input name="price${i}" type="number" min="0" step="0.01" value="${p.price}"></label></div>`).join('')}</div><label>Simular quantidade<input id="sim" type="number" min="1" value="${ui.sim || 45}"></label><div class="calc" id="simout">${quoteHtml(ui.sim || 45, R.quote(ui.sim || 45, settings.prices))}</div><div class="row"><button class="btn gold">Salvar</button></div>`) : ''}
  ${sec('cli', 'Já são clientes', 'Não entram na fila', `<label>Um nome por linha. Eles não entram na fila.<textarea name="clients" rows="4">${esc(settings.clients.join('\n'))}</textarea></label><div class="row"><button class="btn gold">Salvar</button></div>`)}
  </form>
  ${sec('bkp', 'Cópia de segurança', 'Baixar todos os clientes', `<div class="row"><button class="btn" data-act="backup">Baixar todos os clientes</button></div>`)}</div>`;
}

/* ---------- ficha ---------- */
const FIELDS = [['name', 'Nome', 'text'], ['segment', 'Segmento', 'seg'], ['status', 'Status', 'st'], ['nextFollowUp', 'Retornar em', 'date'], ['phone', 'Telefone', 'text'], ['whatsapp', 'WhatsApp', 'text'], ['instagram', 'Instagram', 'text'], ['website', 'Site', 'text'], ['address', 'Endereço', 'text'], ['neighborhood', 'Bairro', 'text'], ['city', 'Cidade', 'text'], ['tablesEstimated', 'Mesas', 'number'], ['units', 'Unidades', 'number'], ['quantity', 'Adesivos', 'number'], ['notes', 'Observações', 'area']];
function editor(id) {
  const x = id ? byId(id) : { segment: segs()[0], status: 'Novo', city: 'Joinville' }; if (!x) return;
  const val = k => k === 'phone' ? x.phone || x.contact || '' : k === 'status' ? R.statusOf(x) : x[k] ?? '';
  openDialog(`<form method="dialog" class="ed"><div class="row spread"><h2>${id ? esc(x.name) : 'Nova empresa'}</h2><button class="btn sm" value="x" formnovalidate>Fechar</button></div><div class="grid">${FIELDS.map(([k, l, t]) => `<label class="${t === 'area' ? 'full' : ''}">${l}${t === 'area' ? `<textarea name="${k}" rows="3" maxlength="4000">${esc(val(k))}</textarea>` : t === 'st' || t === 'seg' ? `<select name="${k}">${(t === 'st' ? R.STATUSES : [...new Set([...segs(), x.segment].filter(Boolean))]).map(s => `<option value="${esc(s)}" ${val(k) === s ? 'selected' : ''}>${esc(t === 'st' ? label(s) : s)}</option>`).join('')}</select>` : `<input name="${k}" type="${t}" ${t === 'number' ? 'min="0" max="10000" step="1"' : 'maxlength="300"'} ${k === 'name' ? 'required' : ''} value="${esc(val(k))}">`}</label>`).join('')}<label class="ck full"><input type="checkbox" name="nowa" ${x.noWhatsapp64 ? 'checked' : ''}>Este contato não tem WhatsApp</label></div>
  <div id="found"></div><div class="row spread"><div class="row"><button type="button" class="btn" id="find">Procurar contato</button>${id ? '<button type="button" class="btn danger" id="del">Excluir</button>' : ''}</div><button class="btn gold" value="ok">Salvar</button></div></form>`, d => {
    const f = d.querySelector('form');
    d.querySelector('#find').onclick = e => findContact(f, x, e.target, d.querySelector('#found'));
    d.querySelector('#del')?.addEventListener('click', async () => { if (confirm(`Excluir ${x.name} definitivamente? Não dá para desfazer.`)) { d.close(); await guard(() => db.remove(id)); toast('Empresa excluída.'); } });
    return () => {
      const p = {}; for (const [k, , t] of FIELDS) { const v = f[k].value.trim(); p[k] = t === 'number' ? (v === '' ? null : Number(v)) : v; }
      p.contact = p.phone; p.noWhatsapp64 = f.nowa.checked;
      // corrigiu o número: a empresa volta a ser nova
      if (x.wrongContact && (p.status !== 'Descartado' || R.phoneDigits(p.phone) !== R.phoneDigits(x.phone || x.contact) || p.whatsapp !== (x.whatsapp || ''))) { p.wrongContact = false; if (p.status === 'Descartado') p.status = 'Novo'; }
      if (p.status === 'Novo' && x.status && x.status !== 'Novo') Object.assign(p, { contactedOn: null, lastContactOn: null, acceptedOn: null, closedOn: null, noWhatsappOn: null, queueDate: null, stepsDone: null });
      if (R.ACCEPTED.has(p.status) && !x.acceptedOn) p.acceptedOn = today();
      if (p.status === 'Fechado' && !x.closedOn) { p.closedOn = today(); if (p.quantity && profile === 'nfc') p.closedValue = R.quote(p.quantity, settings.prices).total; }
      guard(async () => { id ? await db.update(id, p) : await db.create(newId({}), { ...p, source: 'manual', menuOpportunity: 'unknown' }); toast('Dados salvos.'); topUp(); });
    };
  }, 'wide');
}
async function findContact(f, x, btn, out) {
  btn.disabled = true; btn.textContent = 'Procurando…'; const hits = [], post = async (u, b) => { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); const j = await r.json(); if (!r.ok) throw Error(j.detail); return j; };
  const add = (field, name, v, from) => { if (v && !hits.some(h => h.v === v)) hits.push({ field, name, v, from }); };
  const tries = [];
  const b = base.find(y => R.sameBusiness(y, { ...x, name: f.name.value })); if (b) { add('phone', 'Telefone', b.phone, 'base'); add('website', 'Site', b.website, 'base'); add('instagram', 'Instagram', b.instagram, 'base'); }
  if (!ui.online && f.name.value) tries.push(post('api/overture/contacts-match', { items: [{ key: 'a', overtureId: x.overtureId || '', name: f.name.value, address: f.address.value }] }).then(d => { const r = d.results[0] || {}; add('phone', 'Telefone', r.phone, 'base'); add('website', 'Site', r.website, 'base'); add('instagram', 'Instagram', r.instagram, 'base'); }));
  if (!ui.online && /^(node|way|relation)\/\d+$/.test(x.osmId || '')) tries.push(post('api/contacts/osm-batch', { osmIds: [x.osmId] }).then(d => { const r = d.results[0] || {}; add('phone', 'Telefone', r.phone, 'OpenStreetMap'); add('whatsapp', 'WhatsApp', r.whatsapp, 'OpenStreetMap'); add('website', 'Site', r.website, 'OpenStreetMap'); }));
  if (!ui.online && f.website.value) tries.push(post('api/contacts/inspect', { website: f.website.value }).then(d => { d.phones.forEach(v => add('phone', 'Telefone', v, 'site')); d.whatsapps.forEach(v => add('whatsapp', 'WhatsApp', R.phoneDigits(v) || '', 'site')); d.instagram.forEach(v => add('instagram', 'Instagram', v, 'site')); }));
  const res = await Promise.allSettled(tries); const bad = res.filter(r => r.status === 'rejected').length;
  out.innerHTML = (hits.length ? hits.map((h, i) => `<div class="hit"><span>${h.name}: <b>${esc(h.v)}</b> <small>${h.from}</small></span><button type="button" class="btn sm" data-i="${i}">Usar</button></div>`).join('') : '<p class="hint">Nenhum contato novo encontrado.</p>') + (bad ? '<p class="hint">Uma das fontes não respondeu.</p>' : '');
  out.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const h = hits[b.dataset.i]; f[h.field].value = h.v; b.textContent = 'Usado'; });
  btn.disabled = false; btn.textContent = 'Procurar contato';
}

/* ---------- planilhas ---------- */
function download(name, rows) {
  const cell = v => { let s = String(v ?? ''); if (/^[=+@\-]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const cols = [['nome', 'name'], ['segmento', 'segment'], ['telefone', 'phone'], ['whatsapp', 'whatsapp'], ['status', 'status'], ['retorno', 'nextFollowUp'], ['endereco', 'address'], ['bairro', 'neighborhood'], ['cidade', 'city'], ['site', 'website'], ['instagram', 'instagram'], ['mesas', 'tablesEstimated'], ['unidades', 'units'], ['adesivos', 'quantity'], ['valor', 'closedValue'], ['primeiro_contato', 'contactedOn'], ['ultimo_contato', 'lastContactOn'], ['aceite', 'acceptedOn'], ['venda', 'closedOn'], ['sem_whatsapp', 'noWhatsapp64'], ['observacoes', 'notes']];
  const csv = '\ufeff' + [cols.map(c => c[0]).join(';'), ...rows.map(x => cols.map(([, k]) => cell(k === 'phone' ? R.fmtPhone(x.phone || x.contact) : k === 'status' ? R.statusOf(x) : k === 'noWhatsapp64' ? (x[k] ? 'sim' : '') : x[k])).join(';'))].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `${name}-${today()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function parseCSV(t) {
  t = t.replace(/^\uFEFF/, ''); const head = t.split(/\r?\n/, 1)[0], sep = head.split(';').length >= head.split(',').length ? ';' : ','; const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === '"') { if (q && t[i + 1] === '"') { f += '"'; i++; } else q = !q; } else if (c === sep && !q) { row.push(f); f = ''; } else if ((c === '\n' || c === '\r') && !q) { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += c; }
  row.push(f); rows.push(row); return rows.filter(r => r.some(v => v.trim()));
}
async function importCSV(file) {
  if (file.size > 2e6) return toast('Arquivo acima de 2 MB. Divida em partes menores.');
  const [h, ...rows] = parseCSV(await file.text()), H = (h || []).map(R.norm), col = (r, ...n) => { const i = H.findIndex(v => n.includes(v)); return i < 0 ? '' : String(r[i] || '').trim().slice(0, 300); };
  if (!H.some(v => ['nome', 'empresa', 'estabelecimento'].includes(v))) return toast('A planilha precisa de uma coluna chamada “nome”.');
  const stem = s => R.norm(s).split(' ')[0].replace(/s$/, '');
  extra = rows.map(r => { const name = col(r, 'nome', 'empresa', 'estabelecimento'), g = col(r, 'segmento', 'categoria', 'tipo'); return { name, segment: segs().find(s => stem(s) === stem(g)) || (profile === 'nfc' && R.classify({ name })) || segs().at(-1), phone: col(r, 'telefone', 'celular', 'contato'), whatsapp: col(r, 'whatsapp'), address: col(r, 'endereco'), neighborhood: col(r, 'bairro'), city: col(r, 'cidade') || 'Joinville', website: col(r, 'site', 'website'), instagram: col(r, 'instagram'), source: 'csv', units: 1 }; }).filter(x => x.name);
  Object.assign(ui, { bq: '', bseg: 'todos', bphone: false, bnew: true, bunits: false, bsel: new Set(extra.map(keyOf)) }); render(); toast(`${plural(extra.length, 'empresa lida', 'empresas lidas')} da planilha e já selecionadas.`);
}

/* ---------- ações ---------- */
async function chosen(toQueue) {
  const rows = [...extra, ...base].filter(x => ui.bsel.has(keyOf(x)) && !mine().some(l => R.sameBusiness(l, x))); ui.bsel.clear();
  await guard(async () => { for (const x of rows) await db.create(x.overtureId || x.osmId ? newId(x) : newId({}), { ...asLead(x), ...(toQueue ? { queueDate: today() } : {}) }); toast(`${plural(rows.length, 'empresa cadastrada', 'empresas cadastradas')}${toQueue ? ' e na fila de hoje' : ''}.`); }); render();
}
const ACT = {
  start: async () => { const me = $('#me')?.value.trim(); if (me) await saveSettings({ me }); topUp(Math.min(settings.batch, settings.cap)); }, more: () => topUp(settings.batch),
  route: () => { const l = ui.tab === 'retornos' ? R.dueReturns(mine(), today()) : queue().filter(x => (ui.tab === 'feitos') === R.handled(x, today())); const u = R.routeUrl(l); if (u) window.open(u, '_blank', 'noopener'); if (l.length > 10) toast('O mapa aceita 10 paradas por vez. Abri as 10 primeiras.'); },
wa: () => {
    const x = byId(ui.focus), t = x && waNumber(x); if (!t) return toast('Esta empresa não tem telefone válido.');
    if ((ui.script || kindFor(x)) === 'objecoes') return; // aqui cada resposta tem o próprio botão
    if (stepsDone(x).includes(ui.script || kindFor(x))) return toast('Esta etapa já foi enviada para esta empresa.');
    const kind = ui.script || kindFor(x), alt = byStep(settings, profile) ? (k => SENDABLE.has(k) ? k : 'retorno')(kindFor(x)) : 'whatsapp', text = SENDABLE.has(kind) ? $('#msg').value : messageFor(x, alt);
    ui.sent = x.id; ui.sentKind = SENDABLE.has(kind) ? kind : alt; ui.sentVariant = variant(x); ui.attSent = false; document.querySelector('.focus')?.classList.add('sent');
    if (touch) store.set(PEND, { id: x.id, kind: ui.sentKind, variant: ui.sentVariant, at: Date.now() });
    location.href = `whatsapp://send?phone=55${t}&text=${encodeURIComponent(text)}`;
    if (!touch) { const l = AX.list(profile, attKey(x, ui.sentKind)); if (l.length) askAttach(x, l); }
  },
objsend: (_, b) => { location.href = `whatsapp://send?phone=55${waNumber(byId(ui.focus))}&text=${encodeURIComponent(b.closest('details').querySelector('textarea').value)}`; },
  objcopy: async (_, b) => { await copy(b.closest('details').querySelector('textarea').value); toast('Resposta copiada.'); },
  att1: (_, b) => shareAtt([AX.list(profile, b.closest('.atts').dataset.k)[b.dataset.i]]), attall: (_, b) => shareAtt(AX.list(profile, b.closest('.atts').dataset.k)),
  attdel: (_, b) => guard(async () => { await AX.remove(profile, b.closest('.atts').dataset.k, Number(b.dataset.i)); redrawAtt(); }),
  rename: () => { const x = byId(ui.focus); if (!x) return; openDialog(`<form method="dialog"><h2>Alterar nome</h2><label>Nome do estabelecimento<input name="name" maxlength="300" required value="${esc(x.name)}"></label><div class="row end"><button class="btn" value="x" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Salvar nome</button></div></form>`, d => { const i = d.querySelector('input'); setTimeout(() => i.select(), 50); return () => { const name = i.value.trim(); if (!name || name === x.name) return; write(x.id, { name }, { name: x.name }).then(ok => ok && toast('Nome alterado.', () => write(x.id, { name: x.name }, { name }))); }; }); },
  later: () => { const x = byId(ui.focus); Object.assign(ui, { tab: ui.back ? 'fila' : ui.tab, back: false, hold: null, just: null, script: null, undo: null, focus: ui.back ? null : ui.focus }); render(); if (phone()) scrollTo(0, 0); toast(`${R.shortName(x.name)} está em Feitos hoje.`); }, undo: () => ui.undo?.(),
  prev: () => step(-1), next: () => step(1), list: () => { ui.list = true; render(); },
  copymsg: async () => { await copy($('#msg').value); toast('Texto copiado.'); }, copytel: async () => { await copy(R.fmtPhone(R.leadPhone(byId(ui.focus)))); toast('Telefone copiado.'); },
  ai: async (_, b) => { const x = byId(ui.focus); b.disabled = true; b.textContent = 'Escrevendo…'; await guard(async () => { const r = await fetch('api/ai/draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task: 'abordagem', quantity: 10, unitPrice: R.quote(10, settings.prices).unit, lead: { name: x.name, segment: x.segment, status: x.status, city: x.city, neighborhood: x.neighborhood, tablesEstimated: x.tablesEstimated } }) }); const j = await r.json(); if (!r.ok) throw Error(j.detail); $('#msg').value = j.text; }); b.disabled = false; b.textContent = 'Escrever com IA'; },
  discard: () => swap({ status: 'Descartado' }, 'saiu da fila'), client: () => swap({ status: 'Fechado', nextFollowUp: '', queueDate: null }, 'marcada como cliente'),
  profile: () => { const p = $('#profile'); p.value = profile === 'nfc' ? 'agenda' : 'nfc'; p.onchange({ target: p }); }, logout: () => $('#logout').click(),
  new: () => editor(), export: () => download('clientes', clientRows()), backup: () => download('copia-de-seguranca', all),
  selnone: () => { ui.sel.clear(); render(); }, cmore: () => { ui.show += 50; render(); }, bmore: () => { ui.bshow += 50; render(); }, bnone: () => { ui.bsel.clear(); render(); },
  selall: (_, b) => { clientRows().slice(0, ui.show).forEach(x => b.checked ? ui.sel.add(x.id) : ui.sel.delete(x.id)); render(); },
  seltoday: () => guard(async () => { const l = [...ui.sel].map(byId).filter(x => x && !R.ENDED.has(R.statusOf(x))); for (const x of l) await db.update(x.id, { queueDate: today(), lastContactOn: null, noWhatsappOn: null }); ui.sel.clear(); render(); toast(`${plural(l.length, 'empresa foi', 'empresas foram')} para a fila de hoje.`); }),
  seldel: () => { const l = [...ui.sel].map(byId).filter(Boolean); if (confirm(`Excluir ${plural(l.length, 'empresa', 'empresas')} definitivamente? Não dá para desfazer.`)) guard(async () => { for (const x of l) { await db.remove(x.id); ui.sel.delete(x.id); } toast('Empresas excluídas.'); }); },
  btoday: () => chosen(true), badd: () => chosen(false),
  refresh: async () => { ui.refreshing = true; render(); try { const r = await fetch('api/overture/search?refresh=true'); const j = await r.json(); if (!r.ok) throw Error(j.detail); const old = baseInfo; await loadBase(); toast(old === baseInfo ? 'Não veio base nova agora. A atual continua valendo.' : 'Base atualizada.'); } catch (e) { toast('Não consegui atualizar agora. A base atual continua valendo.'); console.error(e); } ui.refreshing = false; render(); },
  addvar: (_, b) => { const t = $('#rtext'), v = `{${b.dataset.f}}`, i = t.selectionStart ?? t.value.length; t.setRangeText(v, i, t.selectionEnd ?? i, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); t.focus(); },
rsave: async () => { ui.dirty = false; await saveScript($('#rtext').value); render(); },
  rreset: async () => { ui.dirty = false; await saveScript(null); render(); },
  esave: async () => { const needs = $('#eneeds').value.trim(), examples = $('#eexamples').value.trim(); if (!needs || !examples) return toast('Preencha os dois campos.'); ui.dirty = false; await saveSettings({ segments: { ...settings.segments, [ui.eseg]: { needs, examples } } }); render(); },
  ereset: async () => { ui.dirty = false; await saveSettings({ segments: { ...settings.segments, [ui.eseg]: { needs: null, examples: null } } }); render(); },
};
function step(d) { const i = ui.cards.indexOf(ui.focus) + d; if (ui.cards[i]) { ui.focus = ui.cards[i]; ui.script = ui.hold = ui.just = null; render(); } }
/** No celular, ao voltar do WhatsApp, pergunta na hora como foi. */
function askSent() {
  const x = byId(ui.sent); if (!x || ui.view !== 'hoje' || $('#dlg').open) return;
  const k = ui.sentKind, next = chained(x, k), n = AX.list(profile, attKey(x, k)), share = n.length && !ui.attSent;
  openDialog(`<form method="dialog" class="sheet"><h2>Enviou para ${esc(R.shortName(x.name))}?</h2>${share ? `<button type="button" class="btn gold" id="sendAtt">Enviar ${plural(n.length, 'anexo', 'anexos')} agora</button><p class="hint">Escolha a mesma conversa. Ela estará no topo da lista do WhatsApp.</p>` : ''}
  ${next ? `<button class="btn ${share ? '' : 'gold'}" value="seguir">Sim, ir para ${next === 'e2' ? 'a pergunta' : 'as fotos'}</button>` : ''}<button class="btn ${share || next ? '' : 'gold'}" value="enviado">${next ? 'Sim, e passar para outra empresa' : 'Sim, mensagem enviada'}</button><button class="btn" value="semwhatsapp">Não tem WhatsApp</button><button class="btn" value="contatoerrado">Contato não é da empresa</button><button class="btn" value="x">Ainda não enviei</button></form>`);
  const d = $('#dlg'); d.onclose = () => { d.onclose = null; const v = d.returnValue; d.innerHTML = ''; if (v === 'seguir') register(x.id, 'enviado', { stay: true }); else if (['enviado', 'semwhatsapp', 'contatoerrado'].includes(v)) register(x.id, v, { stay: false }); else if (v === 'x') store.set(PEND, null); };
  d.querySelector('#sendAtt')?.addEventListener('click', async () => { if (await shareAtt(n)) { left = false; if (d.open) { d.returnValue = ''; d.close(); } setTimeout(askSent, 300); } });
}
/** O celular às vezes fecha a página enquanto o WhatsApp está aberto: ao voltar, retoma a pergunta. */
function resumeSent() {
  const p = store.get(PEND, null), x = p && byId(p.id); if (!p || !touch) return;
  if (!x || Date.now() - p.at > 12 * 36e5 || stepsDone(x).includes(p.kind)) return store.set(PEND, null);
  Object.assign(ui, { sent: x.id, sentKind: p.kind, sentVariant: p.variant, focus: x.id, hold: x.id }); if (STEPS[p.kind]) ui.script = p.kind; render(); askSent();
}
let left = false;
document.addEventListener('visibilitychange', () => { if (document.hidden) left = !!ui.sent && touch; else if (left) { left = false; setTimeout(askSent, 250); } });
const pickMsg = k => { if (ui.dirty && !confirm('Você ainda não salvou o texto. Trocar mesmo assim e perder a alteração?')) return false; ui.dirty = false; ui.rkind = k; render(); return true; };
const saveScript = v => { const a = structuredClone(settings.scripts || {}); (a[profile] ||= {})[ui.rkind] = v; return saveSettings({ scripts: a }); };
async function swap(patch, text) { const x = byId(ui.focus); if (!x) return; const before = { status: R.statusOf(x), nextFollowUp: x.nextFollowUp ?? null, queueDate: x.queueDate ?? null }; toast(`${x.name} ${text}.`, () => write(x.id, before, patch)); if (await write(x.id, patch, before)) topUp(1); }
function doOutcome(k) { const id = ui.focus; if (!id) return; k === 'fechou' ? askSale(id) : k === 'aceitou' || k === 'aguardando' ? askDate(id, k) : register(id, k); }

document.addEventListener('click', e => {
  const wm = e.target.closest('[data-wame]'); if (wm && ui.script === 'objecoes') return; if (wm) { const x = byId(ui.focus); wm.href = `https://wa.me/55${waNumber(x)}?text=${encodeURIComponent($('#msg').value)}`; Object.assign(ui, { sent: x.id, sentKind: ui.script || kindFor(x), sentVariant: variant(x) }); return; }
  const b = e.target.closest('[data-go],[data-tab],[data-focus],[data-script],[data-out],[data-act],[data-edit],[data-status],[data-rkind],[data-tag]'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.go && ui.dirty && !confirm('Você ainda não salvou o texto. Sair mesmo assim?')) return;
  if (d.go) { ui.dirty = false; ui.view = d.go; render(); $('#view').focus({ preventScroll: true }); scrollTo(0, 0); }
  else if (d.tab) { Object.assign(ui, { tab: d.tab, focus: null, script: null, hold: null, just: null, back: false, list: false }); render(); } else if (d.focus) { ui.focus = d.focus; ui.script = ui.hold = ui.just = null; ui.list = false; render(); if (phone()) scrollTo(0, 0); }
  else if (d.script) { ui.script = d.script; render(); } else if (d.out) doOutcome(d.out); else if (d.edit) editor(d.edit);
  else if (d.status) { ui.status = d.status; ui.show = 50; render(); } else if (d.rkind) pickMsg(d.rkind);
  else if (d.tag) { const x = byId(d.id); guard(() => db.update(x.id, { tagsDone: Math.max(0, (Number(x.tagsDone) || 0) + Number(d.tag)) })); }
  else if (d.act) ACT[d.act]?.(e, b);
});
document.addEventListener('toggle', e => { const k = e.target.dataset?.sec; if (k) e.target.open ? ui.open.add(k) : ui.open.delete(k); }, true);
let typing;
document.addEventListener('input', e => { const t = e.target;
  if (t.id === 'q' || t.id === 'bq') { ui[t.id] = t.value; ui.show = ui.bshow = 50; clearTimeout(typing); typing = setTimeout(render, 160); }
  if (['rtext', 'eneeds', 'eexamples'].includes(t.id)) ui.dirty = true;
  if (['eneeds', 'eexamples'].includes(t.id)) $('#eprev').innerHTML = waHtml(exPreview());
  if (t.id === 'rtext') $('#rprev').innerHTML = waHtml(fill(t.value, EX(), settings));
  if (t.id === 'sim' && Number(t.value) > 0) { ui.sim = Number(t.value); $('#simout').innerHTML = quoteHtml(ui.sim, R.quote(ui.sim, settings.prices)); }
});
document.addEventListener('change', e => { const t = e.target, d = t.dataset;
  if (d.sel) { t.checked ? ui.sel.add(d.sel) : ui.sel.delete(d.sel); render(); } if (d.bsel) { t.checked ? ui.bsel.add(d.bsel) : ui.bsel.delete(d.bsel); render(); }
  if (t.id === 'eseg') { if (ui.dirty && !confirm('Você ainda não salvou o texto. Trocar mesmo assim e perder a alteração?')) { t.value = ui[t.id]; return; } ui.dirty = false; ui[t.id] = t.value; render(); }
  if (t.id === 'rother' && t.value && !pickMsg(t.value)) t.value = others().some(([k]) => k === ui.rkind) ? ui.rkind : '';
  if (t.id === 'other') { ui.script = t.value || null; render(); }
  if ('att' in d && t.files.length) { const k = t.closest('.atts').dataset.k, fs = [...t.files]; guard(async () => { await AX.add(profile, k, fs); redrawAtt(); toast(plural(fs.length, 'anexo guardado', 'anexos guardados') + '.'); }); }
  if (t.id === 'variant') { ui.pick[ui.focus] = t.value; render(); }
  if (['seg', 'bseg'].includes(t.id)) { ui[t.id] = t.value; render(); } if (['bphone', 'bnew', 'bunits'].includes(t.id)) { ui[t.id] = t.checked; render(); }
  if (t.id === 'csv' && t.files[0]) guard(() => importCSV(t.files[0]));
  if (d.step) { const x = byId(d.id), p = { ...(x.production || {}), [d.step]: t.checked }; guard(() => db.update(x.id, { production: p, ...(d.step === 'gravacao' && t.checked && x.quantity ? { tagsDone: x.quantity } : {}) })); }
  if (t.id === 'batchStatus' && t.value) { const s = t.value, l = [...ui.sel]; guard(async () => { for (const id of l) { const x = byId(id); await db.update(id, { status: s, wrongContact: false, ...(R.ACCEPTED.has(s) && !x.acceptedOn ? { acceptedOn: today() } : {}), ...(s === 'Fechado' && !x.closedOn ? { closedOn: today() } : {}), ...(s === 'Novo' ? { contactedOn: null, lastContactOn: null, acceptedOn: null, closedOn: null, queueDate: null, noWhatsapp64: false, noWhatsappOn: null, stepsDone: null } : {}) }); } ui.sel.clear(); render(); toast('Status atualizado.'); }); }
});
document.addEventListener('submit', e => { if (e.target.id !== 'cfg') return; e.preventDefault(); const f = e.target, n = k => Math.max(1, Math.round(Number(f[k].value) || 1));
  const p = { me: f.me.value.trim(), brand: f.brand.value.trim(), instagram: f.instagram.value.trim(), goal: n('goal'), batch: n('batch'), cap: n('cap'), clients: f.clients.value.split('\n').map(s => s.trim()).filter(Boolean) };
  if (f.price0) { p.prices = settings.prices.map((_, i) => ({ min: n('min' + i), price: Number(f['price' + i].value) || 0 })).sort((a, b) => a.min - b.min); if (p.prices.some(x => x.price <= 0) || new Set(p.prices.map(x => x.min)).size < p.prices.length) return toast('Confira a tabela: cada faixa precisa de quantidade diferente e valor maior que zero.'); }
  saveSettings(p).then(render); });
document.addEventListener('keydown', e => { if (ui.view !== 'hoje' || !ui.focus || $('#dlg').open || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.key.toLowerCase() === 'w') ACT.wa(); const o = OUT.find(o => o[2] === e.key); if (o) doOutcome(o[0]); });
$('#profile').onchange = e => { profile = e.target.value; localStorage.setItem('cvia-profile', profile); Object.assign(ui, { focus: null, status: 'todos', seg: 'todos', bseg: 'todos', view: ui.view === 'pedidos' ? 'hoje' : ui.view }); ui.sel.clear(); ui.bsel.clear(); extra = []; prep(); render(); };
$('#logout').onclick = () => guard(() => db.signOut());
$('#loginForm').onsubmit = async e => { e.preventDefault(); const b = $('#loginBtn'); b.disabled = true; b.textContent = 'Entrando…'; $('#loginMsg').textContent = ''; try { await db.signIn($('#email').value.trim(), $('#senha').value); $('#senha').value = ''; } catch (err) { $('#loginMsg').textContent = explain(err); } b.disabled = false; b.textContent = 'Entrar'; };

/* ---------- início ---------- */
let day = today(); setInterval(() => { if (today() !== day) { day = today(); ui.focus = null; render(); } }, 60000);
$('#themeBox').innerHTML = themePick();
try {
  db = await connect(demo);
  fetch('api/ai/status').then(r => r.json()).then(x => { aiReady = !!x.configured && profile === 'nfc'; }).catch(() => {});
  db.onUser(async u => {
    stopWatch?.(); user = u; loaded = false; all = [];
    $('#login').hidden = !!u; $('#app').hidden = !u; if (!u) return;
    render(); await Promise.all([raw.length ? null : loadBase(), db.config().then(c => { if (c) settings = { ...structuredClone(R.DEFAULTS), ...c }; }).catch(e => console.warn('Configuração local em uso', e))]);
    if (user !== u) return;
    await AX.open(demo).catch(e => console.warn('Anexos indisponíveis', e)); if (user !== u) return;
    let first = true;
    stopWatch = db.watch(rows => { all = rows; loaded = true; const a = document.activeElement; if (a?.matches?.('#msg,#rtext,#cfg *,#ex *')) return void (pendingRender = true); render(); if (first) { first = false; topUp(); resumeSent(); } }, e => toast(explain(e)));
  });
} catch (e) { $('#login').hidden = false; $('#loginMsg').textContent = 'Não consegui carregar o Firebase. Confira a internet e atualize a página.'; console.error(e); }
let pendingRender = false;
document.addEventListener('focusout', () => setTimeout(() => { if (pendingRender && !document.activeElement?.matches?.('#msg,#rtext,#cfg *,#ex *')) { pendingRender = false; render(); } }, 150));
