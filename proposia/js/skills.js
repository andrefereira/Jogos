// Mundos, habilidades e lugares. Cada habilidade vem de uma lição da apostila e de um joguinho original.
export const MOEDA={nome:'Verdade',simbolo:'V',plural:'Verdades'};
export const WORLDS=[
 {id:1,nome:'Proposia',tema:'Conhecendo as Proposições',cenario:'pais',escola:{nome:'Departamento de Imigração',guia:'Senhor x'},loja:{nome:'Ateliê da Praça',dono:'Governador de Proposia'},portal:'Portal da Colina',volume:'Volume 1, Parte I'},
 {id:2,nome:'Colinas e Vales',tema:'Tabelas, Tautologias e Contradições',cenario:'colinas',escola:{nome:'Oficina do Mestre Construtor',guia:'Mestre Construtor de Tabelas'},loja:{nome:'Feira da Planície',dono:'Senhor OU'},portal:'Portal do Rio',volume:'Volume 1, Parte II'},
 {id:3,nome:'Rio do Raciocínio',tema:'A Ponte do Raciocínio',cenario:'rio',escola:{nome:'Estaleiro do Mestre Inferêncio',guia:'Mestre Inferêncio'},loja:{nome:'Barraca da Margem',dono:'Mestra de Dança'},portal:'Portal do Canteiro',volume:'Volume 2, início'},
 {id:4,nome:'Canteiro de Obras',tema:'Ferramentas e Provas',cenario:'canteiro',escola:{nome:'Caixa de Ferramentas',guia:'Mestre Inferêncio'},loja:{nome:'Armazém do Canteiro',dono:'Engenheiro Aparência'},portal:'Portal de volta',volume:'Volume 2, final'},
];
// id, mundo, nome, lugar, pré-requisitos, personagem, lição da apostila
const S=(id,mundo,nome,lugar,prereq,quem,licao)=>({id,mundo,nome,lugar,prereq,quem,licao});
export const SKILLS=[
 S(1,1,'Verdadeiro ou falso','Praça Central',[],'Governador de Proposia','I'),
 S(2,1,'O que é proposição','Departamento de Imigração',[1],'Senhor x','II'),
 S(3,1,'Os dois princípios','Posto de Triagem',[2],'Senhor x','III'),
 S(4,1,'A negação','Vale do Espelho Inversor',[3],'Criatura-proposição','IV'),
 S(5,1,'Os conectivos','Biblioteca dos Conectivos',[4],'Senhor x','V'),
 S(6,1,'Conjunção (E)','Quartel do General E',[5],'General E','VI'),
 S(7,1,'Disjunção (OU)','Praia de Proposia',[5],'Senhor OU','VII'),
 S(8,1,'Condicional (se... então)','Cartório das Promessas',[6,7],'Governador de Proposia','VIII'),
 S(9,1,'Bicondicional (↔)','Salão dos Espelhos Gêmeos',[8],'Mestra de Dança','IX'),
 S(10,1,'Tabela de 8 linhas','Ateliê das Tabelas',[9],'Senhor x','X'),
 S(11,1,'Avaliando sem tabela','Fila Urgente do Governador',[10],'Governador de Proposia','XI'),
 S(12,2,'A negação na tabela','Galeria do Espelho',[],'Criatura-proposição','XII'),
 S(13,2,'Parênteses e De Morgan','Rua das Casas com Paredes',[12],'Senhor x','XIII'),
 S(14,2,'O método do Mestre Construtor','Oficina do Mestre Construtor',[13],'Mestre Construtor de Tabelas','XIV'),
 S(15,2,'Tautologias','Colina dos Sempre Felizes',[14],'Criatura-proposição','XV'),
 S(16,2,'Contradições','Vale dos Sempre Tristes',[14],'Criatura-proposição','XVI'),
 S(17,2,'Contingências','Planície do Depende',[15,16],'Criatura-proposição','XVII'),
 S(18,3,'Premissas e conclusão','Margem de Cá',[],'Mestre Inferêncio','XVIII'),
 S(19,3,'Pontes firmes e pontes que caem','Inspeção de Pontes',[18],'Mestre Inferêncio','XIX'),
 S(20,3,'Validade e verdade','Ilha do Meio',[19],'Mestre Inferêncio','XX'),
 S(21,3,'O Código de Proposia','Posto de Tradução',[18],'Senhor x','XXI'),
 S(22,3,'Modus Ponens','Ponte do Afirmar',[20,21],'Mestre Inferêncio','XXII'),
 S(23,3,'Modus Tollens','Ponte do Negar',[22],'Mestre Inferêncio','XXIII'),
 S(24,3,'Falácias','Ateliê do Engenheiro Aparência',[22,23],'Engenheiro Aparência','XXIV'),
 S(25,4,'Silogismo Hipotético','Ponte Encadeada',[],'Mestre Inferêncio','XXV'),
 S(26,4,'Silogismo Disjuntivo','Ponte da Eliminação',[25],'Mestre Inferêncio','XXVI'),
 S(27,4,'Simplificação','Ponte da Separação',[25],'Mestre Inferêncio','XXVII'),
 S(28,4,'Conjunção (regra)','Ponte da União',[27],'Mestre Inferêncio','XXVIII'),
 S(29,4,'Adição','Ponte do Sorvete',[28],'Senhor OU','XXIX'),
 S(30,4,'Dilema Construtivo','Ponte das Duas Estradas',[26,29],'Mestre Inferêncio','XXX'),
 S(31,4,'Caixa de ferramentas','Depósito do Mestre',[30],'Mestre Inferêncio','XXXI'),
 S(32,4,'Provas em dois passos','Mesa de Provas',[31],'Mestre Inferêncio','XXXII'),
 S(33,4,'Provas de trás para a frente','Escada das Provas',[32],'Mestre Inferêncio','XXXIII'),
 S(34,4,'O grande desafio','Palácio do Governador',[33],'Governador de Proposia','XXXIV'),
];
export const skillById=id=>SKILLS.find(s=>s.id===id);
export const worldSkills=w=>SKILLS.filter(s=>s.mundo===w);
