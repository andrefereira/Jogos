# Servidor do Proposia

Guarda o progresso dos alunos na nuvem e atende o painel do professor. Roda na Cloudflare (Workers) com o banco D1. O plano gratuito permite 100 mil pedidos e 100 mil gravações por dia.

O jogo continua funcionando sem internet: ele grava no aparelho e envia as mudanças quando a conexão volta. Se dois aparelhos jogarem ao mesmo tempo, o jogo junta os dois progressos.

## Contas

Não há e-mail nem senha. Cada conta tem um código sorteado, e o banco guarda só o resumo (hash) dele.

| Quem | Código | Para que serve |
| --- | --- | --- |
| Aluno | `7K3M-92QX-HB4T` | Continuar a jornada em qualquer aparelho |
| Professor | `PROF-....-....-....-....` | Entrar no painel (`proposia/professor.html`) |
| Turma | `T-7K3M9P` | O aluno entra na turma; não dá acesso a nenhum dado |

- Aluno que perdeu o código: o professor gera outro no painel.
- Professor que perdeu o código: não há como recuperar; crie outra conta e peça aos alunos que entrem na turma nova.
- Qualquer pessoa pode criar uma conta de professor, mas só vê os alunos que digitarem o código da turma dela.

## Dados guardados

Do aluno: o nome que ele digitou, a turma e o progresso no jogo. Do professor: o nome. O aluno pode apagar tudo em "Meu progresso", no botão "Apagar da nuvem". Como os jogadores podem ser crianças, a LGPD (art. 14) pede o consentimento de um responsável; a escola precisa cuidar disso antes de usar com as turmas.

## Publicar

Precisa de Node.js 22 ou mais novo e de uma conta gratuita na Cloudflare.

```
cd proposia-servidor
npm install
npx wrangler login
npm run deploy
```

O primeiro deploy cria o banco `proposia` sozinho e mostra o endereço do servidor (`https://proposia-servidor.<conta>.workers.dev`). Depois:

1. Escreva esse endereço, sem barra no fim, em `proposia/js/nuvem_config.js`.
2. Rode `python proposia/ferramentas/gerar_sw.py`.
3. Envie para o GitHub. A partir daí o jogo mostra os códigos, as turmas e o link do painel.

Para publicar pelo próprio site da Cloudflare (Workers Builds), use a pasta `proposia-servidor` como "Root directory" e um token com permissão de editar o D1, porque o token padrão não tem.

## Mudar o banco

A estrutura fica em `src/esquema.js` e é aplicada sozinha. Nunca altere uma etapa já publicada: acrescente outra no fim da lista.

## Testar

```
npm test                          # servidor
node ../proposia/tests/nuvem.mjs  # envio e junção do progresso no jogo
npm run dev                       # servidor local, com banco de teste
```

## Rotas

O código vai no cabeçalho `Authorization: Bearer <código>`. Os erros voltam como `{"erro": "mensagem"}`.

| Rota | O que faz |
| --- | --- |
| `POST /alunos` `{estado, turma?}` | Cria a conta e devolve o código |
| `GET /progresso` | Lê o progresso |
| `PUT /progresso` `{estado, versao, envio}` | Grava; devolve 409 com o progresso atual se `versao` for antiga |
| `DELETE /progresso` | Apaga a conta do aluno |
| `PUT /progresso/turma` `{turma}` | Entra em uma turma, ou sai com `null` |
| `POST /professores` `{nome}` | Cria a conta do professor |
| `GET /professor`, `DELETE /professor` | Lista as turmas; apaga a conta |
| `POST /professor/turmas` `{nome}` | Cria uma turma |
| `GET` ou `DELETE /professor/turmas/:id` | Alunos da turma; apaga a turma, sem apagar o progresso |
| `POST /professor/turmas/:id/alunos/:id/codigo` | Gera outro código para o aluno |
| `DELETE /professor/turmas/:id/alunos/:id` | Tira o aluno da turma |
