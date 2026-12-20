# Proposia

Motor do jogo adaptativo de lógica proposicional da coleção **No mundo da lógica**.

O jogo tem 4 mundos (Proposia, Colinas e Vales, Rio do Raciocínio, Canteiro de Obras) e 34 habilidades, cada uma ligada a uma lição da apostila. O motor cuida do domínio por habilidade, dos desbloqueios e portais entre mundos, das missões sorteadas, da correção flexível de respostas, de XP e da moeda (Verdades).

## Como jogar

Abra https://andrefereira.github.io/Jogos/proposia/ (ou o cartão "Jornada em Proposia" na página das lições). O progresso fica salvo no próprio navegador.

Para rodar no computador, sirva a pasta do repositório com um servidor simples (por exemplo `python -m http.server`) e abra `/proposia/`. Abrir o `index.html` direto com dois cliques não funciona, porque o jogo usa módulos JavaScript.

## Estrutura

- `index.html`, `style.css`, `app.js`: a interface (início, mapa dos mundos, missões, resultado, loja e progresso)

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
node proposia/tests/smoke.mjs    # gera muitas questões de cada gerador
node proposia/tests/amostra.mjs 1 8 22   # mostra exemplos das habilidades indicadas
```
