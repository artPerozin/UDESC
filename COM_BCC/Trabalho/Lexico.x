{
module Lexico (Token (..), TokenClass (..), Posicao, lexico, linhaColuna) where
}

%wrapper "posn"

$digito = [0-9]
$letra  = [a-zA-Z_]
$alfanum = [a-zA-Z0-9_]

@inteiro  = $digito+
@expoente = [eE] [\+\-]? $digito+
@real     = $digito+ \. $digito+ @expoente? | $digito+ @expoente
@id       = $letra $alfanum*
@string   = \" ( [^\"\\\n] | \\ . )* \"

tokens :-

  $white+                          ;
  "//" .*                          ;
  "/*" ( [^\*] | \n | \*+ ( [^\*\/] | \n ) )* \*+ "/" ;

  int                              { tok (const TInt_) }
  double                           { tok (const TDouble_) }
  string                           { tok (const TString_) }
  void                             { tok (const TVoid_) }
  if                               { tok (const TIf) }
  else                             { tok (const TElse) }
  while                            { tok (const TWhile) }
  print                            { tok (const TPrint) }
  read                             { tok (const TRead) }
  return                           { tok (const TReturn) }

  "<="                             { tok (const TLe) }
  ">="                             { tok (const TGe) }
  "=="                             { tok (const TEq) }
  "/="                             { tok (const TDif) }
  "<"                              { tok (const TLt) }
  ">"                              { tok (const TGt) }

  "&&"                             { tok (const TAnd) }
  "||"                             { tok (const TOr) }
  "!"                              { tok (const TNot) }

  "+"                              { tok (const TAdd) }
  "-"                              { tok (const TSub) }
  "*"                              { tok (const TMul) }
  "/"                              { tok (const TDiv) }
  "="                              { tok (const TAtrib) }

  "("                              { tok (const TAPar) }
  ")"                              { tok (const TFPar) }
  "{"                              { tok (const TACha) }
  "}"                              { tok (const TFCha) }
  ","                              { tok (const TVirg) }
  ";"                              { tok (const TPVirg) }

  @real                            { tok (TNumD . read . normaliza) }
  @inteiro                         { tok (TNumI . read) }
  @string                          { tok (TLiteral . escapes . init . drop 1) }
  @id                              { tok TId }

{
type Posicao = AlexPosn

data Token = Token Posicao TokenClass
  deriving Show

data TokenClass
  = TInt_ | TDouble_ | TString_ | TVoid_
  | TIf | TElse | TWhile | TPrint | TRead | TReturn
  | TLe | TGe | TEq | TDif | TLt | TGt
  | TAnd | TOr | TNot
  | TAdd | TSub | TMul | TDiv | TAtrib
  | TAPar | TFPar | TACha | TFCha | TVirg | TPVirg
  | TNumD Double
  | TNumI Int
  | TLiteral String
  | TId String
  deriving (Show, Eq)

tok :: (String -> TokenClass) -> AlexPosn -> String -> Token
tok f p s = Token p (f s)

normaliza :: String -> String
normaliza s = case break (`elem` "eE") s of
  (m, e) | '.' `elem` m -> s
         | otherwise    -> m ++ ".0" ++ e

escapes :: String -> String
escapes ('\\' : c : r) = conv c : escapes r
  where conv 'n' = '\n'
        conv 't' = '\t'
        conv x   = x
escapes (c : r) = c : escapes r
escapes [] = []

linhaColuna :: Posicao -> (Int, Int)
linhaColuna (AlexPn _ l c) = (l, c)

lexico :: String -> Either String [Token]
lexico str = go (alexStartPos, '\n', [], str)
  where
    go inp@(pos, _, _, s) = case alexScan inp 0 of
      AlexEOF -> Right []
      AlexError ((AlexPn _ l c), _, _, r) ->
        Left ("Erro lexico na linha " ++ show l ++ ", coluna " ++ show c
              ++ ": caractere inesperado " ++ show (take 1 r))
      AlexSkip inp' _ -> go inp'
      AlexToken inp' len act -> (act pos (take len s) :) <$> go inp'
}
