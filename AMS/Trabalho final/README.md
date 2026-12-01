# Dicionário de Libras — protótipo

Trabalho final de Análise e Modelagem de Sistemas (UDESC, 2026).
Grupo: Gabriel V. da Cruz, Arthur Perozin, Matheus Ribeiro e Kauan Duart.

Protótipo web de um dicionário da Língua Brasileira de Sinais. Usuários consultam sinais (vídeo, áudio,
imagens, variantes regionais e exemplos) e pedem sinais novos; administradores criam os sinais;
pessoas surdas, professores e administradores validam cada sinal antes de ele aparecer no dicionário.
Pessoas surdas e professores comprovam o perfil com um documento que o administrador aprova.

O protótipo implementa a modelagem do documento
[`Trabalho AMS - Dicionário da Língua Brasileira de Sinais.pdf`](Trabalho%20AMS%20-%20Dicion%C3%A1rio%20da%20L%C3%ADngua%20Brasileira%20de%20Sinais.pdf),
com as correções registradas em `docs/`. Para ver o sistema sem rodá-lo, comece por
[`docs/TELAS.md`](docs/TELAS.md): fotos de todas as telas, de cada tipo de usuário, com a explicação de cada uma.

## Estrutura

```
.
├── README.md
├── Trabalho AMS - Dicionário da Língua Brasileira de Sinais.pdf   documento original (requisitos e design)
├── docker-compose.yml        PostgreSQL 16 (database libras)
├── backend/                  API Node 22 + Express, porta 3001
│   ├── db/schema.sql         tabelas
│   ├── scripts/              db-reset.js e seed.js (dados de exemplo)
│   ├── src/                  rotas, middleware, serviços, repositórios
│   ├── test/                 testes (node:test + supertest)
│   └── uploads/              arquivos de mídia e comprovantes (servidos em /uploads)
├── frontend/                 React + Vite, porta 5173
├── docs/
│   ├── CONTRATO.md           fonte de verdade do protótipo: banco, API, permissões, telas, decisões D1–D21
│   ├── REQUISITOS.md         requisitos revisados, casos de uso, matriz de rastreabilidade
│   ├── DECISOES.md           decisões D1–D21 e simplificações S1–S10
│   ├── RELATORIO.md          relatório do protótipo (resultados dos testes, limitações, pendências)
│   ├── TELAS.md              fotos de todas as telas, por tipo de usuário, explicadas
│   └── telas/                as fotos usadas em TELAS.md
└── diagramas/
    ├── atualizados/          diagramas refeitos em Mermaid (estado atual)
    ├── classe/               diagrama de classes original (draw.io)
    ├── atividades/           diagrama de atividades original (draw.io)
    └── sequencia/            diagramas de sequência originais (PNG; fonte draw.io embutido em sequencia-todos.pdf)
```

Os diagramas originais ficam como registro do "antes" e não são alterados. Os atualizados
(em `diagramas/atualizados/`) renderizam no GitHub e no VS Code e podem ser editados como texto:

| Diagrama | Arquivo |
|---|---|
| Classes (com ciclo de vida do sinal e da requisição) | [`classes.md`](diagramas/atualizados/classes.md) |
| Arquitetura do protótipo e o que ficou de fora | [`arquitetura.md`](diagramas/atualizados/arquitetura.md) |
| Atividades: requisição, criação, validação e notificação | [`atividades.md`](diagramas/atualizados/atividades.md) |
| Sequência: login | [`sequencia-login.md`](diagramas/atualizados/sequencia-login.md) |
| Sequência: cadastro, comprovante e aprovação pelo ADMIN | [`sequencia-cadastro-comprovante.md`](diagramas/atualizados/sequencia-cadastro-comprovante.md) |
| Sequência: criação de sinal | [`sequencia-criacao-sinal.md`](diagramas/atualizados/sequencia-criacao-sinal.md) |
| Sequência: consulta | [`sequencia-consulta.md`](diagramas/atualizados/sequencia-consulta.md) |
| Sequência: requisição e decisão do ADMIN | [`sequencia-requisicao.md`](diagramas/atualizados/sequencia-requisicao.md) |
| Sequência: validação (aprovar e reprovar) | [`sequencia-validacao.md`](diagramas/atualizados/sequencia-validacao.md) |

## Como executar

Pré-requisitos: Docker com Docker Compose e Node 22 ou mais novo.

**1. Banco** (na raiz do projeto)

```bash
docker compose up -d
```

PostgreSQL 16 na porta 5432: database `libras`, usuário `libras`, senha `libras`.

**2. Backend** (porta 3001)

```bash
cd backend
npm install
npm run seed     # recria as tabelas e carrega os dados de exemplo (apaga o que houver no banco)
npm run dev      # sobe a API em http://localhost:3001 (reinicia ao salvar; use npm start sem recarga)
```

Não é preciso `.env`: os valores padrão já apontam para o banco do Docker Compose. Variáveis aceitas:
`PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRA`, `UPLOAD_DIR`. `npm run db:reset` recria as tabelas
sem dados.

**3. Frontend** (porta 5173), em outro terminal

```bash
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173`. O Vite repassa `/api` e `/uploads` para `http://localhost:3001`.

**Testes do backend**

```bash
cd backend
npm test
```

Precisa do banco do Docker Compose no ar. Pela configuração atual de `backend/test/helpers.js`, os testes
criam e usam um banco separado (`libras_test`, ou `TEST_DATABASE_URL`) e uma pasta de uploads temporária,
sem mexer nos dados de `libras`.

### Usuários de exemplo

Senha de todos: `senha123`.

| E-mail | Nome | Papel |
|---|---|---|
| admin@libras.dev | Mariana Costa | ADMIN |
| admin2@libras.dev | Rafael Souza | ADMIN |
| prof@libras.dev | Carla Mendes | PROF (professor) |
| surda@libras.dev | Daniela Ribeiro | PS (pessoa surda) |
| aluno@libras.dev | Lucas Oliveira | AO (aluno ouvinte) |
| pendente@libras.dev | Juliana Ferreira | AO que pediu PROF, comprovante pendente |

O seed cria 21 sinais: 18 aprovados, 2 em validação (Vacina e Esquina) e 1 reprovado (Barulho), além de
requisições, exemplos e algumas notificações. "Banco" tem dois sentidos; Amarelo, Banheiro e Sapo têm uma
variante regional. Mais detalhes de execução em [`backend/README.md`](backend/README.md) e
[`frontend/README.md`](frontend/README.md); um roteiro de demonstração está em
[`docs/RELATORIO.md`](docs/RELATORIO.md), seção 6.

### Dados de exemplo e créditos

- **Vídeos:** base MINDS-Libras Dataset (Almeida, Rezende, Almeida, Toffolo e Guimarães, UFMG),
  DOI [10.5281/zenodo.2667329](https://doi.org/10.5281/zenodo.2667329), licença
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), recortados e recomprimidos
  (detalhes em `backend/db/seed-media/minds/LICENCA.md`).
- **Narração:** voz sintética Piper `pt_BR-faber-medium` (CC0).
- **O que é demonstração:** as descrições de como cada sinal é feito foram escritas pelo grupo observando
  quadros dos vídeos, sem revisão de especialista em Libras; as regiões das variantes foram atribuídas só
  para demonstrar o filtro (a base não informa região); "Banco (assento)" não tem gravação, só um cartão de
  texto. Não use esses dados como referência sobre Libras (`docs/DECISOES.md`, D18 a D21).

## Papéis

| Papel | Pode |
|---|---|
| AO | consultar, requisitar sinais, enviar comprovante para virar PS ou PROF |
| PS, PROF | consultar, requisitar e validar sinais |
| ADMIN | consultar, validar (menos os próprios), criar, editar e excluir sinais, aprovar cadastros, decidir requisições |

PS e PROF começam como AO até o ADMIN aprovar o comprovante. Detalhes em [`docs/REQUISITOS.md`](docs/REQUISITOS.md).
