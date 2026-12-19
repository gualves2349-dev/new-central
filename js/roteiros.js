// Textos de abordagem. Os campos entre chaves são preenchidos automaticamente.
import { shortName, brl, leadProfile } from './regras.js';
export const KINDS = { whatsapp: 'Primeira mensagem', modelos: 'Modelos', proposta: 'Proposta', previa: 'Pedir dados da prévia', retorno: 'Retorno', ligacao: 'Ligação', visita: 'Visita', objecoes: 'Objeções' };
/** Envio em etapas: uma mensagem de cada vez, na ordem. */
export const STEPS = { e1: 'Apresentação', e2: 'Pergunta', e3: 'Vídeo', e4: 'Fotos' };
export const byStep = (settings, profile) => profile === 'nfc' && settings.flow !== 'unica';
export const stepsDone = x => Array.isArray(x?.stepsDone) ? x.stepsDone : [];
export const nextStep = x => Object.keys(STEPS).find(k => !stepsDone(x).includes(k)) || null;
/** Apresentação e vídeo emendam na etapa seguinte; depois da pergunta e das fotos é a vez do cliente. */
export const CHAIN = { e1: 'e2', e3: 'e4' };
/** Qual mensagem sugerir agora para esta empresa. */
export function suggest(x, status, tab, steps) {
  const old = tab === 'fila' && !x.contactedOn ? 'whatsapp' : status === 'Interessado' ? 'modelos' : status === 'Proposta' ? 'previa' : 'retorno';
  if (!steps || status === 'Proposta' || (x.contactedOn && !stepsDone(x).length)) return old;
  const n = nextStep(x);
  if (!n) return status === 'Interessado' ? 'proposta' : 'retorno';
  return n === 'e3' && tab === 'retornos' && status !== 'Interessado' ? 'retorno' : n; // sem resposta, retoma antes de mandar vídeo
}
export const SENDABLE = new Set(['e1', 'e2', 'e3', 'e4', 'whatsapp', 'modelos', 'proposta', 'previa', 'retorno']);
export const VARIANTS = { wa1: 'A · Oferece foto', wa2: 'B · Oferece vídeo', wa3: 'C · Começa com pergunta' };
export const FIELDS = '{periodo} {apresentacao} {nome} {negocio} {empresa} {tipo} {necessidades} {exemplos} {lugar} {precos} {instagram}';
const BYE = 'Caso não seja do interesse de vocês, fique à vontade para me avisar.';
export const TEXTS = {
  nfc: {
    e1: `Olá, {periodo}! Tudo bem? {apresentacao}
{instagram}

Trabalho com uma solução que centraliza tudo em um só lugar. O cliente aproxima o celular de um adesivo, ou lê o QR Code, e acessa uma página com o que fizer sentido para o negócio de vocês. Para {tipo}, ela pode reunir {exemplos}.`,
    e2: `Uma pergunta rápida: hoje, quando um cliente de vocês precisa {necessidades}, ele consegue fazer isso sozinho ou depende de alguém da equipe?

Se fizer sentido para {empresa}, posso enviar um vídeo curto mostrando o funcionamento.

${BYE}`,
    e3: `Este vídeo mostra o funcionamento na prática: o cliente aproxima o celular, ou lê o QR Code, e acessa a página.

Vocês escolhem o que aparece nela. O que seria mais útil para {empresa}?`,
    e4: `Estes são os nossos dois formatos:

• *Redondo:* aplicado direto na mesa, no porta-guardanapo ou no balcão.
• *Retangular:* indicado para quem utiliza display de acrílico.

Vocês podem usar a arte padrão ou personalizar com a logo e as cores de {empresa}. A personalização tem um pequeno acréscimo.

Mais fotos no nosso Instagram: {instagram}

Qual formato se encaixa melhor no espaço de vocês?`,
    wa1: `Olá, {periodo}! Tudo bem? {apresentacao}
{instagram}

Trabalho com uma solução que facilita o dia a dia de quem atende e de quem é atendido. Quando o cliente de vocês precisa {necessidades}, ele aproxima o celular de um adesivo, ou lê o QR Code, e encontra tudo em um só lugar.

Vocês escolhem o que aparece na página. Para {tipo}, ela pode reunir {exemplos}.

Posso enviar uma foto para vocês conhecerem?

${BYE}`,
    wa2: `Olá, {periodo}! Tudo bem? {apresentacao}
{instagram}

Gostaria de apresentar uma solução para {empresa}: um adesivo inteligente que centraliza tudo em um só lugar. Quando o cliente de vocês precisa {necessidades}, basta aproximar o celular ou ler o QR Code, sem depender de alguém da equipe para passar o link.

A página é montada conforme a necessidade de vocês, com {exemplos}.

Tenho um vídeo curto que mostra o funcionamento na prática. Posso enviar?

${BYE}`,
    wa3: `Olá, {periodo}! Tudo bem? {apresentacao}
{instagram}

Uma pergunta rápida: hoje, quando um cliente de vocês precisa {necessidades}, ele consegue fazer isso sozinho ou depende de alguém da equipe?

Trabalho com uma solução que centraliza tudo em um só lugar. O cliente aproxima o celular de um adesivo, ou lê o QR Code, e acessa uma página com o que fizer sentido para o negócio de vocês. Para {tipo}, ela pode reunir {exemplos}.

Posso enviar uma foto para vocês conhecerem?

${BYE}`,
    retorno: `Olá, {periodo}! Tudo bem? {apresentacao}

Entrei em contato há alguns dias sobre a solução que centraliza tudo em um só lugar. Com ela, quando o cliente de {empresa} precisa {necessidades}, basta aproximar o celular ou ler o QR Code. Conseguiram dar uma olhada?

Se preferirem, posso enviar as fotos dos modelos por aqui ou fazer uma demonstração rápida no local, de uns 5 minutos. Qual opção fica melhor?`,
    previa: `Perfeito! Para preparar a prévia de {empresa}, preciso de algumas informações:

1. Modelo: redondo ou retangular, padrão ou personalizado
2. Quantidade de adesivos
3. O que deve aparecer na página. Alguns exemplos: {exemplos}
4. Os links de cada item escolhido
5. Se for personalizado, a logo e as cores da marca

Assim que estiver pronta, envio para aprovação. A produção começa somente depois do seu ok.`,
    modelos: `Estes são os nossos modelos padrão, em dois formatos:

• *Redondo:* aplicado direto na mesa, no porta-guardanapo ou no balcão.
• *Retangular:* indicado para quem utiliza display de acrílico. Caso ainda não tenham, ele é encontrado facilmente na Shopee ou no Mercado Livre.

Nos dois formatos, vocês podem usar a arte padrão ou personalizar com a logo, as cores e a identidade visual de {empresa}. A personalização tem um pequeno acréscimo.

Mais fotos no nosso Instagram: {instagram}

Qual formato se encaixa melhor no espaço de vocês?`,
    proposta: `Seguem os valores do modelo padrão para {empresa}:

{precos}

Estão inclusas a criação da página e a configuração dos links. Para uso nas mesas, posso incluir a numeração em cada adesivo.

Para a versão personalizada com a marca de vocês, o acréscimo é pequeno e depende da arte. O valor final é confirmado junto com a prévia, antes da produção.

Quantos pontos vocês gostariam de atender?`,
    ligacao: `Olá, {periodo}! Tudo bem? Meu nome é {nome}, sou da {negocio}. Com quem eu falo, por gentileza?

Prazer! Você é a pessoa responsável por essa parte em {empresa}, ou prefere me indicar alguém?

Vou ser breve: trabalho com uma solução que centraliza tudo em um só lugar. Quando o cliente de vocês precisa {necessidades}, ele aproxima o celular de um adesivo, ou lê o QR Code, e já encontra.

(Se perguntar o que mais pode ter) A página reúne o que fizer sentido para vocês: {exemplos}.

Gostaria de fazer uma demonstração rápida, de uns 5 minutos, fora do horário de movimento. Amanhã fica melhor de manhã ou à tarde?

(Se preferir ver antes) Este número tem WhatsApp? Envio um vídeo agora e amanhã retorno para saber o que achou.`,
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
Vocês podem continuar com ele. O adesivo cuida do que o papel não faz: receber avaliações no Google, ganhar seguidores e divulgar promoções.

"Meu Wi-Fi é livre"
Nesse caso, o Wi-Fi nem precisa aparecer na página. No lugar, podemos colocar avaliação no Google, WhatsApp, promoções ou uma pesquisa de satisfação.

"Já tenho QR Code"
Ótimo, o cliente já está acostumado. A diferença é achar tudo num lugar só e poder só aproximar o celular.

"Preciso falar com meu sócio"
Claro. Envio as fotos dos modelos e os valores para você apresentar a ele. Posso retornar na quinta?

"Agora não"
Sem problema. Quando seria melhor eu voltar a falar?

"Funciona em qualquer celular?"
O QR Code funciona em praticamente todos. A aproximação funciona nos aparelhos com NFC. No iPhone, o Wi-Fi não conecta sozinho por aproximação.`,
  },
  agenda: {
    wa1: `Olá, {periodo}! Tudo bem? {apresentacao}

Tenho uma agenda online em que o cliente de {empresa} marca horário sozinho, a qualquer hora, sem instalar aplicativo. Vocês veem todos os profissionais num lugar só.

Posso fazer uma demonstração de 10 minutos?

${BYE}`,
    wa2: `Olá, {periodo}! Tudo bem? {apresentacao}

Ajudo negócios como {empresa} a receber agendamentos online, com programa de fidelidade para o cliente voltar.

Quer que eu mande o link para você testar como se fosse um cliente?

${BYE}`,
    wa3: `Olá, {periodo}! Tudo bem? {apresentacao}

Uma pergunta rápida: hoje, em {empresa}, quem quer marcar horário à noite ou no domingo consegue?

Tenho uma agenda online que resolve isso. Posso mostrar como funciona?

${BYE}`,
    retorno: `Olá, {periodo}! Tudo bem? Conseguiram ver minha mensagem sobre a agenda online para {empresa}? Posso mostrar em 10 minutos, no horário que for melhor.`,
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
    ligacao: `Olá, {periodo}! Tudo bem? {apresentacao} Falo com o responsável de {empresa}?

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
// O que a página pode reunir, por segmento.
export const EXAMPLES = {
  Restaurantes: 'avaliação no Google, cardápio online, reservas, pedidos por delivery, atendimento pelo WhatsApp, redes sociais como Instagram e Facebook, acesso ao Wi-Fi, entre outros',
  Pizzarias: 'pedidos por delivery, cardápio online, promoções da semana, avaliação no Google, atendimento pelo WhatsApp, redes sociais como Instagram e Facebook, acesso ao Wi-Fi, entre outros',
  'Bares e barzinhos': 'programação da semana, reservas, cardápio online, avaliação no Google, atendimento pelo WhatsApp, redes sociais como Instagram e Facebook, acesso ao Wi-Fi, entre outros',
  Lanchonetes: 'pedidos por delivery, cardápio online, promoções, avaliação no Google, atendimento pelo WhatsApp, redes sociais como Instagram e Facebook, acesso ao Wi-Fi, entre outros',
  Cafeterias: 'cardápio online, encomendas, promoções, avaliação no Google, atendimento pelo WhatsApp, redes sociais como Instagram e Facebook, acesso ao Wi-Fi, entre outros',
  Panificadoras: 'encomendas pelo WhatsApp, promoções do dia, avaliação no Google, redes sociais como Instagram e Facebook, localização, entre outros',
  'Lojas em geral': 'catálogo de produtos, promoções, atendimento pelo WhatsApp, avaliação no Google, redes sociais como Instagram e Facebook, site, entre outros',
  outros: 'atendimento pelo WhatsApp, avaliação no Google, redes sociais como Instagram e Facebook, site, promoções, localização, entre outros',
};
// O que o cliente final costuma precisar, por segmento.
export const NEEDS = {
  Restaurantes: 'encontrar as redes sociais, guardar o contato para reservas e delivery ou avaliar o atendimento no Google',
  Pizzarias: 'ver as promoções, guardar o contato para pedir em casa ou avaliar o atendimento no Google',
  'Bares e barzinhos': 'ver a programação, reservar uma mesa ou avaliar o atendimento no Google',
  Lanchonetes: 'ver as promoções, guardar o contato para pedir em casa ou avaliar o atendimento no Google',
  Cafeterias: 'fazer uma encomenda, encontrar o Instagram ou avaliar o atendimento no Google',
  Panificadoras: 'fazer uma encomenda, ver as promoções do dia ou avaliar o atendimento no Google',
  'Lojas em geral': 'ver o catálogo, falar com um vendedor ou avaliar o atendimento no Google',
  outros: 'falar com vocês pelo WhatsApp, encontrar as redes sociais ou avaliar o atendimento no Google',
};
const TYPE = { Restaurantes: 'restaurantes', Pizzarias: 'pizzarias', 'Bares e barzinhos': 'bares', Lanchonetes: 'lanchonetes', Cafeterias: 'cafeterias', Panificadoras: 'padarias', 'Lojas em geral': 'lojas' };
/** Texto do segmento: o que o usuário editou em Configurações ou, se não editou, o sugerido. */
export const segmentText = (settings, seg, kind) => { const v = settings.segments?.[seg]?.[kind]; return typeof v === 'string' && v.trim() ? v.trim() : kind === 'needs' ? NEEDS[seg] || NEEDS.outros : EXAMPLES[seg] || EXAMPLES.outros; };
const PLACE = { Restaurantes: 'a mesa ou o porta-guardanapo', Pizzarias: 'a mesa ou o porta-guardanapo', 'Bares e barzinhos': 'a mesa ou o balcão', Lanchonetes: 'a mesa ou o balcão', Cafeterias: 'a mesa ou o balcão', Panificadoras: 'o balcão ou as mesas' };
export function fill(t, x, settings = {}, now = new Date()) {
  const h = now.getHours(), me = String(settings.me || 'Gustavo').trim(), agenda = leadProfile(x || {}) === 'agenda';
  const brand = agenda ? 'do SimpliAgenda' : `da ${String(settings.brand || 'NFC QR Code').trim()}`, user = String(settings.instagram ?? 'adesivo_nfcqrcode').trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
  if (!user) t = t.split('\n').filter(b => !b.includes('{instagram}')).join('\n').replace(/\n{3,}/g, '\n\n'); // sem Instagram, a linha some inteira
  const prices = [...(settings.prices || [])].map(p => p.min > 1 ? p : { ...p, min: 5 }).sort((a, b) => a.min - b.min).map(p => `• ${p.min} adesivos: ${brl(p.min * p.price)} (${brl(p.price)} cada)`).join('\n');
  const v = { empresa: shortName(x?.name) || 'seu comércio', segmento: x?.segment || 'seu segmento', saudacao: h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite', apresentacao: agenda || !user ? `Meu nome é ${me}, sou ${brand}.` : `Sou o ${me}, da @${user}.`, nome: me, negocio: String(settings.brand || 'NFC QR Code').trim(), exemplos: segmentText(settings, x?.segment, 'examples'), necessidades: segmentText(settings, x?.segment, 'needs'), periodo: h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite', tipo: TYPE[x?.segment] || 'comércios', instagram: `https://www.instagram.com/${user}/`, lugar: PLACE[x?.segment] || 'o balcão ou o caixa', precos: prices };
  return t.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
}
/** Resultado de cada versão: quantas foram enviadas e quantas viraram aceite. */
export const results = leads => [...Object.keys(VARIANTS), ...(leads.some(x => x.waVariant === 'etapas') ? ['etapas'] : [])].map(k => { const l = leads.filter(x => x.waVariant === k); const ok = l.filter(x => x.acceptedOn).length; return { k, sent: l.length, ok, sold: l.filter(x => x.closedOn).length }; });
