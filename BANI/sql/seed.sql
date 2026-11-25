-- Dados de demonstração. Sessões usam datas relativas a now() por causa da RI2.

INSERT INTO usuario (nome, email, senha_hash) VALUES
 ('Ana Souza',      'ana@email.com',      'hash1'),
 ('Bruno Lima',     'bruno@email.com',    'hash2'),
 ('Carla Dias',     'carla@email.com',    'hash3'),
 ('Rock Produções', 'rock@prod.com',      'hash4'),
 ('Teatro Livre',   'teatro@livre.com',   'hash5'),
 ('Liga Esportiva', 'liga@esporte.com',   'hash6');

INSERT INTO cliente (usuario_id, cpf, data_nascimento) VALUES
 (1, '11111111111', '1995-03-10'),
 (2, '22222222222', '1988-07-22'),
 (3, '33333333333', '2001-12-05');

INSERT INTO organizador (usuario_id, cnpj, razao_social) VALUES
 (4, '11111111000101', 'Rock Produções Ltda'),
 (5, '22222222000102', 'Teatro Livre ME'),
 (6, '33333333000103', 'Liga Esportiva Catarinense');

INSERT INTO local (nome, cidade, uf, endereco) VALUES
 ('Arena Joinville',        'Joinville',    'SC', 'Av. Santos Dumont, 1000'),
 ('Teatro Juarez Machado',  'Joinville',    'SC', 'Rua Rio Branco, 200'),
 ('Estádio Municipal',      'Florianópolis','SC', 'Rua do Esporte, 50');

INSERT INTO setor (local_id, nome, capacidade) VALUES
 (1, 'Pista',        3000),
 (1, 'Camarote',      300),
 (2, 'Plateia',       400),
 (2, 'Balcão',        150),
 (3, 'Arquibancada', 8000),
 (3, 'Cadeira',      1500);

INSERT INTO categoria_evento (nome) VALUES ('Show'), ('Teatro'), ('Esporte');

INSERT INTO evento (organizador_id, categoria_id, local_id, titulo, descricao, classificacao_etaria) VALUES
 (4, 1, 1, 'Rock Fest 2026',    'Festival com bandas nacionais', 16),
 (5, 2, 2, 'O Auto da Compadecida', 'Montagem teatral clássica',  12),
 (6, 3, 3, 'Copa Catarinense',  'Final do campeonato estadual',    0);

INSERT INTO sessao (evento_id, data_hora) VALUES
 (1, now() + interval '30 days'),
 (2, now() + interval '20 days'),
 (3, now() + interval '45 days'),
 (1, now() + interval '31 days');

INSERT INTO tipo_ingresso (sessao_id, setor_id, nome, preco, quantidade) VALUES
 (1, 1, 'Inteira', 250.00, 100),
 (1, 1, 'Meia',    125.00,  50),
 (2, 3, 'Inteira', 100.00,  80),
 (2, 3, 'Meia',     50.00,  40),
 (3, 5, 'Inteira',  50.00, 200);

INSERT INTO cupom (codigo, percentual, validade) VALUES
 ('BEMVINDO10', 10.00, current_date + 90),
 ('MEIA20',     20.00, current_date + 60),
 ('FIM30',      30.00, current_date + 30);

INSERT INTO pedido (cliente_id, cupom_id, status) VALUES
 (1, NULL, 'PAGO'),
 (2, NULL, 'PAGO'),
 (3, 1,    'PAGO'),
 (1, NULL, 'PAGO'),
 (2, NULL, 'PAGO'),
 (3, NULL, 'CANCELADO'),
 (1, NULL, 'PENDENTE');

-- Receita (só pedidos PAGO): Rock Fest 1000, Auto da Compadecida 400, Copa 100 (média 500)
INSERT INTO ingresso (pedido_id, tipo_ingresso_id, codigo)
SELECT 1, 1, 'ING-P1-' || g FROM generate_series(1, 3) g;
INSERT INTO ingresso (pedido_id, tipo_ingresso_id, codigo)
SELECT 2, 2, 'ING-P2-' || g FROM generate_series(1, 2) g;
INSERT INTO ingresso (pedido_id, tipo_ingresso_id, codigo)
SELECT 3, 3, 'ING-P3-' || g FROM generate_series(1, 3) g;
INSERT INTO ingresso (pedido_id, tipo_ingresso_id, codigo)
SELECT 4, 4, 'ING-P4-' || g FROM generate_series(1, 2) g;
INSERT INTO ingresso (pedido_id, tipo_ingresso_id, codigo)
SELECT 5, 5, 'ING-P5-' || g FROM generate_series(1, 2) g;
INSERT INTO ingresso (pedido_id, tipo_ingresso_id, codigo)
SELECT 6, 5, 'ING-P6-' || g FROM generate_series(1, 2) g;
INSERT INTO ingresso (pedido_id, tipo_ingresso_id, codigo) VALUES (7, 2, 'ING-P7-1');

INSERT INTO pagamento (pedido_id, forma, valor) VALUES
 (1, 'PIX',    750.00),
 (2, 'CARTAO', 250.00),
 (3, 'CARTAO', 270.00),
 (4, 'BOLETO', 100.00),
 (5, 'PIX',    100.00);
