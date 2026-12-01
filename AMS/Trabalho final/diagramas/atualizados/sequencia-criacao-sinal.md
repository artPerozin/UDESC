# Sequência: criação de sinal (UC-01, UC-11, UC-12)

> **O que mudou em relação ao original:** substitui `diagramas/sequencia/sinal-criacao.png`. A permissão negada (403) e os limites de tamanho/formato (400, RNF-18) agora são tratados; o status inicial EM_VALIDACAO e o `criadoPor` ficam explícitos; e o upload passa pela própria API (`POST /api/midias`, multer, disco local), sem storage externo nem URL assinada (S2).
> O banco guarda só as URLs (RNF-5) e a localização corporal tem mídia própria (D14). Requisitos: RF-1 a RF-3.

Os participantes são lógicos (camadas do design), não nomes de arquivos do código.

```mermaid
sequenceDiagram
  autonumber
  actor A as Administrador (ADMIN)
  participant T as Tela /admin/sinais
  participant CA as ControleAcesso
  participant MC as MidiaController (multer)
  participant AM as ArmazenamentoMidia
  participant SC as SinalController
  participant SS as SinalService
  participant SR as SinalRepository
  participant DB as PostgreSQL

  Note over A,DB: Parte 1 - upload de cada arquivo
  loop para cada arquivo (vídeo, áudio, imagem)
    A->>T: escolhe o arquivo
    T->>CA: POST /api/midias (multipart, campo arquivo)
    alt usuário não é ADMIN
      CA-->>T: 403 {erro}
    else é ADMIN
      CA->>MC: encaminha a requisição
      alt tamanho ou formato fora dos limites (vídeo 10 MB, áudio 5 MB, imagem 5 MB)
        MC-->>T: 400 {erro}
        T-->>A: pede outro arquivo
      else dentro dos limites
        MC->>AM: gravar arquivo (backend/uploads/)
        AM-->>MC: url
        MC-->>T: 201 {url, tipo, tamanhoBytes}
      end
    end
  end

  Note over A,DB: Parte 2 - criação do sinal
  A->>T: preenche os dados e confirma
  T->>CA: POST /api/sinais (palavra, sentido, traducaoIngles, tipo, descricao, localizacaoCorporal, possuiMovimentacao, midias, exemplos)
  alt usuário não é ADMIN
    CA-->>T: 403 {erro}
  else é ADMIN
    CA->>SC: encaminha a requisição
    SC->>SS: criar(corpo, usuário)
    alt falta palavra, traducaoIngles, tipo, descricao, possuiMovimentacao ou mídia VIDEO com papel SINAL
      SS-->>SC: erro de validação
      SC-->>T: 400 {erro}
      T-->>A: mostra o erro
    else dados completos
      SS->>SR: salvar(sinal com status EM_VALIDACAO e criadoPor)
      SR->>DB: INSERT em sinais, midias (só URLs, RNF-5) e exemplos
      DB-->>SR: ids
      SR-->>SS: Sinal
      SS-->>SC: Sinal
      SC-->>T: 201 Sinal (status EM_VALIDACAO)
      T-->>A: confirma criação, sinal aguarda validação
    end
  end

  opt Parte 3 - variante ou exemplo em sinal existente (UC-11, UC-12)
    A->>T: adiciona variante ou exemplo
    T->>CA: POST /api/sinais/:id/variantes ou POST /api/sinais/:id/exemplos
    CA->>SC: encaminha (somente ADMIN, senão 403)
    SC->>SS: adicionar variante ou exemplo
    SS->>SR: salvar
    SR->>DB: INSERT em variantes ou exemplos e midias
    SC-->>T: 201 Sinal
  end
```

Notas:

- Os limites de RNF-18: vídeo 10 MB (mp4, webm), áudio 5 MB (mp3, wav, ogg), imagem 5 MB (png, jpg, webp, svg). O `tipo` da mídia é deduzido do arquivo.
- O corpo de `POST /api/sinais` leva `midias` com `{tipo, papel, url, tamanhoBytes}`, usando as URLs devolvidas na Parte 1.
- A validação do sinal (e a notificação ao ADMIN em caso de reprovação) está em `sequencia-validacao.md`.
