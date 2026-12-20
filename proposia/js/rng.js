// Gerador de números aleatórios com semente (mulberry32). Mesma semente = mesma sequência.
export function hashSeed(s){let h=2166136261>>>0;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
export function makeRng(seed){
  let a=(typeof seed==='string'?hashSeed(seed):seed)>>>0;
  const r=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
  r.int=(lo,hi)=>lo+Math.floor(r()*(hi-lo+1));
  r.pick=a=>a[Math.floor(r()*a.length)];
  r.bool=()=>r()<0.5;
  return r;
}
export function shuffle(rng,arr){const b=[...arr];for(let i=b.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
export function sample(rng,arr,n){return shuffle(rng,arr).slice(0,n)}
