# Interpretador de expressões usando o Alex e Happy

* AST.hs - Árvore Sintática Abstrata
* Eval.hs - Interpretador da representação intermediária (AST)
* ExprLet - Função main
* Lex.x - Especificação léxica
* Parser.y - Especificação Sintática

**Para executar no ghci:**  
```text
alex Lex.x  
happy -o Parser.hs --ghc Parser.hs  
ghci ExprLet.hs  
```
**Para executar no ghci usando o cabal:**  
```text
cabal repl exe:ExprLet
```
No **ghci** execute a função main.

# Produções da gramática:

```text
Exp
    : let Id '=' Expr in Exp
    | Expr

Expr
    : Expr '+' Term
    | Expr '-' Term
    | Term

Term
    : Term '*' Factor
    | Term '/' Factor
    | Factor

Factor
    : Num
    | Id
    | '(' Expr ')'
```
