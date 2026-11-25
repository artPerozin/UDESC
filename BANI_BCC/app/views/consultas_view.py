from tkinter import messagebox, ttk

from app.consultas import consulta_juncao, consulta_receita_acima_da_media
from app.db import traduzir_erro


class ConsultasView(ttk.Frame):
    """Aba com as duas consultas obrigatórias do trabalho."""

    def __init__(self, master, conn):
        super().__init__(master, padding=8)
        self.conn = conn
        botoes = ttk.Frame(self)
        botoes.grid(row=0, column=0, sticky="w")
        ttk.Button(botoes, text="Ingressos vendidos (junção)",
                   command=self.executar_juncao).pack(side="left", padx=2)
        ttk.Button(botoes, text="Eventos com receita acima da média",
                   command=self.executar_receita).pack(side="left", padx=2)
        self.titulo = ttk.Label(self, text="Escolha uma consulta.")
        self.titulo.grid(row=1, column=0, sticky="w", pady=6)
        self.tree = ttk.Treeview(self, show="headings")
        self.tree.grid(row=2, column=0, sticky="nsew")
        self.rowconfigure(2, weight=1)
        self.columnconfigure(0, weight=1)

    def mostrar_erro(self, msg: str) -> None:
        messagebox.showerror("Erro", msg, parent=self)

    def _mostrar(self, titulo, consulta):
        try:
            colunas, linhas = consulta(self.conn)
        except Exception as exc:
            self.mostrar_erro(traduzir_erro(exc))
            return
        self.titulo.config(text=f"{titulo} — {len(linhas)} linha(s)")
        self.tree.delete(*self.tree.get_children())
        self.tree["columns"] = colunas
        for nome in colunas:
            self.tree.heading(nome, text=nome)
            self.tree.column(nome, width=150, anchor="w")
        for linha in linhas:
            self.tree.insert("", "end", values=["" if v is None else v for v in linha])

    def executar_juncao(self) -> None:
        self._mostrar("Ingressos vendidos", consulta_juncao)

    def executar_receita(self) -> None:
        self._mostrar("Eventos com receita acima da média", consulta_receita_acima_da_media)
