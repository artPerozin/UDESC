GHC   ?= ghc
ALEX  ?= alex
HAPPY ?= happy

all: compilador

Lexico.hs: Lexico.x
	$(ALEX) -g Lexico.x

Sintatico.hs: Sintatico.y
	$(HAPPY) -gca -i Sintatico.y

compilador: Lexico.hs Sintatico.hs Arvore.hs Result.hs Semantico.hs Main.hs
	$(GHC) -O -Wall -outputdir build -o compilador Main.hs

teste: compilador
	@for f in testes/*.j--; do echo "== $$f"; ./compilador $$f || true; done

clean:
	rm -rf build compilador Lexico.hs Sintatico.hs Sintatico.info

.PHONY: all teste clean
