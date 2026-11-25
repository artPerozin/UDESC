import tkinter as tk
from tkinter import messagebox, ttk

from app.db import traduzir_erro
from app.repos.crud import inserir, listar, remover
from app.tabelas import Tabela


class TabelaView(ttk.Frame):
    """Aba genérica: lista as tuplas de uma tabela e permite inserir e remover."""

    def __init__(self, master, conn, tabela: Tabela):
        super().__init__(master, padding=8)
        self.conn = conn
        self.tabela = tabela
        self.entradas = {}

        self.tree = ttk.Treeview(self, show="headings", selectmode="browse")
        nomes = [c.nome for c in tabela.colunas]
        self.tree["columns"] = nomes
        for nome in nomes:
            self.tree.heading(nome, text=nome)
            self.tree.column(nome, width=110, anchor="w")
        barra = ttk.Scrollbar(self, orient="vertical", command=self.tree.yview)
        self.tree.configure(yscrollcommand=barra.set)
        self.tree.grid(row=0, column=0, sticky="nsew")
        barra.grid(row=0, column=1, sticky="ns")

        form = ttk.LabelFrame(self, text=f"Nova tupla em {tabela.rotulo}", padding=8)
        form.grid(row=1, column=0, columnspan=2, sticky="ew", pady=(8, 0))
        campos = [c for c in tabela.colunas if not (c.automatica and c.nome in tabela.pk)]
        for i, coluna in enumerate(campos):
            marca = " *" if coluna.obrigatoria else ""
            ttk.Label(form, text=f"{coluna.rotulo}{marca}").grid(row=i // 3 * 2, column=i % 3, sticky="w", padx=4)
            entrada = ttk.Entry(form, width=24)
            entrada.grid(row=i // 3 * 2 + 1, column=i % 3, padx=4, pady=(0, 4))
            self.entradas[coluna.nome] = entrada

        botoes = ttk.Frame(self)
        botoes.grid(row=2, column=0, columnspan=2, sticky="e", pady=(8, 0))
        ttk.Button(botoes, text="Inserir", command=self.acao_inserir).pack(side="left", padx=2)
        ttk.Button(botoes, text="Remover selecionado", command=self.acao_remover).pack(side="left", padx=2)
        ttk.Button(botoes, text="Atualizar", command=self.atualizar).pack(side="left", padx=2)

        self.rowconfigure(0, weight=1)
        self.columnconfigure(0, weight=1)
        self.atualizar()

    # Sobrescrevíveis em teste
    def mostrar_erro(self, msg: str) -> None:
        messagebox.showerror("Erro", msg, parent=self)

    def confirmar(self, msg: str) -> bool:
        return messagebox.askyesno("Confirmar remoção", msg, parent=self)

    def atualizar(self) -> None:
        try:
            _, linhas = listar(self.conn, self.tabela)
        except Exception as exc:
            self.mostrar_erro(traduzir_erro(exc))
            return
        self.tree.delete(*self.tree.get_children())
        for linha in linhas:
            self.tree.insert("", "end", values=["" if v is None else v for v in linha])

    def acao_inserir(self) -> None:
        valores = {nome: e.get() for nome, e in self.entradas.items()}
        try:
            inserir(self.conn, self.tabela, valores)
        except Exception as exc:
            self.mostrar_erro(traduzir_erro(exc))
            return
        for e in self.entradas.values():
            e.delete(0, tk.END)
        self.atualizar()

    def acao_remover(self) -> None:
        selecao = self.tree.selection()
        if not selecao:
            self.mostrar_erro("Selecione uma linha para remover.")
            return
        valores = self.tree.item(selecao[0], "values")
        nomes = [c.nome for c in self.tabela.colunas]
        chave = {p: valores[nomes.index(p)] for p in self.tabela.pk}
        if not self.confirmar(f"Remover {self.tabela.rotulo} {chave}?"):
            return
        try:
            remover(self.conn, self.tabela, chave)
        except Exception as exc:
            self.mostrar_erro(traduzir_erro(exc))
            return
        self.atualizar()
