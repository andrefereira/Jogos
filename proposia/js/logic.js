// Lógica proposicional: fórmulas, avaliação, tabelas, validade. Usado para GERAR e CONFERIR as questões.
export const V=n=>({t:'v',n});
export const Not=a=>({t:'n',a});
export const And=(a,b)=>({t:'a',a,b});
export const Or=(a,b)=>({t:'o',a,b});
export const Imp=(a,b)=>({t:'i',a,b});
export const Iff=(a,b)=>({t:'e',a,b});
export const OPS={a:'∧',o:'∨',i:'→',e:'↔'};
export function ev(f,env){
  switch(f.t){
    case 'v':if(!(f.n in env))throw new Error('var sem valor '+f.n);return env[f.n];
    case 'n':return !ev(f.a,env);
    case 'a':return ev(f.a,env)&&ev(f.b,env);
    case 'o':return ev(f.a,env)||ev(f.b,env);
    case 'i':return !ev(f.a,env)||ev(f.b,env);
    case 'e':return ev(f.a,env)===ev(f.b,env);
  }
}
export function vars(f){const s=new Set();(function w(x){if(x.t==='v')s.add(x.n);else{w(x.a);if(x.b)w(x.b)}})(f);return [...s].sort()}
export function varsOf(fs){return [...new Set(fs.flatMap(vars))].sort()}
export function show(f,top=true){
  if(f.t==='v')return f.n;
  if(f.t==='n')return '¬'+show(f.a,false);
  const s=show(f.a,false)+' '+OPS[f.t]+' '+show(f.b,false);
  return top?s:'('+s+')';
}
export function eq(f,g){return JSON.stringify(f)===JSON.stringify(g)}
export function subst(f,map){
  if(f.t==='v')return map[f.n]||f;
  if(f.t==='n')return Not(subst(f.a,map));
  return {t:f.t,a:subst(f.a,map),b:subst(f.b,map)};
}
export function envs(vs){const n=vs.length,out=[];for(let i=0;i<(1<<n);i++){const e={};vs.forEach((v,k)=>{e[v]=((i>>(n-1-k))&1)===0});out.push(e)}return out}
export const column=(f,vs=vars(f))=>envs(vs).map(e=>ev(f,e));
export const L=b=>b?'V':'F';
export const colStr=c=>c.map(L).join('');
export function classify(f){const c=column(f);return c.every(x=>x)?'taut':c.every(x=>!x)?'contr':'cont'}
export function entails(prem,concl){
  const vs=varsOf([...prem,concl]);
  return envs(vs).every(e=>!prem.every(p=>ev(p,e))||ev(concl,e));
}
export function counterexamples(prem,concl){
  const vs=varsOf([...prem,concl]);
  return envs(vs).filter(e=>prem.every(p=>ev(p,e))&&!ev(concl,e));
}
export function equiv(a,b){const vs=varsOf([a,b]);return envs(vs).every(e=>ev(a,e)===ev(b,e))}
// ---- leitor de fórmulas (usado nos testes para conferir o que é exibido) ----
export function parse(str){
  const toks=str.replace(/\s+/g,'').split('').filter(Boolean);let i=0;
  const peek=()=>toks[i],next=()=>toks[i++];
  function pE(){let a=pI();while(peek()==='↔'){next();a=Iff(a,pI())}return a}
  function pI(){const a=pO();if(peek()==='→'){next();return Imp(a,pI())}return a}
  function pO(){let a=pA();while(peek()==='∨'){next();a=Or(a,pA())}return a}
  function pA(){let a=pN();while(peek()==='∧'){next();a=And(a,pN())}return a}
  function pN(){if(peek()==='¬'){next();return Not(pN())}if(peek()==='('){next();const a=pE();if(next()!==')')throw new Error('falta )');return a}const c=next();if(!/[a-z]/.test(c||''))throw new Error('símbolo inesperado '+c);return V(c)}
  const f=pE();if(i<toks.length)throw new Error('sobrou texto em '+str);return f;
}
// ---- casamento de padrões (para reconhecer regras de inferência) ----
export function match(pat,f,b={}){
  if(pat.t==='v'){if(pat.n in b)return eq(b[pat.n],f)?b:null;return {...b,[pat.n]:f}}
  if(pat.t!==f.t)return null;
  let r=match(pat.a,f.a,b);if(!r)return null;
  if(pat.b){r=match(pat.b,f.b,r);if(!r)return null}
  return r;
}
