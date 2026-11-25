def factorial (n: Nat): Nat :=
  match n with
  | 0 => 1
  | Nat.succ m => n * factorial m

#eval factorial 5

def describe (d: Bool): String :=
  match d with
  | true => "eh verdadeiro!"
  | false => "eh falso!"

#eval describe true
