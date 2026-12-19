// Textos de abordagem. Os campos entre chaves são preenchidos automaticamente.
import { shortName, brl, leadProfile } from './regras.js';
export const KINDS = { whatsapp: 'Primeira mensagem', modelos: 'Modelos', proposta: 'Proposta', previa: 'Pedir dados da prévia', retorno: 'Retorno', ligacao: 'Ligação', visita: 'Visita', objecoes: 'Objeções' };
export const SENDABLE = new Set(['whatsapp', 'modelos', 'proposta', 'previa', 'retorno']);
export const VARIANTS = { wa1: 'A · Oferece foto', wa2: 'B · Oferece vídeo', wa3: 'C · Começa com pergunta' };
export const FIELDS = '{periodo} {apresentacao} {empresa} {tipo} {lugar} {precos} {instagram}';
const BYE = 'Se não tiver interesse, sem problema, é só me falar 🙂';
export const TEXTS = {
  nfc: {
    wa1: `Oi, {periodo}! Tudo bem? {apresentacao}

Estava procurando {tipo} aqui na região e achei vocês. Eu faço uns adesivos para {lugar}: o cliente encosta o celular e abre uma página com o que vocês quiserem mostrar, como a avaliação no Google, o Instagram, o WhatsApp ou uma promoção.

Posso te mandar uma foto para ver como fica?

${BYE}`,
    wa2: `Oi, {periodo}! Tudo bem? {apresentacao}

Eu faço uns adesivos em que o cliente encosta o celular e já consegue avaliar no Google, seguir o Instagram ou chamar no WhatsApp, sem ninguém da equipe precisar passar link. Achei que podia ficar legal aí em {empresa}.

É mais fácil ver funcionando do que eu explicar por aqui. Posso te mandar um videozinho?

${BYE}`,
    wa3: `Oi, {periodo}! Tudo bem? {apresentacao}

Posso te fazer uma pergunta? Quando vocês querem que o cliente avalie no Google ou siga o Instagram, alguém da equipe precisa pedir ou passar o link?

Pergunto porque eu faço uns adesivos para {lugar} que resolvem isso: a pessoa encosta o celular e abre uma página com o que vocês escolherem. Pode ter avaliação, WhatsApp, promoção, pesquisa de satisfação, o que fizer sentido aí.

Quer ver uma foto?

${BYE}`,
    retorno: `Oi, {periodo}! Tudo bem? {apresentacao}

Te chamei esses dias sobre os adesivos que levam o cliente direto para a avaliação no Google, o Instagram e o que mais vocês quiserem. Conseguiu dar uma olhada?

Se quiser, te mando uma foto por aqui ou passo aí e mostro funcionando, é coisa de 5 minutos. Como fica melhor para você?`,
    previa: `Perfeito! Para montar a prévia de {empresa}, me manda:

1. O modelo: redondo ou retangular, padrão ou personalizado
2. A quantidade
3. O que vai na página. Pode escolher quantos quiser: avaliação no Google, Instagram, WhatsApp, promoções, pesquisa de satisfação, reservas, delivery, site, cardápio ou Wi-Fi
4. Se for personalizado, a logo e as cores da marca

Assim que ficar pronta, te mando para aprovar. Só produzo depois do seu ok.`,
    modelos: `Esse é o nosso modelo padrão. Tem dois formatos:

• *Redondo:* cola direto na mesa, no porta-guardanapo ou no balcão.
• *Retangular:* para quem já usa display de acrílico. Se vocês não tiverem, é fácil de achar na Shopee ou no Mercado Livre.

Dá para usar a arte padrão ou fazer com a logo e as cores de {empresa}. O personalizado tem só um pequeno acréscimo.

Tem mais fotos no nosso Instagram: {instagram}

Qual combina mais com o espaço de vocês?`,
    proposta: `Os valores do modelo padrão para {empresa}:

{precos}

Se preferirem personalizar com a marca de vocês, o acréscimo é pequeno e depende da arte. Eu confirmo o valor certinho junto com a prévia, antes de produzir.

Já inclui a página com os links de vocês. Se forem para as mesas, posso colocar o número em cada adesivo.

Quantos pontos vocês gostariam de atender?`,
    ligacao: `Oi, {periodo}! Tudo bem? {apresentacao} Com quem eu falo?

Prazer! É você que cuida dessa parte de {empresa}, ou tem alguém melhor para eu falar?

É rapidinho: eu faço uns adesivos para {lugar}. O cliente encosta o celular e abre uma página com o que vocês quiserem: avaliação no Google, Instagram, WhatsApp, promoção.

Posso passar aí amanhã e te mostrar funcionando? São 5 minutos, fora do horário de movimento. Fica melhor de manhã ou à tarde?

(Se preferir ver antes) Esse número tem WhatsApp? Te mando um vídeo agora e amanhã a gente se fala.`,
    visita: `1. Aproxime o celular da pessoa na amostra antes de explicar.
2. Antes de falar dos links, pergunte: "O que vocês mais precisam pedir ou passar para o cliente hoje?"
3. Mostre na página só o que combina com a resposta. Se o Wi-Fi é livre ou o cardápio é de papel, nem toque no assunto.
4. Pergunte: "Quantas mesas vocês têm? Ficaria melhor na mesa ou no porta-guardanapo?"
5. Olhe o espaço: balcão, caixa e entrada também são bons pontos.
6. Tem outras unidades? Ofereça para todas no mesmo pedido.
7. Fale o total de duas quantidades e pergunte qual prefere.
8. Se a pessoa topar, anote modelo, quantidade e links. Só então combine a prévia.`,
    objecoes: `"Está caro"
Dá para começar pelos pontos principais, como balcão e caixa, e colocar nas mesas depois. Quanto maior a quantidade, menor o valor de cada um.

"Já uso cardápio de papel"
Pode continuar com ele, sem problema. A gente usa o adesivo para o que o papel não faz: receber avaliação no Google, ganhar seguidor e divulgar promoção.

"Meu Wi-Fi é livre"
Então nem precisa do Wi-Fi na página. No lugar, dá para colocar avaliação no Google, WhatsApp, promoções ou uma pesquisa de satisfação.

"Já tenho QR Code"
Ótimo, o cliente já está acostumado. A diferença é achar tudo num lugar só e poder só aproximar o celular.

"Preciso falar com meu sócio"
Claro. Te mando as fotos dos modelos e os valores para você mostrar a ele. Posso te chamar na quinta?

"Agora não"
Sem problema. Quando seria melhor eu voltar a falar?

"Funciona em qualquer celular?"
O QR Code funciona em praticamente todos. A aproximação funciona nos aparelhos com NFC. No iPhone, o Wi-Fi não conecta sozinho por aproximação.`,
  },
  agenda: {
    wa1: `Oi, {periodo}! Tudo bem? {apresentacao}

Tenho uma agenda online em que o cliente de {empresa} marca horário sozinho, a qualquer hora, sem instalar aplicativo. Vocês veem todos os profissionais num lugar só.

Posso fazer uma demonstração de 10 minutos?

${BYE}`,
    wa2: `Oi, {periodo}! Tudo bem? {apresentacao}

Ajudo negócios como {empresa} a receber agendamentos online, com programa de fidelidade para o cliente voltar.

Quer que eu mande o link para você testar como se fosse um cliente?

${BYE}`,
    wa3: `Oi, {periodo}! Tudo bem? {apresentacao}

Uma pergunta rápida: hoje, em {empresa}, quem quer marcar horário à noite ou no domingo consegue?

Tenho uma agenda online que resolve isso. Posso mostrar como funciona?

${BYE}`,
    retorno: `Oi, {periodo}! Tudo bem? Conseguiram ver minha mensagem sobre a agenda online para {empresa}? Posso mostrar em 10 minutos, no horário que for melhor.`,
    previa: `Que bom! Para preparar a demonstração de {empresa}, me manda:

1. Os serviços e a duração de cada um
2. Quantos profissionais atendem
3. O horário de funcionamento`,
    modelos: `O que você pode usar na agenda de {empresa}:

• Agendamento online a qualquer hora
• Agenda separada por profissional
• Programa de fidelidade

Qual desses ajudaria mais vocês hoje?`,
    proposta: `Segue o próximo passo para {empresa}: deixo a agenda configurada com seus serviços e profissionais, e você testa antes de decidir. Qual dia fica bom?`,
    ligacao: `Oi, {periodo}! Tudo bem? {apresentacao} Falo com o responsável de {empresa}?

Tenho uma agenda online em que o cliente marca sozinho, a qualquer hora, e você controla os profissionais num lugar só.

Posso mostrar em 10 minutos? Fica melhor de manhã ou à tarde?`,
    visita: `1. Pergunte como marcam horário hoje e o que mais dá trabalho.
2. Faça um agendamento na frente da pessoa.
3. Mostre a agenda dos profissionais e a fidelidade.
4. Combine o próximo passo com data marcada.`,
    objecoes: `"Já uso agenda de papel ou WhatsApp"
Dá para começar com um profissional só e comparar.

"Meus clientes não vão usar"
Você continua marcando por eles quando precisar.`,
  },
};
/** Cada empresa recebe sempre a mesma versão; ao longo do dia as três são usadas por igual. */
export function variantFor(x) { if (VARIANTS[x?.waVariant]) return x.waVariant; let h = 0; for (const c of String(x?.id || x?.name || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return Object.keys(VARIANTS)[h % 3]; }
export const script = (settings, profile, kind) => { const v = settings.scripts?.[profile]?.[kind]; return typeof v === 'string' ? v : TEXTS[profile][kind]; };
const TYPE = { Restaurantes: 'restaurantes', Pizzarias: 'pizzarias', 'Bares e barzinhos': 'bares', Lanchonetes: 'lanchonetes', Cafeterias: 'cafeterias', Panificadoras: 'padarias', 'Lojas em geral': 'lojas' };
const PLACE = { Restaurantes: 'a mesa ou o porta-guardanapo', Pizzarias: 'a mesa ou o porta-guardanapo', 'Bares e barzinhos': 'a mesa ou o balcão', Lanchonetes: 'a mesa ou o balcão', Cafeterias: 'a mesa ou o balcão', Panificadoras: 'o balcão ou as mesas' };
export function fill(t, x, settings = {}, now = new Date()) {
  const h = now.getHours(), me = String(settings.me || 'Gustavo').trim(), agenda = leadProfile(x || {}) === 'agenda';
  const brand = agenda ? 'do SimpliAgenda' : `da ${String(settings.brand || 'NFC QR Code').trim()}`, user = String(settings.instagram ?? 'adesivo_nfcqrcode').trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
  if (!user) t = t.split('\n\n').filter(b => !b.includes('{instagram}')).join('\n\n'); // sem Instagram, a frase some inteira
  const prices = [...(settings.prices || [])].map(p => p.min > 1 ? p : { ...p, min: 5 }).sort((a, b) => a.min - b.min).map(p => `• ${p.min} adesivos: ${brl(p.min * p.price)} (${brl(p.price)} cada)`).join('\n');
  const v = { empresa: shortName(x?.name) || 'seu comércio', segmento: x?.segment || 'seu segmento', saudacao: h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite', apresentacao: `Eu sou o ${me}, ${brand}.`, periodo: h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite', tipo: TYPE[x?.segment] || 'comércios', instagram: `https://instagram.com/${user}`, lugar: PLACE[x?.segment] || 'o balcão ou o caixa', precos: prices };
  return t.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
}
/** Resultado de cada versão: quantas foram enviadas e quantas viraram aceite. */
export const results = leads => Object.keys(VARIANTS).map(k => { const l = leads.filter(x => x.waVariant === k); const ok = l.filter(x => x.acceptedOn).length; return { k, sent: l.length, ok, sold: l.filter(x => x.closedOn).length }; });
