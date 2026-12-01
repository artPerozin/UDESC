# Sequência: Requisição de sinal e decisão do ADMIN (UC-02, UC-08)

> **O que mudou em relação ao original:** substitui `diagramas/sequencia/requisicao.png`. O campo passa de "palavra" para `expressao` (RF-7), com limites 1 a 128 e 1 a 256 (400), e o ADMIN é barrado com 403 (RBAC). A requisição nasce ABERTA e agora tem fim: o ADMIN conclui ou rejeita à mão (D8, RF-20) e o autor é notificado (RF-22). O original não fechava a requisição nem tinha tela de ADMIN.

Os participantes são lógicos (camadas do design), não nomes de arquivos do código. A conclusão automática (quando um sinal com a mesma palavra é aprovado) está em `sequencia-validacao.md`.

## Parte 1: usuário cria a requisição

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário (AO, PS ou PROF)
    participant T as Tela /requisicoes
    participant AC as ControleAcesso
    participant C as RequisicaoController
    participant S as RequisicaoService
    participant R as RequisicaoRepository
    participant DB as PostgreSQL

    U->>T: informa expressao e descricao
    T->>AC: POST /api/requisicoes {expressao, descricao}
    alt JWT inválido
        AC-->>T: 401 {erro}
    else usuário é ADMIN
        AC-->>T: 403 {erro}
    else AO, PS ou PROF
        AC->>C: encaminha com o usuário
        C->>S: criar(expressao, descricao, usuario)
        alt expressao fora de 1 a 128 ou descricao fora de 1 a 256
            S-->>C: inválido
            C-->>T: 400 {erro}
            T-->>U: exibe erro
        else dados válidos
            S->>R: salvar(status ABERTA, dataRequisicao)
            R->>DB: INSERT em requisicoes
            DB-->>R: Requisicao
            R-->>S: Requisicao
            S-->>C: Requisicao
            C-->>T: 201 Requisicao
            T-->>U: mostra requisição em aberto
        end
    end
    T->>AC: GET /api/requisicoes/minhas
    AC->>C: encaminha com o usuário
    C->>S: listarMinhas(usuario)
    S->>R: buscarPorUsuario(usuarioId)
    R->>DB: SELECT em requisicoes
    DB-->>R: linhas
    R-->>S: requisições
    S-->>C: requisições
    C-->>T: 200 [Requisicao]
    T-->>U: exibe minhas requisições
```

## Parte 2: ADMIN decide a requisição

```mermaid
sequenceDiagram
    autonumber
    actor A as ADMIN
    participant T as Tela /admin/requisicoes
    participant AC as ControleAcesso
    participant C as RequisicaoController
    participant S as RequisicaoService
    participant N as NotificacaoService
    participant R as RequisicaoRepository
    participant DB as PostgreSQL

    A->>T: abre a lista de abertas
    T->>AC: GET /api/requisicoes?status=ABERTA
    AC->>C: ADMIN autorizado
    C->>S: listar(status)
    S->>R: buscarPorStatus(status)
    R->>DB: SELECT em requisicoes
    DB-->>R: linhas
    R-->>S: requisições
    S-->>C: requisições
    C-->>T: 200 [Requisicao]
    T-->>A: exibe requisições
    A->>T: conclui ou rejeita
    T->>AC: POST /api/requisicoes/:id/decisao {status, sinalId?, resposta?}
    alt usuário não é ADMIN
        AC-->>T: 403 {erro}
    else ADMIN autorizado
        AC->>C: encaminha
        C->>S: decidir(id, status, sinalId, resposta)
        alt status CONCLUIDA
            S->>R: status CONCLUIDA, dataConclusao, sinalId
            R->>DB: UPDATE em requisicoes
            S->>N: notificar(REQUISICAO_CONCLUIDA, autor)
            N->>DB: INSERT em notificacoes
        else status REJEITADA
            S->>R: status REJEITADA, dataConclusao, resposta
            R->>DB: UPDATE em requisicoes
            S->>N: notificar(REQUISICAO_REJEITADA, autor)
            N->>DB: INSERT em notificacoes
        end
        S-->>C: Requisicao
        C-->>T: 200 Requisicao
        T-->>A: atualiza a lista
    end
```
