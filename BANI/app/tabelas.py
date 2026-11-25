"""Metadados das 13 tabelas; a interface e o CRUD genérico se guiam por eles."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Coluna:
    nome: str
    tipo: str  # texto | inteiro | decimal | data | datahora
    obrigatoria: bool = False
    automatica: bool = False  # SERIAL ou DEFAULT: pode ser omitida na inserção

    @property
    def rotulo(self) -> str:
        return self.nome.replace("_", " ")


@dataclass(frozen=True)
class Tabela:
    nome: str
    rotulo: str
    pk: list
    colunas: list


def _c(spec: str) -> Coluna:
    """'nome:tipo' + '*' (obrigatória) ou '!' (automática)."""
    flag = spec[-1] if spec[-1] in "*!" else ""
    nome, tipo = spec.rstrip("*!").split(":")
    return Coluna(nome, tipo, obrigatoria=flag == "*", automatica=flag == "!")


def _t(nome, rotulo, pk, *colunas) -> Tabela:
    return Tabela(nome, rotulo, pk, [_c(c) for c in colunas])


TABELAS = {t.nome: t for t in [
    _t("usuario", "Usuário", ["id"], "id:inteiro!", "nome:texto*", "email:texto*",
       "senha_hash:texto*", "data_cadastro:datahora!"),
    _t("cliente", "Cliente", ["usuario_id"], "usuario_id:inteiro*", "cpf:texto*",
       "data_nascimento:data*"),
    _t("organizador", "Organizador", ["usuario_id"], "usuario_id:inteiro*", "cnpj:texto*",
       "razao_social:texto*"),
    _t("local", "Local", ["id"], "id:inteiro!", "nome:texto*", "cidade:texto*", "uf:texto*",
       "endereco:texto*"),
    _t("setor", "Setor", ["id"], "id:inteiro!", "local_id:inteiro*", "nome:texto*",
       "capacidade:inteiro*"),
    _t("categoria_evento", "Categoria de evento", ["id"], "id:inteiro!", "nome:texto*"),
    _t("evento", "Evento", ["id"], "id:inteiro!", "organizador_id:inteiro*",
       "categoria_id:inteiro*", "local_id:inteiro*", "titulo:texto*", "descricao:texto",
       "classificacao_etaria:inteiro!"),
    _t("sessao", "Sessão", ["id"], "id:inteiro!", "evento_id:inteiro*", "data_hora:datahora*"),
    _t("tipo_ingresso", "Tipo de ingresso", ["id"], "id:inteiro!", "sessao_id:inteiro*",
       "setor_id:inteiro*", "nome:texto*", "preco:decimal*", "quantidade:inteiro*"),
    _t("cupom", "Cupom", ["id"], "id:inteiro!", "codigo:texto*", "percentual:decimal*",
       "validade:data*"),
    _t("pedido", "Pedido", ["id"], "id:inteiro!", "cliente_id:inteiro*", "cupom_id:inteiro",
       "data_pedido:datahora!", "status:texto!"),
    _t("ingresso", "Ingresso", ["id"], "id:inteiro!", "pedido_id:inteiro*",
       "tipo_ingresso_id:inteiro*", "codigo:texto*"),
    _t("pagamento", "Pagamento", ["id"], "id:inteiro!", "pedido_id:inteiro*", "forma:texto*",
       "valor:decimal*", "data_pagamento:datahora!"),
]}
