{
module Parser where

import Token
import AST
}


%name calc
%tokentype { Token }
%error { parseError }
%token 
  let {LET _}
  in  {IN _}
  '+' {ADD _}
  '-' {SUB _}
  '*' {MUL _}
  '/' {DIV _}
  '(' {LPAR _}
  ')' {RPAR _}
  '=' {ASSIGN _}
  Num {NUM _ $$}
  Id  {ID _ $$}


%%
Exp   : let Id '=' Expr in Exp {Let $2 $4 $6} 
      | Expr {$1} 

Expr  : Expr '+' Term       {Add $1 $3}
      | Expr '-' Term       {Sub $1 $3}
      | Term                {$1}

Term  : Term  '*' Factor    {Mul $1 $3}
      | Term '/' Factor     {Div $1 $3}
      | Factor              {$1}

Factor : Num                {Const $1}
       | Id                 {Var $1}
       | '(' Expr ')'       {$2}      


{
parseError :: [Token] -> a
parseError [] = error "Parse error: fim da entrada"
parseError (t:ts) =
  error ("Parse error: coluna " ++ show c ++ ", proximos tokens:" ++ show ts)
  where
    (_, c) = tokenPos t

}
