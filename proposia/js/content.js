import {B as b1} from './gen_basic.js';
import {B as b2} from './gen_conn.js';
import {B as b3} from './gen_tables.js';
import {B as b4} from './gen_args.js';
import {B as b5} from './gen_rules.js';
import {B as b6} from './gen_proofs.js';
// BLOCKS[habilidade] = lista de blocos; cada bloco = lista de variantes (funções que sorteiam e devolvem uma questão)
export const BLOCKS={...b1,...b2,...b3,...b4,...b5,...b6};
