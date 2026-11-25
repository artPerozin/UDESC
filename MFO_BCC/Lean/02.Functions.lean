def double (x: Nat): Nat :=
  x + x

#eval double 10

def add (x y: Nat): Nat :=
  x + y

#eval add 5 3

def greet (name: String): String :=
  "Hello, " ++ name ++ "!"

#eval greet "Alice"
