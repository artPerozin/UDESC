CC = gcc
CFLAGS = -O2 -Wall -Wextra -fopenmp
OBJ = avl.o rubro_negra.o arvore_b.o contador.o

all: experimento teste

experimento: experimento.c $(OBJ)
	$(CC) $(CFLAGS) -o $@ $^ -lm

teste: teste.c $(OBJ)
	$(CC) $(CFLAGS) -o $@ $^

%.o: %.c
	$(CC) $(CFLAGS) -c $<

clean:
	rm -f *.o experimento teste
