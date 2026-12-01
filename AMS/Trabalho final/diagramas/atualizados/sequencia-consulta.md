# Sequência: Consulta de sinais (UC-06)

> **O que mudou em relação ao original:** substitui `diagramas/sequencia/sinal-consulta.png`. O filtro `removido=false` (atributo que o Sinal não tem) deu lugar à regra por `status` (D4): quem não é ADMIN vê só APROVADO. A abertura do sinal passa a checar permissão e status (404), e o vídeo e o áudio vêm de `GET /uploads/...` no disco local (S2), sem `ArmazenamentoMidia` fazendo "stream" nem CDN. Sentidos diferentes da mesma palavra são itens separados (D9, RNF-16). A busca também procura no texto da descrição, inclusive em "Como é o sinal" (D18), e cada item traz o vídeo usado como miniatura (`videoUrl`, E6).

Os participantes são lógicos (camadas do design), não nomes de arquivos do código.

## a) Busca na tela inicial

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário (ADMIN, AO, PS ou PROF)
    participant T as Tela /
    participant AC as ControleAcesso
    participant C as SinalController
    participant S as SinalService
    participant R as SinalRepository
    participant DB as PostgreSQL

    U->>T: informa q, tipo e região
    T->>AC: GET /api/sinais?q=&tipo=&regiao=&status=
    alt JWT inválido
        AC-->>T: 401 {erro}
    else usuário logado
        AC->>C: encaminha com o usuário
        C->>S: listar(filtros, usuario)
        alt usuário não é ADMIN
            Note over S: D4: filtra só status APROVADO e ignora o parâmetro status
            S->>R: buscar(q, tipo, regiao, status APROVADO)
        else usuário é ADMIN
            Note over S: sem status: todos menos REMOVIDO. Com status: filtra por ele
            S->>R: buscar(q, tipo, regiao, status opcional)
        end
        Note over R: q busca em palavra e descrição, regiao filtra por variantes.regiao_origem
        R->>DB: SELECT em sinais com filtros
        DB-->>R: linhas
        R-->>S: sinais (um item por sentido, RNF-16)
        S-->>C: SinalResumo
        alt sem resultados
            C-->>T: 200 [] (lista vazia)
            T-->>U: nenhum sinal encontrado
        else há resultados
            C-->>T: 200 [SinalResumo]
            T-->>U: exibe a lista
            Note over T: cada verbete usa SinalResumo.videoUrl (E6) como miniatura, carregada de /uploads e tocada ao passar o mouse
        end
    end
```

## b) Detalhe do sinal

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário (ADMIN, AO, PS ou PROF)
    participant T as Tela /sinais/:id
    participant AC as ControleAcesso
    participant C as SinalController
    participant S as SinalService
    participant R as SinalRepository
    participant DB as PostgreSQL
    participant FS as Express /uploads (disco local)

    U->>T: abre um sinal
    T->>AC: GET /api/sinais/:id
    alt JWT inválido
        AC-->>T: 401 {erro}
    else usuário logado
        AC->>C: encaminha com o usuário
        C->>S: obter(id, usuario)
        S->>R: buscarPorId(id)
        R->>DB: SELECT sinal, midias, variantes, exemplos e validacoes
        DB-->>R: linhas
        R-->>S: sinal ou nada
        alt sinal inexistente
            S-->>C: não encontrado
            C-->>T: 404 {erro}
        else usuário AO e sinal não APROVADO
            S-->>C: não encontrado
            C-->>T: 404 {erro}
        else usuário PS ou PROF e sinal nem APROVADO nem EM_VALIDACAO
            S-->>C: não encontrado
            C-->>T: 404 {erro}
        else permitido (ADMIN vê qualquer sinal, PS e PROF veem APROVADO e EM_VALIDACAO)
            S-->>C: Sinal
            C-->>T: 200 Sinal (midias, variantes, exemplos, validacoes)
            T-->>U: exibe detalhe
            T->>FS: GET /uploads/... (vídeo, áudio e imagens)
            FS-->>T: arquivo
            T-->>U: reproduz o sinal no navegador
        end
    end
```

Notas: o contrato não diz explicitamente que `GET /api/sinais/:id` para ADMIN inclui sinal REMOVIDO. O diagrama assume que o ADMIN vê qualquer status, como na regra geral de 404 do contrato (só para quem não é ADMIN).
