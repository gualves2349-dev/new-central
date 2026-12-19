// Regras puras da Central (sem tela e sem banco): limpeza da base, prioridade, fila do dia, meta e preços.
export const NFC_SEGMENTS = ['Restaurantes','Pizzarias','Bares e barzinhos','Lanchonetes','Cafeterias','Panificadoras','Lojas em geral'];
export const AGENDA_SEGMENTS = ['Barbearias','Salões de beleza','Esmalterias','Clínicas de estética','Spas','Academias','Clínicas e consultórios','Dentistas','Fisioterapia'];
export const FOOD = new Set(NFC_SEGMENTS.slice(0, 6));
export const STATUSES = ['Novo','Contato pendente','Contato realizado','Aguardando retorno','Interessado','Proposta','Fechado','Sem interesse','Descartado'];
export const ACCEPTED = new Set(['Interessado','Proposta','Fechado']);
export const ENDED = new Set(['Fechado','Sem interesse','Descartado']);
export const DEFAULTS = {
  goal: 5, batch: 5, cap: 20,
  prices: [{ min: 1, price: 30 }, { min: 10, price: 25 }, { min: 20, price: 20 }],
  clients: ['Chimarrão Churrascaria'],
  scripts: {},
};

export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’'`´]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (key, n) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); };

/* ---------- telefone ---------- */
export function phoneDigits(v) {
  const raw = String(v ?? '');
  const link = raw.match(/(?:wa\.me\/|phone=)(\d{10,13})/i);
  let d = (link ? link[1] : raw).replace(/\D/g, '');
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
  if (d.startsWith('0') && d.length >= 11) d = d.slice(1);
  return /^[1-9]\d(?:9\d{8}|[2-8]\d{7})$/.test(d) && !/(\d)\1{7}/.test(d) ? d : '';
}
export const leadPhone = x => phoneDigits(x.phone) || phoneDigits(x.contact) || phoneDigits(x.whatsapp);
export const isMobile = d => d.length === 11;
export const fmtPhone = v => { const d = phoneDigits(v); return d ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : String(v ?? ''); };

/** Nome curto para usar na conversa: tira "| Joinville SC", "- Centro" e afins. */
export const shortName = n => { const t = String(n || '').split(/\s+[|–-]\s+|\s*[|[(]/)[0].replace(/[\s.,]+$/, '').trim(); return t.length >= 3 ? t : String(n || '').trim(); };

/* ---------- limpeza da base ---------- */
const HARD = /\b(escola|colegio|cei|creche|faculdade|universidade|cartorio|igreja|iasd|paroquia|capela|assembleia de deus|clinica|odonto\w*|dentista|dra?|biomedic\w*|harmonizacao|psicolog\w*|fisio\w*|advoca\w*|advogad\w*|contab\w*|vistoria|borracharia|mecanica|oficina|auto pecas|auto center|autopecas|imobiliaria|imoveis|barbearia|barbiearia|barber\w*|cabelei\w*|estetica|esmalteria|manicure|tattoo|tatuagem|farmacia|veterinari\w*|pet shop|petshop|hospital|laboratorio|prefeitura|sindicato|condominio|seguros|corretora|construtora|transportes|boutique|joalheria|otica|papelaria|livraria|crossfit|funeraria|consultor\w*|praca de alimentacao|quadra\w*|agencia)\b/;
const SOFT = /\b(studio|estudio|mercado|supermercado|minimercado|peixaria|pescados|acougue|distribuidora|atacado|equipamentos|embalagens|moda|hotel|pousada|academia|fitness|associacao|recreativa|revista|discos|eventos|loja|store|posto|curso|foto\w*|construcoes|materiais|servicos|totens)\b/;
const KIND = [
  ['Pizzarias', /\bpizz\w*/],
  ['Restaurantes', /\b(restaurante?s?|churrasc\w*|rodizio|buffet|bufe|galeteria|sushi|temaki\w*|japones\w*|cantina|trattoria|bistro|grill|gril|steak\w*|costel\w*|comida|refeicoes|marmit\w*|gastronomia|cozinha|cucina|assados|parrilla|self service|frutos do mar)\b/],
  ['Bares e barzinhos', /\b(bar|bares|barzinho|boteco|botequim|pub|choperia|chopperia|chopp?|beer|cervejaria|petisc\w*|drinks|snooker|espet\w*|lounge|adega|bier\w*)\b/],
  ['Lanchonetes', /\b(lanch\w*|burg\w*|hamburg\w*|hot dog|dog|cachorro quente|past[ei]\w*|salgad\w*|acai\w*|sucos?|sorvet\w*|creper?ia|crepes?|kalzone|food)\b/],
  ['Cafeterias', /\b(cafe|cafes|cafeteria|coffee|cafezinho)\b/],
  ['Panificadoras', /\b(padaria|panific\w*|confeitaria|doceria|doces|paes|bakery|bolos?)\b/],
];
/** Devolve o segmento corrigido, ou null quando o nome indica que não é um alvo. */
export function classify(r) {
  const n = norm(r.name);
  if (!n || HARD.test(n)) return null;
  const byName = KIND.find(([, re]) => re.test(n))?.[0] || null;
  if (!byName && SOFT.test(n)) return null;
  // A base antiga marcou "public_school" e afins como bar: bar só vale com confirmação no nome ou categoria nova.
  if (r.segment === 'Bares e barzinhos') {
    if (KIND[2][1].test(n) || /(^|_)(bar|pub|brewery|beer)(_|$)/.test(r.category || '')) return 'Bares e barzinhos';
    return byName;
  }
  if (r.segment === 'Restaurantes' && ['Pizzarias', 'Lanchonetes'].includes(byName)) return byName;
  return FOOD.has(r.segment) ? r.segment : byName;
}

/* ---------- distância ---------- */
export function km(a, b) {
  if (!(a?.lat && a?.lon && b?.lat && b?.lon)) return null;
  const k = Math.PI / 180, x = (b.lon - a.lon) * k * Math.cos((a.lat + b.lat) / 2 * k), y = (b.lat - a.lat) * k;
  return Math.hypot(x, y) * 6371;
}

/* ---------- redes com mais de uma unidade ---------- */
const GENERIC_SITE = /(facebook|instagram|ifood|linktr|wa\.me|whatsapp|google|goo\.gl|bit\.ly|wix|negocio\.site|blogspot|tripadvisor|anota|goomer|menudino|deliver|aiqfome|site\.com|shopping|mueller|garten)/;
export function domain(url) {
  const m = String(url || '').toLowerCase().match(/^https?:\/\/(?:www\.)?([^/:?#]+)/);
  return m && !GENERIC_SITE.test(m[1]) ? m[1] : '';
}
const UNIT = /\b(joinville|jlle|sc|unidade|filial|matriz|loja|shopping|mueller|garten|centro|america|itaum|iririu|floresta|boa vista|costa e silva|gloria|anita garibaldi|saguacu|bucarein|aventureiro|vila nova|atiradores|norte|sul|leste|oeste|\d+)\b/g;
export const brandKey = name => { const n = norm(name); const k = n.replace(UNIT, ' ').replace(/\s+/g, ' ').trim(); return k.length >= 4 && !/^(restaurante|pizzaria|padaria|lanchonete|bar|cafe|churrascaria|panificadora|lanches)( e \w+| do| da)?$/.test(k) ? k : n; };
const NATIONAL = /\b(mcdonalds?|burger king|subway|bobs|habibs|giraffas|outback|madero|spoleto|kfc|starbucks|pizza hut|dominos|popeyes|china in box|cacau show|ragazzo|coco bambu|jeronimo)\b/;

// Mesmo lugar cadastrado duas vezes: muito perto, sem endereço para diferenciar, ou mesmo número na mesma região.
const houseNo = a => norm(a).match(/\b\d{2,5}\b/)?.[0] || '';
const MALL = /\b(shopping|mueller|muller|garten|praca de alimentacao|piso|pavimento)\b/;
const inMall = x => MALL.test(norm(x.address)) || MALL.test(norm(x.name));
function samePlace(a, b) {
  const d = km(a, b), A = houseNo(a.address), B = houseNo(b.address);
  if (A && A === B) return true;
  if (!norm(a.address) || !norm(b.address)) return d === null || d < 1.5;
  if (norm(a.address) === norm(b.address)) return true;
  return d !== null && d < 0.3;
}

/** Limpa, tira duplicados e marca quantas unidades cada marca tem. */
export function prepareBase(rows, profile = 'nfc') {
  const out = [];
  let removed = 0;
  for (const r of rows) {
    if (/closed/.test(r.operatingStatus || '')) { removed++; continue; }
    const segment = profile === 'agenda' ? (AGENDA_SEGMENTS.includes(r.segment) ? r.segment : null) : classify(r);
    if (!segment) { removed++; continue; }
    out.push({ ...r, segment, brand: brandKey(r.name), site: domain(r.website) });
  }
  // duplicado = mesma marca a menos de 150 m, ou mesmo nome e endereço
  const byBrand = new Map();
  for (const r of out) {
    const list = byBrand.get(r.brand) || [];
    const twin = list.find(x => samePlace(x, r));
    if (twin) { for (const k of ['phone', 'website', 'instagram', 'whatsapp', 'address', 'overtureId', 'lat', 'lon']) if (!twin[k] && r[k]) twin[k] = r[k]; removed++; }
    else { list.push(r); byBrand.set(r.brand, list); }
  }
  const clean = [...byBrand.values()].flat();
  const bySite = new Map();
  for (const r of clean) if (r.site) bySite.set(r.site, [...(bySite.get(r.site) || []), r]);
  for (const r of clean) {
    const set = new Set(byBrand.get(r.brand));
    const first = r.brand.split(' ')[0];
    for (const x of bySite.get(r.site) || []) if (x.brand.split(' ').includes(first) && ![...set].some(y => y !== x && samePlace(x, y))) set.add(x);
    r.units = set.size;
  }
  return { rows: clean, removed };
}

/* ---------- prioridade ---------- */
const BASE = { Restaurantes: 48, Pizzarias: 44, 'Bares e barzinhos': 42, Lanchonetes: 36, Cafeterias: 36, Panificadoras: 26, 'Lojas em geral': 12 };
export function evaluate(x, profile = 'nfc') {
  const n = norm(x.name), why = [];
  let s;
  if (profile === 'agenda') {
    s = x.segment === 'Barbearias' || /barbear|barber/.test(n) ? 65 : 45;
    why.push(x.segment || 'Saúde e beleza');
  } else {
    s = BASE[x.segment] ?? 12;
    why.push(x.segment || 'Comércio');
    const t = x.tablesEstimated === '' || x.tablesEstimated == null ? null : Number(x.tablesEstimated);
    if (t !== null && Number.isFinite(t)) {
      s += t >= 30 ? 35 : t >= 15 ? 26 : t >= 8 ? 14 : 0;
      why.push(`${t} mesas informadas`);
    } else if (/\b(churrasc\w*|rodizio|buffet|bufe|galeteria|choperia|chopperia|self service)\b/.test(n)) { s += 24; why.push('Costuma ter salão grande'); }
    else if (/\b(cervejaria|pub|hamburg\w*|burg\w*|cantina|grill|gril|sushi|bistro|steak\w*)\b/.test(n) || ['Restaurantes', 'Pizzarias'].includes(x.segment)) { s += 10; why.push('Costuma ter mesas'); }
    if (/\b(marmit\w*|delivery|disk|tele entrega|food truck|congelad\w*|encomendas?|ambulante|trailer)\b/.test(n)) { s -= 28; why.push('Parece focado em entrega'); }
    if (inMall(x)) { s -= 24; why.push('Em shopping: as mesas podem ser da praça de alimentação'); }
    const u = Number(x.units) || 1;
    if (NATIONAL.test(n)) { s -= 30; why.push('Rede nacional: decisão costuma ser da matriz'); }
    else if (u >= 2) { s += u >= 5 ? 20 : u >= 3 ? 15 : 10; why.push(`${u} unidades na região`); }
  }
  const tel = leadPhone(x);
  if (!tel) why.push('Sem telefone');
  else if (isMobile(tel)) { s += 14; why.push('Celular: provável WhatsApp'); }
  else { s += 8; why.push('Telefone fixo'); }
  s = Math.max(0, Math.min(100, Math.round(s)));
  return { score: s, tier: s >= 70 ? 'Alta' : s >= 50 ? 'Média' : 'Baixa', why };
}

/* ---------- clientes x base ---------- */
export function sameBusiness(a, b) {
  if (a.overtureId && b.overtureId) { if (a.overtureId === b.overtureId) return true; }
  if (a.osmId && b.osmId && a.osmId === b.osmId) return true;
  if (norm(a.name) !== norm(b.name)) return false;
  const A = norm(a.address), B = norm(b.address);
  return !A || !B || A === B;
}
export const leadProfile = x => AGENDA_SEGMENTS.includes(x.segment) || /barbear|barber|barbeiro/i.test(x.name || '') ? 'agenda' : 'nfc';
export const statusOf = x => STATUSES.includes(x.status) ? x.status : 'Novo'; // importação antiga gravava "Contato não tem WhatsApp"
export const untouched = x => statusOf(x) === 'Novo' && !x.contactedOn;

/* ---------- fila do dia ---------- */
export const inQueue = (leads, today) => leads.filter(x => x.queueDate === today && statusOf(x) !== 'Descartado');
export const handled = (x, today) => x.lastContactOn === today || x.noWhatsappOn === today || ENDED.has(statusOf(x));

export function dayStats(leads, settings, today) {
  const q = inQueue(leads, today);
  const contacted = leads.filter(x => x.lastContactOn === today).length;
  const accepted = leads.filter(x => x.acceptedOn === today).length;
  const closed = leads.filter(x => x.closedOn === today);
  return {
    queue: q.length, pending: q.filter(x => !handled(x, today)).length, contacted, accepted,
    closed: closed.length, revenue: closed.reduce((s, x) => s + (Number(x.closedValue) || 0), 0),
    stickers: closed.reduce((s, x) => s + (Number(x.quantity) || 0), 0),
  };
}
/** Quantos colocar na fila agora. Começa com um lote; se todos foram contatados e a meta de aceites não veio, soma outro. */
export function refill(leads, settings, today) {
  const s = dayStats(leads, settings, today);
  if (s.queue === 0) return { add: Math.min(settings.batch, settings.cap), reason: 'inicio' };
  if (s.pending > 0) return { add: 0, reason: 'pendentes' };
  if (s.accepted >= settings.goal) return { add: 0, reason: 'meta' };
  // O limite conta abordagens feitas; quem não tinha WhatsApp não gasta o limite.
  const room = settings.cap - s.contacted;
  if (room <= 0) return { add: 0, reason: 'limite' };
  return { add: Math.min(settings.batch, room), reason: 'reposicao' };
}
/** Escolhe os próximos: nota alta, perto uns dos outros e sem repetir a mesma marca. */
export function pickNext({ leads, base, settings, today, profile = 'nfc', n }) {
  const taken = leads.filter(x => !untouched(x) || x.queueDate === today || statusOf(x) === 'Descartado');
  const brandsDone = new Set(taken.map(x => brandKey(x.name)));
  const clients = new Set((settings.clients || []).map(norm).filter(Boolean));
  const sitesDone = new Set(taken.map(x => domain(x.website)).filter(Boolean));
  const blocked = x => sitesDone.has(domain(x.website)) || brandsDone.has(brandKey(x.name)) || clients.has(norm(x.name)) || clients.has(brandKey(x.name));
  const fromLeads = leads.filter(x => untouched(x) && !x.noWhatsapp64 && x.queueDate !== today && !blocked(x)).map(x => {
    const b = base.find(y => sameBusiness(x, y));
    return { ...x, lat: x.lat ?? b?.lat, lon: x.lon ?? b?.lon, units: x.units ?? b?.units, phone: x.phone || x.contact || b?.phone || '', isLead: true };
  });
  const fresh = base.filter(x => !blocked(x) && !leads.some(y => sameBusiness(x, y)));
  let pool = [...fromLeads, ...fresh].filter(leadPhone).map(x => ({ x, s: evaluate(x, profile).score + (x.queueDate ? 15 : x.isLead ? 2 : 0) }));
  const out = [];
  const anchorFrom = inQueue(leads, today).find(x => x.lat && x.lon);
  let anchor = anchorFrom || null;
  while (out.length < n && pool.length) {
    let best = null, bv = -Infinity;
    for (const p of pool) { const d = anchor ? km(anchor, p.x) : 0; const v = p.s - (d === null ? 12 : Math.min(40, d * 5)); if (v > bv) { bv = v; best = p; } }
    out.push(best.x); anchor ||= best.x.lat ? best.x : null;
    const k = brandKey(best.x.name), w = domain(best.x.website);
    pool = pool.filter(p => p !== best && brandKey(p.x.name) !== k && !(w && domain(p.x.website) === w));
  }
  return out;
}

/* ---------- resultado de um contato ---------- */
export function outcome(lead, kind, today, extra = {}) {
  if (kind === 'contatoerrado') return { wrongContact: true, status: 'Descartado', nextFollowUp: '' }; // o número é de outra pessoa ou empresa
  if (kind === 'semwhatsapp') return { noWhatsapp64: true, noWhatsappOn: today };
  const p = { lastContactOn: today, contactedOn: lead.contactedOn || today, attempts: (Number(lead.attempts) || 0) + 1 };
  const accept = () => { p.acceptedOn = lead.acceptedOn || today; };
  // Quem já demonstrou interesse não volta para trás ao receber outra mensagem.
  if (kind === 'enviado') Object.assign(p, { status: !ACCEPTED.has(statusOf(lead)) ? 'Contato realizado' : extra.kind === 'proposta' ? 'Proposta' : statusOf(lead), nextFollowUp: extra.date || addDays(today, 2) });
  if (kind === 'semresposta') Object.assign(p, { status: 'Contato pendente', nextFollowUp: extra.date || addDays(today, 1) });
  if (kind === 'aguardando') Object.assign(p, { status: 'Aguardando retorno', nextFollowUp: extra.date || addDays(today, 2) });
  if (kind === 'aceitou') { Object.assign(p, { status: 'Interessado', nextFollowUp: extra.date || addDays(today, 1) }); accept(); }
  if (kind === 'fechou') { Object.assign(p, { status: 'Fechado', closedOn: today, quantity: extra.quantity ?? null, closedValue: extra.value ?? null, nextFollowUp: '' }); accept(); }
  if (kind === 'seminteresse') Object.assign(p, { status: 'Sem interesse', nextFollowUp: '' });
  return p;
}
export const dueReturns = (leads, today) => leads.filter(x => x.nextFollowUp && x.nextFollowUp <= today && !ENDED.has(statusOf(x)) && x.lastContactOn !== today)
  .sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));

/* ---------- preço ---------- */
export function quote(qty, prices) {
  const t = [...prices].sort((a, b) => a.min - b.min);
  const unit = [...t].reverse().find(x => qty >= x.min)?.price ?? t[0].price;
  const total = qty * unit;
  // Se a próxima faixa custa igual ou menos, vale oferecer a quantidade maior.
  const up = t.filter(x => x.min > qty && x.min * x.price <= total).map(x => ({ qty: x.min, unit: x.price, total: x.min * x.price })).pop() || null;
  return { unit, total, up };
}
export const brl = n => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2 });

/* ---------- rota ---------- */
export function routeUrl(items) {
  const stop = x => x.address ? `${x.name}, ${x.address}, ${/joinville/i.test(x.city || '') || !x.city ? 'Joinville - SC' : x.city}` : `${x.lat},${x.lon}`;
  const list = items.filter(x => x.address || x.lat);
  if (!list.length) return '';
  const left = [...list], path = [left.shift()];
  while (left.length) { const last = path.at(-1); left.sort((a, b) => (km(last, a) ?? 99) - (km(last, b) ?? 99)); path.push(left.shift()); }
  const p = path.slice(0, 10).map(stop), q = new URLSearchParams({ api: '1', travelmode: 'driving', destination: p.at(-1) });
  if (p.length > 1) q.set('waypoints', p.slice(0, -1).join('|'));
  return 'https://www.google.com/maps/dir/?' + q;
}
