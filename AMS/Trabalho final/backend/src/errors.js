class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

// Lança 400 com a mensagem se a condição for falsa.
function validar(condicao, mensagem) {
  if (!condicao) throw new ErroHttp(400, mensagem);
}

module.exports = { ErroHttp, validar };
