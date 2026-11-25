import os

import psycopg2
import psycopg2.errors as pgerr


def conectar():
    return psycopg2.connect(
        host=os.environ.get("DB_HOST", "localhost"),
        port=os.environ.get("DB_PORT", "5433"),
        dbname=os.environ.get("DB_NAME", "ingressos"),
        user=os.environ.get("DB_USER", "ingressos"),
        password=os.environ.get("DB_PASSWORD", "ingressos"),
        options="-c timezone=America/Sao_Paulo",  # timestamps sem fuso: now() no horário local
    )


def traduzir_erro(exc: Exception) -> str:
    """Converte uma exceção de banco (ou de validação) em mensagem para o usuário."""
    if isinstance(exc, ValueError):
        return str(exc)
    diag = getattr(exc, "diag", None)
    if isinstance(exc, pgerr.ForeignKeyViolation):
        if diag and "still referenced" in (diag.message_detail or ""):
            return "Não é possível remover: o registro está em uso por outra tabela."
        return "Referência inválida: o registro relacionado informado não existe."
    if isinstance(exc, pgerr.UniqueViolation):
        return "Valor duplicado: já existe um registro com esses dados."
    if isinstance(exc, pgerr.CheckViolation):
        regra = diag.constraint_name if diag else ""
        return f"Valor não permitido pela regra do banco ({regra})."
    if isinstance(exc, pgerr.NotNullViolation):
        campo = diag.column_name if diag else ""
        return f"Campo obrigatório não preenchido: {campo}."
    if isinstance(exc, pgerr.RaiseException):
        return diag.message_primary if diag else str(exc)
    if isinstance(exc, pgerr.DataError):
        return "Valor em formato inválido para o campo."
    return f"Erro no banco de dados: {exc}"
