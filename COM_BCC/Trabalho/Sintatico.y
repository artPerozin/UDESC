{
module Sintatico (sintatico) where

import Arvore
import Lexico
}

%name parsePrograma Programa
%tokentype { Token }
%monad { Either String }
%error { erroSintatico }

%token
  'int'      { Token _ TInt_ }
  'double'   { Token _ TDouble_ }
  'string'   { Token _ TString_ }
  'void'     { Token _ TVoid_ }
  'if'       { Token _ TIf }
  'else'     { Token _ TElse }
  'while'    { Token _ TWhile }
  'print'    { Token _ TPrint }
  'read'     { Token _ TRead }
  'return'   { Token _ TReturn }
  '<='       { Token _ TLe }
  '>='       { Token _ TGe }
  '=='       { Token _ TEq }
  '/='       { Token _ TDif }
  '<'        { Token _ TLt }
  '>'        { Token _ TGt }
  '&&'       { Token _ TAnd }
  '||'       { Token _ TOr }
  '!'        { Token _ TNot }
  '+'        { Token _ TAdd }
  '-'        { Token _ TSub }
  '*'        { Token _ TMul }
  '/'        { Token _ TDiv }
  '='        { Token _ TAtrib }
  '('        { Token _ TAPar }
  ')'        { Token _ TFPar }
  '{'        { Token _ TACha }
  '}'        { Token _ TFCha }
  ','        { Token _ TVirg }
  ';'        { Token _ TPVirg }
  numDouble  { Token _ (TNumD $$) }
  numInt     { Token _ (TNumI $$) }
  literal    { Token _ (TLiteral $$) }
  id         { Token _ (TId $$) }

%left '||' '&&'
%right '!'
%left '+' '-'
%left '*' '/'
%right NEG

%%

Programa : ListaFuncoes BlocoPrincipal  { montaPrograma (reverse $1) $2 }
         | BlocoPrincipal               { montaPrograma [] $1 }

ListaFuncoes : ListaFuncoes Funcao      { $2 : $1 }
             | Funcao                   { [$1] }

Funcao : TipoRet id '(' ParamFormais ')' BlocoPrincipal  { ($2 :->: (reverse $4, $1), $6) }
       | TipoRet id '(' ')' BlocoPrincipal               { ($2 :->: ([], $1), $5) }

TipoRet : Tipo                          { $1 }
        | 'void'                        { TVoid }

ParamFormais : ParamFormais ',' ParamFormal  { $3 : $1 }
             | ParamFormal                   { [$1] }

ParamFormal : Tipo id                   { $2 :#: ($1, 0) }

BlocoPrincipal : '{' Declaracoes ListaCmd '}'  { (concat (reverse $2), reverse $3) }
               | '{' ListaCmd '}'              { ([], reverse $2) }

Declaracoes : Declaracoes Declaracao    { $2 : $1 }
            | Declaracao                { [$1] }

Declaracao : Tipo ListaId ';'           { [i :#: ($1, 0) | i <- reverse $2] }

Tipo : 'int'                            { TInt }
     | 'double'                         { TDouble }
     | 'string'                         { TString }

ListaId : ListaId ',' id                { $3 : $1 }
        | id                            { [$1] }

Bloco : '{' ListaCmd '}'                { reverse $2 }

ListaCmd : ListaCmd Comando             { $2 : $1 }
         | Comando                      { [$1] }

Comando : CmdSe                         { $1 }
        | CmdEnquanto                   { $1 }
        | CmdAtrib                      { $1 }
        | CmdEscrita                    { $1 }
        | CmdLeitura                    { $1 }
        | Retorno                       { $1 }
        | ChamadaProc                   { $1 }

CmdSe : 'if' '(' ExpressaoLogica ')' Bloco                 { If $3 $5 [] }
      | 'if' '(' ExpressaoLogica ')' Bloco 'else' Bloco    { If $3 $5 $7 }

CmdEnquanto : 'while' '(' ExpressaoLogica ')' Bloco        { While $3 $5 }

CmdAtrib : id '=' ExpressaoAritmetica ';'  { Atrib $1 $3 }
         | id '=' literal ';'              { Atrib $1 (Lit $3) }

CmdEscrita : 'print' '(' ExpressaoAritmetica ')' ';'       { Imp $3 }
           | 'print' '(' literal ')' ';'                   { Imp (Lit $3) }

CmdLeitura : 'read' '(' id ')' ';'      { Leitura $3 }

Retorno : 'return' ExpressaoAritmetica ';'  { Ret (Just $2) }
        | 'return' literal ';'              { Ret (Just (Lit $2)) }
        | 'return' ';'                      { Ret Nothing }

ChamadaProc : ChamadaFuncao ';'         { let Chamada f as = $1 in Proc f as }

ChamadaFuncao : id '(' ParamReais ')'   { Chamada $1 (reverse $3) }
              | id '(' ')'              { Chamada $1 [] }

ParamReais : ParamReais ',' ExpressaoAritmetica  { $3 : $1 }
           | ParamReais ',' literal              { Lit $3 : $1 }
           | ExpressaoAritmetica                 { [$1] }
           | literal                             { [Lit $1] }

ExpressaoLogica : ExpressaoLogica '&&' ExpressaoLogica  { And $1 $3 }
                | ExpressaoLogica '||' ExpressaoLogica  { Or $1 $3 }
                | '!' ExpressaoLogica                   { Not $2 }
                | '(' ExpressaoLogica ')'               { $2 }
                | ExpressaoRelacional                   { Rel $1 }

ExpressaoRelacional : ExpressaoAritmetica '<'  ExpressaoAritmetica  { Rlt $1 $3 }
                    | ExpressaoAritmetica '>'  ExpressaoAritmetica  { Rgt $1 $3 }
                    | ExpressaoAritmetica '<=' ExpressaoAritmetica  { Rle $1 $3 }
                    | ExpressaoAritmetica '>=' ExpressaoAritmetica  { Rge $1 $3 }
                    | ExpressaoAritmetica '==' ExpressaoAritmetica  { Req $1 $3 }
                    | ExpressaoAritmetica '/=' ExpressaoAritmetica  { Rdif $1 $3 }

ExpressaoAritmetica : ExpressaoAritmetica '+' ExpressaoAritmetica  { Add $1 $3 }
                    | ExpressaoAritmetica '-' ExpressaoAritmetica  { Sub $1 $3 }
                    | ExpressaoAritmetica '*' ExpressaoAritmetica  { Mul $1 $3 }
                    | ExpressaoAritmetica '/' ExpressaoAritmetica  { Div $1 $3 }
                    | '-' ExpressaoAritmetica %prec NEG            { Neg $2 }
                    | '(' ExpressaoAritmetica ')'                  { $2 }
                    | numInt                                       { Const (CInt $1) }
                    | numDouble                                    { Const (CDouble $1) }
                    | id                                           { IdVar $1 }
                    | ChamadaFuncao                                { $1 }

{
montaPrograma :: [((Funcao, ([Var], Bloco)))] -> ([Var], Bloco) -> Programa
montaPrograma fs (vs, b) =
  Prog [f | (f, _) <- fs]
       [(nome, locais, corpo) | (nome :->: _, (locais, corpo)) <- fs]
       vs b

erroSintatico :: [Token] -> Either String a
erroSintatico [] = Left "Erro sintatico: fim de arquivo inesperado"
erroSintatico (Token p t : _) =
  let (l, c) = linhaColuna p
  in Left ("Erro sintatico na linha " ++ show l ++ ", coluna " ++ show c
           ++ ": token inesperado " ++ show t)

sintatico :: String -> Either String Programa
sintatico src = lexico src >>= parsePrograma
}
