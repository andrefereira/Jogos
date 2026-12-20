// Habilidades 32, 33 e 34: provas em passos, de trás para a frente, e o grande desafio.
import {V,Not,And,Or,Imp,ev,show,subst,entails,eq,vars,parse} from './logic.js';
import {RULES,RULE_KEYS,rulesMatching} from './rules.js';
import {choice,cap,renderNL,sn} from './qh.js';
import {shuffle,sample} from './rng.js';
import {CAD3,CAD4,PARES} from './bank.js';
const nm=k=>RULES[k].nome;
// Cada modelo: premissas e passos [fórmula, regra, linhas citadas (na ordem das premissas da regra)]
const mk=(prem,steps)=>({prem:prem.map(parse),steps:steps.map(([f,k,l])=>({f:parse(f),k,l}))});
export const TPL={
  A:mk(['p→q','q→r','p'],[['q','MP',[1,3]],['r','MP',[2,4]]]),
  B:mk(['p∧q','p→r'],[['p','SIMP',[1]],['r','MP',[2,3]]]),
  C:mk(['p∨q','¬p','q→r'],[['q','DS',[1,2]],['r','MP',[3,4]]]),
  D:mk(['p→q','¬q','p∨r'],[['¬p','MT',[1,2]],['r','DS',[3,4]]]),
  E:mk(['p∧q','r'],[['p','SIMP',[1]],['p∧r','CONJ',[3,2]]]),
  F:mk(['p','p→q'],[['q','MP',[2,1]],['q∨r','ADD',[3]]]),
  G:mk(['p→q','q→r','¬r'],[['¬q','MT',[2,3]],['¬p','MT',[1,4]]]),
  H:mk(['p→q','q→r','p'],[['p→r','HS',[1,2]],['r','MP',[4,3]]]),
  // 3 passos (desafio)
  J:mk(['q∨p','¬q','p→r'],[['p','DS',[1,2]],['r','MP',[3,4]],['r∧p','CONJ',[5,4]]]),
  K:mk(['q∧p','q→r','r→s'],[['q','SIMP',[1]],['r','MP',[2,4]],['s','MP',[3,5]]]),
  L:mk(['p→q','¬q','r→p','r∨s'],[['¬p','MT',[1,2]],['¬r','MT',[3,5]],['s','DS',[4,6]]]),
  M:mk(['p','p→q','q→r'],[['q','MP',[2,1]],['r','MP',[3,4]],['r∨s','ADD',[5]]]),
};
export const TWO=['A','B','C','D','E','F','G','H'],THREE=['J','K','L','M'];
function ruleOK(k,cited,f){ // a regra k justifica f a partir das fórmulas citadas?
  return rulesMatching(cited,f).includes(k);
}
export function checkTpl(t){ // confere que cada passo realmente decorre (usado nos testes)
  const lines=[...t.prem];
  for(const st of t.steps){const cited=st.l.map(i=>lines[i-1]);if(!cited.every(Boolean))throw new Error('linha inexistente');if(!entails(cited,st.f))throw new Error('passo inválido '+show(st.f));
    if(!rulesMatching(cited,st.f).includes(st.k))throw new Error('regra não casa '+st.k+' '+show(st.f));lines.push(st.f)}
  return lines;
}
// regras que PODEM produzir a linha f a partir das anteriores (qualquer escolha de linhas)
export function derivable(prevLines,f){const out=[];
  for(const k of RULE_KEYS){const n=RULES[k].prem.length;const idx=[];const go=(arr)=>{if(arr.length===n){if(ruleOK(k,arr.map(i=>prevLines[i]),f))out.push(k);return}for(let i=0;i<prevLines.length;i++)go([...arr,i])};go([])}
  return [...new Set(out)];
}
const stampTxt=(k,l)=>`${nm(k)}, linha${l.length>1?'s':''} ${l.length>1?l.slice(0,-1).join(', ')+' e '+l[l.length-1]:l[0]}`;
const POOL=['p','q','r','s','t','u'];
const remap=(r,t)=>{const vs=[...new Set(t.prem.concat(t.steps.map(s=>s.f)).flatMap(vars))].sort();const to=shuffle(r,POOL);const m={};vs.forEach((v,i)=>m[v]=V(to[i]));
  return {prem:t.prem.map(f=>subst(f,m)),steps:t.steps.map(s=>({f:subst(s.f,m),k:s.k,l:s.l}))}};
function natural(r,t){ // devolve função de renderização para linguagem natural
  const vs=[...new Set(t.prem.concat(t.steps.map(s=>s.f)).flatMap(vars))].sort();
  const bank=vs.length>=4?r.pick(CAD4):vs.length===3?r.pick(CAD3):r.pick(CAD3).slice(0,2);const A={};vs.forEach((v,i)=>A[v]=bank[i]);
  return f=>{const s=renderNL(f,A);return cap(s)+'.'}}
const listing=(lines,from=0,fmt=show)=>lines.map((f,i)=>`${i+1+from}. ${fmt(f)}`).join('\n');
function proofText(t,upTo,fmt=show,hideLast=null){
  const premTxt=listing(t.prem,0,fmt);const done=t.steps.slice(0,upTo).map((s,i)=>`${t.prem.length+i+1}. ${fmt(s.f)}    [${stampTxt(s.k,s.l)}]`);
  return `Premissas:\n${premTxt}`+(done.length?`\nJá provado:\n${done.join('\n')}`:'');
}
function wrongFormulas(t,upTo,r,correct){
  const lines=[...t.prem,...t.steps.slice(0,upTo).map(s=>s.f)];const vs=[...new Set(lines.flatMap(vars).concat(vars(correct)))];const X=vs.map(V);const c=[];
  for(const a of X){c.push(a,Not(a));for(const b of X){if(a===b)continue;c.push(Imp(a,b),And(a,b),Or(a,b),And(Not(a),b),Imp(Not(a),b))}}
  return c.filter((f,i)=>!eq(f,correct)&&!entails(lines,f)&&c.findIndex(g=>eq(f,g))===i);
}
function badStamps(r,k,lines,l){ // carimbos errados, de fato (não justificam o passo)
  return null;
}
const stampOptions=(r,t,stepIdx)=>{
  const st=t.steps[stepIdx];const nPrev=t.prem.length+stepIdx;const prev=[...t.prem,...t.steps.slice(0,stepIdx).map(s=>s.f)];
  const good=stampTxt(st.k,st.l);const out=new Set();const wrongs=[];
  for(let tries=0;tries<200&&wrongs.length<8;tries++){const k=r.pick(RULE_KEYS);const n=RULES[k].prem.length;if(n>nPrev)continue;const ls=[];while(ls.length<n){const x=r.int(1,nPrev);if(!ls.includes(x)||n===1)ls.push(x);if(n===1)break}
    const ls2=n===1?[ls[0]]:ls;if(ruleOK(k,ls2.map(i=>prev[i-1]),st.f))continue;const tx=stampTxt(k,ls2);if(tx!==good&&!out.has(tx)){out.add(tx);wrongs.push(tx)}}
  return {good,wrongs};
};
const stampText=q=>q;
export const B={};
const vari=(i)=>i; // índice só para legibilidade
function stepQ(stepIdx,mode){ // mode: 'form' | 'stamp' | 'rule'
  return (r,pool)=>{const t0=r.pick(pool);const t=remap(r,TPL[t0]);const nl=r.bool()&&mode!=='x'?natural(r,t):null;
    const fmt=nl||show;const idx=Math.min(stepIdx,t.steps.length-1);const st=t.steps[idx];const num=t.prem.length+idx+1;
    const head=proofText(t,idx,fmt);
    if(mode==='form'){const ws=wrongFormulas(t,idx,r,st.f);if(ws.length<3)return null;return choice(r,`${head}\nQual é a linha ${num} da prova (obtida pelo carimbo ${stampTxt(st.k,st.l)})?`,fmt(st.f),sample(r,ws,3).map(fmt),{steps:[`Aplique ${nm(st.k)} às linhas ${st.l.join(' e ')}.`,`Resultado: ${show(st.f)}.`],hint:`Use ${nm(st.k)} com as linhas indicadas.`})}
    if(mode==='stamp'){const {good,wrongs}=stampOptions(r,t,idx);if(wrongs.length<3)return null;return choice(r,`${head}\nQual é o carimbo (ferramenta e linhas) que justifica a linha ${num}: ${fmt(st.f)}?`,good,wrongs,{steps:[`A linha ${num} sai de ${st.l.map(i=>show([...t.prem,...t.steps.map(s=>s.f)][i-1])).join('  e  ')}.`,`Isso é ${nm(st.k)}.`],hint:'Que formato têm as linhas usadas?'})}
    const prev=[...t.prem,...t.steps.slice(0,idx).map(s=>s.f)];const der=derivable(prev,st.f);if(der.length!==1)return null;
    const wr=RULE_KEYS.filter(k=>!der.includes(k)).map(nm);return choice(r,`${head}\nQual ferramenta justifica a linha ${num}: ${fmt(st.f)}?`,nm(der[0]),wr,{steps:[`A linha ${num} sai de ${st.l.map(i=>show([...t.prem,...t.steps.map(s=>s.f)][i-1])).join('  e  ')}.`],hint:'Compare o formato com as oito ferramentas.'})}}
const retry=(fn,pool)=>r=>{for(let i=0;i<60;i++){const q=fn(r,pool);if(q)return q}throw new Error('sem sorte na prova')};
B[32]=[
 [0,1,2].map(i=>retry(stepQ(0,'form'),TWO)),
 [0,1,2].map(i=>retry(stepQ(1,'form'),TWO)),
 [0,1,2].map(i=>retry(stepQ(i%2,'stamp'),TWO)),
 [0,1,2].map(i=>retry(stepQ(i%2,'rule'),TWO)),
];
// ---------- 33: de trás para a frente ----------
const ARROW=' ← ';
function backQ(kind){return (r)=>{
  const pool=kind==='order'?THREE:[...TWO,...THREE];const t0=r.pick(pool);const t=remap(r,TPL[t0]);const nl=kind==='nl'||(kind!=='order'&&r.bool())?natural(r,t):null;const fmt=nl||show;
  const goal=t.steps[t.steps.length-1];const base=`Meta: provar ${fmt(goal.f)}\n${'Premissas:\n'+listing(t.prem,0,fmt)}`;
  if(kind==='need'){ // qual linha intermediária é necessária?
    const lastIdx=t.steps.length-1;const derivedCited=goal.l.filter(i=>i>t.prem.length);if(!derivedCited.length)return null;
    const need=[...t.prem,...t.steps.map(s=>s.f)][derivedCited[0]-1];const others=goal.l.filter(i=>i!==derivedCited[0]).map(i=>[...t.prem,...t.steps.map(s=>s.f)][i-1]);
    const lines=[...t.prem,...t.steps.slice(0,lastIdx).map(s=>s.f)];const vs=[...new Set(lines.flatMap(vars))].map(V);const c=[];for(const a of vs){c.push(a,Not(a));for(const b of vs){if(a===b)continue;c.push(Imp(a,b),Or(a,b),And(a,b))}}
    const ws=c.filter((f,i)=>!eq(f,need)&&c.findIndex(g=>eq(f,g))===i&&!entails([...others,f],goal.f)&&!t.prem.some(p=>eq(p,f)));if(ws.length<3)return null;
    return choice(r,`${base}\nTrabalhando de trás para a frente: ${fmt(goal.f)} sai de ${nm(goal.k)} usando ${others.length?others.map(fmt).join(' e ')+' e uma linha que ainda precisamos provar':'uma linha que ainda precisamos provar'}. Que linha é essa?`,fmt(need),sample(r,ws,3).map(fmt),{steps:[`Para concluir ${show(goal.f)} com ${nm(goal.k)}, falta ${show(need)}.`],hint:'Pergunte: o que, junto com as outras linhas, dá a meta?'})}
  if(kind==='order'){const d=t.steps.map(s=>s.f);const rev=[...d].reverse();const key=a=>a.map(fmt).join(ARROW);const perms=[];const idx=[...Array(d.length).keys()];const gen=(a,rest)=>{if(!rest.length){perms.push(a);return}rest.forEach((x,i)=>gen([...a,x],rest.filter((_,j)=>j!==i)))};gen([],idx);
    const correct=key(rev);const ws=perms.map(p=>key(p.map(i=>d[i]))).filter(x=>x!==correct);return choice(r,`${base}\nEm que ordem precisamos obter as linhas, trabalhando de trás para a frente (da meta até o que sai das premissas)?`,correct,ws,{steps:[`A meta ${show(goal.f)} depende da linha anterior, que depende da anterior...`,`Ordem: ${correct}.`],hint:'Comece da meta e volte.'})}
  if(kind==='count'){const n=t.steps.length;return choice(r,`${base}\nQuantos passos (linhas novas) tem a prova até chegar à meta?`,String(n),[n+1,n+2,Math.max(1,n-1),n+3].map(String),{steps:t.steps.map((s,i)=>`Passo ${i+1}: ${show(s.f)} (${nm(s.k)}).`),hint:'Conte as linhas que não são premissas.'})}
  // 'last': regra do último passo
  const prev=[...t.prem,...t.steps.slice(0,t.steps.length-1).map(s=>s.f)];const der=derivable(prev,goal.f);if(der.length!==1)return null;return choice(r,`${base}\nQual ferramenta dá o ÚLTIMO passo, chegando na meta?`,nm(der[0]),RULE_KEYS.filter(k=>!der.includes(k)).map(nm),{steps:[`A meta ${show(goal.f)} tem o formato de ${nm(der[0])}.`],hint:'Olhe o formato da meta.'})}};
const rb=fn=>r=>{for(let i=0;i<80;i++){const q=fn(r);if(q)return q}throw new Error('sem sorte (33)')};
B[33]=[
 [0,1,2].map(()=>rb(backQ('need'))),
 [0,1,2].map(()=>rb(backQ('order'))),
 [0,1,2].map(()=>rb(backQ('count'))),
 [0,1,2].map(()=>rb(backQ('last'))),
];
// ---------- 34: o grande desafio ----------
const BIB=[
 {tipo:'MT',loose:true,at:[{t:'Cristo ressuscitou',n:'Cristo não ressuscitou'},{t:'a nossa fé é vã',n:'a nossa fé não é vã'}],prem:['¬p→q','¬q'],concl:'p',txt:['Se Cristo não ressuscitou, a nossa fé é vã.','A nossa fé não é vã.'],cl:'Cristo ressuscitou.',ref:'1 Coríntios 15'},
 {tipo:'DS',at:[{t:'Jesus está no túmulo',n:'Jesus não está no túmulo'},{t:'Jesus ressuscitou',n:'Jesus não ressuscitou'}],prem:['p∨q','¬p'],concl:'q',txt:['Ou Jesus está no túmulo, ou Jesus ressuscitou.','Jesus não está no túmulo.'],cl:'Jesus ressuscitou.'},
 {tipo:'HS',at:[{t:'há tribulação',n:'não há tribulação'},{t:'há perseverança',n:'não há perseverança'},{t:'há experiência',n:'não há experiência'}],prem:['p→q','q→r'],concl:'p→r',txt:['Se há tribulação, há perseverança.','Se há perseverança, há experiência.'],cl:'Se há tribulação, há experiência.',ref:'Romanos 5'},
 {tipo:'DC',loose:true,at:[{t:'vivemos',n:'não vivemos'},{t:'morremos',n:'não morremos'},{t:'é para o Senhor',n:'não é para o Senhor'}],prem:['p→r','q→r','p∨q'],concl:'r',txt:['Se vivemos, é para o Senhor.','Se morremos, é para o Senhor.','Vivemos ou morremos.'],cl:'É para o Senhor, vivamos ou morramos.',ref:'Romanos 14:8'},
 {tipo:'MT',at:[{t:'Ana estuda',n:'Ana não estuda'},{t:'Ana passa',n:'Ana não passa'}],prem:['p→q','¬q'],concl:'¬p',txt:['Se Ana estuda, ela passa.','Ana não passou.'],cl:'Ana não estudou.'},
 {tipo:'AC',at:[{t:'chove',n:'não chove'},{t:'o chão molha',n:'o chão não molha'}],prem:['p→q','q'],concl:'p',txt:['Se chove, o chão molha.','O chão molhou.'],cl:'Choveu.'},
 {tipo:'MP',at:[{t:'Davi toca a harpa',n:'Davi não toca a harpa'},{t:'Saul se acalma',n:'Saul não se acalma'}],prem:['p→q','p'],concl:'q',txt:['Se Davi toca a harpa, Saul se acalma.','Davi toca a harpa.'],cl:'Saul se acalma.'},
];
export {BIB};
const NAMES={MT:'Modus Tollens',DS:'Silogismo Disjuntivo',HS:'Silogismo Hipotético',DC:'Dilema Construtivo',MP:'Modus Ponens',AC:'Falácia: afirmar o consequente (a ponte cai)'};
const bibQ=(pool)=>r=>{const b=r.pick(pool);const opts=b.tipo==='AC'?['Falácia: afirmar o consequente (a ponte cai)','Modus Ponens','Modus Tollens','Silogismo Hipotético']:[NAMES[b.tipo],...['Modus Ponens','Modus Tollens','Silogismo Disjuntivo','Silogismo Hipotético','Adição','Conjunção'].filter(x=>x!==NAMES[b.tipo])];
  return choice(r,`${b.txt.join('\n')}\n∴ ${b.cl}\nQual ferramenta prova essa ponte?${b.ref?' ('+b.ref+')':''}`,NAMES[b.tipo],opts.slice(1),{steps:[`Forma: ${b.prem.join(' ; ')} ∴ ${b.concl}.`,b.tipo==='AC'?'Afirmou o consequente: a ponte cai.':`Isso é ${NAMES[b.tipo]}.`],hint:'Compare a forma com as ferramentas do Mestre Inferêncio.'})};
function seqQ(r){const t0=r.pick(THREE);const t=remap(r,TPL[t0]);const fmt=show;const seqOf=t.steps.map(s=>s.k);const key=a=>a.map(k=>nm(k)).join(' → ');
  const lines=[...t.prem];const sets=[];t.steps.forEach((s,i)=>{sets.push(derivable([...lines],s.f));lines.push(s.f)});if(sets.some(s=>s.length!==1))return null;
  const correct=key(seqOf);const ws=[];for(let tr=0;tr<80&&ws.length<5;tr++){const pos=r.int(0,seqOf.length-1);const alt=r.pick(RULE_KEYS.filter(k=>!sets[pos].includes(k)));const s2=[...seqOf];s2[pos]=alt;const kk=key(s2);if(kk!==correct&&!ws.includes(kk))ws.push(kk)}
  return choice(r,`Premissas:\n${listing(t.prem)}\nPassos obtidos:\n${t.steps.map((s,i)=>`${t.prem.length+i+1}. ${fmt(s.f)}`).join('\n')}\nQuais ferramentas, na ordem, levam a cada passo?`,correct,ws,{steps:t.steps.map((s,i)=>`Passo ${i+1}: ${show(s.f)} — ${nm(s.k)} (${stampTxt(s.k,s.l)}).`),hint:'Veja o formato de cada linha nova.'})}
function wrongStampQ(r){const t0=r.pick(THREE);const t=remap(r,TPL[t0]);const bad=r.int(0,t.steps.length-1);const prevAll=[...t.prem,...t.steps.map(s=>s.f)];
  const {wrongs}=stampOptions(r,t,bad);if(!wrongs.length)return null;const lines=t.steps.map((s,i)=>{const n=t.prem.length+i+1;return `${n}. ${show(s.f)}    [${i===bad?wrongs[0]:stampTxt(s.k,s.l)}]`});
  const ans=String(t.prem.length+bad+1);const opts=t.steps.map((_,i)=>String(t.prem.length+i+1));return {kind:'choice',text:`Premissas:\n${listing(t.prem)}\nProva:\n${lines.join('\n')}\nUm dos carimbos está ERRADO. Em qual linha?`,options:opts,answer:opts.indexOf(ans),steps:['Confira cada linha: o carimbo precisa mesmo produzir a fórmula daquela linha.',`O carimbo da linha ${ans} não justifica o que está escrito.`],hint:'Teste cada carimbo.'}}
B[34]=[
 [bibQ(BIB.filter(b=>['MT','DS'].includes(b.tipo))),bibQ(BIB.filter(b=>['HS','DC'].includes(b.tipo))),bibQ(BIB.filter(b=>['AC','MP','MT'].includes(b.tipo)))],
 [0,1,2].map(()=>rb(seqQ)),
 [0,1,2].map(()=>rb(wrongStampQ)),
 [0,1,2].map((i)=>retry(stepQ(2,'stamp'),THREE)),
];
