import tkinter as tk
from tkinter import messagebox, ttk

from app.db import conectar, traduzir_erro
from app.tabelas import TABELAS
from app.views.consultas_view import ConsultasView
from app.views.tabela_view import TabelaView


def main() -> None:
    raiz = tk.Tk()
    raiz.title("Plataforma de Ingressos")
    raiz.geometry("1200x600")
    try:
        conn = conectar()
    except Exception as exc:
        messagebox.showerror("Sem conexão", traduzir_erro(exc))
        raiz.destroy()
        return
    abas = ttk.Notebook(raiz)
    abas.pack(fill="both", expand=True)
    for tabela in TABELAS.values():
        abas.add(TabelaView(abas, conn, tabela), text=tabela.rotulo)
    abas.add(ConsultasView(abas, conn), text="Consultas")
    raiz.mainloop()
    conn.close()


if __name__ == "__main__":
    main()
