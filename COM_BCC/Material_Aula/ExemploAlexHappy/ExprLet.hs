import Token
import AST
import Eval
import Parser
import qualified Lex as L

main = do putStr "Expressão:"
          s <- getLine
          let a = calc (L.alexScanTokens s)
          print a
          print (eval [] a)