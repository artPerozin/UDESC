Require Export Arith.

Theorem O_le_n : forall n,
  0 <= n.
Proof.
  intro n. induction n as [| n' IH].
  - apply le_n.
  - apply le_S. assumption.
Qed.

Print le_n.

Theorem n_le_m__Sn_le_Sm : forall n m,
  n <= m -> S n <= S m.
Proof.
  intros n m H. induction H as [| m' H IH].
  - apply le_n.
  - apply le_S. assumption.
Qed.

Lemma n_le_m__Sn_le_Sm' : forall a b, a <= b -> S a <= S b.
Proof.
  intros a b H. induction H as [| b' H IH].
  - apply le_n.
  - apply le_S. assumption.
Qed.

Theorem Sn_le_Sm__n_le_m : forall n m,
  S n <= S m -> n <= m.
Proof.
  intros n m H. inversion H as [| m' H1 Heq]; subst.
  - apply le_n.
  - clear H. induction H1 as [| m'' H1 IH].
    + apply le_S. apply le_n.
    + apply le_S. assumption.
Qed.

Lemma le_trans : forall m n o, m <= n -> n <= o -> m <= o.
Proof.
  intros m n o H1 H2. induction H2 as [| o' H2 IH].
  - assumption.
  - apply le_S. assumption.
Qed.

Theorem le_plus_l : forall a b,
  a <= a + b.
Proof.
  intros a b. induction b as [| b' IH].
  - rewrite Nat.add_0_r. apply le_n.
  - rewrite <- plus_n_Sm. apply le_S. assumption.
Qed.

Theorem lt_ge_cases : forall n m,
  n < m \/ n >= m.
Proof.
  intros n m. induction m as [| m' IH].
  - right. unfold ge. apply O_le_n.
  - destruct IH as [H | H].
    + left. unfold lt in *. apply le_S. assumption.
    + unfold ge in H. inversion H as [| n' H1 Heq]; subst.
      * left. unfold lt. apply le_n.
      * right. unfold ge. apply n_le_m__Sn_le_Sm. assumption.
Qed.

Inductive le' : nat -> nat -> Prop :=
  | le_0' m : le' 0 m
  | le_S' n m (H : le' n m) : le' (S n) (S m).

Lemma n_le'_m__Sn_le'_Sm : forall a b, le' a b -> le' (S a) (S b).
Proof.
  intros a b H. apply le_S'. assumption.
Qed.

Lemma le'_n_n : forall a, le' a a.
Proof.
  intro a. induction a as [| a' IH].
  - apply le_0'.
  - apply le_S'. assumption.
Qed.
  
Lemma le'_n_Sm : forall a b, le' a b -> le' a (S b). 
Proof.
  intros a b H. induction H as [m | n m H IH].
  - apply le_0'.
  - apply le_S'. assumption.
Qed.


Theorem le_le' : forall a b, le a b <-> le' a b.
Proof.
  intros a b. split; intro H.
  - induction H as [| b' H IH].
    + apply le'_n_n.
    + apply le'_n_Sm. assumption.
  - induction H as [m | n m H IH].
    + apply O_le_n.
    + apply n_le_m__Sn_le_Sm. assumption.
Qed.

Theorem plus_lt : forall n1 n2 m,
  n1 + n2 < m ->
  n1 < m /\ n2 < m.
Proof.
  intros n1 n2 m H. unfold lt in *. split.
  - apply le_trans with (S (n1 + n2)).
    + apply n_le_m__Sn_le_Sm. apply le_plus_l.
    + assumption.
  - apply le_trans with (S (n1 + n2)).
    + apply n_le_m__Sn_le_Sm. rewrite Nat.add_comm. apply le_plus_l.
    + assumption.
Qed.

  

Theorem lt_S : forall n m,
  n < m ->
  n < S m.
Proof.
  intros n m H. unfold lt in *. apply le_S. assumption.
Qed.
