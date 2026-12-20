// Testes automáticos da Etapa 1 (rode com: node tests/run.mjs)
import {BLOCKS} from '../js/content.js';
import {SKILLS,WORLDS,skillById,worldSkills} from '../js/skills.js';
import {makeRng} from '../js/rng.js';
import * as E from '../js/engine.js';
import {TPL,checkTpl,derivable} from '../js/gen_proofs.js';
import {sanityRules} from '../js/rules.js';
let falhas=0,ok=0;
const t=(nome,fn)=>{try{fn();ok++;console.log('  ✔',nome)}catch(e){falhas++;console.log('  ✘',nome,'\n     ',e.message)}};
const eqv=(a,b,m)=>{if(a!==b)throw new Error(`${m||''} esperado ${b}, veio ${a}`)};
// ---------- avaliador INDEPENDENTE (não usa logic.js) ----------
function ind(s,env){
  s=s.trim();
  const enclosed=x=>{if(x[0]!=='(')return false;let d=0;for(let i=0;i<x.length;i++){if(x[i]==='(')d++;if(x[i]===')'){d--;if(d===0&&i<x.length-1)return false}}return true};
  while(enclosed(s))s=s.slice(1,-1).trim();
  for(const op of ['↔','→','∨','∧']){let d=0;for(let i=0;i<s.length;i++){const c=s[i];if(c==='(')d++;else if(c===')')d--;else if(d===0&&c===op){const a=ind(s.slice(0,i),env),b=ind(s.slice(i+1),env);return op==='↔'?a===b:op==='→'?(!a||b):op==='∨'?(a||b):(a&&b)}}}
  if(s[0]==='¬')return !ind(s.slice(1),env);
  if(!(s in env))throw new Error('variável sem valor: '+s);return env[s];
}
const vset=f=>[...new Set(f.match(/[a-z]/g)||[])].sort();
const allEnvs=vs=>{const o=[];for(let i=0;i<(1<<vs.length);i++){const e={};vs.forEach((v,k)=>e[v]=((i>>(vs.length-1-k))&1)===0);o.push(e)}return o};
const entailsI=(prem,c)=>{const vs=[...new Set([...prem,c].flatMap(vset))];return allEnvs(vs).every(e=>!prem.every(p=>ind(p,e))||ind(c,e))};
const FM='[pqrstuabcdefgh¬∧∨→↔() ]+';
const word2b=w=>w==='V'||w==='verdadeira';
// ---------- 1. estrutura ----------
console.log('\n1. Estrutura do conteúdo');
t('34 habilidades, 4 mundos, ids 1..34',()=>{eqv(SKILLS.length,34);eqv(WORLDS.length,4);SKILLS.forEach((s,i)=>eqv(s.id,i+1))});
t('cada habilidade tem ≥4 blocos e cada bloco ≥3 variantes',()=>{for(const s of SKILLS){const b=BLOCKS[s.id];if(!b||b.length<4)throw new Error('blocos<4 em '+s.id);b.forEach((v,i)=>{if(v.length<3)throw new Error(`bloco ${i} da habilidade ${s.id} tem ${v.length} variantes`)})}});
t('pré-requisitos só apontam para habilidades do mesmo mundo e anteriores',()=>{for(const s of SKILLS)for(const p of s.prereq){const q=skillById(p);if(q.mundo!==s.mundo||p>=s.id)throw new Error('pré-req ruim em '+s.id)}});
t('regras de inferência são válidas e falácias são inválidas',()=>sanityRules());
t('provas modelo: todos os passos decorrem e usam a regra indicada',()=>{for(const k in TPL)checkTpl(TPL[k])});
t('em cada passo das provas de 3 passos só uma regra serve',()=>{for(const k of ['J','K','L','M']){const lines=[...TPL[k].prem];for(const s of TPL[k].steps){const d=derivable(lines,s.f);if(d.length!==1||d[0]!==s.k)throw new Error(`modelo ${k}: ${d}`);lines.push(s.f)}}});
// ---------- 2. todas as variantes ----------
console.log('\n2. Todas as variantes (120 sorteios cada)');
const SEEDS=120;let total=0;const stats={};
t('estrutura de cada questão sorteada',()=>{
  for(const s of SKILLS)BLOCKS[s.id].forEach((blk,bi)=>blk.forEach((v,vi)=>{for(let k=0;k<SEEDS;k++){
    let q;try{q=v(makeRng(`t${s.id}-${bi}-${vi}-${k}`))}catch(e){throw new Error(`hab ${s.id} bloco ${bi} var ${vi} seed ${k}: ${e.message}`)}
    total++;const id=`hab ${s.id} b${bi} v${vi}`;
    if(!q.text||/undefined|NaN|\[object/.test(q.text+JSON.stringify(q.options||[])+q.steps?.join('')))throw new Error(id+': texto com lixo: '+q.text);
    if(!Array.isArray(q.steps)||!q.steps.length)throw new Error(id+': sem resolução em passos');
    if(!q.hint)throw new Error(id+': sem dica');
    if(q.kind==='choice'){const o=q.options;if(o.length<2||o.length>4)throw new Error(id+': nº de alternativas '+o.length);if(new Set(o).size!==o.length)throw new Error(id+': alternativas repetidas '+o.join('|')+'\n'+q.text);if(!(q.answer>=0&&q.answer<o.length))throw new Error(id+': gabarito fora');}
    else if(q.kind==='seq'){if(!/^[VF]+$/.test(q.answer))throw new Error(id+': gabarito de seq inválido')}
    else throw new Error(id+': tipo '+q.kind);
    for(const st of q.steps)if(!st||typeof st!=='string')throw new Error(id+': passo vazio');
  }}));
});
console.log('     ('+total+' questões geradas e conferidas)');
// ---------- 3. conferência independente ----------
console.log('\n3. Conferência independente da matemática (outro avaliador, escrito à parte)');
const verif={eval:0,seq:0,arit:0,concl:0,falta:0,ponte:0,neg:0};
function arith(expr){
  let m;
  if(m=expr.match(/^(\d+) \+ (\d+) = (\d+)$/))return +m[1]+ +m[2]===+m[3];
  if(m=expr.match(/^(\d+) × (\d+) = (\d+)$/))return +m[1]*+m[2]===+m[3];
  if(m=expr.match(/^(\d+) > (\d+)$/))return +m[1]>+m[2];
  if(m=expr.match(/^(\d+) é par$/))return +m[1]%2===0;
  if(m=expr.match(/^(\d+) é ímpar$/))return +m[1]%2===1;
  if(m=expr.match(/^(\d+) é múltiplo de (\d+)$/))return +m[1]%+m[2]===0;
  return null;
}
t('valores de fórmulas, colunas de tabela, argumentos e aritmética batem com o avaliador independente',()=>{
  for(const s of SKILLS)BLOCKS[s.id].forEach((blk,bi)=>blk.forEach((v,vi)=>{for(let k=0;k<SEEDS;k++){
    const q=v(makeRng(`t${s.id}-${bi}-${vi}-${k}`));const id=`hab ${s.id} b${bi} v${vi} seed ${k}`;const txt=q.text;let m;
    // (a) valor de fórmula com valores dados
    const pats=[new RegExp(`qual é o valor de (${FM})\\?$`),new RegExp(`^Calcule (${FM}) quando`),new RegExp(`^Avalie (${FM}) quando`),new RegExp(`o valor de (${FM}) é\\.\\.\\.$`),new RegExp(`^Calcule (${FM}) sabendo`),new RegExp(`^Qual é o valor de (${FM})\\?`)];
    if(q.kind==='choice'&&q.options[0]==='Verdadeira'&&!/Sejam p:/.test(txt)){
      let f=null;for(const p of pats){const mm=txt.split('\n')[0].match(p)||txt.match(p);if(mm){f=mm[1].trim();break}}
      const first=txt.split('\n')[0];
      const envPairs=[...first.matchAll(/\b([pqrs])\s*(?:=|é)\s*(V|F|verdadeira|falsa)\b/g)];
      if(f&&envPairs.length&&!/Sabemos|Hoje/.test(txt)){const env={};envPairs.forEach(x=>env[x[1]]=word2b(x[2]));
        if(vset(f).every(x=>x in env)){verif.eval++;const exp=ind(f,env);if((q.answer===0)!==exp)throw new Error(`${id}: ${f} com ${JSON.stringify(env)} dá ${exp}\n${txt}`)}}
    }
    // (b) colunas de tabela
    if(q.kind==='seq'&&(m=txt.match(new RegExp(`(?:coluna(?: final)? de|tabela de) (${FM}?)(?:,| nas| e escreva| pelo| \\?|\\?|\\.)`)))){
      const f=m[1].trim();if(/[∧∨→↔¬]/.test(f)&&!/(?:coluna|Se a coluna)[^\n]* é [VF]{2,}/.test(txt)){const vs=vset(f);const col=allEnvs(vs).map(e=>ind(f,e)?'V':'F').join('');verif.seq++;if(col!==q.answer)throw new Error(`${id}: coluna de ${f} deveria ser ${col}, gabarito ${q.answer}\n${txt}`)}}
    // (c) aritmética "Leia a frase"
    if((m=txt.match(/^Leia a frase:\n"(.+)"$/))&&q.options&&q.options[0]==='Verdadeira'){const a=arith(m[1]);if(a!==null){verif.arit++;if((q.answer===0)!==a)throw new Error(`${id}: "${m[1]}" é ${a}`)}}
    // (d) conclusão segue das premissas
    if(/Qual conclusão \(∴\) segue/.test(txt)){const prem=[...txt.matchAll(/^\d+\. (.+)$/gm)].map(x=>x[1]);verif.concl++;
      q.options.forEach((o,i)=>{const e=entailsI(prem,o);if(e!==(i===q.answer))throw new Error(`${id}: opção "${o}" ${e?'decorre':'NÃO decorre'} das premissas ${prem.join(' ; ')}`)})}
    // (e) premissa que falta
    if(/Falta uma premissa neste argumento/.test(txt)){const lines=txt.split('\n');const concl=lines.find(l=>l.startsWith('∴ ')).slice(2);const shown=lines.filter(l=>/^\d+\. /.test(l)).map(l=>l.replace(/^\d+\. /,''));verif.falta++;
      q.options.forEach((o,i)=>{const e=entailsI([...shown,o],concl);if(e!==(i===q.answer))throw new Error(`${id}: premissa "${o}" ${e?'completa':'NÃO completa'} a ponte\n${txt}`)})}
    // (f) ponte firme ou cai (simbólica)
    if(/^A ponte é firme ou cai\?\n/.test(txt)){const lines=txt.split('\n');const concl=lines.find(l=>l.startsWith('∴ '))?.slice(2);if(concl){const prem=lines.filter(l=>/^\d+\. /.test(l)).map(l=>l.replace(/^\d+\. /,''));verif.ponte++;const e=entailsI(prem,concl);if(e!==(q.answer===0))throw new Error(`${id}: ponte ${prem.join(';')} ∴ ${concl} é ${e}`)}}
    // (g) negação aritmética: o gabarito deve ter o valor oposto ao da frase
    if((m=txt.match(/^Qual é a negação de "(.+)"\?$/))&&arith(m[1])!==null&&q.kind==='choice'){const a=arith(m[1]);const o=q.options[q.answer];const neg=o.match(/^(\d+) ([+×]) (\d+) ≠ (\d+)$/);verif.neg++;
      if(neg){const orig=neg[2]==='+'?(+neg[1]+ +neg[3]===+neg[4]):(+neg[1]*+neg[3]===+neg[4]);if(orig!==a)throw new Error(`${id}: a negação da frase não bate com a frase original`)}}
  }}));
  console.log('     verificadas de forma independente:',JSON.stringify(verif));
  for(const k in verif)if(!verif[k])throw new Error('família sem nenhuma verificação: '+k);
});
// ---------- 4. aleatoriedade ----------
console.log('\n4. Aleatoriedade contra cola');
t('mesma semente = mesma missão; sementes/alunos diferentes = missões diferentes',()=>{
  const A=E.newState({id:'ana',name:'Ana',turma:'1A'}),B=E.newState({id:'bia',name:'Bia',turma:'1A'});
  const sig=m=>m.questions.map(x=>x.q.text+'|'+x.q.options?.join('/')).join('##');
  const m1=E.buildMission(A,6,'s1'),m2=E.buildMission(A,6,'s1');eqv(sig(m1),sig(m2),'reprodutível');
  let iguais=0;const N=60;
  for(const id of [1,2,4,6,8,10,14,19,22,27,31,34]){for(let k=0;k<5;k++){const a=E.buildMission(A,id,'x'+k),b=E.buildMission(B,id,'x'+k);if(sig(a)===sig(b))iguais++}}
  if(iguais>0)throw new Error(iguais+' missões idênticas entre dois alunos com a mesma semente de relógio');
  let ig2=0;for(let k=0;k<N;k++){const a=E.buildMission(A,22),b=E.buildMission(B,22);if(sig(a)===sig(b))ig2++}
  if(ig2>0)throw new Error(ig2+' missões idênticas entre dois alunos sorteando sozinhos');
});
t('missão tem 1 questão por bloco + 1 de revisão, sem repetir variante',()=>{
  const st=E.newState();st.mastery[1]=70;st.mastery[2]=20;const m=E.buildMission(st,3,'a');eqv(m.questions.length,5);eqv(m.questions.filter(q=>q.review).length,1);
  const ids=m.questions.slice(0,4).map(q=>q.block).sort().join();eqv(ids,'0,1,2,3');eqv(m.questions[4].review,true);
  if(m.questions.find(q=>q.review).skill===3)throw new Error('revisão deveria vir de outra habilidade quando há outras praticadas');
});
t('evita as últimas variantes vistas',()=>{
  const st=E.newState();const seen=[];
  for(let i=0;i<12;i++){const m=E.buildMission(st,22,'r'+i);m.answers=m.questions.map(()=>({correct:true,helped:false}));const it=m.questions.find(q=>q.block===0&&!q.review);seen.push(it.variant);E.finishMission(st,m)}
  for(let i=1;i<seen.length;i++)if(seen[i]===seen[i-1])throw new Error('variante repetida em seguida: '+seen.join(','));
});
// ---------- 5. motor ----------
console.log('\n5. Motor adaptativo, desbloqueios, moeda');
t('+10 acerto, +5 com ajuda, −8 erro; domínio fica entre 0 e 100',()=>{
  const st=E.newState();E.applyAnswer(st,1,{correct:true});eqv(st.mastery[1],10);E.applyAnswer(st,1,{correct:true,helped:true});eqv(st.mastery[1],15);E.applyAnswer(st,1,{correct:false});eqv(st.mastery[1],7);E.applyAnswer(st,1,{correct:false});E.applyAnswer(st,1,{correct:false});eqv(st.mastery[1],0);
  st.mastery[2]=98;E.applyAnswer(st,2,{correct:true});eqv(st.mastery[2],100)});
t('moeda e XP: +10 acerto, +5 ajuda, +20 missão perfeita',()=>{
  const st=E.newState();E.applyAnswer(st,1,{correct:true});E.applyAnswer(st,1,{correct:true,helped:true});E.applyAnswer(st,1,{correct:false});eqv(st.coins,15);eqv(st.xp,15);
  const m=E.buildMission(st,1,'p');m.answers=m.questions.map(()=>({correct:true,helped:false}));const r=E.finishMission(st,m);eqv(r.perfect,true);eqv(st.coins,15+20);eqv(st.xp,15+20)});
t('modos: guiado <50, normal, dominada ≥80',()=>{eqv(E.level(49),'guiado');eqv(E.level(50),'normal');eqv(E.level(79),'normal');eqv(E.level(80),'dominada')});
t('lugar abre com 60% nos pré-requisitos; fechado mostra o que falta',()=>{
  const st=E.newState();eqv(E.unlocked(st,1),true);eqv(E.unlocked(st,2),false);eqv(E.missing(st,2)[0].id,1);
  st.mastery[1]=59;eqv(E.unlocked(st,2),false);st.mastery[1]=60;eqv(E.unlocked(st,2),true);
  st.mastery[5]=60;eqv(E.unlocked(st,6),true);
});
t('habilidade com dois pré-requisitos exige os dois',()=>{const st=E.newState();[1,2,3,4,5].forEach(i=>st.mastery[i]=100);st.mastery[6]=100;eqv(E.unlocked(st,8),false);st.mastery[7]=60;eqv(E.unlocked(st,8),true)});
t('trava de 60% dos portais entre mundos',()=>{
  const st=E.newState();eqv(E.portalOpen(st,2),false);const ss=worldSkills(1);
  ss.forEach(s=>st.mastery[s.id]=59);eqv(E.portalOpen(st,2),false);eqv(E.unlocked(st,12),false);
  ss.forEach(s=>st.mastery[s.id]=60);eqv(E.portalOpen(st,2),true);eqv(E.unlocked(st,12),true);
  // média, não mínimo: uma habilidade em 0 compensada pelas outras
  ss.forEach(s=>st.mastery[s.id]=66);st.mastery[1]=0;eqv(E.portalOpen(st,2),E.worldAvg(st,1)>=60);
  for(const w of [2,3,4]){const st2=E.newState();worldSkills(w-1).forEach(s=>st2.mastery[s.id]=59);eqv(E.portalOpen(st2,w),false);worldSkills(w-1).forEach(s=>st2.mastery[s.id]=60);eqv(E.portalOpen(st2,w),true)}
});
t('comprar nunca reduz o XP; gastar só mexe na moeda; sem saldo não compra',()=>{
  const st=E.newState();for(let i=0;i<30;i++)E.applyAnswer(st,1,{correct:true});const xp=st.xp,c=st.coins;eqv(E.spend(st,50),true);eqv(st.xp,xp);eqv(st.coins,c-50);eqv(E.spend(st,10**6),false);eqv(st.xp,xp);
  E.addXP(st,-999);eqv(st.xp,xp,'XP não pode diminuir');});
t('sugere estudar a aula: 2 erros seguidos, 3 numa missão, ou <60% de acertos',()=>{
  const A=(...c)=>({answers:c.map(x=>({correct:x}))});
  eqv(!!E.shouldStudy(A(true,true,true,true,true)),false);eqv(!!E.shouldStudy(A(true,false,true,false,true)),false);
  eqv(!!E.shouldStudy(A(true,false,false,true,true)),true);eqv(!!E.shouldStudy(A(false,true,false,true,false)),true);eqv(!!E.shouldStudy(A(false,true,true,false)),true);
  eqv(!!E.shouldStudy(A(true,false,false,false,false)),true)});
t('correção flexível: V/F em várias formas, vírgula ou ponto',()=>{
  const q={kind:'seq',answer:'VFFV'};for(const r of ['VFFV','v f f v','V, F, F, V','vfFv','verdadeiro falso falso verdadeiro','V-F-F-V'])eqv(E.checkAnswer(q,r),true,r);eqv(E.checkAnswer(q,'VFFF'),false);eqv(E.checkAnswer({kind:'choice',answer:2},2),true);eqv(E.checkAnswer({kind:'choice',answer:2},'2'),true);eqv(E.checkAnswer({kind:'choice',answer:2},1),false)});
t('missão do dia: a habilidade liberada com menor domínio abaixo de 80',()=>{
  const st=E.newState();eqv(E.dailyMission(st).id,1);st.mastery[1]=70;eqv(E.dailyMission(st).id,1);st.mastery[1]=85;eqv(E.dailyMission(st).id,2);st.mastery[2]=65;st.mastery[1]=75;eqv(E.dailyMission(st).id,2)});
t('é possível percorrer o jogo todo: com 100% em tudo, tudo está liberado e nada sobra',()=>{const st=E.newState();SKILLS.forEach(s=>st.mastery[s.id]=100);for(const s of SKILLS)eqv(E.unlocked(st,s.id),true);eqv(E.dailyMission(st),null)});
console.log(`\n${ok} testes passaram, ${falhas} falharam.`);process.exit(falhas?1:0);
