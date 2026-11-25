import pytest

from app.db import conectar


@pytest.fixture
def conn():
    c = conectar()
    try:
        yield c
    finally:
        c.rollback()
        c.close()
