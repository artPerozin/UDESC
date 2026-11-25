module Semantico (semantico) where

import Data.List (nub)

import Arvore
import Result

data Ctx = Ctx
  { cFuncao  :: String
  , cGlobal  :: [Funcao]
  , cLocal   :: [Var]
  , cRetorno :: Tipo
  }

type Tipado = (Maybe Tipo, Expr)

semantico :: Programa -> Result Programa
semantico (Prog fs corpos vs b) = do
  mapM_ funcaoRepetida (nub (repetidos [f | f :->: _ <- fs]))
  corpos' <- mapM (analisaFuncao fs) (zip fs corpos)
  let ctx = Ctx "principal" fs vs TVoid
  verificaVariaveis ctx
  b' <- bloco ctx b
  return (Prog fs corpos' vs b')
  where
    funcaoRepetida f = errorMsg ("funcao '" ++ f ++ "' declarada mais de uma vez")

analisaFuncao :: [Funcao] -> (Funcao, (Id, [Var], Bloco)) -> Result (Id, [Var], Bloco)
analisaFuncao fs (_ :->: (params, ret), (nome, locais, cmds)) = do
  let ctx = Ctx nome fs (params ++ locais) ret
  verificaVariaveis ctx
  cmds' <- bloco ctx cmds
  return (nome, locais, cmds')

verificaVariaveis :: Ctx -> Result ()
verificaVariaveis ctx = mapM_ repetida (nub (repetidos [v | v :#: _ <- cLocal ctx]))
  where
    repetida v = erro ctx ("variavel '" ++ v ++ "' declarada mais de uma vez")

repetidos :: Eq a => [a] -> [a]
repetidos xs = [x | (i, x) <- zip [0 :: Int ..] xs, x `elem` take i xs]

erro :: Ctx -> String -> Result ()
erro ctx s = errorMsg ("[" ++ cFuncao ctx ++ "] " ++ s)

advertencia :: Ctx -> String -> Result ()
advertencia ctx s = warningMsg ("[" ++ cFuncao ctx ++ "] " ++ s)

buscaVar :: Ctx -> Id -> Maybe Tipo
buscaVar ctx x = lookup x [(i, t) | i :#: (t, _) <- cLocal ctx]

buscaFun :: Ctx -> Id -> Maybe ([Var], Tipo)
buscaFun ctx f = lookup f [(i, d) | i :->: d <- cGlobal ctx]

nomeTipo :: Tipo -> String
nomeTipo TInt    = "int"
nomeTipo TDouble = "double"
nomeTipo TString = "string"
nomeTipo TVoid   = "void"

numerico :: Tipo -> Bool
numerico t = t == TInt || t == TDouble

unifica :: Tipo -> Tipo -> Expr -> Expr -> (Expr, Expr, Tipo)
unifica TInt TDouble a b = (IntDouble a, b, TDouble)
unifica TDouble TInt a b = (a, IntDouble b, TDouble)
unifica t _ a b          = (a, b, t)

coage :: Ctx -> String -> Tipo -> Tipado -> Result Expr
coage _ _ _ (Nothing, e) = pure e
coage ctx onde alvo (Just t, e)
  | t == alvo                   = pure e
  | alvo == TDouble && t == TInt = pure (IntDouble e)
  | alvo == TInt && t == TDouble = do
      advertencia ctx ("conversao de double para int em " ++ onde)
      pure (DoubleInt e)
  | otherwise = do
      erro ctx ("tipos conflitantes em " ++ onde ++ ": esperado "
                ++ nomeTipo alvo ++ ", obtido " ++ nomeTipo t)
      pure e

expr :: Ctx -> Expr -> Result Tipado
expr ctx e = case e of
  Const (CInt _)    -> pure (Just TInt, e)
  Const (CDouble _) -> pure (Just TDouble, e)
  Lit _             -> pure (Just TString, e)
  IntDouble _       -> pure (Just TDouble, e)
  DoubleInt _       -> pure (Just TInt, e)
  IdVar x -> case buscaVar ctx x of
    Just t  -> pure (Just t, e)
    Nothing -> do
      erro ctx ("variavel '" ++ x ++ "' nao declarada")
      pure (Nothing, e)
  Add a b -> aritmetica ctx "+" Add a b
  Sub a b -> aritmetica ctx "-" Sub a b
  Mul a b -> aritmetica ctx "*" Mul a b
  Div a b -> aritmetica ctx "/" Div a b
  Neg a -> do
    (ta, a') <- expr ctx a
    case ta of
      Just t | not (numerico t) -> do
        erro ctx ("operando incompativel para '-' unario: " ++ nomeTipo t)
        pure (Nothing, Neg a')
      _ -> pure (ta, Neg a')
  Chamada f args -> do
    (r, args') <- chamada ctx f args
    case r of
      Just TVoid -> do
        erro ctx ("funcao '" ++ f ++ "' retorna void e nao pode ser usada em expressao")
        pure (Nothing, Chamada f args')
      _ -> pure (r, Chamada f args')

aritmetica :: Ctx -> String -> (Expr -> Expr -> Expr) -> Expr -> Expr -> Result Tipado
aritmetica ctx op con a b = do
  (ta, a') <- expr ctx a
  (tb, b') <- expr ctx b
  case (ta, tb) of
    (Just x, Just y)
      | numerico x && numerico y ->
          let (a'', b'', t) = unifica x y a' b'
          in pure (Just t, con a'' b'')
      | otherwise -> do
          erro ctx ("operandos incompativeis para '" ++ op ++ "': "
                    ++ nomeTipo x ++ " e " ++ nomeTipo y)
          pure (Nothing, con a' b')
    _ -> pure (Nothing, con a' b')

relacional :: Ctx -> String -> (Expr -> Expr -> ExprR) -> Expr -> Expr -> Result ExprR
relacional ctx op con a b = do
  (ta, a') <- expr ctx a
  (tb, b') <- expr ctx b
  case (ta, tb) of
    (Just x, Just y)
      | numerico x && numerico y ->
          let (a'', b'', _) = unifica x y a' b'
          in pure (con a'' b'')
      | x == TString && y == TString -> pure (con a' b')
      | otherwise -> do
          erro ctx ("operandos incompativeis para '" ++ op ++ "': "
                    ++ nomeTipo x ++ " e " ++ nomeTipo y)
          pure (con a' b')
    _ -> pure (con a' b')

exprR :: Ctx -> ExprR -> Result ExprR
exprR ctx r = case r of
  Req a b  -> relacional ctx "==" Req a b
  Rdif a b -> relacional ctx "/=" Rdif a b
  Rlt a b  -> relacional ctx "<" Rlt a b
  Rgt a b  -> relacional ctx ">" Rgt a b
  Rle a b  -> relacional ctx "<=" Rle a b
  Rge a b  -> relacional ctx ">=" Rge a b

exprL :: Ctx -> ExprL -> Result ExprL
exprL ctx l = case l of
  And a b -> And <$> exprL ctx a <*> exprL ctx b
  Or a b  -> Or <$> exprL ctx a <*> exprL ctx b
  Not a   -> Not <$> exprL ctx a
  Rel r   -> Rel <$> exprR ctx r

chamada :: Ctx -> Id -> [Expr] -> Result (Maybe Tipo, [Expr])
chamada ctx f args = do
  targs <- mapM (expr ctx) args
  case buscaFun ctx f of
    Nothing -> do
      erro ctx ("funcao '" ++ f ++ "' nao declarada")
      pure (Nothing, map snd targs)
    Just (params, ret)
      | length params /= length args -> do
          erro ctx ("chamada de '" ++ f ++ "' com numero errado de parametros: esperado "
                    ++ show (length params) ++ ", recebido " ++ show (length args))
          pure (Just ret, map snd targs)
      | otherwise -> do
          args' <- mapM (convertaParam f) (zip3 [1 :: Int ..] params targs)
          pure (Just ret, args')
  where
    convertaParam g (i, _ :#: (pt, _), ta) =
      coage ctx ("parametro " ++ show i ++ " da chamada de '" ++ g ++ "'") pt ta

bloco :: Ctx -> Bloco -> Result Bloco
bloco ctx = mapM (comando ctx)

comando :: Ctx -> Comando -> Result Comando
comando ctx c = case c of
  If l b1 b2 -> If <$> exprL ctx l <*> bloco ctx b1 <*> bloco ctx b2
  While l b  -> While <$> exprL ctx l <*> bloco ctx b
  Atrib x e -> do
    te <- expr ctx e
    case buscaVar ctx x of
      Nothing -> do
        erro ctx ("variavel '" ++ x ++ "' nao declarada")
        pure (Atrib x (snd te))
      Just t -> Atrib x <$> coage ctx ("atribuicao a '" ++ x ++ "'") t te
  Leitura x -> do
    case buscaVar ctx x of
      Nothing -> erro ctx ("variavel '" ++ x ++ "' nao declarada")
      Just _  -> pure ()
    pure c
  Imp e -> do
    (_, e') <- expr ctx e
    pure (Imp e')
  Ret Nothing -> do
    if cRetorno ctx == TVoid
      then pure ()
      else erro ctx ("retorno sem valor em funcao do tipo " ++ nomeTipo (cRetorno ctx))
    pure c
  Ret (Just e) -> do
    te <- expr ctx e
    if cRetorno ctx == TVoid
      then do
        erro ctx "retorno com valor em funcao void"
        pure (Ret (Just (snd te)))
      else Ret . Just <$> coage ctx "retorno" (cRetorno ctx) te
  Proc f args -> do
    (_, args') <- chamada ctx f args
    pure (Proc f args')
