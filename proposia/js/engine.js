// Motor adaptativo: domínio por habilidade, desbloqueios, missões sorteadas, correção flexível, XP e moeda.
import {makeRng,hashSeed,shuffle} from './rng.js';
import {SKILLS,WORLDS,skillById,worldSkills} from './skills.js';
import {BLOCKS} from './content.js';
export const RULE={acerto:10,ajuda:5,erro:-8,desbloqueio:60,guiado:50,dominada:80,portal:60,perfeita:20,missaoTam:5,recentes:2};
export function newState(student={id:'demo',name:'Aluno',turma:'Demonstração'}){
  return {v:1,student,mastery:{},recent:{},xp:0,coins:0,missions:0,log:[],bought:[],equipped:{},pos:{},fog:{},settings:{sound:true,lang:'pt'},errors:{streak:0}};
}
export const mastery=(st,id)=>st.mastery[id]||0;
export const clamp=(x,a=0,b=100)=>Math.max(a,Math.min(b,x));
export const level=m=>m>=RULE.dominada?'dominada':m<RULE.guiado?'guiado':'normal';
export function worldAvg(st,w){const ss=worldSkills(w);return ss.reduce((a,s)=>a+mastery(st,s.id),0)/ss.length}
export function portalOpen(st,w){return w<=1||worldAvg(st,w-1)>=RULE.portal}
export function missing(st,id){const s=skillById(id);return s.prereq.filter(p=>mastery(st,p)<RULE.desbloqueio).map(skillById)}
export function unlocked(st,id){const s=skillById(id);return portalOpen(st,s.mundo)&&missing(st,id).length===0}
export function addXP(st,n){st.xp=Math.max(st.xp,st.xp+Math.max(0,n))} // XP nunca diminui
export function spend(st,price){if(price<0||st.coins<price)return false;st.coins-=price;return true} // gastar só mexe na moeda
export function gainFor(correct,helped){return correct?(helped?RULE.ajuda:RULE.acerto):0}
export function applyAnswer(st,skillId,{correct,helped=false}){
  const d=correct?(helped?RULE.ajuda:RULE.acerto):RULE.erro;
  st.mastery[skillId]=clamp(mastery(st,skillId)+d);
  const g=gainFor(correct,helped);st.coins+=g;addXP(st,g);
  st.errors.streak=correct?0:st.errors.streak+1;
  return {delta:d,gain:g};
}
// ---- correção flexível ----
const VFMAP=[[/verdadeir[oa]s?/g,'V'],[/falso?s?|falsa?s?/g,'F']];
export function normSeq(s){let t=String(s).toLowerCase();for(const [re,v] of VFMAP)t=t.replace(re,v.toLowerCase());return t.replace(/[^vf]/g,'').toUpperCase()}
export function parseNum(s){const t=String(s).trim().replace(/\s/g,'').replace(',','.');if(!/^-?\d+(\.\d+)?$/.test(t))return NaN;return Number(t)}
export function checkAnswer(q,resp){
  if(q.kind==='choice')return Number(resp)===q.answer;
  if(q.kind==='seq')return normSeq(resp)===normSeq(q.answer);
  if(q.kind==='num')return parseNum(resp)===Number(q.answer);
  throw new Error('tipo de questão desconhecido');
}
// ---- missões ----
export function nBlocks(skillId){return BLOCKS[skillId].length}
export function pickVariant(st,skillId,block,rng){
  const vs=BLOCKS[skillId][block];const key=`${skillId}:${block}`;const rec=st.recent[key]||[];
  let cand=vs.map((_,i)=>i).filter(i=>!rec.includes(i));if(!cand.length)cand=vs.map((_,i)=>i);
  return rng.pick(cand);
}
function reviewSkill(st,skillId,rng){
  const pool=SKILLS.filter(s=>s.id!==skillId&&mastery(st,s.id)>0&&unlocked(st,s.id)).sort((a,b)=>mastery(st,a.id)-mastery(st,b.id)).slice(0,3);
  return pool.length?rng.pick(pool).id:skillId;
}
export function buildMission(st,skillId,seed){
  seed=seed??(String(Math.random())+Date.now());
  const rng=makeRng(hashSeed(`${st.student.id}|${skillId}|${st.missions}|${seed}`));
  const items=[];const used=new Set();
  const nb=nBlocks(skillId);
  for(let b=0;b<nb;b++){const v=pickVariant(st,skillId,b,rng);items.push({skill:skillId,block:b,variant:v,review:false});used.add(`${skillId}:${b}:${v}`)}
  // revisão
  const rs=reviewSkill(st,skillId,rng);const rb=rng.int(0,nBlocks(rs)-1);let rv=pickVariant(st,rs,rb,rng);
  if(used.has(`${rs}:${rb}:${rv}`)){const n=BLOCKS[rs][rb].length;rv=(rv+1)%n}
  items.push({skill:rs,block:rb,variant:rv,review:true});
  const order=shuffle(rng,items.slice(0,nb)).concat(items.slice(nb)); // blocos embaralhados; revisão no fim
  const qs=order.map((it,i)=>{const qrng=makeRng(hashSeed(`${seed}|${st.student.id}|${it.skill}|${it.block}|${it.variant}|${i}`));return {...it,q:BLOCKS[it.skill][it.block][it.variant](qrng)}});
  return {skill:skillId,seed,questions:qs,guided:mastery(st,skillId)<RULE.guiado,answers:[]};
}
export function finishMission(st,m){
  // guarda as variantes vistas (para não repetir logo em seguida)
  for(const it of m.questions){const key=`${it.skill}:${it.block}`;const rec=st.recent[key]||[];st.recent[key]=[...rec,it.variant].slice(-RULE.recentes)}
  st.missions++;
  const right=m.answers.filter(a=>a.correct).length;const total=m.questions.length;
  const perfect=right===total&&m.answers.every(a=>!a.helped);
  let bonus=0;if(perfect){bonus=RULE.perfeita;st.coins+=bonus;addXP(st,bonus)}
  const res={right,total,perfect,bonus,study:shouldStudy(m)};
  st.log.push({t:Date.now(),skill:m.skill,right,total});if(st.log.length>200)st.log.shift();
  return res;
}
// sugestão de estudar a aula: 2 erros seguidos, 3 numa missão ou menos de 60% de acertos
export function shouldStudy(m){
  const a=m.answers;if(!a.length)return null;
  let run=0,maxRun=0;for(const x of a){run=x.correct?0:run+1;maxRun=Math.max(maxRun,run)}
  const wrong=a.filter(x=>!x.correct).length;const pct=a.filter(x=>x.correct).length/a.length;
  if(maxRun>=2)return 'dois erros seguidos';if(wrong>=3)return 'três erros na missão';if(pct<0.6&&a.length>=3)return 'menos de 60% de acertos';return null;
}
// missão do dia: a habilidade liberada com menor domínio abaixo de 80, preferindo as já iniciadas
export function dailyMission(st){
  const open=SKILLS.filter(s=>unlocked(st,s.id)&&mastery(st,s.id)<RULE.dominada);
  if(!open.length)return null;
  const started=open.filter(s=>mastery(st,s.id)>0);const pool=started.length?started:open;
  return pool.sort((a,b)=>mastery(st,a.id)-mastery(st,b.id)||a.id-b.id)[0];
}
