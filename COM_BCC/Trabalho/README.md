# Compilador j-- — 2ª Etapa (léxico + sintático + semântico)

Analisador léxico (alex) e sintático (happy) que produz a AST definida em `Arvore.hs`, seguido do analisador semântico (`Semantico.hs`), que verifica tipos, insere as conversões `IntDouble`/`DoubleInt` e emite erros e advertências usando a mônada `Result` (`Result.hs`).

## Requisitos

GHC, alex e happy. Se instalados via ghcup:

```sh
export PATH=~/.ghcup/bin:$PATH
```

## Compilar

```sh
make          # gera Lexico.hs, Sintatico.hs, Sintatico.info (relatório do happy) e o executável ./compilador
make clean    # remove os arquivos gerados
```

## Rodar

```sh
./compilador arquivo.j--      # análise semântica + AST indentada (com conversões)
./compilador -r arquivo.j--   # análise semântica + AST crua (show)
./compilador -p arquivo.j--   # apenas a AST sintática (sem análise semântica)
./compilador -t arquivo.j--   # lista os tokens (linha:coluna)
make teste                    # roda todos os arquivos em testes/
```

Erros léxicos e sintáticos são reportados com linha e coluna, com código de saída 1.

Mensagens semânticas vão para stderr (`Erro:` / `Advertencia:`; quando a mensagem está dentro de uma função, o nome dela vem entre colchetes, como em `Erro:[dobro] ...`). Havendo ao menos um erro, a AST não é impressa e o código de saída é 1; advertências não impedem a saída.

## Comentários nos programas

O analisador léxico ignora comentários de linha (`// ...`) e de bloco (`/* ... */`) nos programas j--. Isso é uma extensão além do enunciado.

## Verificações semânticas

- Operandos `int`/`double` em expressões aritméticas e relacionais: o `int` é convertido a `double`.
- Atribuição, parâmetros de chamada e retorno: `int` -> `double` converte; `double` -> `int` converte com advertência.
- `string` só em relacionais (ambos os operandos `string`); em atribuição, parâmetro e retorno só com `string`.
- Erros: tipos incompatíveis, variável ou função não declarada, número ou tipos de parâmetros errados, retorno incompatível (inclusive `return` com valor em `void` e sem valor em função tipada), função `void` usada em expressão, variáveis duplicadas na mesma função (parâmetros inclusos) e funções duplicadas.

## Arquivos

| Arquivo        | Conteúdo                              |
|----------------|---------------------------------------|
| `Arvore.hs`    | Tipos da AST (conforme o enunciado)   |
| `Lexico.x`     | Especificação do analisador léxico    |
| `Sintatico.y`  | Gramática e ações do analisador sintático |
| `Result.hs`    | Mônada `Result` (erro, mensagens, valor) |
| `Semantico.hs` | Verificação de tipos e coerções       |
| `Main.hs`      | Programa principal                    |
| `Makefile`     | Geração dos analisadores e compilação |
| `testes/`      | Programas de exemplo (válidos e com erro) |
