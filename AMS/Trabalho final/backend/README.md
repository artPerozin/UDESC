# Backend: Dicionário de Libras

API do protótipo. A especificação dos endpoints está em `../docs/CONTRATO.md`.

## Requisitos

- Node 22
- Docker com Compose (o PostgreSQL 16 roda em container; não precisa de psql no host)

## Subir o banco

Na raiz do projeto:

```sh
docker compose up -d
```

Banco, usuário e senha são `libras`, porta 5432, dados no volume nomeado `libras-pgdata`.

## Instalar e preparar

```sh
cd backend
npm install
npm run seed
```

## Scripts

- `npm run db:reset`: recria o schema a partir de `db/schema.sql`.
- `npm run seed`: recria o schema e popula com os dados de exemplo (pode ser repetido). Copia para `uploads/seed/` as mídias de `db/seed-media/` (vídeos e descrições em `minds/`, narrações em `narracao/`, cartão do "Banco (assento)" em `exemplo/`) e gera os PDFs dos comprovantes. Se faltar algum arquivo, para antes de mexer no banco e diz qual falta.
- `npm run dev`: sobe a API com `--watch`.
- `npm start`: sobe a API sem watch.
- `npm test`: roda `node:test` + supertest num banco separado `libras_test` (criado automaticamente; troque com `TEST_DATABASE_URL`), com uploads numa pasta temporária e arquivos de mentira no lugar das mídias de `db/seed-media/`. Não mexe no banco `libras`.

A API fica em `http://localhost:3001/api` e as mídias em `http://localhost:3001/uploads/...`.

Porta, banco e segredos podem ser ajustados em `.env` (veja `.env.example`).

## Vídeos de exemplo

MINDS-Libras Dataset (Almeida, Rezende, Almeida, Toffolo e Guimarães, UFMG), DOI [10.5281/zenodo.2667329](https://doi.org/10.5281/zenodo.2667329), licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), Sinalizador 7, recortados e recomprimidos. Detalhes em `db/seed-media/minds/LICENCA.md`. As descrições de como cada sinal é feito foram escritas a partir dos vídeos, sem revisão de especialista.

Narrações: voz sintética Piper `pt_BR-faber-medium` (CC0), https://huggingface.co/rhasspy/piper-voices (veja `db/seed-media/narracao/LICENCA.md`).

## Usuários do seed

Senha `senha123` para todos.

| E-mail | Papel |
|---|---|
| admin@libras.dev | ADMIN |
| admin2@libras.dev | ADMIN |
| prof@libras.dev | PROF |
| surda@libras.dev | PS |
| aluno@libras.dev | AO |
| pendente@libras.dev | AO (pediu PROF, verificação pendente) |

## Exemplo com curl

```sh
curl -s -X POST localhost:3001/api/auth/login -H 'Content-Type: application/json' -d '{"email":"admin@libras.dev","senha":"senha123"}'
curl -s localhost:3001/api/sinais -H "Authorization: Bearer <token>"
```

## Estrutura

- `src/routes`: controllers (HTTP e RBAC)
- `src/services`: regras de negócio
- `src/repositories`: SQL parametrizado com `pg`
- `src/middleware`: JWT/RBAC e upload

## Inspecionar o banco

```sh
docker compose exec db psql -U libras -d libras
```
