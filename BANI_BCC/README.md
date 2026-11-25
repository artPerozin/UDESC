# Plataforma de Compra de Ingressos

Trabalho de Banco de Dados (UDESC) — **Arthur Perozin e Gabriel Vinícius**.

Banco relacional PostgreSQL com 13 tabelas e aplicação desktop em Python (Tkinter + psycopg2). **Sem ORM**: todo o SQL é escrito à mão.

## O que a aplicação faz

- Inserir, remover e listar tuplas de **todas as 13 tabelas** (uma aba por tabela).
- Aba **Consultas** com:
  - **Junção**: ingressos vendidos com evento, sessão e cliente.
  - **Subconsulta + agregação**: eventos com receita acima da média (só pedidos pagos).
- Regras de integridade no banco (triggers e CHECKs): estoque, sessão no passado, usuário só cliente **ou** organizador.

## Como rodar

Pré-requisitos: Python 3.11+ com Tkinter (`sudo apt install python3-tk` no Ubuntu) e Docker.

```bash
docker compose up -d                 # PostgreSQL em localhost:5433, com schema e dados de exemplo
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m app.main                   # abre a aplicação
```

A conexão usa as variáveis `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD` (padrões: `localhost`, `5433`, `ingressos`, `ingressos`, `ingressos`).

Para recriar o banco do zero: `docker compose down -v && docker compose up -d`.

## Testes

```bash
pytest          # precisa do banco no ar; os testes de interface precisam de display
```

## Estrutura

```
sql/schema.sql, sql/seed.sql   banco: tabelas, constraints, triggers e dados de exemplo
app/                           db.py, tabelas.py (metadados), repos/crud.py, consultas.py, views/, main.py
tests/                         pytest contra o PostgreSQL real
docs/                          sumário executivo, EER, dicionário de dados e entrega.pdf
```

Para regenerar o PDF: `python -m docs.montar_pdf` (precisa do banco no ar).

## Roteiro da demonstração

1. Abrir a aba **Local** e mostrar as tuplas listadas.
2. Inserir uma categoria na aba **Categoria de evento** (por exemplo, "Festival") e ver a lista atualizar.
3. Selecionar a categoria criada e clicar em **Remover selecionado**.
4. Na aba **Evento**, tentar remover "Rock Fest 2026": a aplicação mostra que o registro está em uso e continua funcionando.
5. Na aba **Consultas**, rodar **Ingressos vendidos (junção)**.
6. Rodar **Eventos com receita acima da média**: aparece só o "Rock Fest 2026" (receita 1000,00; média 500,00).
