Notação: <u>sublinhado</u> = chave primária; `#` = chave estrangeira.

USUARIO(<u>id</u>, nome, email, senha_hash, data_cadastro)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| id | INTEGER | não | PK |
| nome | VARCHAR(120) | não |  |
| email | VARCHAR(160) | não | UNIQUE |
| senha_hash | VARCHAR(255) | não |  |
| data_cadastro | TIMESTAMP | não | DEFAULT now() |

CLIENTE(<u>#usuario_id</u>, cpf, data_nascimento)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| usuario_id | INTEGER | não | PK; FK → usuario(id) ON DELETE RESTRICT |
| cpf | CHAR(11) | não | UNIQUE |
| data_nascimento | DATE | não |  |

ORGANIZADOR(<u>#usuario_id</u>, cnpj, razao_social)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| usuario_id | INTEGER | não | PK; FK → usuario(id) ON DELETE RESTRICT |
| cnpj | CHAR(14) | não | UNIQUE |
| razao_social | VARCHAR(160) | não |  |

LOCAL(<u>id</u>, nome, cidade, uf, endereco)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| id | INTEGER | não | PK |
| nome | VARCHAR(120) | não |  |
| cidade | VARCHAR(80) | não |  |
| uf | CHAR(2) | não |  |
| endereco | VARCHAR(200) | não |  |

SETOR(<u>id</u>, #local_id, nome, capacidade)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| id | INTEGER | não | PK |
| local_id | INTEGER | não | FK → local(id) ON DELETE CASCADE; UNIQUE(local_id, nome) |
| nome | VARCHAR(60) | não | UNIQUE(local_id, nome) |
| capacidade | INTEGER | não | CHECK((capacidade > 0)) |

CATEGORIA_EVENTO(<u>id</u>, nome)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| id | INTEGER | não | PK |
| nome | VARCHAR(60) | não | UNIQUE |

EVENTO(<u>id</u>, #organizador_id, #categoria_id, #local_id, titulo, descricao, classificacao_etaria)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| id | INTEGER | não | PK |
| organizador_id | INTEGER | não | FK → organizador(usuario_id) ON DELETE RESTRICT |
| categoria_id | INTEGER | não | FK → categoria_evento(id) ON DELETE RESTRICT |
| local_id | INTEGER | não | FK → local(id) ON DELETE RESTRICT |
| titulo | VARCHAR(160) | não |  |
| descricao | TEXT | sim |  |
| classificacao_etaria | INTEGER | não | CHECK((classificacao_etaria >= 0)); DEFAULT 0 |

SESSAO(<u>id</u>, #evento_id, data_hora)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| id | INTEGER | não | PK |
| evento_id | INTEGER | não | FK → evento(id) ON DELETE RESTRICT |
| data_hora | TIMESTAMP | não |  |

TIPO_INGRESSO(<u>id</u>, #sessao_id, #setor_id, nome, preco, quantidade)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| id | INTEGER | não | PK |
| sessao_id | INTEGER | não | FK → sessao(id) ON DELETE RESTRICT; UNIQUE(sessao_id, setor_id, nome) |
| setor_id | INTEGER | não | FK → setor(id) ON DELETE RESTRICT; UNIQUE(sessao_id, setor_id, nome) |
| nome | VARCHAR(60) | não | UNIQUE(sessao_id, setor_id, nome) |
| preco | NUMERIC(10,2) | não | CHECK((preco >= (0)::numeric)) |
| quantidade | INTEGER | não | CHECK((quantidade > 0)) |

CUPOM(<u>id</u>, codigo, percentual, validade)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| id | INTEGER | não | PK |
| codigo | VARCHAR(30) | não | UNIQUE |
| percentual | NUMERIC(5,2) | não | CHECK(((percentual > (0)::numeric) AND (percentual <= (100)::numeric))) |
| validade | DATE | não |  |

PEDIDO(<u>id</u>, #cliente_id, #cupom_id, data_pedido, status)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| id | INTEGER | não | PK |
| cliente_id | INTEGER | não | FK → cliente(usuario_id) ON DELETE RESTRICT |
| cupom_id | INTEGER | sim | FK → cupom(id) ON DELETE RESTRICT |
| data_pedido | TIMESTAMP | não | DEFAULT now() |
| status | VARCHAR(10) | não | CHECK(((status)::text = ANY ((ARRAY['PENDENTE'::character varying, 'PAGO'::character varying, 'CANCELADO'::character varying])::text[]))); DEFAULT 'PENDENTE' |

INGRESSO(<u>id</u>, #pedido_id, #tipo_ingresso_id, codigo)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| id | INTEGER | não | PK |
| pedido_id | INTEGER | não | FK → pedido(id) ON DELETE RESTRICT |
| tipo_ingresso_id | INTEGER | não | FK → tipo_ingresso(id) ON DELETE RESTRICT |
| codigo | VARCHAR(40) | não | UNIQUE |

PAGAMENTO(<u>id</u>, #pedido_id, forma, valor, data_pagamento)

| Coluna | Tipo | Nulo | Restrições |
|---|---|---|---|
| id | INTEGER | não | PK |
| pedido_id | INTEGER | não | FK → pedido(id) ON DELETE RESTRICT |
| forma | VARCHAR(10) | não | CHECK(((forma)::text = ANY ((ARRAY['PIX'::character varying, 'CARTAO'::character varying, 'BOLETO'::character varying])::text[]))) |
| valor | NUMERIC(10,2) | não | CHECK((valor > (0)::numeric)) |
| data_pagamento | TIMESTAMP | não | DEFAULT now() |

### Regras de integridade

- **RI1** — a quantidade de ingressos vendidos de um tipo (pedidos não cancelados) não pode exceder `tipo_ingresso.quantidade` (trigger `trg_valida_venda_ingresso`).
- **RI2** — não se vende ingresso de sessão cuja `data_hora` já passou (mesmo trigger).
- **RI3** — um usuário é cliente ou organizador, nunca ambos (triggers `trg_valida_subtipo_cliente` e `trg_valida_subtipo_organizador`).
- **RI4** — o total do pedido é a soma dos preços dos ingressos menos o desconto do cupom; é calculado por consulta, não armazenado.
- **RI5** — `preco >= 0`, `quantidade > 0`, status do pedido em (`PENDENTE`, `PAGO`, `CANCELADO`) — constraints `CHECK`.
