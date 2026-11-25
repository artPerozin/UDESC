module Token where

tokenPos (NUM p _)  = p
tokenPos (ID p _)   = p
tokenPos (LET p)    = p
tokenPos (IN p)     = p
tokenPos (ADD p)    = p
tokenPos (SUB p)    = p
tokenPos (MUL p)    = p
tokenPos (DIV p)    = p
tokenPos (LPAR p)   = p
tokenPos (RPAR p)   = p
tokenPos (ASSIGN p) = p


data Token
  = NUM (Int, Int) Double
  | ID (Int, Int) String
  | LET (Int, Int)
  | IN (Int, Int)
  | ADD (Int, Int)
  | SUB (Int, Int)
  | MUL (Int, Int)
  | DIV (Int, Int)
  | LPAR (Int, Int)
  | RPAR (Int, Int)
  | ASSIGN (Int, Int)
  deriving (Eq, Show)