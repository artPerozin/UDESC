import tkinter as tk

import pytest

from app.repos.crud import listar
from app.tabelas import TABELAS
from app.views.consultas_view import ConsultasView
from app.views.tabela_view import TabelaView


@pytest.fixture
def raiz():
    try:
        r = tk.Tk()
    except tk.TclError:
        pytest.skip("sem display para o Tkinter")
    r.withdraw()
    yield r
    r.destroy()


def _view(raiz, conn, nome):
    v = TabelaView(raiz, conn, TABELAS[nome])
    v.erros = []
    v.mostrar_erro = v.erros.append
    v.confirmar = lambda msg: True
    return v


def test_aba_lista_linhas_da_seed(raiz, conn):
    v = _view(raiz, conn, "local")
    assert len(v.tree.get_children()) >= 3


def test_inserir_vazio_mostra_erro_sem_gravar(raiz, conn):
    v = _view(raiz, conn, "usuario")
    antes = len(listar(conn, TABELAS["usuario"])[1])
    v.acao_inserir()
    assert len(v.erros) == 1 and "obrigatório" in v.erros[0]
    assert len(listar(conn, TABELAS["usuario"])[1]) == antes


def test_remover_em_uso_mostra_erro_e_app_continua(raiz, conn):
    v = _view(raiz, conn, "evento")
    v.tree.selection_set(v.tree.get_children()[0])
    v.acao_remover()
    assert len(v.erros) == 1 and "em uso" in v.erros[0]
    v.atualizar()
    assert len(v.tree.get_children()) >= 3


def test_remover_sem_selecao_avisa(raiz, conn):
    v = _view(raiz, conn, "local")
    v.acao_remover()
    assert len(v.erros) == 1 and "Selecione" in v.erros[0]


def test_consultas_view_preenche_treeview(raiz, conn):
    v = ConsultasView(raiz, conn)
    v.executar_receita()
    assert len(v.tree.get_children()) == 1
    v.executar_juncao()
    assert len(v.tree.get_children()) >= 1
