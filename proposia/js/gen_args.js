// Habilidades 18 a 21: argumentos, validade, validade x verdade, código de Proposia.
import {V,Not,And,Or,Imp,Iff,ev,show,subst,entails,counterexamples,eq,vars,parse} from './logic.js';
import {RULES,FALACIAS,RULE_KEYS,instance,rulesMatching} from './rules.js';
import {choice,sn,cap,renderNL,arithAtom,VF,VFword} from './qh.js';
import {shuffle,sample} from './rng.js';
import {CAD3,PARES,DIA} from './bank.js';
export const B={};
// ---------- 18. Premissas e conclusão ----------
const ARGS=[
 {P:['Se chove, a rua fica molhada.','Está chovendo.'],C:'A rua está molhada.'},
 {P:['Ou Ana vai à praia, ou Ana vai ao cinema.','Ana não vai à praia.'],C:'Ana vai ao cinema.'},
 {P:['Se Lucas estudou, ele passa na prova.','Lucas estudou.'],C:'Lucas passa na prova.'},
 {P:['Todo quadrado tem quatro lados.','Esta figura é um quadrado.'],C:'Esta figura tem quatro lados.'},
 {P:['O rio está cheio ou a ponte está fechada.','O rio não está cheio.'],C:'A ponte está fechada.'},
 {P:['Se a luz está acesa, alguém está em casa.','A luz está acesa.'],C:'Alguém está em casa.'},
 {P:['Se o portão está aberto, o cachorro sai.','O portão está aberto.'],C:'O cachorro sai.'},
 {P:['Todo número par é divisível por 2.','O número 14 é par.'],C:'O número 14 é divisível por 2.'},
 {P:['O pão está quente.'],C:'O pão acabou de sair do forno.'},
 {P:['Há nuvens escuras no céu.','Nuvens escuras costumam trazer chuva.','Não temos guarda-chuva.'],C:'Vamos nos molhar.'},
];
const low=s=>s.charAt(0).toLowerCase()+s.slice(1);
const tail=s=>s.replace(/\.$/,'');
const CIND=['logo','portanto','por isso','então'],PIND=['pois','porque','já que','uma vez que'];
const ptxt=(a,conn)=>a.P.map(tail).map(s=>low(s)).join(', e ');
const fmtLogo=(a,w)=>`${a.P.join(' ')} ${cap(w)}, ${low(a.C)}`;
const fmtPois=(a,w)=>`${tail(a.C)}, ${w} ${a.P.map(s=>low(tail(s))).join(' e ')}.`;
const others=a=>ARGS.filter(x=>x!==a);
B[18]=[
 [ r=>{const a=r.pick(ARGS.filter(x=>x.P.length>=2));const w=r.pick(['logo','portanto']);const opts=[...a.P,a.C];return choice(r,`Leia o argumento:\n"${fmtLogo(a,w)}"\nQual é a CONCLUSÃO?`,a.C,a.P,{steps:[`A palavra "${w}" anuncia a conclusão.`,`A conclusão é: ${a.C}`],hint:'A conclusão vem depois de "logo" ou "portanto".'})},
   r=>{const a=r.pick(ARGS.filter(x=>x.P.length>=2));return choice(r,`Leia o argumento:\n"${fmtLogo(a,'por isso')}"\nQual é a CONCLUSÃO?`,a.C,a.P,{steps:['"Por isso" anuncia a conclusão.'],hint:'A conclusão vem depois de "por isso".'})},
   r=>{const a=r.pick(ARGS.filter(x=>x.P.length>=2));const w=r.pick(['logo','portanto']);return choice(r,`Leia:\n"${a.P[0]} ${a.P[1]} ${cap(w)}, ${low(a.C)}"\nQuantas são as PREMISSAS?`,String(2),['1','3','4'],{steps:['Premissas ficam antes da palavra de conclusão: contamos as frases antes de "'+w+'".','São 2.'],hint:'Conte as frases antes de "'+w+'".'})} ],
 [ r=>{const a=r.pick(ARGS.filter(x=>x.P.length>=2));const w=r.pick(PIND);return choice(r,`Leia o argumento:\n"${fmtPois(a,w)}"\nQual é a CONCLUSÃO?`,a.C,a.P,{steps:[`"${w}" anuncia as razões (premissas); a conclusão é a frase que vem antes dele.`],hint:`Depois de "${w}" vêm as premissas.`})},
   r=>{const a=r.pick(ARGS.filter(x=>x.P.length>=2));return choice(r,`Leia o argumento:\n"${fmtPois(a,'pois')}"\nQual é uma das PREMISSAS?`,a.P[0],[a.C,...others(a).map(x=>x.C).slice(0,2)],{steps:['Depois de "pois" vêm as razões (premissas).'],hint:'As razões vêm depois de "pois".'})},
   r=>{const a=r.pick(ARGS.filter(x=>x.P.length>=2));return choice(r,`Leia o argumento:\n"${fmtPois(a,'porque')}"\nQual é a CONCLUSÃO?`,a.C,a.P,{steps:['"Porque" anuncia as premissas; a conclusão é a outra frase.'],hint:'A conclusão é o que queremos provar.'})} ],
 [ r=>{const a=r.pick(ARGS);const w=r.pick(CIND.slice(0,3));const opts=[low(a.P[0]),...others(a).map(x=>low(x.P[0])).slice(0,2)];return choice(r,`Em "${tail(a.P[0])}; ${w}, ${low(tail(a.C))}", a frase "${tail(a.P[0])}" é...`,'uma premissa',['a conclusão','uma pergunta','uma ordem'],{steps:[`"${w}" anuncia a conclusão, que vem depois; a frase anterior é premissa.`],hint:'Ela vem antes de "'+w+'".'})},
   r=>{const a=r.pick(ARGS);const w=r.pick(CIND.slice(0,3));return choice(r,`Em "${tail(a.P[0])}; ${w}, ${low(tail(a.C))}", a frase "${tail(a.C)}" é...`,'a conclusão',['uma premissa','uma pergunta','uma ordem'],{steps:[`Depois de "${w}" vem a conclusão.`],hint:'Ela vem depois da palavra de conclusão.'})},
   r=>{const a=r.pick(ARGS.filter(x=>x.P.length>=2));const w=r.pick(PIND);return choice(r,`Em "${fmtPois(a,w)}", a frase "${tail(a.C)}" é...`,'a conclusão',['uma premissa','uma pergunta','uma ordem'],{steps:[`Quando aparece "${w}", a frase de antes é a conclusão.`],hint:'Depois de "'+w+'" vêm as razões.'})} ],
 [ r=>{const w=r.pick(['logo','portanto','por isso']);return choice(r,'Qual destas palavras costuma anunciar a CONCLUSÃO?',w,['pois','porque','já que'],{steps:['Logo, portanto e por isso apontam para o resultado: a conclusão.'],hint:'Que palavras levam a um resultado?'})},
   r=>{const w=r.pick(PIND);return choice(r,'Qual destas palavras costuma anunciar uma PREMISSA?',w,['logo','portanto','por isso'],{steps:['Pois, porque e já que introduzem razões: premissas.'],hint:'Que palavras apresentam razões?'})},
   r=>{const w=r.pick(['logo','portanto','por isso']);return choice(r,`No símbolo de lógica, ∴ significa...`,'portanto',['porque','se... então','e'],{steps:['O símbolo ∴ (três pontinhos) anuncia a conclusão: "portanto".'],hint:'Lembre do Código de Proposia.'})} ],
];
// ---------- 19. Pontes firmes e pontes que caem ----------
const FORMS=[
 ['MP',RULES.MP.prem,RULES.MP.concl],['MT',RULES.MT.prem,RULES.MT.concl],['HS',RULES.HS.prem,RULES.HS.concl],['DS',RULES.DS.prem,RULES.DS.concl],
 ['AC',FALACIAS.AC.prem,FALACIAS.AC.concl],['NA',FALACIAS.NA.prem,FALACIAS.NA.concl],['DSX',FALACIAS.DSX.prem,FALACIAS.DSX.concl],['SIMPX',FALACIAS.SIMPX.prem,FALACIAS.SIMPX.concl],['HSX',FALACIAS.HSX.prem,FALACIAS.HSX.concl],
];
const POOL=['p','q','r','s'];
const relabel=(r,prem,concl)=>{const vs=[...new Set([...prem,concl].flatMap(vars))].sort();const to=shuffle(r,POOL);const m={};vs.forEach((v,i)=>m[v]=V(to[i]));return {prem:prem.map(f=>subst(f,m)),concl:subst(concl,m)}};
const argSym=(a)=>`${a.prem.map((f,i)=>`${i+1}. ${show(f)}`).join('\n')}\n∴ ${show(a.concl)}`;
const FIRME=['Firme (válido)','Cai (inválido)'];
const pickForm=(r,wantValid)=>{const c=FORMS.filter(f=>entails(f[1],f[2])===wantValid);return r.pick(c)};
const combos=[{p:true,q:true},{p:true,q:false},{p:false,q:true},{p:false,q:false}];
B[19]=[
 [ ...[0,1,2].map(i=>r=>{const f=pickForm(r,i===0?true:i===1?false:r.bool());const a=relabel(r,f[1],f[2]);const ok=entails(a.prem,a.concl);return {kind:'choice',text:`A ponte é firme ou cai?\n${argSym(a)}`,options:FIRME,answer:ok?0:1,steps:ok?['Não existe linha com premissas V e conclusão F: a ponte é firme.']:[`Existe uma situação com premissas V e conclusão F: a ponte cai.`],hint:'Procure uma situação com premissas verdadeiras e conclusão falsa.'}}) ],
 [ ...[0,1,2].map(i=>r=>{const f=pickForm(r,r.bool());const bank=r.pick(CAD3);const names=['p','q','r'];const A={};const vs=[...new Set([...f[1],f[2]].flatMap(vars))].sort();vs.forEach((v,k)=>A[v]=bank[k]);
     const txt=`${f[1].map((x,j)=>`${j+1}. ${cap(renderNL(x,A))}.`).join('\n')}\nLogo, ${renderNL(f[2],A)}.`;const ok=entails(f[1],f[2]);
     return {kind:'choice',text:`A ponte do Engenheiro Aparência é firme ou cai?\n${txt}`,options:FIRME,answer:ok?0:1,steps:[ok?'Sempre que as premissas são V, a conclusão também é V: firme.':'Há uma situação com premissas V e conclusão F: a ponte cai.'],hint:'Imagine uma história em que as premissas são verdadeiras.'}}) ],
 [ ...[0,1,2].map(i=>r=>{const f=pickForm(r,false);const bank=r.pick(CAD3);const vs=[...new Set([...f[1],f[2]].flatMap(vars))].sort();const A={};vs.forEach((v,k)=>A[v]=bank[k]);const ces=counterexamples(f[1],f[2]);
     const scen=(e)=>vs.map(v=>e[v]?A[v].t:A[v].n).join('; ');const all=require_envs(vs);const okTxt=scen(ces[0]);const wr=all.filter(e=>!ces.some(c=>vs.every(v=>c[v]===e[v]))).map(scen);if(wr.length<3)throw new Error('poucos');
     return choice(r,`${f[1].map((x,j)=>`${j+1}. ${cap(renderNL(x,A))}.`).join('\n')}\nLogo, ${renderNL(f[2],A)}.\nEsta ponte cai. Qual história mostra isso (premissas V e conclusão F)?`,cap(okTxt)+'.',sample(r,wr,3).map(x=>cap(x)+'.'),{steps:['Procure a história em que todas as premissas são verdadeiras e a conclusão é falsa.',`Essa história é: ${okTxt}.`],hint:'Teste as histórias possíveis.'})}) ],
 [ r=>{const fs=[0,1,2].map(()=>pickForm(r,r.bool()));const as=fs.map(f=>relabel(r,f[1],f[2]));const n=as.filter(a=>entails(a.prem,a.concl)).length;
     return {kind:'choice',text:`Quantas destas pontes são FIRMES?\n${as.map((a,i)=>`Ponte ${i+1}: ${a.prem.map(show).join('  ;  ')}  ∴  ${show(a.concl)}`).join('\n')}`,options:['0','1','2','3'],answer:n,steps:as.map((a,i)=>`Ponte ${i+1}: ${entails(a.prem,a.concl)?'firme':'cai'}.`),hint:'Teste uma por uma.'}},
   r=>{const f=pickForm(r,true);const a=relabel(r,f[1],f[2]);return {kind:'choice',text:`Uma ponte é firme quando...`,options:['é impossível ter premissas verdadeiras e conclusão falsa','a conclusão é verdadeira','as premissas são verdadeiras','o argumento é bonito'],answer:0,steps:['Ponte firme = argumento válido: sem história com premissas V e conclusão F.'],hint:'Pense na definição de validade.'}},
   r=>{const f=pickForm(r,false);const a=relabel(r,f[1],f[2]);return {kind:'choice',text:`A ponte cai quando...`,options:['é possível ter premissas verdadeiras e conclusão falsa','a conclusão é falsa','alguma premissa é falsa','o argumento é curto'],answer:0,steps:['Ponte que cai = inválida: existe uma história com premissas V e conclusão F.'],hint:'Pense na definição de invalidade.'}} ],
];
function require_envs(vs){const n=vs.length,out=[];for(let i=0;i<(1<<n);i++){const e={};vs.forEach((v,k)=>e[v]=((i>>(n-1-k))&1)===0);out.push(e)}return out}
// ---------- 20. Validade e verdade ----------
const CLS3=['Válido e sólido','Válido, mas não sólido','Inválido'];
function arithArg(r){ // argumento com fatos conferíveis
  const form=r.pick(FORMS.filter(f=>['MP','MT','DS','AC','NA'].includes(f[0])));const vs=[...new Set([...form[1],form[2]].flatMap(vars))].sort();
  const at={};vs.forEach(v=>at[v]=arithAtom(r,r.bool()));const env={};vs.forEach(v=>env[v]=at[v].v);
  const A={};vs.forEach(v=>A[v]={t:at[v].t,n:at[v].n});
  const prem=form[1].map(f=>cap(renderNL(f,A))+'.');const concl=renderNL(form[2],A);
  const valid=entails(form[1],form[2]);const premsTrue=form[1].every(f=>ev(f,env));const cTrue=ev(form[2],env);
  return {form,prem,concl,valid,premsTrue,cTrue};
}
const dcls=a=>a.valid?(a.premsTrue?CLS3[0]:CLS3[1]):CLS3[2];
const CONC=[
 ['Um argumento é válido e todas as premissas são verdadeiras. A conclusão é...',['necessariamente verdadeira','necessariamente falsa','talvez verdadeira, talvez falsa','sem valor-verdade'],0,'Válido + premissas V garante conclusão V.'],
 ['Um argumento é válido e a conclusão é falsa. O que dizer das premissas?',['pelo menos uma é falsa','todas são verdadeiras','todas são falsas','não dá para saber nada'],0,'Se todas fossem V, a conclusão teria de ser V.'],
 ['Um argumento tem premissas verdadeiras e conclusão falsa. Esse argumento é...',['inválido','válido','sólido','impossível'],0,'Essa é exatamente a definição de ponte que cai.'],
 ['Um argumento é inválido. A conclusão dele pode ser verdadeira?',['sim, pode','não, nunca','só se for válido','só se as premissas forem falsas'],0,'Inválido não diz que a conclusão é falsa: só que ela não é garantida.'],
 ['Um argumento é válido. Suas premissas podem ser falsas?',['sim, pode','não, nunca','só se a conclusão for falsa','só se for sólido'],0,'Validade só olha a forma, não os fatos.'],
 ['Um argumento sólido é aquele que é...',['válido e tem todas as premissas verdadeiras','inválido com conclusão verdadeira','válido, apenas','longo e bem escrito'],0,'Sólido = ponte firme + premissas verdadeiras.'],
];
B[20]=[
 [ ...[0,1,2].map(()=>r=>{const a=arithArg(r);return choice(r,`Leia o argumento:\n${a.prem.map((x,i)=>`${i+1}. ${x}`).join('\n')}\nLogo, ${a.concl}.\nComo classificar?`,dcls(a),CLS3.filter(x=>x!==dcls(a)),{steps:[`Forma: ${a.form[1].map(show).join(' ; ')} ∴ ${show(a.form[2])} — ${a.valid?'ponte firme (válido)':'a ponte cai (inválido)'}.`,a.valid?`Premissas ${a.premsTrue?'todas verdadeiras: sólido':'não são todas verdadeiras: não sólido'}.`:'Como é inválido, não pode ser sólido.'],hint:'Primeiro a forma (válido?), depois as premissas (verdadeiras?).'})}) ],
 [ ...[0,1,2].map(i=>r=>{const pool=i===0?CONC.slice(0,2):i===1?CONC.slice(2,4):CONC.slice(4);const [t,o,a,e]=r.pick(pool);const correct=o[a];return choice(r,t,correct,o.filter((_,k)=>k!==a),{steps:[e],hint:'Lembre a definição de válido e sólido.'})}) ],
 [ ...[0,1,2].map(()=>r=>{const a=arithArg(r);return sn(`Leia o argumento:\n${a.prem.map((x,i)=>`${i+1}. ${x}`).join('\n')}\nLogo, ${a.concl}.\nEle é VÁLIDO (a ponte é firme)?`,a.valid,{steps:[`Forma: ${a.form[1].map(show).join(' ; ')} ∴ ${show(a.form[2])}.`,a.valid?'Esta forma é uma regra: firme.':'Esta forma é uma falácia: cai.','Validade olha a forma, não se as frases são verdadeiras.'],hint:'Ignore se as frases são V ou F: olhe só a forma.'})}) ],
 [ ...[0,1,2].map(()=>r=>{const a=arithArg(r);return sn(`Leia o argumento:\n${a.prem.map((x,i)=>`${i+1}. ${x}`).join('\n')}\nLogo, ${a.concl}.\nEle é SÓLIDO?`,a.valid&&a.premsTrue,{steps:[`Válido? ${a.valid?'sim':'não'}.`,`Premissas todas verdadeiras? ${a.premsTrue?'sim':'não'}.`,'Sólido exige as duas coisas.'],hint:'Sólido = válido + premissas todas verdadeiras.'})}) ],
];
// ---------- 21. Código de Proposia ----------
const nl=(f,A)=>renderNL(f,A);
function codeArg(r,keys){const k=r.pick(keys);const R=RULES[k];const vs=[...new Set([...R.prem,R.concl].flatMap(vars))].sort();const bank=r.pick(vs.length>=3?CAD3:vs.length===2?CAD3.map(b=>b.slice(0,2)):CAD3);
  const L=['p','q','r'];const A={},m={};vs.forEach((v,i)=>{A[L[i]]={...bank[i]};m[v]=V(L[i])});const inst=instance(k,m);return {k,R,inst,A,L};}
B[21]=[
 [ ...[0,1,2].map(i=>r=>{const x=codeArg(r,i===0?['MP','MT']:i===1?['DS','HS']:['MP','MT','DS','HS']);const txt=`${x.inst.prem.map(f=>cap(nl(f,x.A))+'.').join(' ')} Logo, ${nl(x.inst.concl,x.A)}.`;
     const correct=`${x.inst.prem.map(show).join(' ; ')} ∴ ${show(x.inst.concl)}`;const wrong=[...new Set([[...x.inst.prem].reverse().map(show).join(' ; ')+` ∴ ${show(x.inst.concl)}`,`${x.inst.prem.map(show).join(' ; ')} ∴ ${show(Not(x.inst.concl))}`,`${x.inst.prem.map(show).join(' ; ')} ∴ ${show(x.inst.prem[0])}`,`${x.inst.prem.map(show).join(' ; ')} ∴ ${show(Or(x.inst.concl,x.inst.prem[0]))}`])].filter(w=>w!==correct);
     const dict=Object.entries(x.A).map(([k,v])=>`${k}: ${v.t}`).join('; ');
     return choice(r,`Com ${dict}, escreva em símbolos:\n"${txt}"`,correct,wrong,{steps:['Troque cada frase por sua letra e cada conectivo pelo símbolo.','A conclusão (depois de "logo") vai depois do símbolo ∴.'],hint:'Premissas à esquerda, ∴ e conclusão à direita.'})}) ],
 [ ...[0,1,2].map(i=>r=>{const x=codeArg(r,['MP','MT','DS','HS']);const f=r.pick(x.inst.prem);const s=cap(nl(f,x.A))+'.';const dict=Object.entries(x.A).map(([k,v])=>`${k}: ${v.t}`).join('; ');
     const wrong=[...new Set(x.inst.prem.concat([x.inst.concl]).filter(g=>!eq(g,f)).map(show).concat([show(Not(f))]))].filter(w=>w!==show(f));
     return choice(r,`Com ${dict}, como se escreve "${s}"?`,show(f),wrong,{steps:['Troque as frases pelas letras e "se... então" por →, "ou" por ∨, "não" por ¬.'],hint:'Veja o conectivo da frase.'})}) ],
 [ ...[0,1,2].map(i=>r=>{const x=codeArg(r,['MP','MT','DS','HS']);const dict=Object.entries(x.A).map(([k,v])=>`${k}: ${v.t}`).join('; ');const f=x.inst.concl;const correct=cap(nl(f,x.A))+'.';
     const others=[x.inst.prem[0],Not(f.t==='v'||f.t==='n'?f:x.inst.prem[0])].filter(g=>!eq(g,f));const ws=[...x.inst.prem.filter(g=>!eq(g,f)).map(g=>cap(nl(g,x.A))+'.')];
     try{ws.push(cap(nl(Not(Object.values(Object.fromEntries(x.L.slice(0,Object.keys(x.A).length).map(l=>[l,V(l)])))[0]),x.A))+'.')}catch(e){}
     const more=[];for(const l of Object.keys(x.A)){more.push(cap(x.A[l].n)+'.',cap(x.A[l].t)+'.')}
     const wr=[...new Set([...ws,...more])].filter(w=>w!==correct);
     return choice(r,`Com ${dict}, escreva em português a conclusão: ∴ ${show(f)}`,correct,wr,{steps:[`Troque as letras pelas frases: ${show(f)} = ${correct}`],hint:'Troque cada letra pela sua frase.'})}) ],
 [ r=>choice(r,'Qual símbolo anuncia a conclusão de um argumento?','∴',['∧','→','¬'],{steps:['∴ lê-se "portanto".'],hint:'Três pontinhos.'}),
   r=>{const x=codeArg(r,['MP','MT','DS','HS']);const n=x.inst.prem.length;return choice(r,`No argumento abaixo, quantas são as PREMISSAS?\n${x.inst.prem.map((f,i)=>`${i+1}. ${show(f)}`).join('\n')}\n∴ ${show(x.inst.concl)}`,String(n),['1','2','3','4'].filter(v=>v!==String(n)),{steps:['Premissas são as linhas antes de ∴.',`Aqui há ${n}.`],hint:'Conte as linhas antes do ∴.'})},
   r=>{const m=r.pick([['¬','não'],['∧','e'],['∨','ou'],['→','se... então'],['↔','se, e somente se']]);return choice(r,`No Código de Proposia, o que significa ${m[0]}?`,m[1],['não','e','ou','se... então','se, e somente se'].filter(x=>x!==m[1]),{steps:[`${m[0]} lê-se "${m[1]}".`],hint:'Lembre a tabela de símbolos.'})} ],
];
