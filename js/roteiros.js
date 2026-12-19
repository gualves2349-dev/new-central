// Textos de abordagem. Os campos entre chaves são preenchidos automaticamente.
import { shortName, brl } from './regras.js';
export const KINDS = { whatsapp: 'Primeira mensagem', modelos: 'Modelos', proposta: 'Proposta', previa: 'Pedir dados da prévia', retorno: 'Retorno', ligacao: 'Ligação', visita: 'Visita', objecoes: 'Objeções' };
export const SENDABLE = new Set(['whatsapp', 'modelos', 'proposta', 'previa', 'retorno']);
export const VARIANTS = { wa1: 'A · Oferece foto', wa2: 'B · Oferece vídeo', wa3: 'C · Começa com pergunta' };
export const FIELDS = '{saudacao} {apresentacao} {empresa} {lugar} {precos}';
const BYE = 'Se não for o momento, é só me avisar que não insisto.';
export const TEXTS = {
  nfc: {
    wa1: `{saudacao}! Tudo bem? {apresentacao}

Trabalho com um adesivo para {lugar}: o cliente aproxima o celular e já abre o cardápio, o Wi-Fi, o Instagram e a avaliação de vocês no Google. Também funciona pelo QR Code.

Posso mandar uma foto para vocês verem como fica?

${BYE}`,
    wa2: `{saudacao}! Tudo bem? {apresentacao}

Tenho uma ideia para {empresa}: um adesivo em que o cliente encosta o celular e abre cardápio, Wi-Fi, Instagram e avaliação no Google, tudo numa página só.

É mais fácil ver do que explicar. Posso mandar um vídeo curto mostrando?

${BYE}`,
    wa3: `{saudacao}! Tudo bem? {apresentacao}

Uma pergunta rápida sobre {empresa}: quando o cliente quer ver o cardápio, pegar a senha do Wi-Fi ou avaliar vocês no Google, ele precisa pedir para alguém?

Faço um adesivo para {lugar} que resolve isso: é só aproximar o celular ou ler o QR Code. Quer que eu mostre como ficaria aí?

${BYE}`,
    retorno: `{saudacao}! Tudo bem? Passando para saber se conseguiram ver minha mensagem sobre o adesivo com cardápio, Wi-Fi e avaliação no Google.

Posso mandar a foto dos modelos para {empresa}? Se preferirem, passo aí e mostro funcionando em 5 minutos.`,
    previa: `Perfeito! Para montar a prévia de {empresa}, me manda:

1. O modelo: redondo ou retangular, padrão ou personalizado
2. A quantidade
3. Os links que vão na página: cardápio, Instagram, WhatsApp e Google
4. Se for personalizado, a logo e as cores da marca

Assim que ficar pronta, te mando para aprovar. Só produzo depois do seu ok.`,
    modelos: `Esse é o nosso modelo padrão. Temos dois formatos:

• *Redondo:* vai colado direto na mesa, no porta-guardanapo ou no balcão.
• *Retangular:* para quem já usa display de acrílico. Se vocês não tiverem, é fácil de achar na Shopee ou no Mercado Livre.

Nos dois, dá para usar a arte padrão ou personalizar com a logo, as cores e o estilo de {empresa}. O personalizado tem só um pequeno acréscimo.

Qual combina mais com o espaço de vocês?`,
    proposta: `Os valores do modelo padrão para {empresa}:

{precos}

Se preferirem personalizar com a marca de vocês, o acréscimo é pequeno e depende da arte. Eu confirmo o valor certinho junto com a prévia, antes de produzir.

Já inclui a página com os links de vocês. Se forem para as mesas, posso colocar o número em cada adesivo.

Quantos pontos vocês gostariam de atender?`,
    ligacao: `{saudacao}, tudo bem? {apresentacao} Falo com o responsável de {empresa}?

Eu faço um adesivo para {lugar}: o cliente aproxima o celular e já abre cardápio, Wi-Fi e a avaliação de vocês no Google.

É rápido de mostrar. Posso passar aí amanhã, uns 5 minutos, fora do horário de movimento? Fica melhor de manhã ou à tarde?

(Se preferir ver antes) Este número tem WhatsApp? Te mando um vídeo agora e amanhã eu te chamo.`,
    visita: `1. Aproxime o celular da pessoa na amostra antes de explicar.
2. Mostre a página: cardápio, Wi-Fi, Instagram e avaliação no Google.
3. Pergunte: "Quantas mesas vocês têm? Ficaria melhor na mesa ou no porta-guardanapo?"
4. Olhe o espaço: balcão, caixa e entrada também são bons pontos.
5. Tem outras unidades? Ofereça para todas no mesmo pedido.
6. Fale o total de duas quantidades e pergunte qual prefere.
7. Se a pessoa topar, anote modelo, quantidade e links. Só então combine a prévia.`,
    objecoes: `"Está caro"
Dá para começar pelos pontos principais, como balcão e caixa, e colocar nas mesas depois. Quanto maior a quantidade, menor o valor de cada um.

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
    wa1: `{saudacao}! Tudo bem? {apresentacao}

Tenho uma agenda online em que o cliente de {empresa} marca horário sozinho, a qualquer hora, sem instalar aplicativo. Vocês veem todos os profissionais num lugar só.

Posso fazer uma demonstração de 10 minutos?

${BYE}`,
    wa2: `{saudacao}! Tudo bem? {apresentacao}

Ajudo negócios como {empresa} a receber agendamentos online, com programa de fidelidade para o cliente voltar.

Quer que eu mande o link para você testar como se fosse um cliente?

${BYE}`,
    wa3: `{saudacao}! Tudo bem? {apresentacao}

Uma pergunta rápida: hoje, em {empresa}, quem quer marcar horário à noite ou no domingo consegue?

Tenho uma agenda online que resolve isso. Posso mostrar como funciona?

${BYE}`,
    retorno: `{saudacao}! Tudo bem? Conseguiram ver minha mensagem sobre a agenda online para {empresa}? Posso mostrar em 10 minutos, no horário que for melhor.`,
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
    ligacao: `{saudacao}, tudo bem? {apresentacao} Falo com o responsável de {empresa}?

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
const PLACE = { Restaurantes: 'a mesa ou o porta-guardanapo', Pizzarias: 'a mesa ou o porta-guardanapo', 'Bares e barzinhos': 'a mesa ou o balcão', Lanchonetes: 'a mesa ou o balcão', Cafeterias: 'a mesa ou o balcão', Panificadoras: 'o balcão ou as mesas' };
export function fill(t, x, settings = {}, now = new Date()) {
  const h = now.getHours(), me = String(settings.me || '').trim();
  const prices = [...(settings.prices || [])].map(p => p.min > 1 ? p : { ...p, min: 5 }).sort((a, b) => a.min - b.min).map(p => `• ${p.min} adesivos: ${brl(p.min * p.price)} (${brl(p.price)} cada)`).join('\n');
  const v = { empresa: shortName(x?.name) || 'seu comércio', segmento: x?.segment || 'seu segmento', saudacao: h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite', apresentacao: me ? `Aqui é ${me}, de Joinville.` : 'Falo aqui de Joinville.', lugar: PLACE[x?.segment] || 'o balcão ou o caixa', precos: prices };
  return t.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
}
/** Resultado de cada versão: quantas foram enviadas e quantas viraram aceite. */
export const results = leads => Object.keys(VARIANTS).map(k => { const l = leads.filter(x => x.waVariant === k); const ok = l.filter(x => x.acceptedOn).length; return { k, sent: l.length, ok, sold: l.filter(x => x.closedOn).length }; });
