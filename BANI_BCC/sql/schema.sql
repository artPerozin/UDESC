-- Plataforma de compra de ingressos

CREATE TABLE usuario (
    id            SERIAL PRIMARY KEY,
    nome          VARCHAR(120) NOT NULL,
    email         VARCHAR(160) NOT NULL UNIQUE,
    senha_hash    VARCHAR(255) NOT NULL,
    data_cadastro TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE cliente (
    usuario_id      INTEGER PRIMARY KEY REFERENCES usuario(id) ON DELETE RESTRICT,
    cpf             CHAR(11) NOT NULL UNIQUE,
    data_nascimento DATE NOT NULL
);

CREATE TABLE organizador (
    usuario_id   INTEGER PRIMARY KEY REFERENCES usuario(id) ON DELETE RESTRICT,
    cnpj         CHAR(14) NOT NULL UNIQUE,
    razao_social VARCHAR(160) NOT NULL
);

CREATE TABLE local (
    id       SERIAL PRIMARY KEY,
    nome     VARCHAR(120) NOT NULL,
    cidade   VARCHAR(80) NOT NULL,
    uf       CHAR(2) NOT NULL,
    endereco VARCHAR(200) NOT NULL
);

CREATE TABLE setor (
    id         SERIAL PRIMARY KEY,
    local_id   INTEGER NOT NULL REFERENCES local(id) ON DELETE CASCADE,
    nome       VARCHAR(60) NOT NULL,
    capacidade INTEGER NOT NULL CHECK (capacidade > 0),
    UNIQUE (local_id, nome)
);

CREATE TABLE categoria_evento (
    id   SERIAL PRIMARY KEY,
    nome VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE evento (
    id                  SERIAL PRIMARY KEY,
    organizador_id      INTEGER NOT NULL REFERENCES organizador(usuario_id) ON DELETE RESTRICT,
    categoria_id        INTEGER NOT NULL REFERENCES categoria_evento(id) ON DELETE RESTRICT,
    local_id            INTEGER NOT NULL REFERENCES local(id) ON DELETE RESTRICT,
    titulo              VARCHAR(160) NOT NULL,
    descricao           TEXT,
    classificacao_etaria INTEGER NOT NULL DEFAULT 0 CHECK (classificacao_etaria >= 0)
);

CREATE TABLE sessao (
    id        SERIAL PRIMARY KEY,
    evento_id INTEGER NOT NULL REFERENCES evento(id) ON DELETE RESTRICT,
    data_hora TIMESTAMP NOT NULL
);

CREATE TABLE tipo_ingresso (
    id         SERIAL PRIMARY KEY,
    sessao_id  INTEGER NOT NULL REFERENCES sessao(id) ON DELETE RESTRICT,
    setor_id   INTEGER NOT NULL REFERENCES setor(id) ON DELETE RESTRICT,
    nome       VARCHAR(60) NOT NULL,
    preco      NUMERIC(10,2) NOT NULL CHECK (preco >= 0),
    quantidade INTEGER NOT NULL CHECK (quantidade > 0),
    UNIQUE (sessao_id, setor_id, nome)
);

CREATE TABLE cupom (
    id         SERIAL PRIMARY KEY,
    codigo     VARCHAR(30) NOT NULL UNIQUE,
    percentual NUMERIC(5,2) NOT NULL CHECK (percentual > 0 AND percentual <= 100),
    validade   DATE NOT NULL
);

CREATE TABLE pedido (
    id          SERIAL PRIMARY KEY,
    cliente_id  INTEGER NOT NULL REFERENCES cliente(usuario_id) ON DELETE RESTRICT,
    cupom_id    INTEGER REFERENCES cupom(id) ON DELETE RESTRICT,
    data_pedido TIMESTAMP NOT NULL DEFAULT now(),
    status      VARCHAR(10) NOT NULL DEFAULT 'PENDENTE'
                CHECK (status IN ('PENDENTE', 'PAGO', 'CANCELADO'))
);

CREATE TABLE ingresso (
    id              SERIAL PRIMARY KEY,
    pedido_id       INTEGER NOT NULL REFERENCES pedido(id) ON DELETE RESTRICT,
    tipo_ingresso_id INTEGER NOT NULL REFERENCES tipo_ingresso(id) ON DELETE RESTRICT,
    codigo          VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE pagamento (
    id             SERIAL PRIMARY KEY,
    pedido_id      INTEGER NOT NULL REFERENCES pedido(id) ON DELETE RESTRICT,
    forma          VARCHAR(10) NOT NULL CHECK (forma IN ('PIX', 'CARTAO', 'BOLETO')),
    valor          NUMERIC(10,2) NOT NULL CHECK (valor > 0),
    data_pagamento TIMESTAMP NOT NULL DEFAULT now()
);

-- RI1 (estoque) e RI2 (sessão no passado): validadas antes de vender um ingresso
CREATE FUNCTION valida_venda_ingresso() RETURNS trigger AS $$
DECLARE
    v_quantidade INTEGER;
    v_data_hora  TIMESTAMP;
    v_vendidos   INTEGER;
BEGIN
    SELECT ti.quantidade, s.data_hora INTO v_quantidade, v_data_hora
    FROM tipo_ingresso ti
    JOIN sessao s ON s.id = ti.sessao_id
    WHERE ti.id = NEW.tipo_ingresso_id
    FOR UPDATE OF ti;

    IF v_data_hora < now() THEN
        RAISE EXCEPTION 'Venda recusada: a sessão já ocorreu';
    END IF;

    SELECT COUNT(*) INTO v_vendidos
    FROM ingresso i
    JOIN pedido p ON p.id = i.pedido_id
    WHERE i.tipo_ingresso_id = NEW.tipo_ingresso_id
      AND p.status <> 'CANCELADO';

    IF v_vendidos >= v_quantidade THEN
        RAISE EXCEPTION 'Venda recusada: estoque esgotado para este tipo de ingresso';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_valida_venda_ingresso
    BEFORE INSERT ON ingresso
    FOR EACH ROW EXECUTE FUNCTION valida_venda_ingresso();

-- RI3: um usuário é cliente OU organizador (generalização disjunta)
CREATE FUNCTION valida_subtipo_cliente() RETURNS trigger AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM organizador WHERE usuario_id = NEW.usuario_id) THEN
        RAISE EXCEPTION 'Este usuário já é organizador e não pode ser cliente';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_valida_subtipo_cliente
    BEFORE INSERT ON cliente
    FOR EACH ROW EXECUTE FUNCTION valida_subtipo_cliente();

CREATE FUNCTION valida_subtipo_organizador() RETURNS trigger AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM cliente WHERE usuario_id = NEW.usuario_id) THEN
        RAISE EXCEPTION 'Este usuário já é cliente e não pode ser organizador';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_valida_subtipo_organizador
    BEFORE INSERT ON organizador
    FOR EACH ROW EXECUTE FUNCTION valida_subtipo_organizador();
