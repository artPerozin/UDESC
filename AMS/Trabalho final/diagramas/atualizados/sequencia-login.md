# Sequência: Login (UC-03)

> **O que mudou em relação ao original:** o original (`diagramas/sequencia/`) não tinha sequência de login nem RF/UC correspondente. Aqui o login é modelado com e-mail e senha e JWT (D10, RF-19), com senha comparada a `senhaHash` (RNF-1) e autenticação stateless com RBAC por middleware (S8). O segundo trecho mostra o `ControleAcesso` respondendo 401 e 403.

Os participantes são lógicos (camadas do design), não nomes de arquivos do código.

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário
    participant T as Tela /login
    participant C as AuthController
    participant S as AuthService
    participant R as UsuarioRepository
    participant DB as PostgreSQL

    U->>T: informa e-mail e senha
    T->>C: POST /api/auth/login {email, senha}
    C->>S: login(email, senha)
    S->>R: buscarPorEmail(email)
    R->>DB: SELECT em usuarios WHERE email
    DB-->>R: usuário ou nada
    R-->>S: Usuario ou nulo
    S->>S: compara senha com senhaHash
    alt usuário inexistente, removido ou senha não confere
        S-->>C: credenciais inválidas
        C-->>T: 401 {erro}
        T-->>U: exibe mensagem de erro
    else credenciais válidas
        S->>S: gera JWT
        S-->>C: token e Usuario
        C-->>T: 200 {token, usuario}
        T->>T: guarda o token
        T-->>U: abre a tela inicial
    end

    Note over T,DB: Chamada protegida (qualquer rota que exige login)
    participant A as ControleAcesso
    participant P as Controller da rota
    T->>A: requisição com Authorization: Bearer jwt
    alt JWT ausente, inválido ou expirado
        A-->>T: 401 {erro}
    else papel sem permissão para a rota
        A-->>T: 403 {erro}
    else JWT válido e papel permitido
        A->>P: encaminha com o usuário autenticado
        P-->>T: resposta da rota
    end
```

Notas: a ordem exata entre checar a existência do usuário e comparar a senha é detalhe de implementação. Usuário removido (exclusão lógica, D15) não faz login.
