# Plataforma de Ingressos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Banco PostgreSQL de 13 tabelas para compra de ingressos, app Tkinter com CRUD em todas as tabelas e 2 consultas obrigatórias, e o PDF de entrega.

**Architecture:** `sql/schema.sql` concentra constraints e triggers (RI1 a RI5). `app/repos/crud.py` faz inserir, remover e listar de qualquer tabela a partir de metadados em `app/tabelas.py`. Uma tela Tkinter genérica é instanciada uma vez por tabela. As consultas obrigatórias ficam em `app/consultas.py`.

**Tech Stack:** Python 3.11+, PostgreSQL 16 (docker-compose), psycopg2-binary, Tkinter, pytest, weasyprint e graphviz (só para o PDF).

**Spec:** `docs/superpowers/specs/2026-10-29-ingressos-design.md`

## Global Constraints

- Sem ORM: SQL à mão, valores sempre por parâmetro `%s`; nomes de tabela e coluna só via `psycopg2.sql.Identifier` e vindos de `tabelas.py`.
- 13 tabelas: `usuario`, `cliente`, `organizador`, `local`, `setor`, `categoria_evento`, `evento`, `sessao`, `tipo_ingresso`, `pedido`, `ingresso`, `pagamento`, `cupom`; todas com CRUD na interface.
- FKs com `ON DELETE RESTRICT`, exceto `setor.local_id` com `CASCADE`.
- Status do pedido: `('PENDENTE','PAGO','CANCELADO')`. `preco >= 0`, `quantidade > 0`.
- Conexão por `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`; padrões `localhost`, `5432`, `ingressos`, `ingressos`, `ingressos`.
- Mensagens de erro ao usuário em português.
- Testes rodam contra o PostgreSQL real do compose, sem mocks do banco.
- Repositório público, equipe: Arthur Perozin e Gabriel Vinícius.

## Review Focus

- Pedido `CANCELADO` não conta no estoque (RI1) nem na receita da consulta 2.
- Banco vazio: listagens e as 2 consultas devolvem lista vazia, sem exceção (a subconsulta de média devolve NULL).
- Venda do último ingresso de um tipo passa; a seguinte falha com mensagem de estoque esgotado.
- Remover linha referenciada (ex.: `evento` com sessão) mostra mensagem clara e a app continua utilizável.
- Formulário com campo obrigatório vazio ou número inválido mostra erro, não grava e não derruba a janela.

---

### Task 1: Infraestrutura do banco e schema

**Files:**
- Create: `docker-compose.yml`, `requirements.txt`, `.gitignore`, `sql/schema.sql`, `tests/conftest.py`, `tests/test_schema.py`

**Interfaces:**
- Produces: fixture pytest `conn` (psycopg2 connection, `autocommit=False`, rollback ao final do teste) sobre um banco com `schema.sql` aplicado. Tabelas e colunas (PK `id SERIAL`, salvo indicação):
  - `usuario(nome, email UNIQUE, senha_hash, data_cadastro DEFAULT now())`
  - `cliente(usuario_id PK/FK, cpf UNIQUE, data_nascimento)`
  - `organizador(usuario_id PK/FK, cnpj UNIQUE, razao_social)`
  - `local(nome, cidade, uf CHAR(2), endereco)`
  - `setor(local_id FK CASCADE, nome, capacidade, UNIQUE(local_id,nome))`
  - `categoria_evento(nome UNIQUE)`
  - `evento(organizador_id FK, categoria_id FK, local_id FK, titulo, descricao, classificacao_etaria)`
  - `sessao(evento_id FK, data_hora TIMESTAMP)`
  - `tipo_ingresso(sessao_id FK, setor_id FK, nome, preco NUMERIC(10,2), quantidade, UNIQUE(sessao_id,setor_id,nome))`
  - `cupom(codigo UNIQUE, percentual NUMERIC(5,2) CHECK 0<p<=100, validade DATE)`
  - `pedido(cliente_id FK cliente.usuario_id, cupom_id FK NULL, data_pedido DEFAULT now(), status DEFAULT 'PENDENTE')`
  - `ingresso(pedido_id FK, tipo_ingresso_id FK, codigo UNIQUE)`
  - `pagamento(pedido_id FK, forma CHECK IN ('PIX','CARTAO','BOLETO'), valor CHECK >0, data_pagamento DEFAULT now())`

- [ ] **Step 1: Write the failing test** em `tests/test_schema.py`: `test_existem_13_tabelas` (consulta `information_schema.tables` do schema `public`, compara com o conjunto da seção Global Constraints), `test_preco_negativo_rejeitado` (`INSERT` em `tipo_ingresso` com `preco=-1` levanta `psycopg2.errors.CheckViolation`), `test_status_invalido_rejeitado` (pedido com status `'XYZ'` levanta `CheckViolation`).
- [ ] **Step 2: Run** `docker compose up -d && pytest tests/test_schema.py -v`. Expected: FAIL (tabelas ausentes).
- [ ] **Step 3: Implement** `docker-compose.yml` (serviço `db`, `postgres:16`, porta 5432, credenciais `ingressos`, volume montando `./sql` em `/docker-entrypoint-initdb.d`), `sql/schema.sql` com as tabelas acima na ordem de dependência, `requirements.txt` (`psycopg2-binary`, `pytest`), `tests/conftest.py` com a fixture `conn`.
- [ ] **Step 4: Run** `docker compose down -v && docker compose up -d && pytest tests/test_schema.py -v`. Expected: 3 PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: schema do banco de ingressos"`

### Task 2: Triggers de integridade (RI1, RI2, RI3)

**Files:**
- Modify: `sql/schema.sql` (acrescentar funções e triggers ao final)
- Test: `tests/test_integridade.py`

**Interfaces:**
- Consumes: fixture `conn` e tabelas da Task 1.
- Produces: trigger `BEFORE INSERT` em `ingresso` que levanta exceção com mensagem contendo `estoque esgotado` (RI1, ignora ingressos de pedidos `CANCELADO`) ou `sessão já ocorreu` (RI2); triggers `BEFORE INSERT` em `cliente` e `organizador` que levantam exceção contendo `usuário já é` quando o `usuario_id` existe no outro subtipo (RI3).

- [ ] **Step 1: Write the failing tests** (helpers locais criam usuário, cliente, evento, sessão, setor e tipo de ingresso mínimos): `test_ultimo_ingresso_passa_e_seguinte_falha` (tipo com `quantidade=2`: 2 inserts OK, o 3º levanta erro com `estoque esgotado`), `test_pedido_cancelado_libera_estoque` (tipo com `quantidade=1`, vende 1, marca o pedido `CANCELADO`, nova venda em outro pedido passa), `test_sessao_passada_rejeitada` (sessão com `data_hora = now() - interval '1 day'`, insert de ingresso falha com `sessão já ocorreu`), `test_usuario_nao_pode_ser_cliente_e_organizador` (nos dois sentidos).
- [ ] **Step 2: Run** `pytest tests/test_integridade.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** as funções PL/pgSQL e triggers em `sql/schema.sql`. A contagem de RI1 é `COUNT(*)` de `ingresso` unido a `pedido` onde `status <> 'CANCELADO'` para o mesmo `tipo_ingresso_id`.
- [ ] **Step 4: Run** `docker compose down -v && docker compose up -d && pytest tests/ -v`. Expected: tudo PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: triggers de estoque, sessao e subtipos"`

### Task 3: Dados de exemplo (seed)

**Files:**
- Create: `sql/seed.sql`, `tests/test_seed.py`
- Modify: `docker-compose.yml` (montar `seed.sql` depois do schema; prefixar arquivos `01_`/`02_` se necessário para a ordem)

**Interfaces:**
- Produces: seed com pelo menos 3 linhas por tabela. Sessões usam `now() + interval 'N days'` (nunca datas fixas, por causa da RI2). Receita por evento, só pedidos `PAGO`: Evento A = 1000.00, Evento B = 400.00, Evento C = 100.00 (média 500.00). Existe pelo menos 1 pedido `CANCELADO` com ingressos, que não entra nesses totais.

- [ ] **Step 1: Write the failing test** `test_seed_popula_todas_as_tabelas` (cada uma das 13 tabelas com `COUNT(*) >= 3`).
- [ ] **Step 2: Run** `pytest tests/test_seed.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** `sql/seed.sql` com os valores acima.
- [ ] **Step 4: Run** `docker compose down -v && docker compose up -d && pytest tests/ -v`. Expected: tudo PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: seed de demonstracao"`

### Task 4: Conexão e metadados das tabelas

**Files:**
- Create: `app/__init__.py`, `app/db.py`, `app/tabelas.py`, `tests/test_tabelas.py`

**Interfaces:**
- Produces:
  - `app/db.py`: `conectar() -> psycopg2.extensions.connection` (lê as variáveis `DB_*`); `traduzir_erro(exc: Exception) -> str` (mensagem em português para `ForeignKeyViolation`, `UniqueViolation`, `CheckViolation`, `NotNullViolation`, `RaiseException` do trigger, `DataError`; fallback genérico).
  - `app/tabelas.py`: `@dataclass Coluna(nome: str, tipo: str, obrigatoria: bool, automatica: bool)` onde `tipo` ∈ `{"texto","inteiro","decimal","data","datahora"}`; `@dataclass Tabela(nome: str, rotulo: str, pk: list[str], colunas: list[Coluna])`; `TABELAS: dict[str, Tabela]` com as 13 tabelas, `automatica=True` para `id SERIAL` e colunas com `DEFAULT`.

- [ ] **Step 1: Write the failing tests**: `test_tabelas_batem_com_o_banco` (para cada tabela em `TABELAS`, os nomes de coluna são iguais aos de `information_schema.columns`), `test_traduzir_erro_fk` (provoca `ForeignKeyViolation` real e espera texto contendo `em uso`), `test_traduzir_erro_estoque` (espera texto contendo `estoque`).
- [ ] **Step 2: Run** `pytest tests/test_tabelas.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** `db.py` e `tabelas.py`.
- [ ] **Step 4: Run** `pytest tests/test_tabelas.py -v`. Expected: PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: conexao, metadados e traducao de erros"`

### Task 5: CRUD genérico

**Files:**
- Create: `app/repos/__init__.py`, `app/repos/crud.py`, `tests/test_crud.py`

**Interfaces:**
- Consumes: `Tabela`, `TABELAS` (Task 4), fixture `conn`.
- Produces:
  - `listar(conn, tabela: Tabela) -> tuple[list[str], list[tuple]]` (nomes das colunas e linhas, `ORDER BY` pela PK).
  - `inserir(conn, tabela: Tabela, valores: dict[str, str]) -> None`: converte textos conforme `Coluna.tipo`, trata `""` como `NULL` em colunas opcionais, levanta `ValueError("<rotulo da coluna> é obrigatório")` ou `ValueError("<rotulo> inválido")`; omite colunas `automatica` quando vazias; faz commit.
  - `remover(conn, tabela: Tabela, chave: dict[str, object]) -> int` (linhas removidas; commit; em erro faz rollback e relança).

- [ ] **Step 1: Write the failing tests** (sobre a seed): `test_listar_todas_as_tabelas` (cada uma devolve `>= 3` linhas e cabeçalho igual a `[c.nome for c in colunas]`), `test_inserir_e_remover_em_todas` (parametrizado nas 13: insere uma linha nova com dependências da seed e a remove em seguida; subtipos `cliente`/`organizador` usam um `usuario` recém-inserido), `test_inserir_obrigatorio_vazio` (`usuario` sem `nome` → `ValueError` contendo `obrigatório`), `test_inserir_numero_invalido` (`tipo_ingresso.preco="abc"` → `ValueError` contendo `inválido`), `test_remover_em_uso_levanta_fk` (`evento` com sessão → `psycopg2.errors.ForeignKeyViolation`, e a conexão continua usável), `test_listar_banco_vazio` (após `TRUNCATE ... CASCADE` na transação, listar devolve `[]`).
- [ ] **Step 2: Run** `pytest tests/test_crud.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** `crud.py` montando SQL com `psycopg2.sql` (`Identifier` para nomes, `Placeholder` para valores).
- [ ] **Step 4: Run** `pytest tests/ -v`. Expected: tudo PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: crud generico das 13 tabelas"`

### Task 6: Consultas obrigatórias

**Files:**
- Create: `app/consultas.py`, `tests/test_consultas.py`

**Interfaces:**
- Consumes: `conn`.
- Produces: `consulta_juncao(conn) -> tuple[list[str], list[tuple]]` com colunas `titulo, data_hora, cliente, codigo, preco` (SQL da seção 4 do spec, ordenada por `data_hora`); `consulta_receita_acima_da_media(conn) -> tuple[list[str], list[tuple]]` com colunas `titulo, receita` (SQL da seção 4 do spec, mas somando só ingressos de pedidos com `status = 'PAGO'`, na consulta externa e na subconsulta).

- [ ] **Step 1: Write the failing tests**: `test_juncao_tem_6_colunas_logicas_e_linhas` (cabeçalho exato e `len(linhas) >= 1`), `test_receita_acima_da_media_so_evento_a` (devolve exatamente uma linha: título do Evento A, receita `Decimal("1000.00")`), `test_pedido_cancelado_fora_da_receita` (cancela um pedido `PAGO` do Evento B numa transação e confere que sua receita cai), `test_consultas_com_banco_vazio` (após `TRUNCATE`, as duas devolvem `[]`).
- [ ] **Step 2: Run** `pytest tests/test_consultas.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** as duas funções.
- [ ] **Step 4: Run** `pytest tests/ -v`. Expected: tudo PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: consultas de juncao e de receita acima da media"`

### Task 7: Interface Tkinter

**Files:**
- Create: `app/views/__init__.py`, `app/views/tabela_view.py`, `app/views/consultas_view.py`, `app/main.py`, `tests/test_views.py`

**Interfaces:**
- Consumes: `listar`, `inserir`, `remover` (Task 5), `TABELAS`, `traduzir_erro` (Task 4), `consulta_juncao`, `consulta_receita_acima_da_media` (Task 6).
- Produces:
  - `TabelaView(master: tk.Misc, conn, tabela: Tabela)` (`ttk.Frame`): `Treeview` com as colunas, um `Entry` rotulado por coluna não automática, botões "Inserir", "Remover selecionado", "Atualizar". Métodos públicos `atualizar() -> None`, `acao_inserir() -> None`, `acao_remover() -> None`. Erros vão por `self.mostrar_erro(msg: str)` (usa `messagebox.showerror`, sobrescrevível em teste).
  - `ConsultasView(master, conn)` (`ttk.Frame`): dois botões, "Ingressos vendidos (junção)" e "Eventos com receita acima da média", resultado numa `Treeview`.
  - `app/main.py`: `main()` abre `ttk.Notebook` com 13 abas de `TabelaView` mais a aba "Consultas"; `python -m app.main` inicia.

- [ ] **Step 1: Write the failing tests** (instanciam os frames sem `mainloop`; pulam com `pytest.skip` se não houver display, e rodam com `xvfb-run` no CI local): `test_aba_lista_linhas_da_seed` (Treeview de `local` com `>= 3` filhos), `test_inserir_vazio_mostra_erro_sem_gravar` (`mostrar_erro` capturado, contagem da tabela inalterada), `test_remover_em_uso_mostra_erro_e_app_continua` (remove `evento` com sessão; erro capturado; `atualizar()` ainda funciona), `test_consultas_view_preenche_treeview`.
- [ ] **Step 2: Run** `xvfb-run pytest tests/test_views.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** as views e `main.py`; todo erro do banco passa por `traduzir_erro` e `conn.rollback()`.
- [ ] **Step 4: Run** `xvfb-run pytest tests/ -v`; depois abrir `python -m app.main` e conferir à mão: 14 abas, inserir e remover em `categoria_evento`, rodar as 2 consultas. Expected: testes PASS e fluxo manual OK.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: interface tkinter"`

### Task 8: Documentos e PDF de entrega

**Files:**
- Create: `docs/sumario_executivo.md`, `docs/eer.dot`, `docs/gerar_dicionario.py`, `docs/dicionario.md` (gerado), `docs/montar_pdf.py`, `docs/entrega.pdf` (gerado), `tests/test_docs.py`

**Interfaces:**
- Consumes: `conn`, `TABELAS`.
- Produces: `gerar_dicionario(conn) -> str` em `docs/gerar_dicionario.py`, markdown na notação relacional (`TABELA(pk, atributo, #fk)` seguida de uma tabela de colunas com tipo, nulidade e restrições, lidos de `information_schema`); `montar_pdf()` em `docs/montar_pdf.py` gera `docs/eer.svg` (via `dot -Tsvg`) e `docs/entrega.pdf` com capa (equipe: Arthur Perozin e Gabriel Vinícius), seções 1 a 4 do enunciado na ordem (sumário executivo, EER com RIs RI1 a RI5 como observações, dicionário de dados, link do repositório).

- [ ] **Step 1: Write the failing tests**: `test_dicionario_cobre_13_tabelas_e_marca_fks` (cada nome de tabela aparece e há ao menos um `#` de FK em `pedido`), `test_pdf_gerado` (`entrega.pdf` existe, começa com `%PDF`, tamanho `> 10_000` bytes).
- [ ] **Step 2: Run** `pytest tests/test_docs.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement**: escrever o sumário executivo (1 a 2 páginas: contexto da plataforma, atores, operações, volume esperado, regras de negócio); escrever `eer.dot` com as 13 entidades, generalização `usuario` (d, total) → `cliente`/`organizador`, `tipo_ingresso` como entidade associativa, entidade fraca `setor`, cardinalidades e as RIs em nós de nota; implementar `gerar_dicionario` e `montar_pdf` (markdown → HTML → weasyprint). Instalar `graphviz` e `weasyprint` se ausentes e registrar em `requirements.txt` (só `weasyprint`; `graphviz` no README).
- [ ] **Step 4: Run** `python docs/montar_pdf.py && pytest tests/test_docs.py -v`; abrir o PDF e conferir os 4 itens. Expected: PASS e PDF legível.
- [ ] **Step 5: Commit** `git add -A && git commit -m "docs: sumario, EER, dicionario e PDF de entrega"`

### Task 9: README e publicação

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write** `README.md`: visão geral, pré-requisitos (Python, Docker, `python3-tk`, graphviz), passos (`docker compose up -d`, `pip install -r requirements.txt`, `python -m app.main`), como rodar os testes, e o roteiro de demonstração de 6 passos (listar uma tabela, inserir, remover, remoção bloqueada por FK, consulta de junção, consulta de média).
- [ ] **Step 2: Run** num clone limpo (`git clone` em diretório temporário seguido dos passos do README). Expected: app abre com a seed e os testes passam.
- [ ] **Step 3: Commit** `git add -A && git commit -m "docs: readme e roteiro de demonstracao"`
- [ ] **Step 4: Push** para `origin main` (só com autorização explícita; o SSH desta máquina dá timeout, usar HTTPS ou outra rede) e confirmar que o repositório está público.
