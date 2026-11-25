# Plataforma de Compra de Ingressos — Design

Data: 2026-10-29
Disciplina: Banco de Dados (UDESC) — trabalho de BD relacional + aplicação com API SQL

## 1. Objetivo

Entregar, para a disciplina de BD:

1. Sumário executivo do domínio (plataforma de compra de ingressos).
2. Esquema conceitual EER (entidades, relacionamentos, atributos, generalização, entidade associativa, RIs como observações).
3. Esquema lógico relacional em forma de dicionário de dados.
4. Link do repositório com a aplicação.

Os itens 1 a 4 são reunidos em **um único PDF** para o Moodle. A aplicação é demonstrada à professora.

## 2. Restrições (do enunciado e das decisões)

- Python, PostgreSQL via `psycopg2`, interface desktop Tkinter.
- **Sem ORM** nem framework que abstraia a camada de BD: SQL escrito à mão, com parâmetros `%s`.
- Aplicação deve ter: inserir, remover e listar tuplas **de todas as tabelas**; uma consulta com junção; uma consulta com subconsulta e agregação.
- Mínimo de 5 tabelas relacionadas (este projeto usa 13, todas com CRUD).
- Repositório público no GitHub, com fontes e banco (scripts SQL).
- Domínio sem sobreposição com os de aula nem com outras equipes (a confirmar na planilha da turma).

## 3. Modelo conceitual (13 tabelas)

| Entidade | Descrição | Relacionamentos |
|---|---|---|
| `USUARIO` | Supertipo: nome, e-mail (único), senha_hash, data_cadastro | Generalização **total e disjunta** |
| `CLIENTE` | Subtipo: cpf (único), data_nascimento | 1:N com `PEDIDO` |
| `ORGANIZADOR` | Subtipo: cnpj (único), razão social | 1:N com `EVENTO` |
| `LOCAL` | Casa de shows, estádio, teatro: nome, cidade, UF, endereço | 1:N com `SETOR`, 1:N com `EVENTO` |
| `SETOR` | Entidade fraca de `LOCAL`: nome, capacidade | N:M com `SESSAO` via `TIPO_INGRESSO` |
| `CATEGORIA_EVENTO` | Show, teatro, esporte, festival | 1:N com `EVENTO` |
| `EVENTO` | título, descrição, classificação etária | 1:N com `SESSAO` |
| `SESSAO` | data_hora de uma realização do evento | N:M com `SETOR` via `TIPO_INGRESSO` |
| `TIPO_INGRESSO` | **Entidade associativa** `SESSAO` × `SETOR`: nome (inteira/meia/VIP), preço, quantidade | 1:N com `INGRESSO` |
| `PEDIDO` | cliente, data, status, cupom opcional | 1:N com `INGRESSO`, 1:N com `PAGAMENTO` |
| `INGRESSO` | código único, tipo de ingresso, pedido | |
| `PAGAMENTO` | pedido, forma, valor, data | |
| `CUPOM` | código, percentual de desconto, validade | 1:N com `PEDIDO` (opcional) |

A generalização gera 3 tabelas (`usuario`, `cliente`, `organizador`); com as outras 10, o total é 13.

### Regras de integridade (observações no EER)

- RI1: ingressos vendidos de um `TIPO_INGRESSO` não podem exceder `quantidade`.
- RI2: não se vende ingresso de sessão cuja `data_hora` já passou.
- RI3: um `USUARIO` é cliente **ou** organizador, nunca ambos.
- RI4: o total do pedido é a soma dos preços dos ingressos menos o desconto do cupom (calculado por consulta, não armazenado).
- RI5: `preco >= 0`, `quantidade > 0`, status do pedido em `('PENDENTE','PAGO','CANCELADO')`.

## 4. Banco de dados

- `sql/schema.sql`: tabelas, PKs, FKs, UNIQUE, CHECKs e triggers.
- `sql/seed.sql`: dados de exemplo para a demonstração.
- `docker-compose.yml`: sobe o PostgreSQL com o schema e a seed aplicados na inicialização.
- FKs com `ON DELETE RESTRICT`, exceto `SETOR` → `LOCAL`, que usa `CASCADE` (entidade fraca).
- **Triggers** (`BEFORE INSERT`):
  - em `ingresso`: aplica RI1 e RI2;
  - em `cliente` e `organizador`: aplica RI3.

### Consultas obrigatórias

**Junção** (ingressos vendidos com evento, sessão e cliente): `ingresso ⋈ pedido ⋈ usuario ⋈ tipo_ingresso ⋈ sessao ⋈ evento`, ordenada por data da sessão.

**Subconsulta + agregação** (eventos com receita acima da média): `SUM(preco)` por evento no `HAVING`, comparado com `AVG` da receita por evento calculada numa subconsulta.

O SQL completo fica em `app/consultas.py` e no PDF.

## 5. Aplicação

```
BANI_BCC/
├── docker-compose.yml
├── sql/{schema.sql, seed.sql}
├── app/
│   ├── main.py        # janela principal Tkinter com abas
│   ├── db.py          # conexão psycopg2 e helpers
│   ├── tabelas.py     # metadados de cada tabela (colunas, tipos, PK, FKs)
│   ├── repos/         # inserir, remover, listar por tabela (SQL à mão)
│   ├── views/         # tela genérica guiada por tabelas.py
│   └── consultas.py   # as 2 consultas obrigatórias
├── tests/
├── docs/
├── requirements.txt
└── README.md
```

- **Uma aba por tabela** (13 abas): `Treeview` com as tuplas, formulário de inserção e botão "Remover selecionado".
- **Aba "Consultas"**: dois botões, um para cada consulta obrigatória, com o resultado numa `Treeview`.
- Tela genérica guiada por metadados evita escrever 13 telas à mão e facilita explicar o código na demonstração.
- Erros do banco (FK, CHECK, trigger de estoque) viram mensagem em português numa caixa de diálogo, sem derrubar a janela.
- Configuração da conexão por variáveis de ambiente (`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`), com valores padrão que batem com o `docker-compose.yml`.

## 6. Testes

- `pytest` rodando contra um PostgreSQL real (o do compose), sem mocks do banco.
- Testes de `repos/`: inserir, listar e remover em cada tabela.
- Testes de integridade: venda acima do estoque falha (RI1); sessão passada falha (RI2); usuário nos dois subtipos falha (RI3); remoção com FK em uso falha.
- Testes das duas consultas contra a seed, com resultados esperados conhecidos.
- A interface Tkinter é verificada manualmente na demonstração (roteiro no README).

## 7. Entrega

1. `docs/`: sumário executivo (texto), EER (diagrama), dicionário de dados (notação relacional).
2. PDF único montado a partir de `docs/`, com o link do repositório no item 4.
3. README com passos para subir o banco, instalar dependências, rodar a app e o roteiro da demonstração.

## 8. Fora de escopo

- Autenticação real, pagamento real, mapa de assentos numerados, envio de e-mail.
- Frameworks web e ORMs.
- Concorrência de alta carga (o trigger de estoque cobre o caso básico).

## 9. Pontos em aberto

Nenhum.

Equipe (capa do PDF): Arthur Perozin e Gabriel Vinícius.
