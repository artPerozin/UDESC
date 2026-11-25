Require Import Arith.
Require Import Coq.Lists.List.
Import ListNotations.

Fixpoint index {X : Set} (n : nat) (l : list X) : option X :=
  match l with
  | [] => None
  | h :: t => if n =? 0 then Some h else index (pred n) t
  end.

Inductive reg_exp {T : Type} : Type :=
  | EmptySet
  | EmptyStr
  | Char (t : T)
  | App (r1 r2 : reg_exp)
  | Union (r1 r2 : reg_exp)
  | Star (r : reg_exp).

Inductive exp_match {T} : list T -> reg_exp -> Prop :=
  | MEmpty : exp_match [] EmptyStr
  | MChar x : exp_match [x] (Char x)
  | MApp s1 re1 s2 re2
             (H1 : exp_match s1 re1)
             (H2 : exp_match s2 re2) :
             exp_match (s1 ++ s2) (App re1 re2)
  | MUnionL s1 re1 re2
                (H1 : exp_match s1 re1) :
                exp_match s1 (Union re1 re2)
  | MUnionR re1 s2 re2
                (H2 : exp_match s2 re2) :
                exp_match s2 (Union re1 re2)
  | MStar0 re : exp_match [] (Star re)
  | MStarApp s1 s2 re
                 (H1 : exp_match s1 re)
                 (H2 : exp_match s2 (Star re)) :
                 exp_match (s1 ++ s2) (Star re).

Notation "s =~ re" := (exp_match s re) (at level 80).

Inductive myle : nat -> nat -> Prop :=
  | myle_0 m : myle 0 m
  | myle_S n m (H : myle n m) : myle (S n) (S m).

Theorem index_map : forall {X Y:Set} (n:nat) (f:X->Y) (l:list X) (x:X),
  index n l = Some x -> Some (f x) = index n (map f l).
Proof.
  intros X Y n f l x.
  generalize dependent n.
  induction l as [|h t IHl].
  - intros n H.
  simpl in H.
  discriminate H.
  - intros n H.
  destruct n as [|n'].
  + simpl in H.
    inversion H.
    reflexivity.
  + simpl in H.
    simpl.
    apply IHl.
    apply H.
Qed.

Theorem repeat_index : forall {X:Set} (x:X) (i:nat) (n:nat) ,
  i <= n -> index i (repeat x (S n)) = Some x.
Proof.
  intros X x i.
  induction i as [|i' IHi].
  - intros n H.
  simpl.
  reflexivity.
  - intros n H.
  destruct n as [| n'].
  + simpl.
  inversion H.
  + apply IHi.
  apply le_S_n.
  apply H.
Qed.

Theorem min_correct : forall (a b:nat), a <= b -> min a b = a /\ max a b = b.
Proof.
  intros a.
  induction a as [|a' IHa].
  - intros b H.
  simpl.
  split; reflexivity.
  - intros b H.
  destruct b as [|b'].
  + inversion H.
  + simpl.
  assert (Hle : a' <= b').
  { apply le_S_n. apply H. }
  destruct (IHa b' Hle) as [Hmin Hmax].
  split.
  * rewrite Hmin. reflexivity.
  * rewrite Hmax. reflexivity.
Qed.

Lemma union_inv : forall T (s : list T) (r1 r2 : reg_exp),
   s =~ r1 \/ s =~ r2 <-> s =~ Union r1 r2.
Proof.
  intros T s r1 r2. split.
  -
    intros H. destruct H as [H1 | H2].
    + apply MUnionL. apply H1.
    + apply MUnionR. apply H2.
  -
    intros H. inversion H.
    + left. apply H2.
    + right. apply H1.
Admitted.

Theorem app_dist_union1 : forall T (s : list T) (r1 r2 r3 : reg_exp),
  s =~ App (Union r1 r2) r3 -> s =~ Union (App r1 r3) (App r2 r3).
Proof.
  intros T s r1 r2 r3 H.
  rewrite <- union_inv.
  inversion H.
  apply union_inv in H3.
  destruct H3 as [H3' | H3'].
  - left.
  apply MApp.
  apply H3'.
  apply H4.
  - right.
  apply MApp.
  apply H3'.
  apply H4. 
Qed.

Theorem app_dist_union2 : forall T (s : list T) (r1 r2 r3 : reg_exp),
  s =~ Union (App r1 r3) (App r2 r3) -> s =~ App (Union r1 r2) r3.
Proof.

Admitted.

Theorem neutral_app1 : forall T (s : list T) (r: reg_exp),
  s =~ App EmptyStr r /\ s =~ App r EmptyStr -> s =~ r.
Proof.

Admitted.

Theorem neutral_app2 : forall T (s : list T) (r: reg_exp),
  s =~ r -> s =~ App EmptyStr r /\ s =~ App r EmptyStr.
Proof.

Admitted.

Theorem or_distributes_over_and : forall P Q R : Prop,
  P \/ (Q /\ R) <-> (P \/ Q) /\ (P \/ R).
Proof.

Admitted.

Lemma myle_n_Sm : forall n m, myle n m -> myle n (S m).
Proof.

Admitted.

Lemma myle_Sn_m : forall a b, myle (S a) b -> myle a b.
Proof.

Admitted.

Theorem repeat_n : forall {X:Set} (n:nat) (x:X),
  length (repeat x n) = n.
Proof.

Admitted.

Theorem le_plus_l : forall a b, a <= a + b.
Proof.

Admitted.

Theorem union_comm : forall T (s : list T) (r1 r2 : reg_exp),
  s =~ Union r1 r2 -> s =~ Union r2 r1.
Proof.

Admitted.

Theorem app_empty_l : forall T (s : list T) (r : reg_exp),
  s =~ r -> s =~ App EmptyStr r.
Proof.

Admitted.

Theorem star_char : forall T (x : T),
  [x; x] =~ Star (Char x).
Proof.

Admitted.

Theorem repeat_map : forall {X Y : Set} (f : X -> Y) (x : X) (n : nat),
  map f (repeat x n) = repeat (f x) n.
Proof.

Admitted.

Theorem le_plus_r : forall a b, b <= a + b.
Proof.

Admitted.

Theorem or_comm_iff : forall P Q : Prop, P \/ Q <-> Q \/ P.
Proof.

Admitted.

Theorem myle_refl : forall n, myle n n.
Proof.

Admitted.

Theorem myle_trans : forall a b c, myle a b -> myle b c -> myle a c.
Proof.

Admitted.
