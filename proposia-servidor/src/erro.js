// Erro com mensagem que pode ser mostrada para quem está usando o jogo.
export class Erro extends Error {
  constructor(status, mensagem, dados = {}) { super(mensagem); this.status = status; this.dados = dados; }
}
