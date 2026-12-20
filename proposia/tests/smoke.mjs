import {B as B1} from '../js/gen_basic.js';import {B as B2} from '../js/gen_conn.js';
import {makeRng} from '../js/rng.js';
const B={...B1,...B2};let n=0;
for(const id in B){if(B[id].length!==4)throw new Error('blocos '+id);B[id].forEach((blk,bi)=>{if(blk.length<3)throw new Error('variantes '+id);blk.forEach((v,vi)=>{for(let s=0;s<50;s++){const q=v(makeRng('x'+s));n++;if(!q.text)throw new Error('sem texto '+id)}})})}
console.log('ok',n);console.log(B[8][3][0](makeRng(2)));
const {B:B3}=await import('../js/gen_tables.js');
for(const id in B3){if(B3[id].length!==4)throw new Error('blocos '+id);B3[id].forEach((blk,bi)=>{if(blk.length<3)throw new Error('variantes '+id+'/'+bi+' '+blk.length);blk.forEach((v,vi)=>{for(let s=0;s<60;s++){let q;try{q=v(makeRng('x'+s))}catch(e){throw new Error(`falha ${id}/${bi}/${vi}: ${e.message}`)}if(!q||!q.text)throw new Error('sem texto '+id+'/'+bi+'/'+vi)}})})}
console.log('tabelas ok');
const {B:B4}=await import('../js/gen_rules.js');
for(const id in B4){if(B4[id].length!==4)throw new Error('blocos '+id);B4[id].forEach((blk,bi)=>{if(blk.length<3)throw new Error('variantes '+id+'/'+bi+' '+blk.length);blk.forEach((v,vi)=>{for(let s=0;s<60;s++){let q;try{q=v(makeRng('x'+s))}catch(e){throw new Error(`falha ${id}/${bi}/${vi} seed ${s}: ${e.message}`)}if(!q||!q.text)throw new Error('sem texto '+id+'/'+bi+'/'+vi)}})})}
console.log('regras ok');console.log(B4[22][3][0](makeRng(7)).text);
const {B:B5,TPL,checkTpl,derivable}=await import('../js/gen_proofs.js');
for(const k in TPL)checkTpl(TPL[k]);
for(const id in B5){if(B5[id].length!==4)throw new Error('blocos '+id);B5[id].forEach((blk,bi)=>{if(blk.length<3)throw new Error('variantes '+id+'/'+bi);blk.forEach((v,vi)=>{for(let s=0;s<60;s++){let q;try{q=v(makeRng('x'+s))}catch(e){throw new Error(`falha ${id}/${bi}/${vi} seed ${s}: ${e.message}`)}if(!q||!q.text)throw new Error('sem texto')}})})}
console.log('provas ok');console.log(B5[33][1][0](makeRng(3)).text);
const {B:B6}=await import('../js/gen_args.js');
for(const id in B6){if(B6[id].length!==4)throw new Error('blocos '+id);B6[id].forEach((blk,bi)=>{if(blk.length<3)throw new Error('variantes '+id+'/'+bi);blk.forEach((v,vi)=>{for(let s=0;s<60;s++){let q;try{q=v(makeRng('x'+s))}catch(e){throw new Error(`falha ${id}/${bi}/${vi} seed ${s}: ${e.message}`)}if(!q||!q.text)throw new Error('sem texto')}})})}
console.log('args ok');
