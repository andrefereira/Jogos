// Regras de inferência (22, 23, 25–30), caixa de ferramentas (31) e falácias (24).
import {V,Not,And,Or,Imp,Iff,ev,show,subst,entails,counterexamples,eq,vars} from './logic.js';
import {RULES,FALACIAS,WRONG_CONCL,RULE_KEYS,instance,rulesMatching} from './rules.js';
import {choice,sn,cap,renderNL,VF} from './qh.js';
import {shuffle,sample} from './rng.js';
import {CAD3,CAD4,PARES} from './bank.js';
const RV=['p','q','r','s'];
const POOL=['p','q','r','s','t','u'];
const lines=(prem)=>prem.map((f,i)=>`${i+1}. ${show(f)}`).join('\n');
const argTxt=(prem,concl)=>`${lines(prem)}\n∴ ${show(concl)}`;
const plainMap=r=>{const to=shuffle(r,POOL);const m={};RV.forEach((v,i)=>m[v]=V(to[i]));return m};
function richMap(r){const L=shuffle(r,['a','b','c','d','e','f','g','h']);let k=0;const m={};
  for(const v of RV){const t=r.int(0,3);const x=V(L[k++]);
    if(t===0)m[v]=x;else if(t===1)m[v]=Not(x);else{const y=V(L[k++]);m[v]=t===2?And(x,y):Or(x,y)}}return m}
const sub=(f,m)=>subst(f,m);
function atomsFor(r,key){const R=RULES[key];const n=new Set(vars(Imp(R.prem.reduce((a,b)=>And(a,b)),R.concl))).size;
  if(n>=4)return {bank:r.pick(CAD4),n:4};if(n===3)return {bank:r.pick(CAD3),n:3};if(['MP','MT'].includes(key))return {bank:r.pick(CAD3).slice(0,2),n:2};return {bank:r.pick(PARES),n:2}}
const nlSent=(f,A)=>cap(renderNL(f,A))+'.';
function candidates(m){const xs=RV.map(v=>m[v]);const out=[];for(const X of xs){out.push(X,Not(X));for(const Y of xs){if(X===Y)continue;out.push(Imp(X,Y),And(X,Y),Or(X,Y),Or(Not(X),Y))}}return out}
const uniq=(arr)=>arr.filter((x,i)=>arr.findIndex(y=>eq(x,y))===i);
const nm=k=>RULES[k].nome;

export function ruleBlocks(key){
  const R=RULES[key];
  const regraTxt=`${R.nome} (${R.ponte}): ${R.prem.map(show).join(' ; ')} ∴ ${show(R.concl)}`;
  const stepsRule=[`Esta é a regra ${R.nome}, a ${R.ponte}.`,`Forma: ${R.prem.map(show).join('  e  ')}  ∴  ${show(R.concl)}.`];
  const mkConclQ=(r,m,text0)=>{const inst=instance(key,m);
    const wrong=uniq(WRONG_CONCL[key].map(f=>sub(f,m))).filter(f=>!entails(inst.prem,f)&&!eq(f,inst.concl));
    if(wrong.length<3)throw new Error('poucas erradas '+key);
    return choice(r,`${text0}\n${lines(inst.prem)}\nQual conclusão (∴) segue dessas premissas?`,show(inst.concl),wrong.map(show),{steps:[...stepsRule,`Aplicando: ∴ ${show(inst.concl)}.`],hint:`Pense na ${R.ponte}.`})};
  const b1=[
    r=>mkConclQ(r,plainMap(r),'Use a ferramenta certa do Mestre Inferêncio:'),
    r=>mkConclQ(r,richMap(r),'Agora as letras escondem proposições maiores. Mesmo assim, a regra vale:'),
    r=>{ // linguagem natural
      for(let t=0;t<30;t++){const {bank}=atomsFor(r,key);const used=bank.length;const m={};RV.forEach((v,i)=>m[v]=V(RV[i]));const A={};RV.forEach((v,i)=>A[v]=bank[i%bank.length]);
        if(used<RV.filter(v=>JSON.stringify([...R.prem,R.concl]).includes(`"n":"${v}"`)).length)continue;
        try{const inst=instance(key,m);const wrong=uniq(WRONG_CONCL[key]).filter(f=>!entails(inst.prem,f)&&!eq(f,inst.concl));
          const ps=inst.prem.map(f=>nlSent(f,A));const cs=nlSent(inst.concl,A);const ws=wrong.map(f=>{try{return nlSent(f,A)}catch(e){return null}}).filter(Boolean);
          if(ws.length<3)continue;return choice(r,`Leia o argumento:\n${ps.map((x,i)=>`${i+1}. ${x}`).join('\n')}\nO que podemos concluir?`,cs,ws,{steps:[...stepsRule,`Conclusão: ${cs}`],hint:`Pense na ${R.ponte}.`})}catch(e){continue}}
      throw new Error('NL b1 '+key)}];
  const b2=[0,1,2].map(i=>r=>{for(let t=0;t<40;t++){
      const m=i===1?richMap(r):plainMap(r);const inst=instance(key,m);const ms=rulesMatching(inst.prem,inst.concl);if(ms.length!==1||ms[0]!==key)continue;
      let txt;
      if(i===2){const {bank}=atomsFor(r,key);const A={};RV.forEach((v,j)=>A[v]=bank[j%bank.length]);const mm={};RV.forEach(v=>mm[v]=V(v));const i2=instance(key,mm);try{txt=`${i2.prem.map((f,j)=>`${j+1}. ${nlSent(f,A)}`).join('\n')}\n∴ ${nlSent(i2.concl,A)}`}catch(e){continue}
        const need=new Set(vars(Imp(i2.prem.reduce((a,b)=>And(a,b)),i2.concl))).size;if(need>bank.length)continue}
      else txt=argTxt(inst.prem,inst.concl);
      const others=RULE_KEYS.filter(k=>k!==key).map(nm);return choice(r,`Qual regra de inferência foi usada neste argumento?\n${txt}`,nm(key),sample(r,others,3),{steps:[...stepsRule],hint:'Compare a forma das premissas e da conclusão.'})}
    throw new Error('b2 '+key)});
  const b3=[0,1,2].map(i=>r=>{for(let t=0;t<60;t++){
      const m=i===1?richMap(r):plainMap(r);const inst=instance(key,m);const k=r.int(0,inst.prem.length-1);const shown=inst.prem.filter((_,j)=>j!==k);const miss=inst.prem[k];
      const cands=uniq(candidates(m)).filter(f=>!eq(f,miss)&&!entails([...shown,f],inst.concl));if(cands.length<3)continue;
      if(!entails([...shown,miss],inst.concl))continue;
      const head=shown.length?lines(shown):'(nenhuma premissa)';
      return choice(r,`Falta uma premissa neste argumento:\n${head}\n∴ ${show(inst.concl)}\nQual premissa faz a ponte ficar firme?`,show(miss),sample(r,cands,3).map(show),{steps:[...stepsRule,`Falta justamente ${show(miss)}.`],hint:`Veja o que a ${R.ponte} exige.`})}
    throw new Error('b3 '+key)});
  const b4=[0,1,2].map(i=>r=>{for(let t=0;t<60;t++){
      const fal=Object.entries(FALACIAS).find(([k,x])=>x.imita===key);const makeBad=i!==0;const want=r.bool();
      const {bank}=atomsFor(r,key);const A={};RV.forEach((v,j)=>A[v]=bank[j%bank.length]);const mm={};RV.forEach(v=>mm[v]=V(v));
      let prem,concl,why;
      if(want){const inst=instance(key,mm);prem=inst.prem;concl=inst.concl;why=`É a regra ${R.nome}: a ponte é firme.`}
      else{ if(fal&&i!==2){prem=fal[1].prem;concl=fal[1].concl;why=`É a falácia "${fal[1].nome}": parece ${R.nome}, mas a ponte cai.`}
            else{const inst=instance(key,mm);const wr=WRONG_CONCL[key].filter(f=>!entails(inst.prem,f));prem=inst.prem;concl=r.pick(wr);why='A conclusão não sai das premissas: a ponte cai.'} }
      try{const need=new Set(vars(Imp(prem.reduce((a,b)=>And(a,b)),concl)));if([...need].some(v=>!(v in A)))continue;
        const txt=`${prem.map((f,j)=>`${j+1}. ${nlSent(f,A)}`).join('\n')}\nLogo, ${nlSent(concl,A).toLowerCase()}`;
        const ok=entails(prem,concl);return {kind:'choice',text:`A ponte do Engenheiro Aparência é firme?\n${txt}`,options:['Firme (argumento válido)','Cai (argumento inválido)'],answer:ok?0:1,steps:[why],hint:'Procure uma situação com premissas V e conclusão F.'}}catch(e){continue}}
    throw new Error('b4 '+key)});
  return [b1,b2,b3,b4];
}
export const B={};
for(const [id,key] of [[22,'MP'],[23,'MT'],[25,'HS'],[26,'DS'],[27,'SIMP'],[28,'CONJ'],[29,'ADD'],[30,'DC']])B[id]=ruleBlocks(key);
// 31: caixa de ferramentas — cada variante sorteia uma das oito regras
const ALL=RULE_KEYS.map(k=>ruleBlocks(k));
B[31]=[0,1,2,3].map(bi=>[0,1,2].map(vi=>r=>ALL[r.int(0,ALL.length-1)][bi][vi](r)));

// ---------- 24. Falácias ----------
const FALS_OPTS=['Modus Ponens (ponte firme)','Modus Tollens (ponte firme)','Afirmar o consequente (a ponte cai)','Negar o antecedente (a ponte cai)'];
const forms24={MP:{prem:RULES.MP.prem,concl:RULES.MP.concl,lab:FALS_OPTS[0]},MT:{prem:RULES.MT.prem,concl:RULES.MT.concl,lab:FALS_OPTS[1]},AC:{prem:FALACIAS.AC.prem,concl:FALACIAS.AC.concl,lab:FALS_OPTS[2]},NA:{prem:FALACIAS.NA.prem,concl:FALACIAS.NA.concl,lab:FALS_OPTS[3]}};
const why24={MP:'Afirmou o antecedente: Ponte do Afirmar, firme.',MT:'Negou o consequente: Ponte do Negar, firme.',AC:'Afirmou o CONSEQUENTE (q) e concluiu o antecedente: a ponte cai.',NA:'Negou o ANTECEDENTE (p) e concluiu a negação do consequente: a ponte cai.'};
const nl3=(r,k)=>{const bank=r.pick(CAD3);const A={p:bank[0],q:bank[1]};const f=forms24[k];return {A,ps:f.prem.map((x,i)=>`${i+1}. ${nlSent(x,A)}`).join('\n'),c:nlSent(f.concl,A)}};
const scen=(A,e)=>`${e.p?A.p.t:A.p.n}; ${e.q?A.q.t:A.q.n}`;
const combos=[{p:true,q:true},{p:true,q:false},{p:false,q:true},{p:false,q:false}];
B[24]=[
 [ r=>{const k=r.pick(['MP','MT','AC','NA']);const m=plainMap(r);const f=forms24[k];return choice(r,`Que tipo de ponte é esta?\n${argTxt(f.prem.map(x=>sub(x,{p:m.p,q:m.q})),sub(f.concl,{p:m.p,q:m.q}))}`,f.lab,FALS_OPTS.filter(x=>x!==f.lab),{steps:[why24[k]],hint:'Olhe qual parte do "se...então" foi afirmada ou negada.'})},
   r=>{const k=r.pick(['MP','MT','AC','NA']);const {ps,c}=nl3(r,k);return choice(r,`Que tipo de ponte é esta?\n${ps}\nLogo, ${c.toLowerCase()}`,forms24[k].lab,FALS_OPTS.filter(x=>x!==forms24[k].lab),{steps:[why24[k]],hint:'Olhe qual parte do "se...então" foi afirmada ou negada.'})},
   r=>{const k=r.pick(['AC','NA']);const m=richMap(r);const f=forms24[k];const mm={p:m.p,q:m.q};return choice(r,`Que tipo de ponte é esta?\n${argTxt(f.prem.map(x=>sub(x,mm)),sub(f.concl,mm))}`,f.lab,FALS_OPTS.filter(x=>x!==f.lab),{steps:[why24[k]],hint:'Olhe qual parte do "se...então" foi afirmada ou negada.'})} ],
 [ ...[0,1,2].map(i=>r=>{const k=r.pick(i===0?['AC','NA']:['MP','MT','AC','NA']);const {ps,c}=nl3(r,k);const ok=entails(forms24[k].prem,forms24[k].concl);return {kind:'choice',text:`A ponte do Engenheiro Aparência é firme?\n${ps}\nLogo, ${c.toLowerCase()}`,options:['Firme (argumento válido)','Cai (argumento inválido)'],answer:ok?0:1,steps:[why24[k]],hint:'Existe uma situação com premissas V e conclusão F?'}}) ],
 [ ...[0,1,2].map(i=>r=>{const k=i===0?'AC':i===1?'NA':r.pick(['AC','NA']);const bank=r.pick(CAD3);const A={p:bank[0],q:bank[1]};const f=forms24[k];const ce=counterexamples(f.prem,f.concl);if(ce.length!==1)throw new Error('contraexemplo único?');const ok=scen(A,ce[0]);const wr=combos.filter(e=>!(e.p===ce[0].p&&e.q===ce[0].q)).map(e=>scen(A,e));
     return choice(r,`Argumento:\n${f.prem.map((x,j)=>`${j+1}. ${nlSent(x,A)}`).join('\n')}\nLogo, ${nlSent(f.concl,A).toLowerCase()}\nQual situação mostra que a ponte cai (premissas verdadeiras e conclusão falsa)?`,cap(ok)+'.',wr.map(x=>cap(x)+'.'),{steps:['Procure a linha em que todas as premissas são V e a conclusão é F.',`Essa linha é: ${ok}.`],hint:'Teste as quatro situações.'})}) ],
 [ ...[0,1,2].map(i=>r=>{const pair=i===2?r.pick([['MP','NA'],['MT','AC'],['MP','AC'],['MT','NA']]):i===0?['MP','AC']:['MT','NA'];const [good,bad]=r.bool()?pair:[pair[1],pair[0]];
     const b1=r.pick(CAD3),b2=r.pick(CAD3.filter(x=>x!==b1));const tx=(k,bank)=>{const A={p:bank[0],q:bank[1]};const f=forms24[k];return `${f.prem.map(x=>nlSent(x,A)).join(' ')} Logo, ${nlSent(f.concl,A).toLowerCase()}`};
     const goodK=pair.find(k=>entails(forms24[k].prem,forms24[k].concl)),badK=pair.find(k=>!entails(forms24[k].prem,forms24[k].concl));const t1=tx(goodK,b1),t2=tx(badK,b2);const first=r.bool();const opts=first?[t1,t2]:[t2,t1];
     return {kind:'choice',text:'Qual destes dois argumentos tem a ponte FIRME?',options:opts,answer:first?0:1,steps:[`${forms24[goodK].lab}: firme.`,`${forms24[badK].lab}: cai.`],hint:'Um deles é uma falácia.'}}) ],
];
