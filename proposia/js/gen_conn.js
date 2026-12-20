// Habilidades 6 a 9: conjunção, disjunção, condicional e bicondicional (um gerador só, parametrizado pelo conectivo).
import {V,Not,And,Or,Imp,Iff,ev,show,column,colStr,envs} from './logic.js';
import {choice,vf,sn,seq,cap,arithAtom,VF,VFword,CONN,renderNL} from './qh.js';
import {shuffle,sample} from './rng.js';
import {DIA,PROMESSAS} from './bank.js';
const p=V('p'),q=V('q');
const REGRA={
 and:'∧ ("e") só é V quando as DUAS partes são V. O General E é exigente!',
 or:'∨ ("ou") só é F quando as DUAS partes são F. O Senhor OU é tranquilo: basta uma feliz.',
 imp:'→ ("se... então") só é F quando p é V e q é F: a promessa foi quebrada.',
 iff:'↔ ("se, e somente se") é V quando p e q têm o MESMO valor; e é F quando são diferentes.',
};
const F=c=>(a,b)=>({and:And,or:Or,imp:Imp,iff:Iff}[c])(a,b);
const PAIRS=[[true,true],[true,false],[false,true],[false,false]];
const lab=([a,b])=>`p=${VF(a)}, q=${VF(b)}`;
function conn(c){
  const sy=CONN[c].sym,mk=F(c);
  const val=(a,b)=>ev(mk(p,q),{p:a,q:b});
  const stepsVal=(a,b)=>[`p = ${VF(a)} e q = ${VF(b)}.`,REGRA[c],`Logo, p ${sy} q é ${VF(val(a,b))}.`];
  const nl=(A,B)=>c==='and'?`${A} e ${B}`:c==='or'?`${A} ou ${B}`:c==='imp'?`se ${A}, então ${B}`:`${A} se, e somente se, ${B}`;
  const blocks=[];
  // ---- bloco 1: calcular o valor ----
  blocks.push([
    r=>{const a=r.bool(),b=r.bool();return vf(`Dados V(p) = ${VF(a)} e V(q) = ${VF(b)}, qual é o valor de p ${sy} q?`,val(a,b),{steps:stepsVal(a,b),hint:REGRA[c]})},
    r=>{const a=r.bool(),b=r.bool(),na=r.bool(),nb=r.bool();const f=mk(na?Not(p):p,nb?Not(q):q);const e={p:a,q:b};const t=ev(f,e);
        return vf(`Dados V(p) = ${VF(a)} e V(q) = ${VF(b)}, qual é o valor de ${show(f)}?`,t,{steps:[`${na?'¬p':'p'} = ${VF(na?!a:a)}.`,`${nb?'¬q':'q'} = ${VF(nb?!b:b)}.`,REGRA[c],`Resultado: ${VF(t)}.`],hint:'Resolva as negações primeiro.'})},
    r=>{const [A,B]=sample(r,DIA,2);const a=r.bool(),b=r.bool();const s=cap(nl(A.t,B.t));const t=val(a,b);
        return vf(`Hoje: ${a?A.t:A.n}; ${b?B.t:B.n}.\nA proposição "${s}." é...`,t,{steps:[`A primeira parte é ${VFword(a)}; a segunda é ${VFword(b)}.`,REGRA[c]],hint:REGRA[c]})} ]);
  // ---- bloco 2: informação parcial ----
  const partial=(r)=>{ // sorteia (t,a) em que q fica determinado
    const opts=[];for(const t of [true,false])for(const a of [true,false]){const qs=[true,false].filter(b=>val(a,b)===t);if(qs.length===1)opts.push({t,a,qv:qs[0]})}
    return r.pick(opts)};
  blocks.push([
    r=>{const o=partial(r);return vf(`Sabemos que p ${sy} q é ${VFword(o.t)} e que p é ${VFword(o.a)}. Então q é...`,o.qv,{steps:[REGRA[c],`Com p ${VF(o.a)} e p ${sy} q ${VF(o.t)}, o único valor possível para q é ${VF(o.qv)}.`],hint:'Teste V e F para q e veja qual cabe.'})},
    r=>{const o=partial(r);return vf(`Sabemos que p ${sy} q é ${VFword(o.t)} e que ¬p é ${VFword(!o.a)}. Então q é...`,o.qv,{steps:[`¬p é ${VF(!o.a)}, então p é ${VF(o.a)}.`,REGRA[c],`Então q é ${VF(o.qv)}.`],hint:'Primeiro descubra o valor de p.'})},
    r=>{const o=partial(r);const [A,B]=sample(r,DIA,2);return vf(`A proposição "${cap(nl(A.t,B.t))}." é ${VFword(o.t)}. Sabemos que ${o.a?A.t:A.n}. Então é verdade que ${B.t}?`,o.qv,{steps:[REGRA[c],`Só é possível que "${B.t}" seja ${VFword(o.qv)}.`],hint:'Teste os dois valores da segunda parte.'})} ]);
  // ---- bloco 3: tabela ----
  const colOf=(f)=>colStr(column(f,['p','q']));
  blocks.push([
    r=>seq(`Complete a coluna de p ${sy} q, nas linhas na ordem VV, VF, FV, FF (escreva 4 letras).`,colOf(mk(p,q)),{steps:PAIRS.map(([a,b])=>`${lab([a,b])}: ${VF(val(a,b))}.`),hint:REGRA[c]}),
    r=>{const side=r.bool();const f=side?mk(Not(p),q):mk(p,Not(q));return seq(`Complete a coluna de ${show(f)}, nas linhas na ordem VV, VF, FV, FF (4 letras).`,colOf(f),{steps:PAIRS.map(([a,b])=>`${lab([a,b])}: ${VF(ev(f,{p:a,q:b}))}.`),hint:'Faça primeiro a coluna da negação.'})},
    r=>{const k=column(mk(p,q),['p','q']).filter(x=>x).length;return choice(r,`Na tabela de p ${sy} q (4 linhas), em quantas linhas o resultado é V?`,String(k),['0','1','2','3','4'].filter(x=>x!==String(k)),{steps:PAIRS.map(([a,b])=>`${lab([a,b])}: ${VF(val(a,b))}.`),hint:REGRA[c]})} ]);
  // ---- bloco 4: situações ----
  const b4=[];
  if(c==='imp'){
    b4.push(r=>{const P=r.pick(PROMESSAS);const k=r.pick(['VV','VF','FV','FF']);const broken=k==='VF';return sn(`${cap(P.q)} fez esta promessa: "${P.p}"\nO que aconteceu: ${P.s[k]}\nA promessa foi cumprida (a proposição é verdadeira)?`,!broken,{steps:['A promessa só é quebrada se o combinado foi cumprido e o resultado não veio.',broken?'Foi exatamente isso: promessa quebrada, proposição falsa.':'Isso não quebra a promessa: a proposição é verdadeira.'],hint:'Só quebra quando V → F.'})});
  } else {
    b4.push(r=>{const [x,y]=[arithAtom(r,r.bool()),arithAtom(r,r.bool())];const t=val(x.v,y.v);return vf(`Sejam p: "${x.t}" e q: "${y.t}".\nQual é o valor de p ${sy} q?`,t,{steps:[`p é ${VFword(x.v)} e q é ${VFword(y.v)}.`,REGRA[c]],hint:'Descubra o valor de p e de q primeiro.'})});
  }
  b4.push(r=>{const [A,B]=sample(r,DIA,2);const a=r.bool(),b=r.bool();const s1=cap(nl(A.t,B.t)),f2=r.pick(['and','or','imp','iff'].filter(x=>x!==c));const s2=cap(({and:`${A.t} e ${B.t}`,or:`${A.t} ou ${B.t}`,imp:`se ${A.t}, então ${B.t}`,iff:`${A.t} se, e somente se, ${B.t}`})[f2]);
      const v2=ev(F(f2)(p,q),{p:a,q:b}),v1=val(a,b);const n=(v1?1:0)+(v2?1:0);
      return {kind:'choice',text:`Hoje: ${a?A.t:A.n}; ${b?B.t:B.n}.\nQuantas destas proposições são verdadeiras?\n1) ${s1}.\n2) ${s2}.`,options:['0','1','2'],answer:n,steps:[`1) é ${VFword(v1)}.`,`2) é ${VFword(v2)}.`],hint:'Julgue cada uma separadamente.'}});
  b4.push(r=>{const [x,y]=[arithAtom(r,r.bool()),arithAtom(r,r.bool())];const a=ev(Not(p),{p:x.v});const f=mk(Not(p),q);const t=ev(f,{p:x.v,q:y.v});return vf(`Sejam p: "${x.t}" e q: "${y.t}".\nQual é o valor de ${show(f)}?`,t,{steps:[`p é ${VFword(x.v)}, então ¬p é ${VFword(!x.v)}.`,`q é ${VFword(y.v)}.`,REGRA[c]],hint:'Calcule p, q e a negação.'})});
  blocks.push(b4);
  return blocks;
}
export const B={6:conn('and'),7:conn('or'),8:conn('imp'),9:conn('iff')};
