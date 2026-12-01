-- Recria o banco do zero. Executado por `npm run db:reset`.
DROP TABLE IF EXISTS notificacoes, avaliacoes, requisicoes, validacoes, midias, exemplos, variantes,
  sinais, comprovantes, usuarios CASCADE;

-- Busca sem acento ("agua" encontra "Água").
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE usuarios (
  id                 SERIAL PRIMARY KEY,
  nome               VARCHAR(120) NOT NULL,
  email              VARCHAR(160) NOT NULL UNIQUE,
  senha_hash         TEXT NOT NULL,
  data_nascimento    DATE NOT NULL,
  papel              TEXT NOT NULL DEFAULT 'AO' CHECK (papel IN ('AO', 'PS', 'PROF', 'ADMIN')),
  papel_solicitado   TEXT CHECK (papel_solicitado IN ('PS', 'PROF')),
  status_verificacao TEXT NOT NULL DEFAULT 'NAO_APLICAVEL'
                     CHECK (status_verificacao IN ('NAO_APLICAVEL', 'PENDENTE', 'APROVADO', 'REJEITADO')),
  removido           BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE comprovantes (
  id            SERIAL PRIMARY KEY,
  usuario_id    INT NOT NULL REFERENCES usuarios(id),
  tipo          TEXT NOT NULL CHECK (tipo IN ('LAUDO_MEDICO', 'DIPLOMA_OU_CERTIFICADO')),
  url           TEXT NOT NULL,
  data_envio    TIMESTAMPTZ NOT NULL DEFAULT now(),
  status        TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'APROVADO', 'REJEITADO')),
  analisado_por INT REFERENCES usuarios(id),
  analisado_em  TIMESTAMPTZ
);

CREATE TABLE sinais (
  id                   SERIAL PRIMARY KEY,
  palavra              VARCHAR(128) NOT NULL,
  sentido              VARCHAR(128),
  traducao_ingles      VARCHAR(128) NOT NULL,
  tipo                 TEXT NOT NULL
                       CHECK (tipo IN ('SUBSTANTIVO', 'VERBO', 'ADJETIVO', 'ADVERBIO', 'EXPRESSAO', 'OUTRO')),
  descricao            TEXT NOT NULL,
  localizacao_corporal TEXT,
  possui_movimentacao  BOOLEAN NOT NULL,
  status               TEXT NOT NULL DEFAULT 'EM_VALIDACAO'
                       CHECK (status IN ('EM_VALIDACAO', 'APROVADO', 'REJEITADO', 'REMOVIDO')),
  criado_por           INT NOT NULL REFERENCES usuarios(id),
  criado_em            TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE variantes (
  id                   SERIAL PRIMARY KEY,
  sinal_id             INT NOT NULL REFERENCES sinais(id),
  descricao            TEXT NOT NULL,
  regiao_origem        VARCHAR(128) NOT NULL,
  localizacao_corporal TEXT,
  possui_movimentacao  BOOLEAN NOT NULL,
  removido             BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE exemplos (
  id       SERIAL PRIMARY KEY,
  sinal_id INT NOT NULL REFERENCES sinais(id),
  frase    TEXT NOT NULL
);

-- O banco guarda só a URL do arquivo (RNF-5). Cada mídia pertence a exatamente um dono.
CREATE TABLE midias (
  id            SERIAL PRIMARY KEY,
  tipo          TEXT NOT NULL CHECK (tipo IN ('VIDEO', 'AUDIO', 'IMAGEM')),
  papel         TEXT NOT NULL CHECK (papel IN ('SINAL', 'DESCRICAO', 'EXEMPLO', 'OBJETO',
                  'CONFIGURACAO_MAO', 'LOCALIZACAO_CORPORAL', 'ESCRITA_SINAIS')),
  url           TEXT NOT NULL,
  tamanho_bytes INT NOT NULL CHECK (tamanho_bytes >= 0),
  data_upload   TIMESTAMPTZ NOT NULL DEFAULT now(),
  sinal_id      INT REFERENCES sinais(id),
  variante_id   INT REFERENCES variantes(id),
  exemplo_id    INT REFERENCES exemplos(id) ON DELETE CASCADE,
  CHECK (num_nonnulls(sinal_id, variante_id, exemplo_id) = 1)
);

CREATE TABLE validacoes (
  id               SERIAL PRIMARY KEY,
  sinal_id         INT NOT NULL REFERENCES sinais(id),
  validador_id     INT NOT NULL REFERENCES usuarios(id),
  formato_video_ok BOOLEAN NOT NULL,
  config_mao_ok    BOOLEAN NOT NULL,
  clareza_ok       BOOLEAN NOT NULL,
  aprovado         BOOLEAN NOT NULL,
  comentario       TEXT,
  data             TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Avaliação comunitária (RF-23): um voto por usuário por sinal. Distinta da validação formal.
CREATE TABLE avaliacoes (
  id            SERIAL PRIMARY KEY,
  sinal_id      INT NOT NULL REFERENCES sinais(id),
  usuario_id    INT NOT NULL REFERENCES usuarios(id),
  voto          TEXT NOT NULL CHECK (voto IN ('APROVO', 'DESAPROVO')),
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (sinal_id, usuario_id)
);

CREATE TABLE requisicoes (
  id              SERIAL PRIMARY KEY,
  usuario_id      INT NOT NULL REFERENCES usuarios(id),
  expressao       VARCHAR(128) NOT NULL,
  descricao       VARCHAR(256) NOT NULL,
  status          TEXT NOT NULL DEFAULT 'ABERTA' CHECK (status IN ('ABERTA', 'CONCLUIDA', 'REJEITADA')),
  data_requisicao TIMESTAMPTZ NOT NULL DEFAULT now(),
  data_conclusao  TIMESTAMPTZ,
  sinal_id        INT REFERENCES sinais(id),
  resposta        TEXT
);

CREATE TABLE notificacoes (
  id            SERIAL PRIMARY KEY,
  usuario_id    INT NOT NULL REFERENCES usuarios(id),
  tipo          TEXT NOT NULL CHECK (tipo IN ('SINAL_CRIADO', 'SINAL_ATUALIZADO', 'SINAL_EXCLUIDO',
                  'SINAL_REPROVADO', 'REQUISICAO_CONCLUIDA', 'REQUISICAO_REJEITADA',
                  'CADASTRO_APROVADO', 'CADASTRO_REJEITADO')),
  mensagem      TEXT NOT NULL,
  sinal_id      INT REFERENCES sinais(id),
  requisicao_id INT REFERENCES requisicoes(id),
  lida          BOOLEAN NOT NULL DEFAULT FALSE,
  data          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ON notificacoes (usuario_id, data DESC);
CREATE INDEX ON midias (sinal_id);
CREATE INDEX ON midias (variante_id);
CREATE INDEX ON midias (exemplo_id);
