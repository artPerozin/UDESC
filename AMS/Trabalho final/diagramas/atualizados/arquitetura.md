# Arquitetura do protótipo

> **O que mudou em relação ao original:** o design original previa balanceador de carga, storage de mídia com CDN, fila de mensagens, APIs externas de verificação, e-mail/SMS, logs/monitoramento e HTTPS. O protótipo roda local com React, Express em três camadas, PostgreSQL e disco local (S1–S10 do `docs/DECISOES.md`, D2, D11, D12 do contrato). Os componentes que ficaram de fora aparecem tracejados, ligados ao que os substitui.

```mermaid
flowchart TB
  subgraph NAV["Cliente: navegador e servidor de desenvolvimento"]
    REACT["Cliente React: Vite, react-router, CSS puro, fetch"]
    VITE["Servidor de desenvolvimento Vite, porta 5173 - proxy de /api e /uploads para http://localhost:3001"]
    REACT --> VITE
  end

  subgraph BACK["Backend: Node 22 + Express, porta 3001"]
    subgraph INTERF["Camada Interface"]
      ROTAS["Rotas / controllers"]
      CA["ControleAcesso: middleware JWT + RBAC"]
      UP["Upload com multer"]
    end
    subgraph APLIC["Camada Aplicação"]
      M1["Autenticação e conta: JWT, 2FA simulado"]
      M2["Cadastros: verificação manual de comprovantes"]
      M3["Sinais"]
      M4["Validação"]
      M5["Requisições"]
      M6["Notificações"]
      M7["Mídia"]
    end
    subgraph PERS["Camada Persistência"]
      REPO["Repositórios: SQL puro via pg"]
    end
    ROTAS --> CA
    ROTAS --> UP
    CA --> M1 & M2 & M3 & M4 & M5 & M6 & M7
    M1 & M2 & M3 & M4 & M5 & M6 --> REPO
    M7 --> REPO
  end

  subgraph DADOS["Dados"]
    PG[("PostgreSQL 16 em Docker, porta 5432, database libras")]
    DISCO["Disco local backend/uploads/, servido em /uploads"]
  end

  VITE -- "/api" --> ROTAS
  VITE -- "/uploads (arquivos estáticos servidos pelo Express)" --> DISCO
  REPO --> PG
  UP --> DISCO
  M7 -. "grava só a URL, RNF-5" .-> PG

  subgraph FORA["Fora do protótipo (design original)"]
    LB["Balanceador de carga"]
    CDN["Storage de mídia + CDN com URL assinada"]
    FILA["Fila de mensagens: Redis ou RabbitMQ"]
    EXT["APIs externas: Diploma e Laudo"]
    MAIL["E-mail e SMS"]
    LOG["Logs e monitoramento"]
    HTTPS["HTTPS"]
  end

  LB -. "uma instância da API" .-> BACK
  CDN -. "disco local /uploads" .-> DISCO
  FILA -. "tabela notificacoes, mesma operação" .-> PG
  EXT -. "ADMIN aprova em /admin/cadastros" .-> M2
  MAIL -. "notificação in-app e codigoDemo" .-> M6
  LOG -. "sem observabilidade dedicada" .-> BACK
  HTTPS -. "HTTP local" .-> VITE

  classDef fora stroke-dasharray: 5 5,stroke:#888,fill:#f5f5f5,color:#333
  class LB,CDN,FILA,EXT,MAIL,LOG,HTTPS fora
```

## Componente do design original -> protótipo

| Componente do design original | No protótipo | Decisão | RNF afetado |
|---|---|---|---|
| Balanceador de carga | Uma instância da API na porta 3001 | S1 | RNF-8, RNF-9 (disponibilidade), RNF-4 (latência) |
| Storage de mídia + CDN, URL assinada | `backend/uploads/` servido em `/uploads`; upload por `POST /api/midias` (multer); banco guarda só a URL | S2 | RNF-5, RNF-14 (streaming) |
| Fila de mensagens (Redis/RabbitMQ) | Linha em `notificacoes` gravada na mesma operação | S3, D12 | - |
| APIs externas (Diploma, Laudo) | ADMIN aprova ou rejeita em `/admin/cadastros` (RF-15); enquanto pendente ou rejeitado, o usuário é AO | S4, D2, D3 | RNF-15 |
| E-mail e SMS | Notificação in-app; 2FA simulado, código devolvido em `codigoDemo` | S5, D11, D12 | - |
| Logs e monitoramento | Sem solução dedicada | S6 | RNF-10 (e RNF-8, RNF-9, que dependem dele) |
| Persistência (Repositories); o original não define a tecnologia | SQL puro com `pg`, sem ORM | S7 | - |
| Autenticação (RBAC, 2FA); o original não define o mecanismo | JWT stateless e RBAC por middleware (`ControleAcesso`) | S8, D10 | RNF-13 |
| HTTPS | Execução local em HTTP | S9 | - |
| Testes | Automatizados só no backend (`node:test` + `supertest`) | S10 | - |

RNF-4 = latência de busca até 500 ms; RNF-8 e RNF-9 = disponibilidade; RNF-10 = rotina de logs; RNF-14 = streaming de mídia; RNF-15 = verificação do comprovante (substituído pela análise manual do ADMIN). No protótipo, RNF-4, RNF-8, RNF-9, RNF-10 e RNF-14 não são atendidos por infraestrutura dedicada.
