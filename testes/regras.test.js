import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../js/regras.js';
const T='2026-12-21', S={...R.DEFAULTS};
const L=(o={})=>({id:o.name||'x',name:'Bar X',segment:'Bares e barzinhos',status:'Novo',phone:'47999990001',...o});
test('limpa escola e cartório marcados como bar, mantém bar real',()=>{
 for(const name of ['Escola Municipal Anita Garibaldi','Cartório Ruth Silva','Dr. Pedro Weingrill','Barbiearia','Borracharia Kabelo','David Machado Rosa','Barra Pescados - Peixaria'])assert.equal(R.classify({name,segment:'Bares e barzinhos'}),null,name);
 assert.equal(R.classify({name:"The Piffer's Bar",segment:'Bares e barzinhos'}),'Bares e barzinhos');
 assert.equal(R.classify({name:'Restaurante Papas Grill',segment:'Bares e barzinhos'}),'Restaurantes');
 assert.equal(R.classify({name:'Le Jardin',segment:'Restaurantes'}),'Restaurantes');
});
test('conta filiais e junta duplicados',()=>{
 const b=R.prepareBase([{name:'Don Chico',segment:'Restaurantes',lat:-26.30,lon:-48.84,address:'A'},{name:'Don Chico - Garten',segment:'Restaurantes',lat:-26.25,lon:-48.85,address:'B'},{name:'Don Chico',segment:'Restaurantes',lat:-26.3001,lon:-48.84,address:'A1',phone:'4733330000'}]).rows;
 assert.equal(b.length,2);assert.equal(b[0].units,2);assert.equal(b[0].phone,'4733330000');
});
test('prioridade: salão grande > restaurante > padaria; filiais somam; rede nacional e entrega caem',()=>{
 const e=(name,segment,o={})=>R.evaluate({name,segment,phone:'4733330000',...o}).score;
 assert.ok(e('Churrascaria Z','Restaurantes')>e('Le Z','Restaurantes'));assert.ok(e('Le Z','Restaurantes')>e('Padaria Z','Panificadoras'));
 assert.ok(e('Padaria Z','Panificadoras',{units:5})>e('Padaria Z','Panificadoras'));
 assert.ok(e("McDonald's",'Lanchonetes',{units:6})<e('Lanches Z','Lanchonetes'));assert.ok(e('Marmitaria Z','Restaurantes')<e('Le Z','Restaurantes'));
});
test('reposição: começa com 5, soma 5 sem aceite, para na meta e no limite',()=>{
 assert.deepEqual(R.refill([],S,T),{add:5,reason:'inicio'});
 let q=Array.from({length:5},(_,i)=>L({name:'b'+i,queueDate:T}));
 assert.equal(R.refill(q,S,T).add,0);
 q=q.map(x=>({...x,...R.outcome(x,'semresposta',T)}));assert.deepEqual(R.refill(q,S,T),{add:5,reason:'reposicao'});
 const ok=q.map(x=>({...x,...R.outcome(x,'aceitou',T)}));assert.equal(R.refill(ok,S,T).reason,'meta');
 const many=Array.from({length:20},(_,i)=>L({name:'c'+i,queueDate:T,...R.outcome({},'seminteresse',T)}));assert.equal(R.refill(many,S,T).reason,'limite');
});
test('descartado sai da conta e abre vaga',()=>{
 const q=[L({name:'a',queueDate:T,status:'Descartado'})];assert.equal(R.refill(q,S,T).add,5);
});
test('fila não repete contatado, cliente atual, marca, nem sem telefone; prefere perto',()=>{
 const p=(name,lat,o={})=>({name,segment:'Restaurantes',lat,lon:-48.84,phone:'4733330000',address:name,...o});
 const base=[p('Churrascaria Um',-26.30),p('Chimarrão Churrascaria',-26.30),p('Cantina Perto',-26.301),p('Cantina Longe',-26.40),p('Le Sem',-26.30,{phone:''}),p('Le Feito',-26.30)];
 const leads=[L({name:'Le Feito',segment:'Restaurantes',status:'Contato realizado',address:'Le Feito'})];
 assert.deepEqual(R.pickNext({leads,base,settings:S,today:T,n:2}).map(x=>x.name),['Churrascaria Um','Cantina Perto']);
 assert.equal(R.pickNext({leads,base,settings:S,today:T,n:9}).length,3);
});
test('aceite e fechamento não contam duas vezes em dias diferentes',()=>{
 let x=L();x={...x,...R.outcome(x,'aceitou','2026-12-20')};x={...x,...R.outcome(x,'fechou',T,{quantity:20,value:400})};
 const s=R.dayStats([x],S,T);assert.equal(s.accepted,0);assert.equal(s.closed,1);assert.equal(s.revenue,400);assert.equal(s.stickers,20);
});
test('preço na tabela do usuário e oferta da faixa maior',()=>{
 const q=n=>R.quote(n,S.prices);assert.equal(q(5).total,150);assert.equal(q(10).total,250);assert.equal(q(20).total,400);assert.equal(q(45).total,900);
 assert.equal(q(9).up.qty,10);assert.equal(q(17).up.qty,20);assert.equal(q(12).up,null);
});
test('retornos, telefone, datas e status antigo',()=>{
 assert.equal(R.dueReturns([L({status:'Aguardando retorno',nextFollowUp:'2026-12-20'}),L({status:'Fechado',nextFollowUp:'2026-12-20'})],T).length,1);
 assert.equal(R.fmtPhone('+554733075561'),'(47) 3307-5561');assert.equal(R.phoneDigits('123'),'');assert.equal(R.addDays('2026-12-31',1),'2027-01-01');
 assert.equal(R.statusOf({status:'Contato não tem WhatsApp'}),'Novo');
});
test('rota tem no máximo 10 paradas',()=>{const u=new URL(R.routeUrl(Array.from({length:14},(_,i)=>({name:'n'+i,address:'r'+i}))));assert.equal(u.searchParams.get('waypoints').split('|').length,9)});
test('mesmo número de endereço não vira filial; shopping perde prioridade',()=>{
 const b=R.prepareBase([{name:'Sushi Z',segment:'Restaurantes',lat:-26.30,lon:-48.84,address:'Rua A, 228'},{name:'Sushi Z',segment:'Restaurantes',lat:-26.31,lon:-48.84,address:'R. A 228 - Centro'}]).rows;
 assert.equal(b.length,1);assert.equal(b[0].units,1);
 const e=a=>R.evaluate({name:'Sushi Z',segment:'Restaurantes',phone:'4733330000',address:a}).score;assert.ok(e('Shopping Mueller, 235')<e('Rua A, 228'));
});
test('sem WhatsApp abre vaga sem gastar o limite nem contar como contato',()=>{
 const q=Array.from({length:20},(_,i)=>L({name:'d'+i,queueDate:T,...R.outcome({},'semwhatsapp',T)}));
 const s=R.dayStats(q,S,T);assert.equal(s.contacted,0);assert.equal(s.pending,0);assert.deepEqual(R.refill(q,S,T),{add:5,reason:'reposicao'});
 assert.equal(R.pickNext({leads:[L({noWhatsapp64:true})],base:[],settings:S,today:T,n:5}).length,0);
});
test('mensagem enviada agenda retorno e mantém data do primeiro contato',()=>{
 const p=R.outcome({contactedOn:'2026-12-01',attempts:1},'enviado',T);assert.equal(p.status,'Contato realizado');assert.equal(p.nextFollowUp,'2026-12-23');assert.equal(p.contactedOn,'2026-12-01');assert.equal(p.attempts,2);
});
test('mesmo grupo (mesmo site) não entra duas vezes; nome curto para a mensagem',()=>{
 const b=['Adamo Eventos','Bistro Adamo'].map((name,i)=>({name,segment:'Restaurantes',lat:-26.3,lon:-48.84,phone:'4733330000',address:'r'+i,website:'http://www.adamo.com.br/'+i}));
 assert.equal(R.pickNext({leads:[],base:b,settings:S,today:T,n:5}).length,1);
 assert.equal(R.shortName('Ádamo Gastronomia e Eventos | Joinville SC'),'Ádamo Gastronomia e Eventos');assert.equal(R.shortName('ANGUS | Churrascaria & Hamburgueria [Sul]'),'ANGUS');assert.equal(R.shortName('Di-Bacco'),'Di-Bacco');
});
import { fill, TEXTS, VARIANTS, variantFor, results } from '../js/roteiros.js';
test('roteiros: nada fica sem preencher, saudação pelo horário e preços da tabela',()=>{
 const at=h=>new Date(2026,11,21,h);
 for(const p of ['nfc','agenda'])for(const t of Object.values(TEXTS[p]))assert.ok(!/[{}]|undefined/.test(fill(t,{name:'X',segment:'Restaurantes'},S)),t);
 assert.match(fill('{saudacao}',{},S,at(9)),/Bom dia/);assert.match(fill('{saudacao}',{},S,at(15)),/Boa tarde/);assert.match(fill('{saudacao}',{},S,at(20)),/Boa noite/);
 assert.equal(fill('{apresentacao}',{segment:'Restaurantes'},S),'Sou o Gustavo, da @adesivo_nfcqrcode.');
 assert.ok(!/instagram\.com/.test(fill(TEXTS.nfc.e1,{name:'X'},{...S,instagram:''})));assert.match(fill(TEXTS.nfc.e1,{name:'X'},S),/instagram\.com\/adesivo_nfcqrcode\/\n/);for(const ig of ['@loja.nfc','https://www.instagram.com/loja.nfc/?x=1','loja.nfc'])assert.match(fill(TEXTS.nfc.e1,{name:'X'},{...S,instagram:ig}),/https:\/\/www\.instagram\.com\/loja\.nfc\/\n/);
 const pr=fill('{precos}',{},S);assert.match(pr,/5 adesivos: R\$\s150/);assert.match(pr,/10 adesivos: R\$\s250/);assert.match(pr,/20 adesivos: R\$\s400/);
});
test('versões: estável por empresa, as três são usadas, e o resultado conta aceites',()=>{
 const x={id:'ov-123'};assert.equal(variantFor(x),variantFor(x));
 const c=new Set(Array.from({length:60},(_,i)=>variantFor({id:'ov-'+i*7919})));assert.equal(c.size,Object.keys(VARIANTS).length);
 const r=results([{waVariant:'wa1',acceptedOn:T},{waVariant:'wa1'}])[0];assert.deepEqual([r.sent,r.ok],[2,1]);
});
test('mensagem para interessado não volta o status; proposta avança',()=>{
 const x=L({status:'Interessado',acceptedOn:T});assert.equal(R.outcome(x,'enviado',T,{kind:'modelos'}).status,'Interessado');
 assert.equal(R.outcome(x,'enviado',T,{kind:'proposta'}).status,'Proposta');assert.equal(R.outcome(L(),'enviado',T,{kind:'proposta'}).status,'Contato realizado');
});
test('primeira mensagem nunca oferece prévia',()=>{for(const k of ['e1','e2','e3'])assert.ok(!/prévia/i.test(TEXTS.nfc[k]),k)});
test('exemplos mudam por segmento e o tom não volta a ser informal',()=>{
 const seen=new Set();for(const seg of [...R.NFC_SEGMENTS,'Outro'])seen.add(fill(TEXTS.nfc.e1,{name:'X',segment:seg},S));assert.equal(seen.size,R.NFC_SEGMENTS.length+1);
 for(const k of ['e1','e2','e3','e4','retorno','proposta','previa','ligacao'])assert.ok(!/uns adesivos|videozinho|te mand|🙂|^Oi/i.test(TEXTS.nfc[k]),k);
});
test('exemplos editados entram na mensagem e voltar ao sugerido funciona',()=>{
 const c={...S,segments:{Restaurantes:{needs:'PRECISA X',examples:'REÚNE Y'},Pizzarias:{needs:null,examples:null}}};
 const t=fill(TEXTS.nfc.e1+TEXTS.nfc.e2,{name:'X',segment:'Restaurantes'},c);assert.match(t,/PRECISA X/);assert.match(t,/REÚNE Y/);
 assert.equal(fill(TEXTS.nfc.e2,{name:'X',segment:'Pizzarias'},c),fill(TEXTS.nfc.e2,{name:'X',segment:'Pizzarias'},S));
});
import { suggest, nextStep, STEPS } from '../js/roteiros.js';
test('etapas: ordem, retomada e clientes antigos',()=>{
 const n={status:'Novo'};assert.equal(suggest(n,'Novo','fila',true),'e1');assert.equal(suggest(n,'Novo','fila',false),'whatsapp');
 const d={contactedOn:'2026-12-19',stepsDone:['e1']};assert.equal(suggest(d,'Contato realizado','feitos',true),'e2');
 const q={contactedOn:'2026-12-19',stepsDone:['e1','e2']};assert.equal(suggest(q,'Contato realizado','feitos',true),'e3');
 assert.equal(suggest(q,'Contato realizado','retornos',true),'retorno');assert.equal(suggest(q,'Interessado','retornos',true),'e3');
 assert.equal(suggest({contactedOn:'x',stepsDone:Object.keys(STEPS)},'Interessado','feitos',true),'proposta');
 assert.equal(suggest({contactedOn:'2026-11-01'},'Contato realizado','retornos',true),'retorno');
});
test('apresentação com @ e link; sem Instagram usa o nome do negócio',()=>{
 const x={name:'X',segment:'Restaurantes'},t=fill(TEXTS.nfc.e1,x,S);assert.match(t,/Sou o Gustavo, da @adesivo_nfcqrcode\.\nhttps:\/\/www\.instagram\.com\/adesivo_nfcqrcode\/\n\n/);
 const u=fill(TEXTS.nfc.e1,x,{...S,instagram:''});assert.match(u,/Meu nome é Gustavo, sou da NFC QR Code\.\n\nTrabalho/);
 assert.doesNotMatch(fill(TEXTS.nfc.ligacao,x,S),/@|http/);
 for(const k of Object.keys(TEXTS.nfc))assert.doesNotMatch(fill(TEXTS.nfc[k],x,S),/\{\w+\}/);
});
test('as duas finalidades aparecem: no local e no Instagram',()=>{for(const k of ['e1','e2','e3','retorno','ligacao']){assert.match(TEXTS.nfc[k],/Instagram/,k);assert.match(TEXTS.nfc[k],/local|estabelecimento/i,k);}assert.equal(TEXTS.nfc.wa1,undefined);});
import { chained } from '../js/roteiros.js';
test('etapa enviada não volta, nem quando outra foi pulada',()=>{
 assert.equal(nextStep({stepsDone:['e1','e3']}),'e4');assert.equal(nextStep({stepsDone:['e2']}),'e3');assert.equal(nextStep({stepsDone:['e4']}),null);
 assert.equal(chained({stepsDone:['e2']},'e1'),null);assert.equal(chained({},'e1'),'e2');
});
import { objections } from '../js/roteiros.js';
test('objeções viram lista, com Linktree, e sem promessa inventada',()=>{
 for(const p of ['nfc','agenda']){const g=objections(TEXTS[p].objecoes),l=g.flatMap(x=>x.items);assert.ok(l.length);for(const i of l)assert.ok(i.a.length>20,i.q);assert.equal(new Set(l.map(i=>i.q)).size,l.length);}
 const l=objections(TEXTS.nfc.objecoes).flatMap(x=>x.items);assert.ok(l.length>=24);assert.ok(l.some(i=>/Linktree/.test(i.q)));assert.doesNotMatch(TEXTS.nfc.objecoes,/mensalidade|garantia/i);
 assert.deepEqual(objections('"A"\nresposta\n\nsegunda').flatMap(g=>g.items),[{q:'A',a:'resposta\n\nsegunda'}]);
});
import { noName } from '../js/roteiros.js';
test('nome da empresa nunca vai na mensagem, nem em texto editado',()=>{
 for(const p of ['nfc','agenda'])for(const [k,t] of Object.entries(TEXTS[p]))assert.doesNotMatch(fill(t,{name:'NOMEANTIGO',segment:'Restaurantes'},S),/NOMEANTIGO|\{empresa\}/,k);
 const c={'Olá, {empresa}! Tudo bem?':'Olá! Tudo bem?','Se fizer sentido para {empresa}, envio.':'Se fizer sentido para vocês, envio.','o cliente de {empresa} precisa':'o cliente de vocês precisa','hoje, em {empresa}, quem quer':'hoje, no negócio de vocês, quem quer','{empresa} pode usar':'O negócio de vocês pode usar','Conheci {empresa} ontem':'Conheci o negócio de vocês ontem','Olá, {periodo}, {empresa}!':'Olá, {periodo}!'};
 for(const [a,b] of Object.entries(c))assert.equal(noName(a),b);
});
test('contato errado sai da fila e não volta',()=>{
 const x={...L({phone:'47999990000',queueDate:T}),...R.outcome(L(),'contatoerrado',T)};assert.ok(R.handled(x,T));assert.equal(R.dueReturns([x],'2099-01-01').length,0);
 assert.ok(!R.pickNext({leads:[{...x,queueDate:null}],base:[],settings:S,today:T,n:5}).length);assert.equal(R.dayStats([x],S,T).contacted,0);
});
