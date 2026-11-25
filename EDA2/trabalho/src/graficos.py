"""Gera os gráficos a partir de ../resultados/resultados.csv."""
import csv
import os
from collections import defaultdict

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import FuncFormatter

AQUI = os.path.dirname(os.path.abspath(__file__))
CSV = os.path.join(AQUI, "..", "resultados", "resultados.csv")
OUT = os.path.join(AQUI, "..", "graficos")

ORDEM = ["AVL", "Rubro-negra", "B ordem 1", "B ordem 5", "B ordem 10"]
COR = {"AVL": "#2a78d6", "Rubro-negra": "#eb6834", "B ordem 1": "#1baf7a",
       "B ordem 5": "#eda100", "B ordem 10": "#e87ba4"}
ESTILO = {"AVL": "-", "Rubro-negra": "-", "B ordem 1": "--", "B ordem 5": "--", "B ordem 10": "--"}
TINTA, TINTA2, GRADE = "#0b0b0b", "#52514e", "#e4e3df"

dados = defaultdict(lambda: defaultdict(list))  # (op, estrutura) -> coluna -> valores
for r in csv.DictReader(open(CSV)):
    d = dados[(r["operacao"], r["estrutura"])]
    d["n"].append(int(r["n"]))
    for c in ("comparacoes", "rotacoes", "metadados", "movimentos", "total", "desvio_total"):
        d[c].append(float(r[c]))

plt.rcParams.update({"font.size": 10, "axes.edgecolor": GRADE, "axes.labelcolor": TINTA2,
                     "xtick.color": TINTA2, "ytick.color": TINTA2, "text.color": TINTA,
                     "axes.spines.top": False, "axes.spines.right": False})
milhar = FuncFormatter(lambda v, _: f"{v:,.0f}".replace(",", "."))


def estiliza(ax, titulo, ylabel):
    ax.set_title(titulo, loc="left", fontsize=12, color=TINTA)
    ax.set_xlabel("Tamanho do conjunto de dados (n chaves)")
    ax.set_ylabel(ylabel)
    ax.set_xlim(0, 10000)
    ax.set_ylim(bottom=0)
    ax.grid(axis="y", color=GRADE, lw=0.8)
    ax.xaxis.set_major_formatter(milhar)
    ax.yaxis.set_major_formatter(milhar)
    ax.legend(frameon=False, loc="upper left")


def linhas(ax, op, coluna, por_chave=False):
    for e in ORDEM:
        d = dados[(op, e)]
        y = [v / n for v, n in zip(d[coluna], d["n"])] if por_chave else d[coluna]
        ax.plot(d["n"], y, color=COR[e], ls=ESTILO[e], lw=2, label=e)


NOME = {"adicao": "adição", "remocao": "remoção"}
for op in ("adicao", "remocao"):
    fig, ax = plt.subplots(figsize=(8, 4.8))
    linhas(ax, op, "total")
    estiliza(ax, f"Esforço computacional da {NOME[op]} (média de 10 amostras)",
             "Esforço total (comparações + balanceamento)")
    fig.tight_layout()
    fig.savefig(os.path.join(OUT, f"grafico_{op}.png"), dpi=200)
    plt.close(fig)

# Suplementar 1: esforço médio por chave (total / n)
fig, axs = plt.subplots(1, 2, figsize=(11, 4.4), sharey=True)
for ax, op in zip(axs, ("adicao", "remocao")):
    linhas(ax, op, "total", por_chave=True)
    estiliza(ax, f"{NOME[op].capitalize()}: esforço por chave", "Esforço médio por chave (total / n)")
    ax.set_ylim(0, 40)
    ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{v:.0f}"))
axs[1].set_ylabel("")
fig.tight_layout()
fig.savefig(os.path.join(OUT, "suplementar_esforco_por_chave.png"), dpi=200)
plt.close(fig)

# Suplementar 2: composição do esforço para n = 10000
COMP = [("comparacoes", "Comparações de chaves", "#2a78d6"),
        ("rotacoes", "Rotações", "#eb6834"),
        ("metadados", "Recolorações / alturas", "#1baf7a"),
        ("movimentos", "Movimentação de chaves (B)", "#eda100")]
fig, axs = plt.subplots(1, 2, figsize=(11, 4.4), sharey=True)
for ax, op in zip(axs, ("adicao", "remocao")):
    base = [0.0] * len(ORDEM)
    for col, nome, cor in COMP:
        vals = [dados[(op, e)][col][-1] for e in ORDEM]
        ax.bar(ORDEM, vals, bottom=base, color=cor, edgecolor="white", lw=1.5, label=nome, width=0.65)
        base = [b + v for b, v in zip(base, vals)]
    ax.set_title(f"{NOME[op].capitalize()} de n = 10.000 chaves", loc="left", fontsize=12)
    ax.set_ylabel("Esforço total" if op == "adicao" else "")
    ax.grid(axis="y", color=GRADE, lw=0.8)
    ax.set_axisbelow(True)
    ax.yaxis.set_major_formatter(milhar)
    ax.tick_params(axis="x", labelsize=8.5)
axs[0].legend(frameon=False, loc="upper left", fontsize=9)
fig.tight_layout()
fig.savefig(os.path.join(OUT, "suplementar_composicao.png"), dpi=200)
plt.close(fig)

# Tabela resumo (n = 10000) para o relatório
print("estrutura,op,comp,rot,meta,mov,total,desvio,por_chave")
for op in ("adicao", "remocao"):
    for e in ORDEM:
        d = dados[(op, e)]
        print(f"{e},{op},{d['comparacoes'][-1]:.0f},{d['rotacoes'][-1]:.0f},{d['metadados'][-1]:.0f},"
              f"{d['movimentos'][-1]:.0f},{d['total'][-1]:.0f},{d['desvio_total'][-1]:.0f},{d['total'][-1]/d['n'][-1]:.2f}")
