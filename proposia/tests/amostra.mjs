import {BLOCKS} from '../js/content.js';import {makeRng} from '../js/rng.js';
const ids=process.argv.slice(2).map(Number);
for(const id of ids){BLOCKS[id].forEach((blk,bi)=>{const vi=bi%3;const q=blk[vi](makeRng('amostra'+id+bi));console.log(`\n=== hab ${id} bloco ${bi} var ${vi} [${q.kind}]\n${q.text}`);if(q.options)q.options.forEach((o,i)=>console.log(`  ${i===q.answer?'✔':' '} ${o}`));else console.log('  resp:',q.answer);console.log('  passos:',q.steps.join(' | '))})}
