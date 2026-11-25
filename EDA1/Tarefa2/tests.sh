#!/usr/bin/env bash
# =============================================================================
# tests.sh  –  Testes automatizados para a Heap Priority Queue
# =============================================================================
# Uso: bash tests.sh [caminho_dataset_v1.csv]
# Execute DENTRO do diretório do projeto (onde estão os .c e .h)
# =============================================================================

PASS=0
FAIL=0
RED='\033[0;31m'
GRN='\033[0;32m'
YEL='\033[1;33m'
NC='\033[0m'

# Diretório base (onde está o script e os fontes)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# Localiza o dataset
DATASET="${1:-}"
if [ -z "$DATASET" ]; then
    for candidate in dataset_v1.csv ../dataset_v1.csv ../../dataset_v1.csv; do
        if [ -f "$candidate" ]; then DATASET="$(realpath "$candidate")"; break; fi
    done
fi
if [ -z "$DATASET" ] || [ ! -f "$DATASET" ]; then
    echo -e "${YEL}[AVISO] dataset_v1.csv não encontrado. Testes com CSV serão ignorados.${NC}"
    DATASET=""
fi

ok()      { echo -e "${GRN}[PASS]${NC} $1"; PASS=$((PASS+1)); }
fail()    { echo -e "${RED}[FAIL]${NC} $1"; FAIL=$((FAIL+1)); }
section() { echo -e "\n${YEL}>>> $1${NC}"; }

# Compila um trecho C temporário (com -I apont. para SCRIPT_DIR) e verifica exit
run_c_test() {
    local name="$1"
    local src="$2"
    local tmpfile
    tmpfile=$(mktemp /tmp/heap_test_XXXX.c)
    local bin
    bin=$(mktemp /tmp/heap_test_bin_XXXX)
    printf '%s' "$src" > "$tmpfile"
    if gcc -Wall -O2 -std=c99 -I"$SCRIPT_DIR" "$tmpfile" "$SCRIPT_DIR/heap_pq.c" -o "$bin" 2>/tmp/gcc_err; then
        if "$bin"; then
            ok "$name"
        else
            fail "$name (exit != 0)"
        fi
    else
        fail "$name (compilação: $(head -2 /tmp/gcc_err))"
    fi
    rm -f "$tmpfile" "$bin"
}

# ── Compilação ────────────────────────────────────────────────────────────────
section "Compilação"
if make -s all 2>/tmp/make_err; then
    ok "Compilação (make all)"
else
    fail "Compilação falhou: $(cat /tmp/make_err)"
    echo "Abortando – sem binários para testar."
    exit 1
fi

# ── Testes unitários em C ─────────────────────────────────────────────────────
section "Testes unitários em C"

run_c_test "Heap inicia vazia" '
#include "heap_pq.h"
int main(void){HeapPQ h;hpq_init(&h);return hpq_isEmpty(&h)?0:1;}'

run_c_test "Heap não está cheia ao iniciar" '
#include "heap_pq.h"
int main(void){HeapPQ h;hpq_init(&h);return hpq_isFull(&h)?1:0;}'

run_c_test "Inserção aumenta tamanho" '
#include "heap_pq.h"
int main(void){
    HeapPQ h;hpq_init(&h);
    Item it;memset(&it,0,sizeof(it));it.matricula=100;
    hpq_insert(&h,it);
    return (hpq_size(&h)==1)?0:1;}'

run_c_test "getMax retorna item de maior prioridade" '
#include "heap_pq.h"
int main(void){
    HeapPQ h;hpq_init(&h);
    Item a,b,c;
    memset(&a,0,sizeof(a));memset(&b,0,sizeof(b));memset(&c,0,sizeof(c));
    a.matricula=300;b.matricula=100;c.matricula=200;
    hpq_insert(&h,a);hpq_insert(&h,b);hpq_insert(&h,c);
    return (hpq_getMax(&h).matricula==300)?0:1;}'

run_c_test "removeMax retorna e remove o maior" '
#include "heap_pq.h"
int main(void){
    HeapPQ h;hpq_init(&h);
    Item a,b;memset(&a,0,sizeof(a));memset(&b,0,sizeof(b));
    a.matricula=999;b.matricula=111;
    hpq_insert(&h,a);hpq_insert(&h,b);
    Item rem=hpq_removeMax(&h);
    if(rem.matricula!=999) return 1;
    if(hpq_size(&h)!=1)   return 2;
    return 0;}'

run_c_test "Remoções em ordem decrescente" '
#include "heap_pq.h"
int main(void){
    HeapPQ h;hpq_init(&h);
    long long vals[]={50,10,80,30,60,20,90,40,70};int n=9;
    Item it;memset(&it,0,sizeof(it));
    for(int i=0;i<n;i++){it.matricula=vals[i];hpq_insert(&h,it);}
    long long prev=9999999;
    while(!hpq_isEmpty(&h)){
        Item r=hpq_removeMax(&h);
        if(r.matricula>prev)return 1;
        prev=r.matricula;
    }
    return 0;}'

run_c_test "hpq_insert retorna iteracoes >= 0" '
#include "heap_pq.h"
int main(void){
    HeapPQ h;hpq_init(&h);
    Item it;memset(&it,0,sizeof(it));it.matricula=42;
    int iter=hpq_insert(&h,it);
    return (iter>=0)?0:1;}'

run_c_test "isEmpty=false, isFull=false apos 1 insercao" '
#include "heap_pq.h"
int main(void){
    HeapPQ h;hpq_init(&h);
    Item it;memset(&it,0,sizeof(it));it.matricula=1;
    hpq_insert(&h,it);
    if(hpq_isEmpty(&h))return 1;
    if(hpq_isFull(&h)) return 2;
    return 0;}'

run_c_test "Propriedade max-heap: data[1] sempre e maximo (200 itens)" '
#include "heap_pq.h"
#include <stdlib.h>
int main(void){
    HeapPQ h;hpq_init(&h);
    Item it;memset(&it,0,sizeof(it));
    srand(42);long long mx=0;
    for(int i=0;i<200;i++){
        it.matricula=(long long)(rand()%1000000);
        if(it.matricula>mx)mx=it.matricula;
        hpq_insert(&h,it);
        if(hpq_getMax(&h).matricula!=mx)return 1;
    }
    return 0;}'

run_c_test "Parser CSV: linha valida" '
#include "heap_pq.h"
#include <string.h>
int main(void){
    const char *line="Luisa,108482,10,Direito";
    Item it=item_from_csv_line(line);
    if(it.matricula!=108482)           return 1;
    if(it.ranking!=10)                 return 2;
    if(strcmp(it.nome,"Luisa")!=0)     return 3;
    if(strcmp(it.curso,"Direito")!=0)  return 4;
    return 0;}'

run_c_test "RemoveMax em heap com 1 elemento deixa vazia" '
#include "heap_pq.h"
int main(void){
    HeapPQ h;hpq_init(&h);
    Item it;memset(&it,0,sizeof(it));it.matricula=77;
    hpq_insert(&h,it);hpq_removeMax(&h);
    return hpq_isEmpty(&h)?0:1;}'

run_c_test "1000 insercoes aleatorias – max sempre correto" '
#include "heap_pq.h"
#include <stdlib.h>
int main(void){
    HeapPQ h;hpq_init(&h);
    Item it;memset(&it,0,sizeof(it));
    srand(123);long long mx=-1;
    for(int i=0;i<1000;i++){
        it.matricula=(long long)rand();
        if(it.matricula>mx)mx=it.matricula;
        hpq_insert(&h,it);
    }
    return (hpq_getMax(&h).matricula==mx)?0:1;}'

run_c_test "hpq_size correto apos insercoes e remocoes" '
#include "heap_pq.h"
int main(void){
    HeapPQ h;hpq_init(&h);
    Item it;memset(&it,0,sizeof(it));
    for(int i=1;i<=10;i++){it.matricula=i;hpq_insert(&h,it);}
    if(hpq_size(&h)!=10) return 1;
    hpq_removeMax(&h);hpq_removeMax(&h);hpq_removeMax(&h);
    if(hpq_size(&h)!=7)  return 2;
    return 0;}'

run_c_test "Itens duplicados de matricula inseridos corretamente" '
#include "heap_pq.h"
int main(void){
    HeapPQ h;hpq_init(&h);
    Item it;memset(&it,0,sizeof(it));
    it.matricula=500;hpq_insert(&h,it);
    it.matricula=500;hpq_insert(&h,it);
    it.matricula=500;hpq_insert(&h,it);
    if(hpq_size(&h)!=3)               return 1;
    if(hpq_getMax(&h).matricula!=500) return 2;
    return 0;}'

run_c_test "totalIteracoes acumula corretamente" '
#include "heap_pq.h"
int main(void){
    HeapPQ h;hpq_init(&h);
    Item it;memset(&it,0,sizeof(it));
    long long soma=0;
    for(int i=1;i<=20;i++){
        it.matricula=(long long)i;
        soma+=hpq_insert(&h,it);
    }
    if(h.totalIteracoes!=soma)return 1;
    if(h.numInsercoes!=20)    return 2;
    return 0;}'

# ── Testes com CSV real ───────────────────────────────────────────────────────
section "Testes com dataset_v1.csv"

if [ -n "$DATASET" ]; then
    TMPRES=$(mktemp /tmp/resultados_XXXX.csv)

    if ./desempenho "$DATASET" "$TMPRES" > /tmp/desemp_out.txt 2>&1; then
        ok "desempenho: execucao sem erros"
    else
        fail "desempenho: saiu com erro (ver /tmp/desemp_out.txt)"
    fi

    LINES=$(wc -l < "$TMPRES" 2>/dev/null || echo 0)
    if [ "$LINES" -ge 19 ]; then
        ok "desempenho: resultados.csv tem $LINES linhas (>= 19)"
    else
        fail "desempenho: resultados.csv incompleto ($LINES linhas)"
    fi

    if awk -F',' 'NR>1{ if($2+0 < 0) exit 1 }' "$TMPRES"; then
        ok "desempenho: todas as medias de iteracoes >= 0"
    else
        fail "desempenho: media negativa detectada"
    fi

    SIZES_FOUND=$(awk -F',' 'NR>1{print $1}' "$TMPRES" | sort -n | tr '\n' ',')
    SIZES_EXPECTED="500,1000,1500,2000,2500,3000,3500,4000,4500,5000,5500,6000,6500,7000,7500,8000,8500,9000,"
    if [ "$SIZES_FOUND" = "$SIZES_EXPECTED" ]; then
        ok "desempenho: todos os 18 tamanhos de base presentes"
    else
        fail "desempenho: tamanhos de base incorretos"
    fi

    rm -f "$TMPRES"

    MENU_IN=$(printf "8\n%s\n6\n0\n" "$DATASET")
    MENU_OUT=$(echo "$MENU_IN" | ./menu 2>/dev/null)
    if echo "$MENU_OUT" | grep -q "Tamanho:"; then
        ok "menu: carregamento de CSV e exibicao de tamanho"
    else
        fail "menu: saida inesperada ao carregar CSV"
    fi

    MENU_IN2=$(printf "8\n%s\n3\n0\n" "$DATASET")
    MENU_OUT2=$(echo "$MENU_IN2" | ./menu 2>/dev/null)
    if echo "$MENU_OUT2" | grep -q "Matricula="; then
        ok "menu: getMax exibe matricula apos CSV carregado"
    else
        fail "menu: getMax nao exibiu matricula esperada"
    fi
else
    echo -e "${YEL}[SKIP] Testes com CSV ignorados.${NC}"
fi

# ── Testes do menu interativo ─────────────────────────────────────────────────
section "Testes do menu interativo"

MENU_SEQ=$(printf "1\nJoao\nEngenharia\n999999\n5\n3\n2\n4\n0\n")
MENU_RES=$(echo "$MENU_SEQ" | ./menu 2>/dev/null)

if echo "$MENU_RES" | grep -q "Item inserido"; then
    ok "menu: insercao manual reconhecida"
else
    fail "menu: insercao manual nao retornou mensagem esperada"
fi

if echo "$MENU_RES" | grep -q "maior prioridade"; then
    ok "menu: opcao getMax executada"
else
    fail "menu: getMax nao retornou saida esperada"
fi

if echo "$MENU_RES" | grep -q "Item removido"; then
    ok "menu: remocao via menu"
else
    fail "menu: remocao nao retornou mensagem esperada"
fi

MENU_EMPTY=$(printf "4\n0\n")
EMPTY_RES=$(echo "$MENU_EMPTY" | ./menu 2>/dev/null)
if echo "$EMPTY_RES" | grep -qE "Vazia: SIM"; then
    ok "menu: isEmpty=SIM ao iniciar"
else
    fail "menu: isEmpty nao retornou SIM ao iniciar"
fi

# ── Resumo ────────────────────────────────────────────────────────────────────
section "Resumo"
TOTAL=$((PASS+FAIL))
echo "  Total : $TOTAL"
echo -e "  ${GRN}Passou: $PASS${NC}"
echo -e "  ${RED}Falhou: $FAIL${NC}"
echo ""
if [ "$FAIL" -eq 0 ]; then
    echo -e "${GRN}Todos os testes passaram!${NC}"
    exit 0
else
    echo -e "${RED}${FAIL} teste(s) falharam.${NC}"
    exit 1
fi
