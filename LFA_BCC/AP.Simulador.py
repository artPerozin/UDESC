class PDA:
    def __init__(self, states, alphabet, stack_alphabet,
                 transitions, initial_state,
                 initial_stack_symbol, final_states):

        self.states = states
        self.alphabet = alphabet
        self.stack_alphabet = stack_alphabet
        self.transitions = transitions
        self.initial_state = initial_state
        self.initial_stack_symbol = initial_stack_symbol
        self.final_states = final_states

    def simulate(self, input_string):
        stack = [self.initial_stack_symbol]
        state = self.initial_state
        i = 0

        while True:
            symbol = input_string[i] if i < len(input_string) else None
            top = stack[-1] if stack else None

            transition_found = False

            for (current_state, read_symbol, pop_symbol), \
                (next_state, push_symbols) in self.transitions.items():

                if current_state != state:
                    continue

                # Verifica símbolo de entrada
                if read_symbol is not None and read_symbol != symbol:
                    continue

                # Verifica topo da pilha
                if pop_symbol is not None and pop_symbol != top:
                    continue

                transition_found = True

                # Consome entrada
                if read_symbol is not None:
                    i += 1

                # Desempilha
                if pop_symbol is not None:
                    stack.pop()

                # Empilha
                if push_symbols:
                    for s in reversed(push_symbols):
                        stack.append(s)

                state = next_state
                break

            if not transition_found:
                break

        return i == len(input_string) and state in self.final_states


# ==========================
# Exemplo: linguagem a^n b^n
# ==========================

states = {"q0", "q1", "qf"}
alphabet = {"a", "b"}
stack_alphabet = {"Z", "A"}

transitions = {
    # Lendo 'a' e empilhando A
    ("q0", "a", "Z"): ("q0", "AZ"),
    ("q0", "a", "A"): ("q0", "AA"),

    # Começa a consumir b's
    ("q0", "b", "A"): ("q1", None),
    ("q1", "b", "A"): ("q1", None),

    # Aceita quando sobra apenas Z
    ("q1", None, "Z"): ("qf", "Z"),
}

pda = PDA(
    states=states,
    alphabet=alphabet,
    stack_alphabet=stack_alphabet,
    transitions=transitions,
    initial_state="q0",
    initial_stack_symbol="Z",
    final_states={"qf"}
)

# Testes
tests = [
    "ab",
    "aabb",
    "aaabbb",
    "aaaabbbb",
    "aab",
    "abb",
    "aaabbbb"
]

for word in tests:
    result = pda.simulate(word)
    print(f"{word}: {'ACEITA' if result else 'REJEITA'}")