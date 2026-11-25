From Coq Require Export Strings.String.

Inductive day : Type :=
 |segunda
 |terca
 |quarta
 |quinta
 |sexta
 |sabado
 |domingo.

Definition proximo_dia_util (d: day): day :=
    match d with
    | segunda => terca
    | terca => quarta
    | quarta => quinta
    | quinta => sexta
    | sexta => segunda
    | sabado => segunda
    | domingo => segunda
    end.

Compute (proximo_dia_util sexta).
(* ==> segunda : day *)

Compute (proximo_dia_util (proximo_dia_util domingo)).
(* ==> terca : day *)

Example teste_proximo_dia_util:
    (proximo_dia_util (proximo_dia_util sabado)) = terca.

Proof. simpl. reflexivity. Qed.
(*The assertion we've just made can be proved by
observing that both sides of the equality evaluate
to the same thing.*)