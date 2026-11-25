import pytest

from tests.test_schema import TABELAS


@pytest.mark.parametrize("tabela", sorted(TABELAS))
def test_seed_popula_todas_as_tabelas(conn, tabela):
    cur = conn.cursor()
    cur.execute(f'SELECT COUNT(*) FROM "{tabela}"')
    assert cur.fetchone()[0] >= 3
