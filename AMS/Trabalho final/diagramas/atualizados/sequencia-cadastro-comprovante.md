# Sequência: Cadastro, comprovante e aprovação (UC-04, UC-05, UC-15)

> **O que mudou em relação ao original:** substitui `diagramas/sequencia/comprovante.png`. O ator deixa de incluir "ouvinte" e passa a ser visitante (cadastro) ou usuário AO (reenvio). Os dois `alt` soltos viram um único `alt`/`else` com a decisão do ADMIN (D2, D3, RF-15), sem serviço externo (S4). O comprovante agora é gravado em `comprovantes`, o ramo rejeitado avisa o usuário (`CADASTRO_REJEITADO`, RF-22) e a seta solta do rodapé foi removida.

Os participantes são lógicos (camadas do design), não nomes de arquivos do código.

## a) Cadastro (UC-04)

```mermaid
sequenceDiagram
    autonumber
    actor V as Visitante
    participant T as Tela /cadastro
    participant C as AuthController
    participant S as AuthService
    participant M as ArmazenamentoMidia
    participant R as UsuarioRepository
    participant DB as PostgreSQL

    V->>T: preenche dados, escolhe papel e anexa comprovante
    T->>C: POST /api/auth/cadastro multipart (nome, email, senha, dataNascimento, papel, comprovante)
    C->>S: cadastrar(dados, arquivo)
    S->>R: existeEmail(email)
    R->>DB: SELECT em usuarios WHERE email
    DB-->>R: resultado
    R-->>S: existe ou não
    alt e-mail já cadastrado
        S-->>C: conflito
        C-->>T: 409 {erro}
        T-->>V: exibe erro
    else papel PS ou PROF sem comprovante, ou formato ou tamanho inválido (PDF, PNG ou JPG, até 5 MB)
        S-->>C: comprovante inválido
        C-->>T: 400 {erro}
        T-->>V: exibe erro
    else papel AO
        S->>R: criarUsuario(papel AO, statusVerificacao NAO_APLICAVEL)
        R->>DB: INSERT em usuarios
        DB-->>R: Usuario
        R-->>S: Usuario
        S->>S: gera JWT
        S-->>C: token e Usuario
        C-->>T: 201 {token, usuario}
        T-->>V: abre a tela inicial
    else papel PS ou PROF com comprovante válido
        S->>M: salvar(arquivo)
        M-->>S: url em /uploads
        S->>R: criarUsuario(papel AO, papelSolicitado, statusVerificacao PENDENTE)
        R->>DB: INSERT em usuarios
        S->>R: criarComprovante(tipo, url, status PENDENTE)
        Note right of S: tipo LAUDO_MEDICO para PS e DIPLOMA_OU_CERTIFICADO para PROF
        R->>DB: INSERT em comprovantes
        DB-->>R: Usuario e Comprovante
        R-->>S: Usuario
        S->>S: gera JWT
        S-->>C: token e Usuario
        C-->>T: 201 {token, usuario}
        T-->>V: abre a tela inicial como AO com cadastro em análise
    end
```

## b) Aprovação pelo ADMIN (UC-05)

```mermaid
sequenceDiagram
    autonumber
    actor A as ADMIN
    participant T as Tela /admin/cadastros
    participant AC as ControleAcesso
    participant C as AdminCadastroController
    participant S as CadastroService
    participant N as NotificacaoService
    participant R as UsuarioRepository
    participant DB as PostgreSQL

    A->>T: abre a lista de pendentes
    T->>AC: GET /api/admin/cadastros?status=PENDENTE
    AC->>C: ADMIN autorizado
    C->>S: listar(status)
    S->>R: buscarCadastros(status)
    R->>DB: SELECT em comprovantes e usuarios
    DB-->>R: linhas
    R-->>S: cadastros
    S-->>C: cadastros
    C-->>T: 200 [Cadastro]
    T-->>A: exibe pendentes
    A->>T: abre o comprovante
    T->>T: GET /uploads/... (arquivo do disco local, servido pelo Express)
    A->>T: decide aprovar ou rejeitar
    T->>AC: POST /api/admin/cadastros/:comprovanteId/decisao {aprovado}
    AC->>C: ADMIN autorizado
    C->>S: decidir(comprovanteId, aprovado, adminId)
    alt aprovado
        S->>R: comprovante APROVADO, analisadoPor, analisadoEm
        S->>R: usuário com papel = papelSolicitado, statusVerificacao APROVADO
        R->>DB: UPDATE em comprovantes e usuarios
        S->>N: notificar(CADASTRO_APROVADO, usuário dono)
        N->>DB: INSERT em notificacoes
    else rejeitado
        S->>R: comprovante REJEITADO, analisadoPor, analisadoEm
        S->>R: usuário continua AO, statusVerificacao REJEITADO
        R->>DB: UPDATE em comprovantes e usuarios
        S->>N: notificar(CADASTRO_REJEITADO, usuário dono)
        N->>DB: INSERT em notificacoes
    end
    S-->>C: Cadastro
    C-->>T: 200 Cadastro
    T-->>A: atualiza a lista
```

## c) Reenvio do comprovante (UC-15)

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário AO
    participant T as Tela /perfil
    participant AC as ControleAcesso
    participant C as UsuarioController
    participant S as UsuarioService
    participant M as ArmazenamentoMidia
    participant R as UsuarioRepository
    participant DB as PostgreSQL

    U->>T: escolhe papel (PS ou PROF) e anexa comprovante
    T->>AC: POST /api/usuarios/eu/comprovante multipart (papel, comprovante)
    alt JWT inválido
        AC-->>T: 401 {erro}
    else usuário não é AO
        AC-->>T: 403 {erro}
    else AO autorizado
        AC->>C: encaminha
        C->>S: reenviarComprovante(usuarioId, papel, arquivo)
        alt papel diferente de PS ou PROF, arquivo ausente, formato ou tamanho inválido
            S-->>C: inválido
            C-->>T: 400 {erro}
        else válido
            S->>M: salvar(arquivo)
            M-->>S: url em /uploads
            S->>R: criarComprovante(tipo, url, status PENDENTE)
            S->>R: usuário com papelSolicitado, statusVerificacao PENDENTE
            R->>DB: INSERT em comprovantes e UPDATE em usuarios
            DB-->>R: Usuario
            R-->>S: Usuario
            S-->>C: Usuario
            C-->>T: 200 Usuario
            T-->>U: mostra cadastro em análise
        end
    end
```

Notas: o usuário permanece AO (D3) até o ADMIN aprovar. Um reenvio cria um novo `Comprovante` e não altera o anterior (interpretação da equipe de Documentação; o contrato não detalha, nem diz o que acontece se já houver um comprovante PENDENTE).
