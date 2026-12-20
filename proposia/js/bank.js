// Bancos de frases. Tudo aqui foi escrito à mão e conferido: o valor-verdade de cada frase é fixo e objetivo.
export const FATOS=[ // [frase, verdadeira?]
 ['O Brasil fica na América do Sul.',true],['Uma semana tem 7 dias.',true],['O Sol é uma estrela.',true],['Um triângulo tem 3 lados.',true],
 ['A Terra gira em torno do Sol.',true],['Um ano comum tem 12 meses.',true],['Brasília é a capital do Brasil.',true],['Um quadrado tem 4 lados.',true],
 ['A Lua é um satélite natural da Terra.',true],['A Bíblia começa com o livro de Gênesis.',true],['Davi foi rei de Israel.',true],['Noé construiu uma arca.',true],
 ['A água é formada por hidrogênio e oxigênio.',true],['Um dia tem 24 horas.',true],['O gelo é água no estado sólido.',true],
 ['O Sol gira em torno da Terra.',false],['Uma semana tem 8 dias.',false],['Um triângulo tem 4 lados.',false],['O Brasil fica na Europa.',false],
 ['A capital do Brasil é o Rio de Janeiro.',false],['A Lua é uma estrela.',false],['Um quadrado tem 5 lados.',false],['A Bíblia começa com o livro de Êxodo.',false],
 ['Davi foi o primeiro rei de Israel.',false],['Um dia tem 30 horas.',false],['Um ano comum tem 14 meses.',false],['A água é formada só por carbono.',false],
];
// Não-proposições: [frase, tipo]
export const NAO_PROP=[
 ['Que horas são?','pergunta'],['Você gosta de sorvete?','pergunta'],['Qual é a capital do Brasil?','pergunta'],['Quantos lados tem um triângulo?','pergunta'],['Será que vai chover?','pergunta'],
 ['Feche a porta.','ordem'],['Estude para a prova.','ordem'],['Venha aqui agora!','ordem'],['Abra o caderno.','ordem'],['Escreva seu nome.','ordem'],
 ['Que dia lindo!','exclamação'],['Uau, que susto!','exclamação'],['Como é grande este rio!','exclamação'],['Viva, passamos!','exclamação'],
 ['x + 7 = 12','sentença aberta'],['Ele foi rei de Israel.','sentença aberta'],['y é um número par.','sentença aberta'],['Ela mora em Proposia.','sentença aberta'],['2 · x = 10','sentença aberta'],
];
// Sujeito/predicado para negação simples: [sujeito, predicado, negação, antônimo(errado)]
export const NEG=[
 ['O céu','é azul','O céu não é azul','O céu é vermelho'],['O gato','é preto','O gato não é preto','O gato é branco'],
 ['O sol','é quente','O sol não é quente','O sol é frio'],['A mesa','é redonda','A mesa não é redonda','A mesa é quadrada'],
 ['O bolo','está doce','O bolo não está doce','O bolo está salgado'],['A camisa','é azul','A camisa não é azul','A camisa é verde'],
 ['O carro','é vermelho','O carro não é vermelho','O carro é azul'],['A bola','é amarela','A bola não é amarela','A bola é verde'],
];
// Atores do cotidiano: {t: afirmação, n: negação}
export const DIA=[
 {t:'está chovendo',n:'não está chovendo'},{t:'está frio',n:'não está frio'},{t:'o mercado está aberto',n:'o mercado não está aberto'},
 {t:'o ônibus passou',n:'o ônibus não passou'},{t:'a aula começou',n:'a aula não começou'},{t:'a luz está acesa',n:'a luz não está acesa'},
 {t:'o portão está aberto',n:'o portão não está aberto'},{t:'o rio está cheio',n:'o rio não está cheio'},{t:'o pão está quente',n:'o pão não está quente'},
];
// Promessas (condicional): quem, promessa, e as 4 situações [antecedente, consequente] -> relato
export const PROMESSAS=[
 {q:'Pedro',p:'Se você tirar 10 na prova, eu te dou um sorvete.',s:{VV:'Pedro tirou 10 e ganhou o sorvete.',VF:'Pedro tirou 10 e não ganhou o sorvete.',FV:'Pedro não tirou 10 e ganhou o sorvete.',FF:'Pedro não tirou 10 e não ganhou o sorvete.'}},
 {q:'Ana',p:'Se fizer sol amanhã, vamos à praia.',s:{VV:'Fez sol e eles foram à praia.',VF:'Fez sol e eles não foram à praia.',FV:'Não fez sol e eles foram à praia.',FF:'Não fez sol e eles não foram à praia.'}},
 {q:'a mãe de Lucas',p:'Se você arrumar o quarto, você pode brincar.',s:{VV:'Lucas arrumou o quarto e brincou.',VF:'Lucas arrumou o quarto e não pôde brincar.',FV:'Lucas não arrumou o quarto e brincou.',FF:'Lucas não arrumou o quarto e não brincou.'}},
 {q:'o professor',p:'Se todos terminarem a atividade, a aula acaba mais cedo.',s:{VV:'Todos terminaram e a aula acabou mais cedo.',VF:'Todos terminaram e a aula não acabou mais cedo.',FV:'Nem todos terminaram e a aula acabou mais cedo.',FF:'Nem todos terminaram e a aula não acabou mais cedo.'}},
 {q:'o Governador',p:'Se a ponte ficar pronta, haverá uma festa.',s:{VV:'A ponte ficou pronta e houve festa.',VF:'A ponte ficou pronta e não houve festa.',FV:'A ponte não ficou pronta e houve festa.',FF:'A ponte não ficou pronta e não houve festa.'}},
 {q:'Marta',p:'Se eu acordar cedo, eu te levo à escola.',s:{VV:'Marta acordou cedo e levou a filha à escola.',VF:'Marta acordou cedo e não levou a filha à escola.',FV:'Marta não acordou cedo e levou a filha à escola.',FF:'Marta não acordou cedo e não levou a filha à escola.'}},
];
// Cadeias causais para as regras de inferência. Cada átomo: {t,n}
export const CAD3=[ // para p→q, q→r
 [{t:'chove',n:'não chove'},{t:'a rua fica molhada',n:'a rua não fica molhada'},{t:'o trânsito fica lento',n:'o trânsito não fica lento'}],
 [{t:'Ana estuda',n:'Ana não estuda'},{t:'Ana aprende',n:'Ana não aprende'},{t:'Ana vai bem na prova',n:'Ana não vai bem na prova'}],
 [{t:'o sol aparece',n:'o sol não aparece'},{t:'a roupa seca',n:'a roupa não seca'},{t:'a roupa fica pronta para usar',n:'a roupa não fica pronta para usar'}],
 [{t:'Lucas planta a semente',n:'Lucas não planta a semente'},{t:'a planta cresce',n:'a planta não cresce'},{t:'o jardim fica florido',n:'o jardim não fica florido'}],
 [{t:'a ponte é firme',n:'a ponte não é firme'},{t:'o povo atravessa o rio',n:'o povo não atravessa o rio'},{t:'a feira acontece do outro lado',n:'a feira não acontece do outro lado'}],
 [{t:'Davi toca a harpa',n:'Davi não toca a harpa'},{t:'Saul se acalma',n:'Saul não se acalma'},{t:'o palácio fica em paz',n:'o palácio não fica em paz'}],
];
export const CAD4=[ // para o dilema: p→q, r→s, p∨r
 [{t:'vamos de carro',n:'não vamos de carro'},{t:'chegamos cedo',n:'não chegamos cedo'},{t:'vamos de trem',n:'não vamos de trem'},{t:'chegamos descansados',n:'não chegamos descansados'}],
 [{t:'Ana pega o caminho do rio',n:'Ana não pega o caminho do rio'},{t:'Ana vê a ponte',n:'Ana não vê a ponte'},{t:'Ana pega o caminho da colina',n:'Ana não pega o caminho da colina'},{t:'Ana vê o vale',n:'Ana não vê o vale'}],
 [{t:'Lucas escolhe o bolo',n:'Lucas não escolhe o bolo'},{t:'Lucas fica contente',n:'Lucas não fica contente'},{t:'Lucas escolhe o sorvete',n:'Lucas não escolhe o sorvete'},{t:'Lucas fica refrescado',n:'Lucas não fica refrescado'}],
];
export const PARES=[ // átomos independentes (para ∧, ∨, simplificação, adição, conjunção)
 [{t:'chove',n:'não chove'},{t:'faz frio',n:'não faz frio'}],[{t:'Ana canta',n:'Ana não canta'},{t:'Pedro toca violão',n:'Pedro não toca violão'}],
 [{t:'o portão está aberto',n:'o portão não está aberto'},{t:'o cachorro está solto',n:'o cachorro não está solto'}],[{t:'a feira abriu',n:'a feira não abriu'},{t:'o mercado abriu',n:'o mercado não abriu'}],
 [{t:'a ponte é firme',n:'a ponte não é firme'},{t:'o rio está calmo',n:'o rio não está calmo'}],[{t:'o sol está forte',n:'o sol não está forte'},{t:'a praia está cheia',n:'a praia não está cheia'}],
];
