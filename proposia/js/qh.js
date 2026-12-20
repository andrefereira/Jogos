import {shuffle} from './rng.js';
// Ajudantes para montar questões. Toda questão tem: kind, text, answer, steps (resolução em passos), hint.
export const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
export function choice(rng,text,correct,wrongs,extra={}){
  const seen=new Set([correct]),w=[];
  for(const x of wrongs){if(!seen.has(x)){seen.add(x);w.push(x)}}
  if(w.length<1)throw new Error('poucas alternativas: '+text);
  const options=shuffle(rng,[correct,...w.slice(0,3)]);
  return {kind:'choice',text,options,answer:options.indexOf(correct),steps:[],hint:'',...extra};
}
export function vf(text,truth,extra={}){ // Verdadeira/Falsa em ordem fixa
  return {kind:'choice',text,options:['Verdadeira','Falsa'],answer:truth?0:1,steps:[],hint:'',...extra};
}
export function sn(text,yes,extra={}){ // Sim/Não
  return {kind:'choice',text,options:['Sim','Não'],answer:yes?0:1,steps:[],hint:'',...extra};
}
export function seq(text,answer,extra={}){return {kind:'seq',text,answer,steps:[],hint:'',...extra}}
export function num(text,answer,extra={}){return {kind:'num',text,answer,steps:[],hint:'',...extra}}
export const VF=b=>b?'V':'F';
export const VFword=b=>b?'verdadeira':'falsa';
// Aritmética: proposições com valor-verdade conhecido, sorteadas.
export function arithAtom(rng,truth){
  const k=rng.int(0,4);let t,n,v,w;
  if(k===0){const a=rng.int(3,19),b=rng.int(2,15),c=a+b;let x=c;if(!truth){x=c+rng.pick([-3,-2,-1,1,2,3,4])}t=`${a} + ${b} = ${x}`;n=`${a} + ${b} ≠ ${x}`;v=x===c;w=[`${a} + ${b} = ${x+1}`,`${a} + ${b} < ${x}`,`${a} + ${b} > ${x+2}`]}
  else if(k===1){const a=rng.int(2,9),b=rng.int(2,9),c=a*b;let x=c;if(!truth)x=c+rng.pick([-2,-1,1,2,3]);t=`${a} × ${b} = ${x}`;n=`${a} × ${b} ≠ ${x}`;v=x===c;w=[`${a} × ${b} = ${x+1}`,`${a} × ${b} < ${x}`,`${a} + ${b} = ${x}`]}
  else if(k===2){let a=rng.int(5,40),b=rng.int(5,40);while(a===b)b=rng.int(5,40);const big=Math.max(a,b),sm=Math.min(a,b);if(truth){t=`${big} > ${sm}`;n=`${big} ≤ ${sm}`;v=true;w=[`${big} < ${sm}`,`${big} = ${sm}`,`${big} ≥ ${sm}`]}else{t=`${sm} > ${big}`;n=`${sm} ≤ ${big}`;v=false;w=[`${sm} < ${big}`,`${sm} = ${big}`,`${sm} ≥ ${big}`]}}
  else if(k===3){let a=rng.int(2,60);const par=a%2===0;const wantPar=truth?par:!par;t=`${a} é ${wantPar?'par':'ímpar'}`;n=`${a} é ${wantPar?'ímpar':'par'}`;v=truth;w=[`${a+1} é ${wantPar?'ímpar':'par'}`,`${a} é múltiplo de 3`,`${a} é maior que ${a+1}`]}
  else{const d=rng.pick([3,4,5,6,7]);let m=d*rng.int(2,9);if(!truth)m+=rng.int(1,d-1);t=`${m} é múltiplo de ${d}`;n=`${m} não é múltiplo de ${d}`;v=m%d===0;w=[`${m} é múltiplo de ${d+1}`,`${m} é divisor de ${d}`,`${m} é menor que ${d}`]}
  return {t,n,v,w};
}
export function renderNL(f,atoms){ // fórmulas com operandos "literais" (variável ou negação de variável)
  const lit=x=>x.t==='v'?atoms[x.n].t:x.t==='n'&&x.a.t==='v'?atoms[x.a.n].n:null;
  if(f.t==='v'||f.t==='n')return lit(f)??(()=>{throw new Error('NL: literal esperado')})();
  const A=lit(f.a),B=lit(f.b);if(A==null||B==null)throw new Error('NL: operandos devem ser literais');
  return f.t==='a'?`${A} e ${B}`:f.t==='o'?`${A} ou ${B}`:f.t==='i'?`se ${A}, então ${B}`:`${A} se, e somente se, ${B}`;
}
export const CONN={and:{sym:'∧',nome:'conjunção',t:'a'},or:{sym:'∨',nome:'disjunção',t:'o'},imp:{sym:'→',nome:'condicional',t:'i'},iff:{sym:'↔',nome:'bicondicional',t:'e'}};
