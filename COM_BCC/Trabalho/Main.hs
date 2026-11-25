module Main (main) where

import System.Environment (getArgs)
import System.Exit (exitFailure)
import System.IO (hPutStr, hPutStrLn, stderr)

import Arvore
import Lexico
import Result
import Semantico
import Sintatico

main :: IO ()
main = do
  args <- getArgs
  case args of
    ["-t", arq] -> readFile arq >>= mostraTokens
    ["-p", arq] -> readFile arq >>= executa (putStr . formata)
    ["-r", arq] -> readFile arq >>= compila print
    [arq]       -> readFile arq >>= compila (putStr . formata)
    _           -> do
      hPutStrLn stderr "uso: compilador [-t | -p | -r] arquivo.j--"
      hPutStrLn stderr "  -t  lista os tokens"
      hPutStrLn stderr "  -p  imprime a AST sintatica (sem analise semantica)"
      hPutStrLn stderr "  -r  imprime a AST crua (show) apos a analise semantica"
      exitFailure
  where
    executa saida src = either falha saida (sintatico src)
    compila saida src = either falha (analisa saida) (sintatico src)
    analisa saida prog = do
      let Result (temErro, msgs, prog') = semantico prog
      hPutStr stderr msgs
      if temErro then exitFailure else saida prog'
    mostraTokens src = either falha (mapM_ mostraToken) (lexico src)
    mostraToken (Token p t) = let (l, c) = linhaColuna p
                              in putStrLn (show l ++ ":" ++ show c ++ "\t" ++ show t)
    falha msg = hPutStrLn stderr msg >> exitFailure

formata :: Programa -> String
formata (Prog fs corpos vs b) = unlines $
  ["Prog", "  Funcoes:"]
  ++ map (("    " ++) . show) fs
  ++ concatMap corpo corpos
  ++ ["  Principal:", "    Vars: " ++ show vs]
  ++ bloco 4 b
  where
    corpo (nome, locais, cmds) =
      ["  Funcao " ++ nome ++ ":", "    Vars: " ++ show locais] ++ bloco 4 cmds

bloco :: Int -> Bloco -> [String]
bloco n = concatMap (comando n)

comando :: Int -> Comando -> [String]
comando n c = case c of
  If e b1 b2 -> linha ("If " ++ show e) ++ bloco (n + 2) b1
                ++ (if null b2 then [] else linha "Else" ++ bloco (n + 2) b2)
  While e b  -> linha ("While " ++ show e) ++ bloco (n + 2) b
  _          -> linha (show c)
  where linha s = [replicate n ' ' ++ s]
