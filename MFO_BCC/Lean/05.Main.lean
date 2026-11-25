/-
  MÉTODOS FORMAIS COM LEAN 4: um exemplo guiado
  ==============================================

  Ideia central de métodos formais:
  em vez de TESTAR o código com alguns exemplos, escrevemos uma
  ESPECIFICAÇÃO (um teorema) e PROVAMOS que o código a satisfaz
  para TODAS as entradas possíveis.

  Em Lean, três coisas convivem no mesmo arquivo:
    1. Definições  (dados e funções, como em qualquer linguagem)
    2. Enunciados  (teoremas = a especificação, escrita como um tipo)
    3. Provas      (o programa que o Lean verifica; se compila, está provado)
-/

/- ============================================================
   PARTE 1: MODELAGEM (definir os dados)
   ============================================================ -/

-- Uma `structure` é um registro, como uma struct/classe só com campos.
structure Person where
  name : String
  age : Nat

def arthur : Person :=
  { name := "Arthur", age := 30 }

#check arthur          -- mostra o TIPO de arthur: Person
#eval arthur.name      -- executa e imprime "Arthur"
#eval arthur.age       -- imprime 30

-- Um `inductive` é um tipo enumerado (ou uma soma de casos).
-- `deriving BEq` gera automaticamente o operador de igualdade `==`.
inductive FileType
  | regular
  | directory
  | executable
  | symlink
deriving BEq

-- As permissões possíveis. `Repr` permite imprimir os valores.
inductive Permission
  | read
  | write
  | execute
deriving BEq, Repr

-- Um conjunto de permissões, modelado como uma lista.
-- Observação: modelar como lista permite duplicatas; por isso a
-- função `addPermission` abaixo evita inserir uma permissão repetida.
structure PermissionSet where
  permissions : List Permission
deriving Repr

def myDirectoryPermissions : PermissionSet :=
  { permissions := [Permission.read, Permission.write] }

/- ============================================================
   PARTE 2: TYPE CLASS `Secure`
   ============================================================ -/

-- Uma `class` define uma interface: "todo tipo α que seja Secure
-- sabe calcular um nível de segurança (um Nat)".
class Secure (α : Type) where
  securityLevel : α → Nat

-- Instâncias: dizemos COMO cada tipo implementa a interface.
instance : Secure FileType where
  securityLevel fileType :=
    match fileType with
    | FileType.regular    => 1
    | FileType.directory  => 2
    | FileType.executable => 3
    | FileType.symlink    => 2

-- Quanto mais perigosa a permissão, maior o nível.
instance : Secure Permission where
  securityLevel permission :=
    match permission with
    | Permission.read    => 1
    | Permission.write   => 2
    | Permission.execute => 3

-- O nível de um CONJUNTO é o MÁXIMO dos níveis de suas permissões.
-- `foldl` percorre a lista da esquerda para a direita carregando um
-- acumulador `acc`, que começa em 0 e vira `max acc (nível de p)`.
instance : Secure PermissionSet where
  securityLevel permissionSet :=
    let list := permissionSet.permissions
    list.foldl (fun acc p => Nat.max acc (Secure.securityLevel p)) 0

/- ============================================================
   PARTE 3: LEMA AUXILIAR
   ============================================================ -/

/-
  Como funciona a prova principal?
  Ao adicionar `p` na frente da lista, o foldl começa com acumulador
  `max 0 (nível p)` em vez de `0`. Precisamos então de um fato geral:

      "Se o acumulador inicial aumenta, o resultado final não diminui."

  Isso é MONOTONICIDADE do foldl em relação ao valor inicial.

  Repare que o lema é GENERALIZADO: vale para qualquer tipo `α` e
  qualquer função `g : α → Nat`. Assim ele casa com o `securityLevel`
  do nosso `PermissionSet`, que faz foldl sobre `List Permission`.
  (Meu lema anterior falava só de `List Nat`, por isso o `apply` falhava.)
-/
theorem foldl_max_mono_init {α : Type} (g : α → Nat) (l : List α) {a b : Nat}
    (h : a ≤ b) :
    l.foldl (fun acc x => Nat.max acc (g x)) a
      ≤ l.foldl (fun acc x => Nat.max acc (g x)) b := by
  -- INDUÇÃO na lista. `generalizing a b` é essencial: no passo indutivo
  -- os acumuladores mudam, então a hipótese de indução precisa valer
  -- para QUAISQUER a e b, não para os fixados no início.
  induction l generalizing a b with
  | nil =>
    -- Lista vazia: foldl devolve o próprio acumulador, logo o
    -- objetivo é exatamente `a ≤ b`, que é a hipótese `h`.
    exact h
  | cons x xs ih =>
    -- Lista `x :: xs`: foldl consome `x` e continua em `xs` com
    -- acumuladores `max a (g x)` e `max b (g x)`.
    simp only [List.foldl]
    -- Pela hipótese de indução, basta provar `max a (g x) ≤ max b (g x)`.
    apply ih
    -- Prova: max a (g x) ≤ max b (g x) porque
    --   a ≤ b ≤ max b (g x)   e   g x ≤ max b (g x).
    -- Se preferir, `omega` costuma resolver esta linha sozinho.
    exact Nat.max_le.mpr
      ⟨Nat.le_trans h (Nat.le_max_left _ _), Nat.le_max_right _ _⟩

/- ============================================================
   PARTE 4: FUNÇÕES SOBRE PermissionSet E OS TEOREMAS
   ============================================================ -/

-- `namespace` agrupa nomes: dentro dele, `hasPermission` vira
-- `PermissionSet.hasPermission`, e permite a notação `ps.hasPermission p`.
namespace PermissionSet

-- A permissão está na lista? (`contains` usa o `BEq` que derivamos)
def hasPermission (ps : PermissionSet) (p : Permission) : Bool :=
  ps.permissions.contains p

-- Adiciona `p` só se ainda não existir; senão devolve o conjunto igual.
def addPermission (ps : PermissionSet) (p : Permission) : PermissionSet :=
  if ps.hasPermission p then ps
  else { permissions := p :: ps.permissions }

-- Remove `p` filtrando a lista.
def removePermission (ps : PermissionSet) (p : Permission) : PermissionSet :=
  { permissions := ps.permissions.filter (fun x => x != p) }

-- O conjunto tem TODAS as permissões exigidas?
def canAccess (ps : PermissionSet) (required : List Permission) : Bool :=
  required.all (fun p => ps.hasPermission p)

-- A permissão de maior nível numa lista (`Option` porque a lista
-- pode ser vazia; então não existe "mais perigosa" e devolvemos `none`).
def mostDangerous (permissions : List Permission) : Option Permission :=
  match permissions with
  | [] => none
  | head :: tail =>
    some (tail.foldl
      (fun acc p => if Secure.securityLevel p > Secure.securityLevel acc then p else acc)
      head)

def myPermissionSet : PermissionSet :=
  { permissions := [Permission.read, Permission.write, Permission.execute] }

-- Mesma conta da instância `Secure`, escrita como função avulsa.
def maxSecurityLevel (ps : PermissionSet) : Nat :=
  ps.permissions.foldl (fun acc p => Nat.max acc (Secure.securityLevel p)) 0

/-
  TEOREMA PRINCIPAL (a especificação)
  "Adicionar uma permissão não diminui o nível de segurança."

  Em lógica: ∀ p ps, nível(ps) ≤ nível(addPermission ps p).
  Note que o enunciado é o TIPO do teorema, e a prova (depois do `:=`)
  é um valor desse tipo. Isso é a correspondência de Curry-Howard:
  provar uma proposição = construir um programa que a habita.
-/
theorem adding_permission_increases_security_level
    (p : Permission)
    (ps : PermissionSet) :
    Secure.securityLevel ps ≤ Secure.securityLevel (addPermission ps p) := by
  -- ANÁLISE DE CASOS: a função `addPermission` tem um `if`, então a
  -- prova também se divide em dois casos. `by_cases` nos dá a
  -- hipótese `h` em cada ramo (diferente de `cases` sobre expressão,
  -- que perde essa informação).
  by_cases h : ps.hasPermission p = true
  · -- CASO 1: a permissão já existia. `addPermission` devolve `ps`.
    have e : addPermission ps p = ps := by simp [addPermission, h]
    rw [e]                 -- troca `addPermission ps p` por `ps` no objetivo
    exact Nat.le_refl _    -- nível(ps) ≤ nível(ps) (reflexividade)
  · -- CASO 2: a permissão era nova; `p` entra na frente da lista.
    have e : addPermission ps p = { permissions := p :: ps.permissions } := by
      simp [addPermission, h]
    rw [e]
    -- `show` só reescreve o objetivo, desdobrando a definição de
    -- `securityLevel` para vermos os dois foldl explicitamente.
    show ps.permissions.foldl (fun acc q => Nat.max acc (Secure.securityLevel q)) 0
      ≤ (p :: ps.permissions).foldl (fun acc q => Nat.max acc (Secure.securityLevel q)) 0
    -- Por definição, foldl f 0 (p :: l) = foldl f (f 0 p) l, onde
    -- f 0 p = max 0 (nível p). Então o objetivo é o nosso lema com
    -- a = 0 e b = max 0 (nível p). A condição `0 ≤ b` é `Nat.zero_le`.
    exact foldl_max_mono_init Secure.securityLevel ps.permissions
      (b := Nat.max 0 (Secure.securityLevel p)) (Nat.zero_le _)

/-
  SEGUNDO TEOREMA: idempotência.
  Se `p` já está no conjunto, adicioná-lo de novo não muda nada.
  A hipótese `h` (uma premissa do teorema) é usada pelo `simp` para
  reduzir o `if` do `addPermission` ao ramo `then`.
-/
theorem add_existing_permission_idempotent
    (p : Permission)
    (ps : PermissionSet)
    (h : hasPermission ps p) :
    ps.addPermission p = ps := by
  simp [addPermission, h]

end PermissionSet

/-
  RESUMO DO QUE ESTE EXEMPLO ENSINA
  ---------------------------------
  * Especificação: o teorema diz O QUE o código deve garantir.
  * Prova: o Lean checa mecanicamente, para TODAS as entradas.
  * Lemas auxiliares: quebram uma prova grande em fatos reutilizáveis
    (aqui, a monotonicidade do foldl).
  * Indução: a técnica padrão para provar propriedades de listas.
  * Análise de casos: cada `if`/`match` no código vira um ramo na prova.
  * Generalizar: enunciar o lema de forma mais geral (`g : α → Nat`)
    é o que permite reutilizá-lo no teorema principal.

  Para experimentar: mude o `max` por `min` em `securityLevel`
  e veja a prova FALHAR. É o Lean apontando que a propriedade
  deixou de valer para o novo código.
-/
