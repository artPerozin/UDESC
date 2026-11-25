CC      = gcc
CFLAGS  = -Wall -Wextra -O2 -std=c99

.PHONY: all clean

all: menu desempenho

heap_pq.o: heap_pq.c heap_pq.h
	$(CC) $(CFLAGS) -c heap_pq.c -o heap_pq.o

menu: menu.c heap_pq.o
	$(CC) $(CFLAGS) menu.c heap_pq.o -o menu

desempenho: desempenho.c heap_pq.o
	$(CC) $(CFLAGS) desempenho.c heap_pq.o -o desempenho

clean:
	rm -f *.o menu desempenho resultados.csv grafico_heap.png
