# Sequência: validação de sinal (UC-07)

> **O que mudou em relação ao original:** substitui `diagramas/sequencia/validacao.png`. A requisição envia os três critérios (D6), os ramos aprovado/reprovado ficam num único `alt`, a `Validacao` é gravada, o ramo reprovado muda o sinal para REJEITADO e salva, e há a checagem de que o autor não valida o próprio sinal (D5).
> As requisições ABERTA com a mesma palavra passam a CONCLUIDA (D8) e os erros 403, 404, 409 e 400 estão tratados. Requisitos: RF-8, RF-10, RF-21.

Os participantes são lógicos (camadas do design), não nomes de arquivos do código.

```mermaid
sequenceDiagram
  autonumber
  actor V as Validador (ADMIN, PS ou PROF)
  participant T as Tela /validacao
  participant CA as ControleAcesso
  participant VC as ValidacaoController
  participant VS as ValidacaoService
  participant SR as SinalRepository
  participant VR as ValidacaoRepository
  participant RR as RequisicaoRepository
  participant NS as NotificacaoService
  participant DB as PostgreSQL

  V->>T: abre a tela de validação
  T->>CA: GET /api/validacoes/pendentes
  CA->>VC: encaminha (ADMIN, PS ou PROF)
  VC-->>T: 200 [SinalResumo] EM_VALIDACAO, sem os criados por quem pede
  V->>T: escolhe um sinal
  T->>CA: GET /api/sinais/:id
  Note over T,CA: mesmo fluxo de sequencia-consulta.md (b), PS e PROF podem ver sinal EM_VALIDACAO
  CA-->>T: 200 Sinal

  V->>T: avalia os três critérios e envia
  T->>CA: POST /api/sinais/:id/validacoes (formatoVideoOk, configMaoOk, clarezaOk, comentario?)
  alt papel AO
    CA-->>T: 403 {erro}
  else papel ADMIN, PS ou PROF
    CA->>VC: encaminha a requisição
    VC->>VS: validar(id, critérios, comentario, validador)
    VS->>SR: buscarPorId(id)
    SR->>DB: SELECT em sinais
    DB-->>SR: sinal
    SR-->>VS: sinal
    alt sinal não encontrado
      VS-->>T: 404 {erro}
    else validador é o autor (criadoPor)
      VS-->>T: 403 {erro}
    else sinal não está EM_VALIDACAO
      VS-->>T: 409 {erro}
    else reprovação sem comentario
      VS-->>T: 400 {erro}
    else dados válidos
      Note over VS,DB: Recomendação: gravação da validação, mudança de status, requisições e notificações numa única transação
      VS->>VR: gravar Validacao (aprovado = os três critérios true, D6)
      VR->>DB: INSERT em validacoes
      DB-->>VR: ok
      alt aprovado
        VS->>SR: atualizar status para APROVADO
        SR->>DB: UPDATE sinais
        VS->>RR: buscar requisições ABERTA com expressao = palavra (sem diferenciar maiúsculas)
        RR->>DB: SELECT em requisicoes
        DB-->>RR: requisições
        RR-->>VS: requisições
        VS->>RR: atualizar para CONCLUIDA com sinalId e dataConclusao
        RR->>DB: UPDATE requisicoes
        loop para cada solicitante
          VS->>NS: notificar SINAL_CRIADO
          NS->>DB: INSERT em notificacoes
        end
      else reprovado
        VS->>SR: atualizar status para REJEITADO
        SR->>DB: UPDATE sinais
        VS->>NS: notificar todos os ADMIN SINAL_REPROVADO com o comentario
        NS->>DB: INSERT em notificacoes
      end
      VS-->>VC: Sinal com a validação em validacoes
      VC-->>T: 201 Sinal
      T-->>V: confirma o resultado
    end
  end
```

Notas:

- Recomendação (não é regra do contrato): executar a gravação da Validacao, a mudança de status, a conclusão das requisições e as notificações numa única transação, para não deixar o sinal num estado parcial.
- Um sinal REJEITADO só volta a EM_VALIDACAO quando o ADMIN o corrige com `PUT /api/sinais/:id` (D7).
- O diagrama descreve o fluxo desenhado no contrato; não afirma que o código já o implementa.
