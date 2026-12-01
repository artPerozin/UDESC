# Diagrama de classes (atualizado)

> **O que mudou em relação ao original:** refeito a partir de `diagramas/classe/classe.png` para bater com o schema do `docs/CONTRATO.md` (seção 4). A herança de usuário virou o atributo `papel` (D1), `Midia` é uma classe só, `Variante` virou entidade (D9) e entraram `criadoPor`, o status da requisição `REJEITADA` (D8), `Notificacao` com tipo e referências, `Comprovante` com status e analista.

Os atributos de chave estrangeira (`usuarioId`, `sinalId` etc.) aparecem nas classes e também como associações, em todas as classes. Os valores dos enums são os do contrato.

```mermaid
classDiagram
direction LR

class Usuario {
  +int id
  +String nome
  +String email
  +String senhaHash
  +Date dataNascimento
  +PapelUsuario papel
  +PapelUsuario papelSolicitado
  +StatusVerificacao statusVerificacao
  +boolean removido
  +Date criadoEm
  +promover()
}

class Comprovante {
  +int id
  +int usuarioId
  +TipoComprovante tipo
  +String url
  +Date dataEnvio
  +StatusComprovante status
  +int analisadoPor
  +Date analisadoEm
  +aprovar(admin)
  +rejeitar(admin)
}

class Sinal {
  +int id
  +String palavra
  +String sentido
  +String traducaoIngles
  +TipoSinal tipo
  +String descricao
  +String localizacaoCorporal
  +boolean possuiMovimentacao
  +StatusSinal status
  +int criadoPor
  +Date criadoEm
  +Date atualizadoEm
  +aprovar()
  +reprovar()
  +reenviarParaValidacao()
  +remover()
}

class Variante {
  +int id
  +int sinalId
  +String descricao
  +String regiaoOrigem
  +String localizacaoCorporal
  +boolean possuiMovimentacao
  +boolean removido
}

class Exemplo {
  +int id
  +int sinalId
  +String frase
}

class Midia {
  +int id
  +TipoMidia tipo
  +PapelMidia papel
  +String url
  +int tamanhoBytes
  +Date dataUpload
  +int sinalId
  +int varianteId
  +int exemploId
}

class Validacao {
  +int id
  +int sinalId
  +int validadorId
  +boolean formatoVideoOk
  +boolean configMaoOk
  +boolean clarezaOk
  +boolean aprovado
  +String comentario
  +Date data
  +isAprovado() boolean
}

class Requisicao {
  +int id
  +int usuarioId
  +String expressao
  +String descricao
  +StatusRequisicao status
  +Date dataRequisicao
  +Date dataConclusao
  +int sinalId
  +String resposta
  +concluir(sinal)
  +rejeitar(resposta)
}

class Notificacao {
  +int id
  +int usuarioId
  +TipoNotificacao tipo
  +String mensagem
  +int sinalId
  +int requisicaoId
  +boolean lida
  +Date data
  +marcarComoLida()
}

class PapelUsuario {
  <<enumeration>>
  AO
  PS
  PROF
  ADMIN
}
class StatusVerificacao {
  <<enumeration>>
  NAO_APLICAVEL
  PENDENTE
  APROVADO
  REJEITADO
}
class TipoComprovante {
  <<enumeration>>
  LAUDO_MEDICO
  DIPLOMA_OU_CERTIFICADO
}
class StatusComprovante {
  <<enumeration>>
  PENDENTE
  APROVADO
  REJEITADO
}
class TipoSinal {
  <<enumeration>>
  SUBSTANTIVO
  VERBO
  ADJETIVO
  ADVERBIO
  EXPRESSAO
  OUTRO
}
class StatusSinal {
  <<enumeration>>
  EM_VALIDACAO
  APROVADO
  REJEITADO
  REMOVIDO
}
class TipoMidia {
  <<enumeration>>
  VIDEO
  AUDIO
  IMAGEM
}
class PapelMidia {
  <<enumeration>>
  SINAL
  DESCRICAO
  EXEMPLO
  OBJETO
  CONFIGURACAO_MAO
  LOCALIZACAO_CORPORAL
  ESCRITA_SINAIS
}
class StatusRequisicao {
  <<enumeration>>
  ABERTA
  CONCLUIDA
  REJEITADA
}
class TipoNotificacao {
  <<enumeration>>
  SINAL_CRIADO
  SINAL_ATUALIZADO
  SINAL_EXCLUIDO
  SINAL_REPROVADO
  REQUISICAO_CONCLUIDA
  REQUISICAO_REJEITADA
  CADASTRO_APROVADO
  CADASTRO_REJEITADO
}

Usuario "1" --> "0..*" Comprovante : envia
Usuario "0..1" --> "0..*" Comprovante : analisadoPor (ADMIN)
Usuario "1" --> "0..*" Requisicao : faz
Usuario "1" --> "0..*" Notificacao : recebe
Usuario "1" --> "0..*" Sinal : criadoPor (ADMIN)
Usuario "1" --> "0..*" Validacao : validador
Sinal *-- "0..*" Variante : composto de
Sinal *-- "0..*" Exemplo : composto de
Sinal *-- "1..*" Midia : composto de (ao menos VIDEO com papel SINAL)
Variante "1" *-- "0..*" Midia : tem
Exemplo "1" *-- "0..*" Midia : tem
Sinal "1" --> "0..*" Validacao : tem
Requisicao "0..*" --> "0..1" Sinal : resulta em
Notificacao "0..*" --> "0..1" Sinal : referencia
Notificacao "0..*" --> "0..1" Requisicao : referencia
```

`papelSolicitado` usa o tipo `PapelUsuario`, mas só aceita PS, PROF ou nulo. Cada `Midia` pertence a um só dono: `sinalId`, `varianteId` ou `exemploId`.
No código, as operações são executadas pelos serviços com SQL (`pg`); as classes descrevem o modelo de domínio. `Validacao.isAprovado()` é verdadeiro quando `formatoVideoOk`, `configMaoOk` e `clarezaOk` são os três verdadeiros (D6). Quem criou o sinal não pode validá-lo (D5).

## Ciclo de vida do Sinal e da Requisição

```mermaid
stateDiagram-v2
direction LR
[*] --> EM_VALIDACAO : POST /api/sinais
EM_VALIDACAO --> APROVADO : validação com os 3 critérios true
EM_VALIDACAO --> REJEITADO : validação reprovada, comentário obrigatório
REJEITADO --> EM_VALIDACAO : PUT do ADMIN (D7)
APROVADO --> APROVADO : PUT do ADMIN, notifica SINAL_ATUALIZADO
EM_VALIDACAO --> REMOVIDO : DELETE
APROVADO --> REMOVIDO : DELETE
REJEITADO --> REMOVIDO : DELETE
```

```mermaid
stateDiagram-v2
direction LR
[*] --> ABERTA : POST /api/requisicoes
ABERTA --> CONCLUIDA : sinal com mesma palavra aprovado, ou ADMIN conclui
ABERTA --> REJEITADA : ADMIN rejeita
```

`dataConclusao` é preenchida ao sair de `ABERTA`.

## Original -> Atualizado

| Original | Atualizado |
|---|---|
| Herança Usuario -> PessoaSurda, Professor, AlunoOuvinte, Administrador | Classe única `Usuario` com `papel: PapelUsuario` (D1), `papelSolicitado` e `statusVerificacao` |
| Administrador sem `validarSinal` | Validação decidida por papel (ADMIN, PS e PROF validam), exceto o autor do sinal |
| `numeroVariante` em Sinal | `sentido` (cada sentido é um Sinal) e entidade `Variante` para variação regional (D9) |
| `TipoImagem` (OBJETO, CONFIGURACAO_MAO, ESCRITA_SINAIS) | `PapelMidia`, com `LOCALIZACAO_CORPORAL` (D14) e os demais papéis |
| Subclasses Video, Audio, Imagem | `Midia` única com `tipo: TipoMidia` e `papel: PapelMidia` |
| `duracao` em Video e Audio | Removida: o contrato guarda `tipo`, `papel` e `tamanhoBytes` |
| `StatusRequisicao`: ABERTA, CONCLUIDA | Acrescenta `REJEITADA` (D8); `Requisicao` ganha `sinalId` e `resposta` |
| `TipoSinal`: SUBSTANTIVO, VERBO | Acrescenta ADJETIVO, ADVERBIO, EXPRESSAO, OUTRO |
| Notificacao só com mensagem, data e lida | Acrescenta `tipo`, `sinalId` e `requisicaoId` |
| Comprovante sem status | Acrescenta `status`, `analisadoPor` e `analisadoEm` (D2) |
| Exemplo ligado a Sinal e a Variante | Ligado só ao Sinal (`exemplos(id, sinal_id, frase)`) |
| Sinal sem autor nem datas | Acrescenta `criadoPor`, `localizacaoCorporal`, `criadoEm`, `atualizadoEm` |
| Validacao sem validador | Acrescenta `sinalId` e `validadorId` |
| `requisitarSinal(titulo, ...)` | `Requisicao.expressao` |
