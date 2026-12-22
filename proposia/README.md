# Proposia

Motor do jogo adaptativo de lógica proposicional da coleção **No mundo da lógica**.

O jogo tem 4 mundos (Proposia, Colinas e Vales, Rio do Raciocínio, Canteiro de Obras) e 34 habilidades, cada uma ligada a uma lição da apostila. O motor cuida do domínio por habilidade, dos desbloqueios e portais entre mundos, das missões sorteadas, da correção flexível de respostas, de XP e da moeda (Verdades).

## Como jogar

Abra https://andrefereira.github.io/Jogos/proposia/ (ou o cartão "Jornada em Proposia" na página das lições). O progresso fica salvo no próprio navegador e, com o servidor ligado, também na nuvem.

Para rodar no computador, sirva a pasta do repositório com um servidor simples (por exemplo `python -m http.server`) e abra `/proposia/`. Abrir o `index.html` direto com dois cliques não funciona, porque o jogo usa módulos JavaScript.

## Estrutura

- `index.html`, `style.css`, `app.js`: a interface (início, missões, resultado, escola, loja e progresso)
- `mapa.js`: o cenário onde o aluno anda (desenho em canvas, movimento, portas, portais e conversas)
- `js/mapas.js`: a planta dos 4 mundos (terreno, lugares, escola, loja, portais e moradores)
- `js/escola.js`: as aulas da Escola, com o texto da apostila (gerado por `ferramentas/gerar_escola.py`)
- `img/`: personagens, cenas e ícones recortados das ilustrações da apostila (gerados por `ferramentas/gerar_imagens.py`)

- `js/engine.js`: motor adaptativo (domínio, desbloqueios, missões, correção, XP e moeda)
- `js/skills.js`: mundos, habilidades e pré-requisitos
- `js/content.js`: junta os blocos de questões de todos os geradores
- `js/gen_*.js`: geradores de questões (básico, conectivos, tabelas, regras, provas, argumentos)
- `js/logic.js`, `js/rules.js`: avaliação de fórmulas e regras de inferência
- `tests/`: testes automáticos

## Testes

Precisa de Node.js.

```
node proposia/tests/run.mjs      # testes completos
node proposia/tests/nuvem.mjs    # progresso na nuvem
node proposia/tests/encontro.mjs # colegas online
node proposia/tests/smoke.mjs    # gera muitas questões de cada gerador
node proposia/tests/amostra.mjs 1 8 22   # mostra exemplos das habilidades indicadas
```

## Músicas

O mapa toca música clássica (botão 🔊 no alto para ligar e desligar). Gravações do Wikimedia Commons:

- Satie, Gymnopédie nº 1: Robin Alciatore, domínio público ("Erik Satie - gymnopedies - la 1 ere. lent et douloureux.ogg").
- Vivaldi, A Primavera, 1º movimento: John Harrison (violino), CC BY-SA 4.0 ("01 - Vivaldi Spring mvt 1 Allegro - John Harrison violin.ogg"). Convertida para mp3.

## Aplicativo (PWA)

O Proposia pode ser instalado como aplicativo e funciona sem internet depois da primeira abertura.

- `manifest.webmanifest`: nome, cores e ícones do app (`img/app/`, gerados por `ferramentas/gerar_icones.py`).
- `sw.js`: service worker que guarda todos os arquivos do jogo, inclusive as músicas.
- `pwa.js`: registra o service worker, mostra o botão "Instalar o jogo" (ou a dica para iPhone) e o aviso "Há uma versão nova".
- **Sempre que mudar qualquer arquivo do jogo, rode `python ferramentas/gerar_sw.py`** antes de publicar. Ele atualiza a lista e a versão do `sw.js`; sem isso, quem instalou continua com a versão antiga. `node tests/pwa.mjs` confere se a lista está completa.
- As lições fora do jogo (`../licaoN.html`) não fazem parte do app e precisam de internet.

## Guias na porta dos lugares

Na frente de cada um dos 34 lugares fica um guia: o personagem da lição (cada personagem aparece uma vez só por mundo, conforme `GUIA_PERSONAGEM` em `js/explicacoes.js`) ou, nos demais lugares, um pergaminho-proposição (💡 sobre a cabeça enquanto o aluno ainda não ouviu a explicação). Ao chegar perto ele chama o aluno; tocando nele (ou no botão "💡 Explicação" do painel) abre um quadro com a regra, um exemplo e o erro comum, além dos botões "Treinar agora" e "Aula completa". Os textos estão em `js/explicacoes.js` e resumem as lições da apostila. A posição do guia é calculada por `lugarDoGuia` em `js/mapas.js`.

## Nuvem e painel do professor

- `js/nuvem_config.js`: endereço do servidor. Vazio, o jogo guarda tudo só no aparelho e esconde códigos, turmas e painel.
- `js/nuvem.js`: envia o progresso, junta o de dois aparelhos e guarda para depois quando falta internet.
- `professor.html`, `professor.js`: painel do professor.
- O servidor fica em `../proposia-servidor`; o README de lá explica como publicar.

## Colegas online

Alunos da mesma turma que jogam ao mesmo tempo se veem no mapa, com o nome embaixo do personagem, e se cumprimentam com gestos prontos. Não há conversa escrita, porque os jogadores podem ser crianças. Quem não está em uma turma, ou está sem internet, joga como antes.

- `js/encontro.js`: conexão com a sala da turma (`../proposia-servidor/src/sala.js`). Envia a posição no máximo 4 vezes por segundo, e só quando há um colega no mesmo mundo.
- `mapa.js`: desenha os colegas (`moverColegas`, `desenharAvatar`) e os gestos. Um gesto novo precisa entrar também em `GESTOS`, no servidor.
- `app.js`: a barra "Colegas online" embaixo do mapa.

## Várias jornadas no mesmo aparelho

`js/jornadas.js` guarda cada aluno em uma chave própria do navegador (`proposia_jornada:<id>`, e `proposia_nuvem:<id>` para a conta). A tela inicial lista todas, e "Trocar de jornada", em "Meu progresso", volta para ela. A jornada única das versões antigas (`proposia_v1`) é convertida na primeira abertura. Teste: `node proposia/tests/jornadas.mjs`.
