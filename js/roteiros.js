// Textos de abordagem. Os campos entre chaves são preenchidos automaticamente.
import { brl, leadProfile } from './regras.js';
export const KINDS = { whatsapp: 'Primeira mensagem', modelos: 'Modelos', proposta: 'Proposta', previa: 'Pedir dados da prévia', retorno: 'Retorno', ligacao: 'Ligação', visita: 'Visita', objecoes: 'Respostas para objeções' };
/** Envio em etapas: uma mensagem de cada vez, na ordem. */
export const STEPS = { e1: 'Apresentação', e2: 'Pergunta', e3: 'Vídeo', e4: 'Fotos' };
export const byStep = (settings, profile) => profile === 'nfc';
export const stepsDone = x => Array.isArray(x?.stepsDone) ? x.stepsDone : [];
/** Próxima etapa depois da última enviada. Etapa enviada não volta. */
export const nextStep = x => { const all = Object.keys(STEPS), last = Math.max(-1, ...stepsDone(x).map(k => all.indexOf(k))); return all[last + 1] || null; };
export const chained = (x, k) => CHAIN[k] && !stepsDone(x).includes(CHAIN[k]) ? CHAIN[k] : null;
/** Apresentação e vídeo emendam na etapa seguinte; depois da pergunta e das fotos é a vez do cliente. */
export const CHAIN = { e1: 'e2', e3: 'e4' };
/** Qual mensagem sugerir agora para esta empresa. */
export function suggest(x, status, tab, steps) {
  const old = tab === 'fila' && !x.contactedOn ? 'whatsapp' : status === 'Interessado' ? 'modelos' : status === 'Proposta' ? 'previa' : 'retorno';
  if (!steps || status === 'Proposta') return old;
  if (x.contactedOn && !stepsDone(x).length) return status === 'Interessado' ? 'e4' : 'retorno'; // abordados antes das etapas
  const n = nextStep(x);
  if (!n) return status === 'Interessado' ? 'proposta' : 'retorno';
  return n === 'e3' && tab === 'retornos' && status !== 'Interessado' ? 'retorno' : n; // sem resposta, retoma antes de mandar vídeo
}
export const SENDABLE = new Set(['e1', 'e2', 'e3', 'e4', 'whatsapp', 'modelos', 'proposta', 'previa', 'retorno']);
export const VARIANTS = { wa1: 'A · Oferece foto', wa2: 'B · Oferece vídeo', wa3: 'C · Começa com pergunta' };
/** Informações que a Central preenche sozinha, com o nome que aparece na tela. */
export const FIELDS = [['periodo', 'Bom dia / boa tarde'], ['apresentacao', 'Sua apresentação'], ['instagram', 'Link do seu Instagram'], ['necessidades', 'O que o cliente precisa'], ['exemplos', 'O que a página reúne'], ['lugar', 'Onde colocar o adesivo'], ['precos', 'Tabela de preços']];
const BYE = 'Caso não seja do interesse de vocês, fique à vontade para me avisar.';
export const TEXTS = {
  nfc: {
    e1: `Olá, {periodo}! Tudo bem? {apresentacao}
{instagram}

Trabalho com uma página personalizada que reúne em um só lugar o que vocês escolherem: {exemplos}.

A mesma página atende a duas finalidades:

• *No estabelecimento:* o cliente aproxima o celular de um adesivo, ou lê o QR Code, em pontos estratégicos como {lugar}, e acessa tudo na hora.
• *No Instagram de vocês:* o link fica no perfil, para quem ainda vai conhecer o local encontrar as mesmas informações antes da visita.`,
    e2: `Uma pergunta rápida: hoje, quando alguém precisa {necessidades}, seja no local ou pelo Instagram de vocês, encontra tudo em um só lugar?

Se fizer sentido para vocês, posso enviar um vídeo curto mostrando o funcionamento.

${BYE}`,
    e3: `Este vídeo mostra o funcionamento na prática: o cliente aproxima o celular do adesivo, ou lê o QR Code, e acessa a página.

O link dessa mesma página também pode ficar no Instagram de vocês, para quem ainda não visitou o local.

Vocês escolhem o que aparece nela. O que seria mais útil para vocês?`,
    e4: `Estes são os nossos dois formatos de adesivo:

• *Redondo:* aplicado direto na mesa, no porta-guardanapo ou no balcão.
• *Retangular:* indicado para quem utiliza display de acrílico. Caso ainda não tenham, ele é encontrado facilmente na Shopee ou no Mercado Livre.

Vocês podem usar a arte padrão ou personalizar com a logo e as cores de vocês. A personalização tem um pequeno acréscimo.

Nos dois casos, o link da página também pode ser usado no Instagram de vocês.

Qual formato se encaixa melhor no espaço?`,
    retorno: `Olá, {periodo}! Tudo bem? {apresentacao}

Entrei em contato há alguns dias sobre a página que reúne tudo em um só lugar. Ela pode ser usada dentro do estabelecimento, pelo adesivo, e também no Instagram de vocês, para quem ainda vai visitar. Conseguiram dar uma olhada?

Se preferirem, posso enviar as fotos dos modelos por aqui ou fazer uma demonstração rápida no local, de uns 5 minutos. Qual opção fica melhor?`,
    previa: `Perfeito! Para preparar a prévia de vocês, preciso de algumas informações:

1. Modelo: redondo ou retangular, padrão ou personalizado
2. Quantidade de adesivos
3. O que deve aparecer na página. Alguns exemplos: {exemplos}
4. Os links de cada item escolhido
5. Se for personalizado, a logo e as cores da marca

Assim que estiver pronta, envio para aprovação. A produção começa somente depois do seu ok.`,
    proposta: `Seguem os valores do modelo padrão para vocês:

{precos}

Estão inclusas a criação da página e a configuração dos links. O link da página também pode ser usado no Instagram de vocês. Para uso nas mesas, posso incluir a numeração em cada adesivo.

Para a versão personalizada com a marca de vocês, o acréscimo é pequeno e depende da arte. O valor final é confirmado junto com a prévia, antes da produção.

Quantos pontos vocês gostariam de atender?`,
    ligacao: `Olá, {periodo}! Tudo bem? Meu nome é {nome}, sou da {negocio}. Com quem eu falo, por gentileza?

Prazer! Você é a pessoa responsável por essa parte no negócio de vocês, ou prefere me indicar alguém?

Vou ser breve: trabalho com uma página personalizada que reúne tudo em um só lugar. No local, o cliente aproxima o celular de um adesivo, ou lê o QR Code, e acessa. E o mesmo link vai no Instagram de vocês, para quem ainda vai visitar.

(Se perguntar o que mais pode ter) A página reúne o que fizer sentido para vocês: {exemplos}.

Gostaria de fazer uma demonstração rápida, de uns 5 minutos, fora do horário de movimento. Amanhã fica melhor de manhã ou à tarde?

(Se preferir ver antes) Este número tem WhatsApp? Envio um vídeo agora e amanhã retorno para saber o que achou.`,
    visita: `1. Aproxime o celular da pessoa na amostra antes de explicar.
2. Antes de falar dos links, pergunte: "O que vocês mais precisam pedir ou passar para o cliente hoje?"
3. Mostre na página só o que combina com a resposta. Se o Wi-Fi é livre ou o cardápio é de papel, nem toque no assunto.
4. Abra a mesma página pelo link e explique que ela também vai no Instagram, para quem ainda não visitou o local.
5. Pergunte: "Quantas mesas vocês têm? Ficaria melhor na mesa ou no porta-guardanapo?"
6. Olhe o espaço: balcão, caixa e entrada também são bons pontos.
7. Tem outras unidades? Ofereça para todas no mesmo pedido.
8. Fale o total de duas quantidades e pergunte qual prefere.
9. Se a pessoa topar, anote modelo, quantidade e links. Só então combine a prévia.`,
    objecoes: `[Já tem algo parecido]

"Já tenho Linktree"
Ótimo, isso já adianta boa parte do trabalho. Não é preciso criar outra página: o adesivo pode direcionar para o Linktree que vocês já usam.

Hoje, ele atende principalmente quem chega pelo Instagram. Com o adesivo, quem está dentro do estabelecimento também acessa na hora, aproximando o celular ou lendo o QR Code, sem precisar procurar o perfil.

Se quiserem, podemos revisar juntos o que aparece nele e incluir o que estiver faltando, como a avaliação no Google. Posso ver o link atual de vocês?

"Já tenho QR Code"
Ótimo, então seus clientes já têm esse costume. Para onde ele direciona hoje?

Se for só para o cardápio, por exemplo, a diferença é reunir tudo em um único acesso: cardápio, avaliação no Google, WhatsApp e redes sociais. E quem preferir pode apenas aproximar o celular, sem abrir a câmera.

"Já tenho a plaquinha de avaliação do Google"
Ela cumpre bem essa função. O adesivo mantém a avaliação no Google e aproveita o mesmo contato para divulgar o Instagram, o WhatsApp, as promoções e o que mais fizer sentido. Assim, vocês não precisam de uma plaquinha para cada finalidade.

"Já uso cardápio de papel"
Vocês podem continuar com ele. O adesivo cuida do que o papel não faz: receber avaliações no Google, ganhar seguidores e divulgar promoções.

"Já tenho site ou aplicativo"
Ele continua sendo usado e pode ser um dos itens da página. O adesivo facilita a chegada do cliente até ele, sem precisar digitar o endereço ou pesquisar.

"O Instagram já resolve"
O Instagram é importante e continua fazendo parte. A diferença é que, no estabelecimento, o cliente não precisa procurar o perfil. E, no próprio Instagram, um único link na bio reúne reservas, WhatsApp, localização e avaliação no Google.

"Meu Wi-Fi é livre"
Nesse caso, o Wi-Fi nem precisa aparecer na página. No lugar, podemos colocar avaliação no Google, WhatsApp, promoções ou uma pesquisa de satisfação.

[Preço e quantidade]

"Está caro"
Entendo. Dá para começar pelos pontos principais, como balcão e caixa, e ampliar depois. Quanto maior a quantidade, menor o valor de cada adesivo.

Quantos pontos seriam prioridade para vocês hoje?

"Tem desconto?"
O valor por adesivo já diminui conforme a quantidade:

{precos}

Qual dessas opções atende melhor o espaço de vocês?

"Quero só um para testar"
Faz sentido querer testar. Só que, com um único ponto, poucos clientes chegam a ver o adesivo, e fica difícil avaliar o resultado.

Uma opção é começar com uma quantidade pequena nos locais de maior movimento, como balcão, caixa e algumas mesas. Quantos pontos assim vocês têm?

"Consigo mais barato em gráfica ou na internet"
Pode acontecer, principalmente quando é só a impressão. Vale comparar o que está incluso: aqui, vocês recebem a página montada, os links configurados e cada tag gravada e bloqueada, pronta para usar.

Se quiser, me diga o que foi oferecido e comparamos item por item.

"Que retorno isso me traz?"
O objetivo é facilitar ações que ajudam o negócio: mais avaliações no Google, mais seguidores, mais pedidos e reservas pelo canal de vocês, além de menos interrupções para a equipe passar link ou informação.

Não prometo um número, porque depende do movimento e de onde o adesivo fica. Qual dessas ações é mais importante para vocês hoje?

"O movimento está fraco"
Entendo. Nesse momento, cada cliente que entra conta ainda mais. O adesivo ajuda a manter contato com ele depois da visita, pelo Instagram ou WhatsApp, e a receber avaliações que atraem novas pessoas.

Se preferir, podemos começar com poucos pontos.

[Dúvidas sobre o uso]

"Funciona em qualquer celular?"
O QR Code funciona em praticamente todos os celulares com câmera. A aproximação funciona nos aparelhos com NFC, que precisa estar ativado em alguns modelos. Por isso, o adesivo tem as duas opções.

Uma observação: no iPhone, o Wi-Fi não conecta sozinho por aproximação.

"O cliente precisa instalar algum aplicativo?"
Não. Ele aproxima o celular ou aponta a câmera para o QR Code, e a página abre no navegador.

"Meus clientes não vão usar"
Nem todos vão usar, e tudo bem: o atendimento de vocês continua igual. O adesivo é um caminho a mais para quem prefere resolver pelo celular.

Para ajudar, a própria arte orienta o que fazer, e a equipe pode indicar no momento do pagamento, por exemplo.

"Meu público é mais velho"
É um ponto importante. Para esse público, o QR Code costuma ser mais conhecido do que a aproximação, e os dois estão no mesmo adesivo. A página também pode ser simples, com poucos botões e só o essencial.

"Alguém pode alterar o adesivo?"
Depois de gravada, a tag é bloqueada. Assim, outra pessoa não consegue trocar o conteúdo dela pelo celular.

"Não combina com a decoração"
Além da arte padrão, é possível personalizar com a logo, as cores e a identidade visual de vocês. Vocês recebem a prévia e aprovam antes da produção. A personalização tem um pequeno acréscimo.

"Não tenho onde colocar"
Ele pode ficar em pontos como {lugar}. Para quem prefere não colar na mesa, o modelo retangular cabe em um display de acrílico, fácil de encontrar na Shopee ou no Mercado Livre.

Se puder me enviar uma foto do espaço, sugiro os melhores pontos.

[Confiança e decisão]

"Não conheço a empresa. É confiável?"
É natural querer confirmar. Vocês podem conhecer nosso trabalho no Instagram:
{instagram}

Também posso ir até o local fazer uma demonstração, sem compromisso. E a produção só começa depois que vocês aprovam a prévia.

"Me mande mais informações"
Claro. Para enviar só o que interessa a vocês: o que seria mais útil hoje, receber avaliações no Google, divulgar as redes sociais, facilitar pedidos e reservas ou outra necessidade?

"Vou pensar"
Claro, fique à vontade. Para eu ajudar melhor: ficou alguma dúvida sobre o funcionamento, o valor ou a quantidade?

Se preferir, retorno na data que for melhor para você.

"Preciso falar com meu sócio"
Claro. Envio as fotos dos modelos e os valores para você apresentar. Se ajudar, também posso fazer uma demonstração rápida para os dois. Qual dia costuma ser melhor?

"O responsável não está"
Sem problema. Qual é o melhor dia e horário para falar com ele? Se preferir, posso deixar uma apresentação curta por aqui para você encaminhar.

"Estou sem tempo agora"
Entendo, não quero atrapalhar o atendimento. A demonstração leva cerca de 5 minutos e pode ser fora do horário de movimento. Fica melhor no início da manhã ou no meio da tarde?

"Agora não"
Sem problema. Quando seria um bom momento para eu voltar a falar com você?

"Não tenho interesse"
Tudo bem, agradeço a atenção. Se em algum momento fizer sentido para vocês, fico à disposição. Bom trabalho para vocês!`,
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
  Restaurantes: 'fazer uma reserva, pedir delivery ou avaliar o atendimento no Google',
  Pizzarias: 'fazer um pedido, ver as promoções ou avaliar o atendimento no Google',
  'Bares e barzinhos': 'ver a programação, reservar uma mesa ou avaliar o atendimento no Google',
  Lanchonetes: 'fazer um pedido, ver as promoções ou avaliar o atendimento no Google',
  Cafeterias: 'ver o cardápio, fazer uma encomenda ou avaliar o atendimento no Google',
  Panificadoras: 'fazer uma encomenda, ver as promoções do dia ou avaliar o atendimento no Google',
  'Lojas em geral': 'ver o catálogo, falar com um vendedor ou avaliar o atendimento no Google',
  outros: 'falar com vocês pelo WhatsApp, saber como chegar ou avaliar o atendimento no Google',
};
const TYPE = { Restaurantes: 'restaurantes', Pizzarias: 'pizzarias', 'Bares e barzinhos': 'bares', Lanchonetes: 'lanchonetes', Cafeterias: 'cafeterias', Panificadoras: 'padarias', 'Lojas em geral': 'lojas' };
/** Texto do segmento: o que o usuário editou em Configurações ou, se não editou, o sugerido. */
export const segmentText = (settings, seg, kind) => { const v = settings.segments?.[seg]?.[kind]; return typeof v === 'string' && v.trim() ? v.trim() : kind === 'needs' ? NEEDS[seg] || NEEDS.outros : EXAMPLES[seg] || EXAMPLES.outros; };
const PLACE = { Restaurantes: 'a mesa ou o porta-guardanapo', Pizzarias: 'a mesa ou o porta-guardanapo', 'Bares e barzinhos': 'a mesa ou o balcão', Lanchonetes: 'a mesa ou o balcão', Cafeterias: 'a mesa ou o balcão', Panificadoras: 'o balcão ou as mesas' };
/** O nome vem de base pública e pode ter mudado; por isso nunca vai na mensagem. Textos editados que usam {empresa} viram "vocês". */
export const noName = t => t
  .replace(/(?<![\wÀ-ÿ])(olá|oi|bom dia|boa tarde|boa noite|\{periodo\}|\{saudacao\}),?[ \t]+(?:pessoal (?:de|da|do) )?\{empresa\}/gi, '$1')
  .replace(/\b(de|d[ao]) \{empresa\}/gi, (_, p) => (p[0] === 'D' ? 'De' : 'de') + ' vocês')
  .replace(/\b(para|com|a|por) \{empresa\}/gi, '$1 vocês')
  .replace(/\b(e)m \{empresa\}|\bn[ao] \{empresa\}/gi, 'no negócio de vocês')
  .replace(/(^|[.!?]\s+)\{empresa\}/gm, '$1O negócio de vocês')
  .replace(/\{empresa\}/g, 'o negócio de vocês');
export function fill(t, x, settings = {}, now = new Date()) {
  t = noName(t);
  const h = now.getHours(), me = String(settings.me || 'Gustavo').trim(), agenda = leadProfile(x || {}) === 'agenda';
  const brand = agenda ? 'do SimpliAgenda' : `da ${String(settings.brand || 'NFC QR Code').trim()}`, user = String(settings.instagram ?? 'adesivo_nfcqrcode').trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
  if (!user) t = t.split('\n').filter(b => !b.includes('{instagram}')).join('\n').replace(/\n{3,}/g, '\n\n'); // sem Instagram, a linha some inteira
  const prices = [...(settings.prices || [])].map(p => p.min > 1 ? p : { ...p, min: 5 }).sort((a, b) => a.min - b.min).map(p => `• ${p.min} adesivos: ${brl(p.min * p.price)} (${brl(p.price)} cada)`).join('\n');
  const v = { segmento: x?.segment || 'seu segmento', saudacao: h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite', apresentacao: agenda || !user ? `Meu nome é ${me}, sou ${brand}.` : `Sou o ${me}, da @${user}.`, nome: me, negocio: String(settings.brand || 'NFC QR Code').trim(), exemplos: segmentText(settings, x?.segment, 'examples'), necessidades: segmentText(settings, x?.segment, 'needs'), periodo: h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite', tipo: TYPE[x?.segment] || 'comércios', instagram: `https://www.instagram.com/${user}/`, lugar: PLACE[x?.segment] || 'o balcão ou o caixa', precos: prices };
  return t.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
}
/** Separa o texto de objeções em grupos: [Grupo], "Objeção" e a resposta logo abaixo. */
export function objections(text) {
  const groups = []; let item = null;
  for (const raw of String(text).split('\n')) {
    const line = raw.trim(), g = line.match(/^\[(.+)\]$/), q = line.match(/^["“](.+)["”]$/);
    if (g) { groups.push({ title: g[1], items: [] }); item = null; }
    else if (q) { if (!groups.length) groups.push({ title: '', items: [] }); groups.at(-1).items.push(item = { q: q[1], a: '' }); }
    else if (item) item.a += raw + '\n';
  }
  groups.forEach(g => g.items.forEach(i => { i.a = i.a.trim(); }));
  return groups.filter(g => g.items.length);
}
/** Resultado de cada versão: quantas foram enviadas e quantas viraram aceite. */
export const results = leads => [...Object.keys(VARIANTS), ...(leads.some(x => x.waVariant === 'etapas') ? ['etapas'] : [])].map(k => { const l = leads.filter(x => x.waVariant === k); const ok = l.filter(x => x.acceptedOn).length; return { k, sent: l.length, ok, sold: l.filter(x => x.closedOn).length }; });
