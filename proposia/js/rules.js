import {V,Not,And,Or,Imp,Iff,match,entails,show} from './logic.js';
const p=V('p'),q=V('q'),r=V('r'),s=V('s');
// Regras de inferência do livro (ferramentas do Mestre Inferêncio) e imitações que parecem regras mas não são (falácias).
export const RULES={
  MP:{nome:'Modus Ponens',ponte:'Ponte do Afirmar',prem:[Imp(p,q),p],concl:q,licao:22},
  MT:{nome:'Modus Tollens',ponte:'Ponte do Negar',prem:[Imp(p,q),Not(q)],concl:Not(p),licao:23},
  HS:{nome:'Silogismo Hipotético',ponte:'Ponte Encadeada',prem:[Imp(p,q),Imp(q,r)],concl:Imp(p,r),licao:25},
  DS:{nome:'Silogismo Disjuntivo',ponte:'Ponte da Eliminação',prem:[Or(p,q),Not(p)],concl:q,licao:26},
  SIMP:{nome:'Simplificação',ponte:'Ponte da Separação',prem:[And(p,q)],concl:p,licao:27},
  CONJ:{nome:'Conjunção',ponte:'Ponte da União',prem:[p,q],concl:And(p,q),licao:28},
  ADD:{nome:'Adição',ponte:'Ponte do Sorvete',prem:[p],concl:Or(p,q),licao:29},
  DC:{nome:'Dilema Construtivo',ponte:'Ponte das Duas Estradas',prem:[Imp(p,q),Imp(r,s),Or(p,r)],concl:Or(q,s),licao:30},
};
// Falácias: mesma "cara" de uma regra, mas a ponte cai.
export const FALACIAS={
  AC:{nome:'Afirmar o consequente',prem:[Imp(p,q),q],concl:p,imita:'MP'},
  NA:{nome:'Negar o antecedente',prem:[Imp(p,q),Not(p)],concl:Not(q),imita:'MT'},
  DSX:{nome:'Afirmar um lado do "ou"',prem:[Or(p,q),p],concl:Not(q),imita:'DS'},
  SIMPX:{nome:'Juntar sem ter os dois',prem:[p],concl:And(p,q),imita:'CONJ'},
  HSX:{nome:'Elo trocado',prem:[Imp(p,q),Imp(r,q)],concl:Imp(p,r),imita:'HS'},
};
export const RULE_KEYS=Object.keys(RULES);
// Conclusões "parecidas" mas inválidas, para servir de alternativas erradas, por regra.
export const WRONG_CONCL={
  MP:[p,Not(q),Not(p),Imp(q,p),And(Not(p),q),Or(Not(q),r)],
  MT:[Not(q),q,p,Imp(Not(q),p),And(p,Not(q)),Or(p,q)],
  HS:[Imp(r,p),Imp(q,p),Imp(p,Not(r)),And(p,r),Imp(r,q),Or(p,r)],
  DS:[p,Not(q),And(p,q),Not(p),Imp(q,p),Iff(p,q)],
  SIMP:[Not(p),Not(q),And(Not(p),q),Imp(p,Not(q)),And(q,Not(p)),Iff(p,Not(q))],
  CONJ:[And(Not(p),q),And(p,Not(q)),Or(Not(p),Not(q)),Not(And(p,q)),Not(p),Iff(p,Not(q))],
  ADD:[And(p,q),q,Not(p),Imp(p,q),And(Not(p),q),Iff(p,q)],
  DC:[And(q,s),Imp(q,s),And(p,s),Or(Not(q),Not(s)),And(Not(q),s),Imp(s,q)],
};
export function instance(key,map){ // aplica uma substituição de variáveis
  const sub=(f)=>f.t==='v'?(map[f.n]||f):f.t==='n'?Not(sub(f.a)):{t:f.t,a:sub(f.a),b:sub(f.b)};
  const R=RULES[key];return {prem:R.prem.map(sub),concl:sub(R.concl)};
}
// Quais regras casam EXATAMENTE (mesma ordem das premissas) com este argumento?
export function rulesMatching(prem,concl){
  const out=[];
  for(const k of RULE_KEYS){const R=RULES[k];if(R.prem.length!==prem.length)continue;
    let b={};let ok=true;
    for(let i=0;i<prem.length&&ok;i++){b=match(R.prem[i],prem[i],b);if(!b)ok=false}
    if(ok&&match(R.concl,concl,b))out.push(k);}
  return out;
}
export function sanityRules(){ // as regras do livro precisam ser válidas e as falácias, inválidas
  for(const k of RULE_KEYS){if(!entails(RULES[k].prem,RULES[k].concl))throw new Error('regra inválida '+k)}
  for(const k in FALACIAS){if(entails(FALACIAS[k].prem,FALACIAS[k].concl))throw new Error('falácia válida? '+k)}
}
