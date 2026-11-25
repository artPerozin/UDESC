#!/usr/bin/env python3
"""
analise.py
Lê resultados.csv gerado por desempenho.c, ajusta curvas com numpy.polyfit
e gera gráfico comparativo com análise de complexidade.
"""

import sys
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches

# ── Parâmetros ──────────────────────────────────────────────────────────────
INPUT_CSV  = sys.argv[1] if len(sys.argv) > 1 else "resultados.csv"
OUTPUT_PNG = sys.argv[2] if len(sys.argv) > 2 else "grafico_heap.png"

# ── Leitura dos dados ────────────────────────────────────────────────────────
data = np.loadtxt(INPUT_CSV, delimiter=",", skiprows=1)
n_vals  = data[:, 0]          # tamanho das bases
medias  = data[:, 1]          # média de iterações

# ── Ajustes de curva com polyfit ─────────────────────────────────────────────
# O(log n): ajuste linear sobre log2(n)
log_n = np.log2(n_vals)
coef_log = np.polyfit(log_n, medias, 1)   # grau 1 em log2(n)

# O(1) constante: média simples
const_val = np.mean(medias)

# O(n): linear
coef_lin = np.polyfit(n_vals, medias, 1)  # grau 1

# ── Curvas suaves para plotagem ───────────────────────────────────────────────
n_smooth = np.linspace(n_vals.min(), n_vals.max(), 500)
log_smooth = np.log2(n_smooth)

curve_log   = np.polyval(coef_log, log_smooth)
curve_const = np.full_like(n_smooth, const_val)
curve_lin   = np.polyval(coef_lin,  n_smooth)

# ── Cálculo do R² para cada ajuste ───────────────────────────────────────────
def r_squared(y_real, y_pred_at_x):
    residuals = y_real - y_pred_at_x
    ss_res = np.sum(residuals ** 2)
    ss_tot = np.sum((y_real - np.mean(y_real)) ** 2)
    return 1 - ss_res / ss_tot if ss_tot != 0 else 0.0

r2_log   = r_squared(medias, np.polyval(coef_log,  log_n))
r2_const = r_squared(medias, np.full_like(medias, const_val))
r2_lin   = r_squared(medias, np.polyval(coef_lin,  n_vals))

print(f"R² ajuste O(log n): {r2_log:.4f}")
print(f"R² ajuste O(1):     {r2_const:.4f}")
print(f"R² ajuste O(n):     {r2_lin:.4f}")

# ── Gráfico ───────────────────────────────────────────────────────────────────
fig, axes = plt.subplots(1, 2, figsize=(14, 6))
fig.suptitle("Heap Priority Queue – Análise de Desempenho (Inserção)", fontsize=14, fontweight="bold")

# --- Gráfico 1: dados + curvas ajustadas ---
ax = axes[0]
ax.scatter(n_vals, medias, color="steelblue", zorder=5, label="Dados medidos")
ax.plot(n_smooth, curve_log,   color="tomato",      lw=2, label=f"Ajuste O(log n)  R²={r2_log:.3f}")
ax.plot(n_smooth, curve_const, color="darkorange",  lw=2, linestyle="--", label=f"Ajuste O(1)     R²={r2_const:.3f}")
ax.plot(n_smooth, curve_lin,   color="mediumseagreen", lw=2, linestyle=":", label=f"Ajuste O(n)     R²={r2_lin:.3f}")
ax.set_xlabel("Tamanho da base (n)", fontsize=11)
ax.set_ylabel("Média de iterações de heapify-up", fontsize=11)
ax.set_title("Média de iterações vs Tamanho da base", fontsize=11)
ax.legend(fontsize=9)
ax.grid(True, alpha=0.3)

# --- Gráfico 2: eixo-x em escala log2 ---
ax2 = axes[1]
ax2.scatter(log_n, medias, color="steelblue", zorder=5, label="Dados medidos")
line_fit = np.polyval(coef_log, log_n)
ax2.plot(log_n, line_fit, color="tomato", lw=2, label=f"Regressão linear (R²={r2_log:.3f})")
ax2.set_xlabel("log₂(n)", fontsize=11)
ax2.set_ylabel("Média de iterações de heapify-up", fontsize=11)
ax2.set_title("Linearização: média vs log₂(n)", fontsize=11)
ax2.legend(fontsize=9)
ax2.grid(True, alpha=0.3)

plt.tight_layout()
plt.savefig(OUTPUT_PNG, dpi=150, bbox_inches="tight")
print(f"Gráfico salvo em '{OUTPUT_PNG}'")

# ── Análise textual ───────────────────────────────────────────────────────────
print("\n" + "="*60)
print("ANÁLISE DOS RESULTADOS")
print("="*60)
print(f"\nDados: {len(n_vals)} bases, de {int(n_vals.min())} a {int(n_vals.max())} itens")
print(f"Média global de iterações: {np.mean(medias):.4f}")
print(f"Desvio padrão:             {np.std(medias):.4f}")
print(f"Mínimo: {medias.min():.4f}  Máximo: {medias.max():.4f}")

best = max([("O(log n)", r2_log), ("O(1)", r2_const), ("O(n)", r2_lin)],
           key=lambda x: x[1])
print(f"\nMelhor ajuste: {best[0]}  (R² = {best[1]:.4f})")

print("""
Interpretação:
  A inserção em uma Heap Binary tem custo O(log n) no PIOR CASO.
  No entanto, análise amortizada mostra que o custo MÉDIO por inserção
  é O(1) — a maioria dos itens inseridos não precisa "subir" muitos
  níveis na heap porque a probabilidade de um novo elemento ser maior
  que seus ancestrais decresce exponencialmente com a profundidade.

  Assim, a média de iterações de heapify-up tende a ser uma constante
  pequena (entre 0 e 2 iterações na prática), independente de n.

  Se o R² do ajuste O(1) for o mais alto (ou próximo de O(log n)),
  isso confirma o comportamento esperado pela literatura:
  custo amortizado O(1) para inserção na heap.
""")
