// Habilidades 1 a 5 (Mundo 1, início). Cada habilidade = 4 blocos; cada bloco = 3 ou mais variantes sorteadas.
import {V,Not,And,Or,Imp,Iff,ev,show,column,colStr,L} from './logic.js';
import {choice,vf,sn,seq,cap,arithAtom,VF,VFword,CONN} from './qh.js';
import {shuffle,sample} from './rng.js';
import {FATOS,NAO_PROP,NEG,DIA} from './bank.js';

const cnt=(text,n,extra={})=>({kind:'choice',text,options:['0','1','2','3'],answer:n,steps:[],hint:'',...extra});
const factTF=(rng,t)=>rng.pick(FATOS.filter(f=>f[1]===t));
export const B={};

// ---------- 1. Verdadeiro ou falso ----------
B[1]=[
 [ r=>{const [s,v]=rng_fact(r);return vf(`Leia a frase:\n"${s}"`,v,{steps:['Pergunte-se: isso é verdade ou não?',`A frase é ${VFword(v)}.`],hint:'Verifique se o que a frase diz realmente acontece.'})},
   r=>{const a=arithAtom(r,r.bool());return vf(`Leia a frase:\n"${a.t}"`,a.v,{steps:['Faça a conta ou a comparação.',`A frase é ${VFword(a.v)}.`],hint:'Calcule primeiro.'})},
   r=>{const a=r.int(3,12),b=r.int(2,9),c=r.int(2,5);const val=a+b*c;const x=r.bool()?val:val+r.pick([-b,b,c,-c]);const t=x===val;
     return vf(`Leia a frase:\n"${a} + ${b} × ${c} = ${x}"`,t,{steps:[`Multiplicação primeiro: ${b} × ${c} = ${b*c}.`,`Depois a soma: ${a} + ${b*c} = ${val}.`,`${val} ${t?'=':'≠'} ${x}, então a frase é ${VFword(t)}.`],hint:'Multiplique antes de somar.'})} ],
 [ r=>mkWhich(r,'Qual das frases é VERDADEIRA?',uniq4(r,i=>i===0),true),
   r=>{const ok=factTF(r,true),ruins=sample(r,FATOS.filter(f=>f[1]===false),3);const opts=shuffle(r,[ok,...ruins]);return {kind:'choice',text:'Qual das frases é VERDADEIRA?',options:opts.map(o=>o[0]),answer:opts.indexOf(ok),steps:['Julgue uma frase de cada vez.','Só uma delas é verdadeira.'],hint:'Descarte as que você sabe que são falsas.'}},
   r=>mkWhich(r,'Qual das frases é FALSA?',uniq4(r,i=>i!==0),false) ],
 [ r=>{const k=r.int(2,12);const sq=k*k;const x=r.bool()?sq:sq+r.pick([-2,-1,1,2,k]);const t=x===sq;
     return vf(`Leia a frase:\n"${k}² = ${x}"`,t,{steps:[`${k}² = ${k} × ${k} = ${sq}.`,`A frase diz ${x}: é ${VFword(t)}.`],hint:'Quadrado de um número é ele vezes ele mesmo.'})},
   r=>{const a=[arithAtom(r,r.bool()),arithAtom(r,r.bool()),arithAtom(r,r.bool())];const n=a.filter(x=>x.v).length;return cnt('Quantas destas frases são VERDADEIRAS?\n'+a.map((x,i)=>`${i+1}) ${x.t}`).join('\n'),n,{steps:a.map((x,i)=>`${i+1}) ${x.t}: ${VFword(x.v)}.`),hint:'Julgue uma por uma e conte.'})},
   r=>{const a=r.int(10,60),b=r.int(2,9);const t=a>b*r.int(1,3);const m=r.int(2,5);const real=a>b*m;return vf(`Leia a frase:\n"${a} > ${b} × ${m}"`,real,{steps:[`${b} × ${m} = ${b*m}.`,`${a} ${real?'>':'não é maior que'} ${b*m}: a frase é ${VFword(real)}.`],hint:'Calcule o lado direito primeiro.'})} ],
 [ r=>{const a=[0,1,2].map(()=>factTF(r,r.bool()));const n=a.filter(x=>!x[1]).length;return cnt('Quantas destas frases são FALSAS?\n'+a.map((x,i)=>`${i+1}) ${x[0]}`).join('\n'),n,{steps:a.map((x,i)=>`${i+1}) ${x[1]?'verdadeira':'falsa'}.`),hint:'Julgue uma por uma e conte as falsas.'})},
   r=>{const a=[0,1,2].map(()=>arithAtom(r,r.bool()));const n=a.filter(x=>!x.v).length;return cnt('Quantas destas frases são FALSAS?\n'+a.map((x,i)=>`${i+1}) ${x.t}`).join('\n'),n,{steps:a.map((x,i)=>`${i+1}) ${x.t}: ${VFword(x.v)}.`),hint:'Calcule cada uma.'})},
   r=>{const a=[factTF(r,r.bool()),arithAtom(r,r.bool())];const n=(a[0][1]?0:1)+(a[1].v?0:1);return cnt('Quantas destas frases são FALSAS?\n1) '+a[0][0]+'\n2) '+a[1].t,n,{steps:[`1) ${a[0][1]?'verdadeira':'falsa'}.`,`2) ${VFword(a[1].v)}.`],hint:'Julgue as duas.'})} ],
];
function uniq4(r,truthOf){for(let k=0;k<200;k++){const t=[...Array(4)].map((_,i)=>arithAtom(r,truthOf(i)));if(new Set(t.map(x=>x.t)).size===4)return t}throw new Error('sem 4 frases distintas')}
function rng_fact(r){return r.pick(FATOS)}
function mkWhich(r,text,atoms,wantTrue){const idx=atoms.findIndex(a=>a.v===wantTrue);const opts=shuffle(r,atoms.map((a,i)=>({t:a.t,ok:i===idx})));
  return {kind:'choice',text,options:opts.map(o=>o.t),answer:opts.findIndex(o=>o.ok),steps:['Calcule cada alternativa.',`Só uma é ${wantTrue?'verdadeira':'falsa'}.`],hint:'Teste uma por uma.'}}

// ---------- 2. O que é proposição ----------
const TIPOS=['proposição','pergunta','ordem','exclamação','sentença aberta'];
const whyNo=t=>t==='pergunta'?'Perguntas não afirmam nada: não são V nem F.':t==='ordem'?'Ordens não afirmam nada: não são V nem F.':t==='exclamação'?'Exclamações expressam emoção, não afirmam algo que possa ser V ou F.':'Sem saber quem é "x" (ou "ele"), não dá para dizer V ou F.';
const sentenceOf=(r,wantProp)=>wantProp?(r.bool()?r.pick(FATOS)[0]:arithAtom(r,r.bool()).t):r.pick(NAO_PROP);
const typeOf=s=>{const f=NAO_PROP.find(x=>x[0]===s);return f?f[1]:'proposição'};
const openArith=r=>{const k=r.int(2,15),m=k+r.int(2,20);return r.pick([`x + ${k} = ${m}`,`${k} · x = ${k*r.int(2,6)}`,`y − ${k} = ${r.int(1,9)}`,`x é maior que ${m}`])};
B[2]=[
 [ r=>{const w=r.bool();const s=sentenceOf(r,w);return sn(`Esta frase pode entrar em Proposia (é uma proposição)?\n"${s}"`,w,{steps:['Proposição é uma frase que afirma algo e é V ou F.',w?'Esta frase afirma algo: dá para dizer V ou F.':whyNo(typeOf(s))],hint:'Dá para dizer "isso é verdade" ou "isso é falso"?'})},
   r=>{const w=r.bool();const s=w?arithAtom(r,r.bool()).t:openArith(r);return sn(`Esta frase pode entrar em Proposia (é uma proposição)?\n"${s}"`,w,{steps:['Veja se todos os termos têm valor conhecido.',w?'Tudo é conhecido: é V ou F.':whyNo('sentença aberta')],hint:'Existe alguma letra desconhecida?'})},
   r=>{const w=r.bool();const s=w?r.pick(FATOS)[0]:r.pick(NAO_PROP.filter(x=>x[1]!=='sentença aberta'))[0];return sn(`O Senhor x deixa esta frase entrar?\n"${s}"`,w,{steps:['Só entram frases que afirmam algo.',w?'Esta afirma algo.':whyNo(typeOf(s))],hint:'Perguntas, ordens e exclamações não entram.'})} ],
 [ r=>{const s=r.pick(NAO_PROP);const c=s[1];return choice(r,`Que tipo de frase é esta?\n"${s[0]}"`,c,TIPOS.filter(t=>t!==c),{steps:[whyNo(c)],hint:'Veja se termina com ?, !, ou se manda alguém fazer algo.'})},
   r=>{const s=r.pick(FATOS)[0];return choice(r,`Que tipo de frase é esta?\n"${s}"`,'proposição',TIPOS.filter(t=>t!=='proposição'),{steps:['Ela afirma algo que pode ser V ou F.'],hint:'Ela afirma alguma coisa?'})},
   r=>{const s=r.pick(NAO_PROP.filter(x=>x[1]==='sentença aberta'));return choice(r,`Que tipo de frase é esta?\n"${s[0]}"`,'sentença aberta',TIPOS.filter(t=>t!=='sentença aberta'),{steps:[whyNo('sentença aberta')],hint:'Tem uma letra ou pronome sem valor definido.'})} ],
 [ r=>{const p=sentenceOf(r,true);const ns=sample(r,NAO_PROP,3).map(x=>x[0]);const o=shuffle(r,[p,...ns]);return {kind:'choice',text:'Qual destas frases é uma proposição?',options:o,answer:o.indexOf(p),steps:['Procure a frase que afirma algo.','As outras são perguntas, ordens, exclamações ou sentenças abertas.'],hint:'Só uma afirma algo com V ou F.'}},
   r=>{const p=arithAtom(r,r.bool()).t;const ns=[openArith(r),r.pick(NAO_PROP.filter(x=>x[1]==='sentença aberta'))[0],r.pick(NAO_PROP.filter(x=>x[1]==='pergunta'))[0]];const o=shuffle(r,[p,...ns]);return {kind:'choice',text:'Qual destas frases é uma proposição?',options:o,answer:o.indexOf(p),steps:['Letras sem valor ("x", "y") tornam a frase aberta.'],hint:'Qual delas não tem letra desconhecida e afirma algo?'}},
   r=>{const f=factTF(r,false)[0];const ns=sample(r,NAO_PROP,3).map(x=>x[0]);const o=shuffle(r,[f,...ns]);return {kind:'choice',text:'Qual destas frases é uma proposição? (Atenção: proposição pode ser falsa!)',options:o,answer:o.indexOf(f),steps:['Uma proposição pode ser falsa; o que importa é ser V ou F.','As outras não afirmam nada.'],hint:'Mesmo falsa, ela afirma algo.'}} ],
 [ r=>{const f=factTF(r,false)[0];return sn(`A frase abaixo é falsa. Ela é uma proposição?\n"${f}"`,true,{steps:['Proposição precisa ter valor-verdade (V ou F).','Falsa tem valor F: continua sendo proposição.'],hint:'Falsa também é um valor-verdade.'})},
   r=>{const a=arithAtom(r,false);return sn(`A frase abaixo é falsa. Ela é uma proposição?\n"${a.t}"`,true,{steps:['Ser falsa não tira o direito de ser proposição.'],hint:'Falsa é F, e F é um valor-verdade.'})},
   r=>{const x=r.int(1,9),k=r.int(2,9),m=r.int(3,20);const open=`x + ${k} = ${m}`;const val=x+k===m;return vf(`Para x = ${x}, a frase "${open}" vira uma proposição. Qual é o valor-verdade dela?`,val,{steps:[`Troque x por ${x}: ${x} + ${k} = ${x+k}.`,`${x+k} ${val?'=':'≠'} ${m}: ${VFword(val)}.`],hint:'Troque o x pelo número e calcule.'})} ],
];

// ---------- 3. Os dois princípios ----------
const PN='Princípio da não contradição',PT='Princípio do terceiro excluído';
const PRINC=[PN,PT,'Os dois princípios','Nenhum dos princípios'];
const fixed=(text,options,ans,extra)=>({kind:'choice',text,options,answer:ans,steps:[],hint:'',...extra});
B[3]=[
 [ r=>{const [s]=factTF(r,true);return fixed(`A frase "${s}" é verdadeira. O que dizer de "Não é verdade que ${s.charAt(0).toLowerCase()+s.slice(1,-1)}"?`,['É falsa','É verdadeira','Não tem valor-verdade','Pode ser as duas'],0,{steps:['A negação troca o valor-verdade.','V vira F.'],hint:'A negação inverte.'})},
   r=>{const [s]=factTF(r,false);return fixed(`A frase "${s}" é falsa. O que dizer de "Não é verdade que ${s.charAt(0).toLowerCase()+s.slice(1,-1)}"?`,['É verdadeira','É falsa','Não tem valor-verdade','Pode ser as duas'],0,{steps:['A negação troca o valor-verdade.','F vira V.'],hint:'A negação inverte.'})},
   r=>{const a=arithAtom(r,r.bool());return vf(`Se V("${a.t}") = ${VF(a.v)}, a negação "${a.n}" é...`,!a.v,{steps:[`A frase original é ${VFword(a.v)}.`,`A negação inverte: ${VFword(!a.v)}.`],hint:'Inverta o valor.'})} ],
 [ r=>{const [s]=r.pick(FATOS);const q=s.charAt(0).toLowerCase()+s.slice(1,-1);return fixed(`Um aluno diz que "${s}" é verdadeira e falsa ao mesmo tempo. Qual princípio ele está violando?`,PRINC,0,{steps:['Uma proposição não pode ser V e F ao mesmo tempo.','Isso é o princípio da não contradição.'],hint:'Ao mesmo tempo, V e F.'})},
   r=>{const [s]=r.pick(FATOS);return fixed(`Um aluno diz que "${s}" não é verdadeira nem falsa. Qual princípio ele está violando?`,PRINC,1,{steps:['Toda proposição é V ou F: não existe terceira opção.','Isso é o princípio do terceiro excluído.'],hint:'Uma terceira opção?'})},
   r=>{const w=r.bool();return fixed(w?'"Toda proposição é verdadeira ou falsa; não existe uma terceira opção." Qual princípio diz isso?':'"Nenhuma proposição pode ser verdadeira e falsa ao mesmo tempo." Qual princípio diz isso?',PRINC,w?1:0,{steps:[w?'Ou V ou F, sem meio-termo: terceiro excluído.':'V e F juntos é impossível: não contradição.'],hint:'Compare com os nomes dos princípios.'})} ],
 [ r=>{const [s]=r.pick(FATOS);return fixed(`Sabemos que "${s}" NÃO é falsa. Então ela é...`,['Verdadeira','Falsa','Nem verdadeira nem falsa','Não dá para saber'],0,{steps:['Só há dois valores: V ou F.','Se não é F, é V.'],hint:'Só existem dois valores.'})},
   r=>{const [s]=r.pick(FATOS);return fixed(`Sabemos que "${s}" NÃO é verdadeira. Então ela é...`,['Falsa','Verdadeira','Nem verdadeira nem falsa','Não dá para saber'],0,{steps:['Só há dois valores: V ou F.','Se não é V, é F.'],hint:'Só existem dois valores.'})},
   r=>{const [s,v]=r.pick(FATOS);const q=s.charAt(0).toLowerCase()+s.slice(1,-1);return fixed(`A negação de "${s}" é verdadeira. Então "${s}" é...`,['Falsa','Verdadeira','Nem verdadeira nem falsa','Não dá para saber'],0,{steps:['A negação é V, então a original é F.'],hint:'A negação inverte.'})} ],
 [ r=>{const a=arithAtom(r,r.bool());return vf(`Qual é o valor-verdade de "Não é verdade que ${a.t}"?`,!a.v,{steps:[`"${a.t}" é ${VFword(a.v)}.`,`A negação é ${VFword(!a.v)}.`],hint:'Descubra o valor da frase e inverta.'})},
   r=>{const [s,v]=r.pick(FATOS);return vf(`Qual é o valor-verdade de "Não é verdade que ${s.charAt(0).toLowerCase()+s.slice(1,-1)}"?`,!v,{steps:[`A frase original é ${VFword(v)}.`,`A negação é ${VFword(!v)}.`],hint:'Descubra o valor da frase e inverta.'})},
   r=>{const a=arithAtom(r,r.bool());return vf(`Qual é o valor-verdade de "Não é verdade que não é verdade que ${a.t}"?`,a.v,{steps:[`"${a.t}" é ${VFword(a.v)}.`,'Negar duas vezes volta ao valor original.'],hint:'Duas inversões se anulam.'})} ],
];

// ---------- 4. A negação ----------
B[4]=[
 [ r=>{const [s,v]=r.pick(FATOS);return vf(`Se "${s}" é ${VFword(v)}, a negação dela é...`,!v,{steps:['A negação inverte o valor-verdade.'],hint:'Gangorra: o que sobe, desce.'})},
   r=>{const a=arithAtom(r,r.bool());return vf(`Se "${a.t}" é ${VFword(a.v)}, então "${a.n}" é...`,!a.v,{steps:['A negação inverte o valor-verdade.'],hint:'Inverta.'})},
   r=>{const v=r.bool();return vf(`Dado V(p) = ${VF(v)}, qual é V(¬p)?`,!v,{steps:[`V(p) = ${VF(v)}.`,`O Espelho Inversor troca: V(¬p) = ${VF(!v)}.`],hint:'¬ inverte.'})} ],
 [ r=>{const n=r.pick(NEG);const c=n[2];return choice(r,`Qual é a negação de "${n[0]} ${n[1]}."?`,c+'.',[n[3]+'.',n[0]+' '+n[1]+'.',`Não é verdade que ${n[0].toLowerCase()} não ${n[1].replace(/^(é|está) /,'$1 ')}.`],{steps:['Negar é dizer que a frase NÃO é verdadeira: coloque o "não".',`O contrário (antônimo) não é a negação: "${n[3]}." pode ser falsa também.`],hint:'Basta colocar um "não" no lugar certo.'})},
   r=>{const n=r.pick(NEG);return choice(r,`No Vale do Espelho Inversor, "${n[0]} ${n[1]}." encontra a sua negação. Qual é ela?`,n[2]+'.',[n[3]+'.',n[0]+' '+n[1]+'.',`Sim, ${n[0].toLowerCase()} ${n[1]}.`],{steps:['O espelho mostra a frase com "não".'],hint:'Coloque "não".'})},
   r=>{const n=r.pick(NEG);return choice(r,`"${n[2]}." é a negação de qual frase?`,`${n[0]} ${n[1]}.`,[`${n[3]}.`,`Não é verdade que ${n[0].toLowerCase()} ${n[1]}.`,`${n[2]}.`],{steps:['Tire o "não" para achar a frase original.'],hint:'Faça o caminho de volta.'})} ],
 [ r=>{const a=arithAtom(r,r.bool());return choice(r,`Qual é a negação de "${a.t}"?`,a.n,a.w,{steps:['Negar significa dizer o oposto exato: valem todos os casos fora da frase original.',`A negação correta é "${a.n}".`],hint:'Cuidado com o caso de igualdade.'})},
   r=>{const a=arithAtom(r,r.bool());return choice(r,`A negação de "${a.t}" é...`,a.n,a.w,{steps:[`A negação correta é "${a.n}".`],hint:'Negue sem mudar os números.'})},
   r=>{const a=arithAtom(r,r.bool());return choice(r,`Qual alternativa é a negação de "${a.t}"?`,a.n,a.w,{steps:[`"${a.n}" inclui todos os casos em que a original falha.`],hint:'Pense em todos os casos fora da frase.'})} ],
 [ r=>{const v=r.bool();return vf(`Dado V(p) = ${VF(v)}, qual é V(¬¬p)?`,v,{steps:[`¬p é ${VF(!v)}.`,`¬¬p inverte de novo: ${VF(v)}.`],hint:'Dois espelhos seguidos.'})},
   r=>{const n=r.pick(NEG);return choice(r,`Qual frase é o mesmo que "Não é verdade que ${n[0].toLowerCase()} não ${n[1]}"?`,`${n[0]} ${n[1]}.`,[n[2]+'.',n[3]+'.',`${n[0]} não ${n[1].replace(/^(é|está) /,'')}.`],{steps:['Dois "nãos" se anulam (dupla negação).'],hint:'Negue duas vezes.'})},
   r=>{const a=arithAtom(r,r.bool());return vf(`Qual é o valor-verdade de ¬(${a.t})?`,!a.v,{steps:[`"${a.t}" é ${VFword(a.v)}.`,`A negação é ${VFword(!a.v)}.`],hint:'Calcule a frase e inverta.'})} ],
];

// ---------- 5. Conectivos ----------
const SYMS=['¬','∧','∨','→','↔'];
const NLC=(c,A,B)=>c==='and'?`${A} e ${B}`:c==='or'?`${A} ou ${B}`:c==='imp'?`se ${A}, então ${B}`:`${A} se, e somente se, ${B}`;
const symOf=c=>c==='and'?'∧':c==='or'?'∨':c==='imp'?'→':'↔';
const nameOf={'¬':'não (negação)','∧':'e (conjunção)','∨':'ou (disjunção)','→':'se... então (condicional)','↔':'se, e somente se (bicondicional)'};
B[5]=[
 [ r=>{const [a,b]=sample(r,DIA,2);const c=r.pick(['and','or','imp','iff']);const s=cap(NLC(c,a.t,b.t));const sy=symOf(c);return choice(r,`Qual é o conectivo desta proposição?\n"${s}."`,sy,SYMS.filter(x=>x!==sy),{steps:['Procure a palavra que liga as duas partes.',`Ela corresponde a ${sy} (${nameOf[sy]}).`],hint:'Olhe e, ou, se...então, se e somente se.'})},
   r=>{const a=r.pick(DIA);return choice(r,`Qual é o conectivo da proposição abaixo?\n"${cap(a.n)}."`,'¬',SYMS.filter(x=>x!=='¬'),{steps:['"Não" é a negação (¬).'],hint:'A palavra "não" muda o valor.'})},
   r=>{const [a,b]=[arithAtom(r,r.bool()),arithAtom(r,r.bool())];const c=r.pick(['and','or']);const s=cap(NLC(c,a.t,b.t));const sy=symOf(c);return choice(r,`Qual é o conectivo desta proposição?\n"${s}."`,sy,SYMS.filter(x=>x!==sy),{steps:[`Ela junta duas proposições com "${c==='and'?'e':'ou'}": ${sy}.`],hint:'Procure a palavra que liga.'})} ],
 [ r=>{const sy=r.pick(['∧','∨','→','↔']);const ler={'∧':'p e q','∨':'p ou q','→':'se p, então q','↔':'p se, e somente se, q'};return choice(r,`Como se lê "p ${sy} q"?`,ler[sy],Object.values(ler).filter(x=>x!==ler[sy]).concat(['não p']),{steps:[`${sy} é ${nameOf[sy]}.`],hint:'Lembre o nome do símbolo.'})},
   r=>{const c=r.pick(['and','or','imp','iff']);const ler={and:'p e q',or:'p ou q',imp:'se p, então q',iff:'p se, e somente se, q'};return choice(r,`Qual símbolo representa "${ler[c]}"?`,symOf(c),['∧','∨','→','↔'].filter(x=>x!==symOf(c)).concat(['¬']),{steps:[`"${ler[c]}" é ${symOf(c)}.`],hint:'Lembre a tabela de símbolos.'})},
   r=>{const [a,b]=sample(r,DIA,2);const c=r.pick(['and','or','imp','iff']);const t=NLC(c,'p','q');const ok=NLC(c,a.t,b.t);const others=['and','or','imp','iff'].filter(x=>x!==c).map(x=>NLC(x,a.t,b.t));return choice(r,`Se p: "${a.t}" e q: "${b.t}", qual frase é "p ${symOf(c)} q"?`,cap(ok)+'.',others.map(o=>cap(o)+'.'),{steps:[`${symOf(c)} corresponde a "${NLC(c,'p','q')}".`],hint:'Troque p e q pelas frases.'})} ],
 [ r=>{const a=r.pick(DIA),b=r.pick(DIA.filter(x=>x!==a));const comp=r.bool();const s=comp?cap(NLC(r.pick(['and','or']),a.t,b.t)):cap(a.t);return sn(`Esta proposição é composta?\n"${s}."`,comp,{steps:[comp?'Há dois pedaços ligados por um conectivo: composta.':'Há uma única informação: simples.'],hint:'Quantas informações há?'})},
   r=>{const s=r.pick(FATOS)[0];return sn(`Esta proposição é composta?\n"${s}"`,false,{steps:['Há uma só informação: simples.'],hint:'Procure conectivos.'})},
   r=>{const [a,b]=[arithAtom(r,r.bool()),arithAtom(r,r.bool())];const comp=r.bool();const s=comp?cap(NLC(r.pick(['and','or','imp']),a.t,b.t)):cap(a.t);return sn(`Esta proposição é composta?\n"${s}."`,comp,{steps:[comp?'Duas informações ligadas por conectivo: composta.':'Uma única informação: simples.'],hint:'Conte as informações.'})} ],
 [ r=>{const [a,b]=sample(r,DIA,2);const c=r.pick(['and','or','imp','iff']);const ok=`p ${symOf(c)} q`;const w=['and','or','imp','iff'].filter(x=>x!==c).map(x=>`p ${symOf(x)} q`);return choice(r,`Com p: "${a.t}" e q: "${b.t}", como escrever "${cap(NLC(c,a.t,b.t))}"?`,ok,w,{steps:['Troque as frases por p e q e o conectivo pelo símbolo.'],hint:'Ache o conectivo.'})},
   r=>{const [a,b]=sample(r,DIA,2);return choice(r,`Com p: "${a.t}" e q: "${b.t}", como escrever "${cap(a.n)} e ${b.t}"?`,'¬p ∧ q',['¬(p ∧ q)','p ∧ ¬q','¬p ∨ q'],{steps:['"Não" só nega "'+a.t+'", então fica ¬p.','Depois o "e": ¬p ∧ q.'],hint:'O "não" vale só para a primeira parte.'})},
   r=>{const [a,b]=sample(r,DIA,2);return choice(r,`Com p: "${a.t}" e q: "${b.t}", como escrever "Não é verdade que ${a.t} e ${b.t}"?`,'¬(p ∧ q)',['¬p ∧ q','¬p ∧ ¬q','p ∧ ¬q'],{steps:['"Não é verdade que" vale para a frase inteira: use parênteses.'],hint:'A negação vale para tudo.'})} ],
];
