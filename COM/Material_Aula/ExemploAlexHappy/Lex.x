{
module Lex where

import Token
}

%wrapper "posn"

$digit = [0-9]          -- digitos
$letter = [A-Za-z]      -- letras
@id = $letter($letter|$digit|_|')* 
@num = $digit+(\.$digit+)?

tokens :-

<0> $white+ ;
<0> @num  {\p s -> NUM (pos p) (read s)}
<0> "let" {\p _ -> LET (pos p)}
<0> "in"  {\p _ -> IN (pos p)}
<0> @id   {\p s -> ID (pos p) s}
<0> "="   {\p _ -> ASSIGN (pos p)}
<0> "+"   {\p _ -> ADD (pos p)}  
<0> "-"   {\p _ -> SUB (pos p)}  
<0> "*"   {\p _ -> MUL (pos p)}  
<0> "/"   {\p _ -> DIV (pos p)}  
<0> "("   {\p _ -> LPAR (pos p)}  
<0> ")"   {\p _ -> RPAR (pos p)}  

{

pos (AlexPn _ line col) = (line, col)

testLex = do s <- getLine
             print (alexScanTokens s)
}