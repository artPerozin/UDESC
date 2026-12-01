# Diagrama de atividades: requisição, criação, validação e notificação

> **O que mudou em relação ao original:** substitui `diagramas/atividades/atividades.png`. A requisição agora é concluída (automaticamente na aprovação do sinal ou à mão pelo ADMIN, D8), o fluxo verifica que o validador não é o autor (D5) e a reprovação notifica todos os ADMIN com o comentário (RF-21).
> Também ficam explícitos o upload pela API com os limites de RNF-18 (S2), o status inicial EM_VALIDACAO, os três critérios (D6) e o laço "corrigir e reenviar" (D7).

```mermaid
flowchart TD
  subgraph U["Usuário (AO, PS ou PROF)"]
    U0(("Início"))
    U1["Enviar requisição de novo sinal (expressao e descricao)"]
    U2["Receber notificação SINAL_CRIADO"]
    U3["Consultar o sinal aprovado"]
    U4["Receber notificação REQUISICAO_CONCLUIDA ou REQUISICAO_REJEITADA"]
    UF1(("Fim"))
    UF2(("Fim"))
  end

  subgraph S["Sistema"]
    S1["Registrar requisição com status ABERTA"]
    S2{"Arquivo dentro dos limites de RNF-18?"}
    S3["Responder 400 e pedir outro arquivo"]
    S4["Gravar arquivo em backend/uploads/ e devolver url, tipo e tamanhoBytes"]
    S5["POST /api/sinais: verificar permissão (ADMIN)"]
    S6{"Permitido?"}
    S7["Negar acesso (403)"]
    SF1(("Fim"))
    S8["Criar sinal com status EM_VALIDACAO e criadoPor"]
    S9["GET /api/validacoes/pendentes: listar EM_VALIDACAO sem os criados por quem pede"]
    S10["POST /api/sinais/:id/validacoes: verificar permissão (ADMIN, PS ou PROF)"]
    S11{"Permitido, validador diferente do autor, sinal EM_VALIDACAO e comentário presente na reprovação?"}
    S12["Responder erro: 403 (sem permissão ou é o autor), 409 (sinal fora de EM_VALIDACAO) ou 400 (reprovação sem comentário)"]
    SF2(("Fim"))
    S13["Registrar a Validacao"]
    S14{"Os três critérios são verdadeiros?"}
    S15["Sinal passa a APROVADO"]
    S16["Buscar requisições ABERTA com expressao igual à palavra (sem diferenciar maiúsculas)"]
    S17["Marcar como CONCLUIDA com sinalId e dataConclusao"]
    S18["Notificar cada solicitante (SINAL_CRIADO)"]
    S19["Sinal passa a REJEITADO"]
    S20["Notificar todos os ADMIN (SINAL_REPROVADO com o comentário)"]
    S21["PUT /api/sinais/:id: sinal volta a EM_VALIDACAO (D7)"]
    S22["Retornar resultado ao validador"]
    S23["Registrar decisão: status, sinalId e resposta"]
    S24["Notificar o autor (REQUISICAO_CONCLUIDA ou REQUISICAO_REJEITADA)"]
  end

  subgraph A["Administrador"]
    A1["Analisar requisições abertas"]
    A2{"Decisão sobre a requisição?"}
    A3["Informar dados do sinal e anexar vídeo, áudio e imagens"]
    A4["Enviar cada arquivo: POST /api/midias"]
    A5["Confirmar criação: POST /api/sinais"]
    A6["Analisar o comentário e corrigir o sinal"]
    A7["Concluir ou rejeitar à mão: POST /api/requisicoes/:id/decisao (D8)"]
  end

  subgraph V["Validador (ADMIN, PS ou PROF, que não seja o autor)"]
    V1["Abrir lista de sinais pendentes"]
    V2["Avaliar formato do vídeo, configuração de mão e clareza"]
    V3["Registrar os três critérios e o comentário"]
    V4["Receber confirmação do resultado"]
    VF(("Fim"))
  end

  U0 --> U1
  U1 --> S1
  S1 --> A1
  A1 --> A2
  A2 -->|"Criar sinal"| A3
  A2 -->|"Decidir à mão"| A7
  A7 --> S23
  S23 --> S24
  S24 --> U4
  U4 --> UF2

  A3 --> A4
  A4 --> S2
  S2 -->|"Não"| S3
  S3 --> A3
  S2 -->|"Sim"| S4
  S4 --> A5
  A5 --> S5
  S5 --> S6
  S6 -->|"Não"| S7
  S7 --> SF1
  S6 -->|"Sim"| S8
  S8 -->|"sinal em validação"| V1

  V1 --> S9
  S9 --> V2
  V2 --> V3
  V3 --> S10
  S10 --> S11
  S11 -->|"Não"| S12
  S12 --> SF2
  S11 -->|"Sim"| S13
  S13 --> S14

  S14 -->|"Sim"| S15
  S15 --> S16
  S16 --> S17
  S17 --> S18
  S18 --> U2
  U2 --> U3
  U3 --> UF1
  S18 --> S22

  S14 -->|"Não"| S19
  S19 --> S20
  S20 --> A6
  S20 --> S22
  A6 -->|"corrigir e reenviar"| S21
  S21 -->|"retorna ao validador"| V1

  S22 --> V4
  V4 --> VF
```

Notas:

- O sinal criado por um ADMIN só pode ser validado por outra pessoa: o autor não vê o próprio sinal em `GET /api/validacoes/pendentes` e recebe 403 se tentar validar (D5).
- Se o ADMIN concluir a requisição à mão (D8), `sinalId` e `resposta` são opcionais; o autor recebe REQUISICAO_CONCLUIDA ou REQUISICAO_REJEITADA conforme o status escolhido.
- O diagrama descreve o fluxo desenhado no contrato; não afirma que o código já o implementa.
