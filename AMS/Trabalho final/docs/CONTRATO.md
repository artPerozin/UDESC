# Contrato do protótipo — Dicionário de Libras

Fonte única de verdade para backend, frontend e documentação.
Quem precisar mudar algo aqui avisa o Project Lead; ninguém muda sozinho.

## 1. Stack e portas

| Parte | Tecnologia | Porta |
|---|---|---|
| Banco | PostgreSQL 16 em Docker (`docker-compose.yml` na raiz do projeto) | 5432 |
| Backend | Node 22, Express, `pg` (SQL puro, sem ORM), JWT, `multer` | 3001 |
| Frontend | React + Vite + react-router, CSS puro, `fetch` | 5173 |

- Banco: database `libras`, usuário `libras`, senha `libras`.
- O Vite faz proxy de `/api` e `/uploads` para `http://localhost:3001`.
- Arquivos de mídia ficam em `backend/uploads/` e são servidos em `/uploads/...`.
  O banco guarda só a URL (RNF-5).
- Testes do backend: `node:test` + `supertest`. Comando: `npm test`.

## 2. Donos das pastas

| Pasta | Dono |
|---|---|
| `backend/`, `docker-compose.yml` | Equipe Backend |
| `frontend/` | Equipe Frontend |
| `docs/` (menos este arquivo), `diagramas/atualizados/`, `README.md` | Equipe Documentação |
| `docs/CONTRATO.md` | Project Lead |

Ninguém edita pasta de outra equipe. Os diagramas originais em `diagramas/classe`,
`diagramas/atividades` e `diagramas/sequencia` não são alterados.

## 3. Decisões que corrigem o documento original

| # | Decisão | Motivo |
|---|---|---|
| D1 | `usuarios.papel` é um campo (AO, PS, PROF, ADMIN), não herança. | O usuário é promovido de AO para PS/PROF; objeto não troca de classe. |
| D2 | O ADMIN aprova o cadastro de PS e PROF manualmente (RF-15). Não há serviço externo. | Decisão do grupo. Substitui o RNF-15. |
| D3 | Enquanto o comprovante está pendente ou rejeitado, o usuário tem papel AO. | Mantém a regra do RNF-15. |
| D4 | A busca de quem não é ADMIN só retorna sinais `APROVADO`. | Sinal em validação não pode aparecer no dicionário. |
| D5 | Uma validação decide o sinal. Quem criou o sinal não pode validá-lo. | Cobre "validar sinal de outros administradores". |
| D6 | Aprovado = os três critérios verdadeiros (formato do vídeo, configuração de mão, clareza). | RF-8. |
| D7 | Sinal reprovado fica `REJEITADO`; ao ser editado pelo ADMIN volta para `EM_VALIDACAO`. | Fluxo "corrigir e reenviar" do diagrama de atividades. |
| D8 | Requisição tem status `ABERTA`, `CONCLUIDA`, `REJEITADA`. Ao aprovar um sinal, as requisições abertas com a mesma expressão viram `CONCLUIDA`. O ADMIN também pode concluir ou rejeitar à mão. | O documento não fechava a requisição. |
| D9 | Cada sentido de uma palavra é um sinal próprio, diferenciado pelo campo `sentido` (RNF-16). Variação regional é a entidade `variantes`. | Separa "sentido" de "variante". |
| D10 | Existe login com e-mail e senha (JWT). | Faltava no documento. |
| D11 | 2FA é simulado: o backend gera um código de 6 dígitos e o devolve na resposta (`codigoDemo`). | Protótipo sem serviço de e-mail/SMS. |
| D12 | Notificações são só in-app (tabela). Sem fila de mensagens nem e-mail. | Protótipo. |
| D13 | Atualização e exclusão de sinal notificam todos os usuários ativos não ADMIN (RF-9). | O documento não dizia quem recebe. |
| D14 | `midias.papel` inclui `LOCALIZACAO_CORPORAL`. | O RF-1 pede, o enum original não tinha. |
| D15 | Exclusão de sinal e de cadastro é lógica (RNF-2, RNF-3). | — |

### Esclarecimentos (após a revisão da equipe de Documentação)

| # | Esclarecimento |
|---|---|
| E1 | O papel do usuário é lido do banco a cada requisição, não do JWT. A promoção vale sem novo login. O frontend recarrega `GET /auth/eu` ao abrir o app. |
| E2 | Código 2FA errado ou vencido: 400. |
| E3 | Decidir requisição ou comprovante que já foi decidido: 409. |
| E4 | Na decisão manual de requisição, `sinalId` e `resposta` são opcionais. |
| E5 | Limitação conhecida do protótipo: editar um sinal `APROVADO` não exige nova validação. |

### Segunda rodada (tema escuro e vídeos reais)

| # | Mudança |
|---|---|
| D16 | O tema padrão da interface passa a ser escuro, no lugar do claro. O modo de alto contraste continua existindo, com botão no cabeçalho e preferência salva (RF-18). Decisão do grupo. |
| D17 | Os sinais de exemplo usam vídeos reais da base MINDS-Libras (UFMG, Zenodo, DOI 10.5281/zenodo.2667329, licença CC BY 4.0), Sinalizador 7. O seed passa a ter os 20 sinais dessa base. O crédito aparece no rodapé da interface, no README e em `backend/db/seed-media/minds/LICENCA.md`. |
| D18 | Revista na terceira rodada. As descrições dos 20 sinais no seed trazem o significado da palavra e uma descrição de como o sinal é feito, escrita a partir de 18 quadros de cada vídeo (mão, forma, lugar no corpo, movimento). `localizacaoCorporal` e `possuiMovimentacao` vêm da mesma observação. Nenhuma descrição foi revista por especialista em Libras; 18 têm confiança média, 1 alta (Vontade) e 1 baixa (Aproveitar). |
| D19 | Cada sinal do seed tem áudio de narração (`AUDIO`/`SINAL`) com a palavra, o significado e a descrição do sinal, em voz sintética (Piper, voz `pt_BR-faber-medium`, CC0). |
| D20 | Três sinais do seed (Amarelo, Banheiro, Sapo) têm uma variante com região (Sul, Nordeste, Sudeste) para demonstrar o filtro. O vídeo é outra gravação do mesmo sinal pela mesma pessoa. A base não informa região: a descrição da variante diz que é dado de demonstração. |
| D21 | "Banco" tem dois sentidos no seed (RNF-16): "instituição financeira", com o vídeo real, e "assento", com um cartão de vídeo que diz que o sinal ainda não foi gravado. O vídeo do sentido financeiro não é reaproveitado, porque são sinais diferentes. |
| E6 | `SinalResumo` ganha `videoUrl`: a URL da mídia `VIDEO` com papel `SINAL`, ou `null`. A busca usa esse vídeo como miniatura. |

## 4. Banco de dados

`backend/db/schema.sql` cria as tabelas abaixo. Nomes em `snake_case`.

```
usuarios(id, nome, email UNIQUE, senha_hash, data_nascimento,
         papel            -- AO | PS | PROF | ADMIN
         papel_solicitado -- PS | PROF | NULL
         status_verificacao -- NAO_APLICAVEL | PENDENTE | APROVADO | REJEITADO
         removido BOOL, criado_em)

comprovantes(id, usuario_id, tipo -- LAUDO_MEDICO | DIPLOMA_OU_CERTIFICADO
             url, data_envio,
             status -- PENDENTE | APROVADO | REJEITADO
             analisado_por, analisado_em)

sinais(id, palavra, sentido, traducao_ingles,
       tipo -- SUBSTANTIVO | VERBO | ADJETIVO | ADVERBIO | EXPRESSAO | OUTRO
       descricao, localizacao_corporal, possui_movimentacao BOOL,
       status -- EM_VALIDACAO | APROVADO | REJEITADO | REMOVIDO
       criado_por, criado_em, atualizado_em)

variantes(id, sinal_id, descricao, regiao_origem, localizacao_corporal,
          possui_movimentacao BOOL, removido BOOL)

exemplos(id, sinal_id, frase)

midias(id, tipo  -- VIDEO | AUDIO | IMAGEM
       papel -- SINAL | DESCRICAO | EXEMPLO | OBJETO | CONFIGURACAO_MAO
             -- | LOCALIZACAO_CORPORAL | ESCRITA_SINAIS
       url, tamanho_bytes, data_upload,
       sinal_id NULL, variante_id NULL, exemplo_id NULL)

validacoes(id, sinal_id, validador_id, formato_video_ok, config_mao_ok,
           clareza_ok, aprovado, comentario, data)

avaliacoes(id, sinal_id, usuario_id, voto -- APROVO | DESAPROVO,
           criado_em, atualizado_em, UNIQUE (sinal_id, usuario_id))

requisicoes(id, usuario_id, expressao VARCHAR(128), descricao VARCHAR(256),
            status -- ABERTA | CONCLUIDA | REJEITADA
            data_requisicao, data_conclusao, sinal_id NULL, resposta NULL)

notificacoes(id, usuario_id,
             tipo -- SINAL_CRIADO | SINAL_ATUALIZADO | SINAL_EXCLUIDO
                  -- | SINAL_REPROVADO | REQUISICAO_CONCLUIDA
                  -- | REQUISICAO_REJEITADA | CADASTRO_APROVADO | CADASTRO_REJEITADO
             mensagem, sinal_id NULL, requisicao_id NULL, lida BOOL, data)
```

### Dados de exemplo (`npm run seed`)

Senha de todos: `senha123`.

| E-mail | Papel |
|---|---|
| admin@libras.dev | ADMIN |
| admin2@libras.dev | ADMIN |
| prof@libras.dev | PROF |
| surda@libras.dev | PS |
| aluno@libras.dev | AO |
| pendente@libras.dev | AO, pediu PROF, comprovante PENDENTE |

Mais: pelo menos 6 sinais `APROVADO` (dois com a mesma palavra e sentidos diferentes,
um com variante regional), 2 `EM_VALIDACAO` (um criado por cada admin), 1 `REJEITADO`,
2 requisições `ABERTA`, algumas notificações. Mídias de exemplo são arquivos pequenos
gerados pelo seed.

## 5. API

Base: `/api`. JSON em `camelCase`. Autenticação: `Authorization: Bearer <jwt>`.
Erro: `{ "erro": "mensagem em português" }` com status 400, 401, 403, 404 ou 409.

### Permissões (RBAC, RNF-13)

| Ação | AO | PS | PROF | ADMIN |
|---|---|---|---|---|
| CONSULTAR sinais | sim | sim | sim | sim |
| REQUISITAR sinal | sim | sim | sim | não |
| VALIDAR sinal | não | sim | sim | sim |
| AVALIAR sinal (aprovar/desaprovar, RF-23) | sim | sim | sim | sim |
| CRIAR / ATUALIZAR / EXCLUIR sinal | não | não | não | sim |
| Aprovar cadastro, gerir requisições | não | não | não | sim |

### Objetos

```
Usuario   { id, nome, email, dataNascimento, papel, papelSolicitado, statusVerificacao }
Midia     { id, tipo, papel, url, tamanhoBytes }
SinalResumo { id, palavra, sentido, traducaoIngles, tipo, descricao, status,
              possuiMovimentacao, localizacaoCorporal, regioes: [string], imagemUrl, videoUrl,
              aprovacoes, desaprovacoes }
Sinal     = SinalResumo + { criadoPor: {id, nome}, criadoEm, atualizadoEm,
              midias: [Midia],
              variantes: [{ id, descricao, regiaoOrigem, localizacaoCorporal,
                            possuiMovimentacao, midias: [Midia] }],
              exemplos:  [{ id, frase, midias: [Midia] }],
              validacoes: [{ id, validador: {id, nome, papel}, formatoVideoOk,
                             configMaoOk, clarezaOk, aprovado, comentario, data }],
              avaliacao: { aprovacoes, desaprovacoes, meuVoto: 'APROVO' | 'DESAPROVO' | null } }
Requisicao { id, expressao, descricao, status, dataRequisicao, dataConclusao,
             sinalId, resposta, usuario: {id, nome} }
Notificacao { id, tipo, mensagem, sinalId, requisicaoId, lida, data }
Cadastro  { comprovanteId, tipo, url, dataEnvio, status, usuario: Usuario }
```

### Autenticação e conta

| Método e rota | Quem | Entrada | Saída |
|---|---|---|---|
| `POST /auth/cadastro` | público | multipart: `nome`, `email`, `senha` (mín. 6), `dataNascimento` (AAAA-MM-DD), `papel` (AO, PS, PROF), arquivo `comprovante` (obrigatório para PS e PROF) | 201 `{ token, usuario }` |
| `POST /auth/login` | público | `{ email, senha }` | `{ token, usuario }` |
| `GET /auth/eu` | logado | — | `Usuario` |
| `POST /usuarios/eu/2fa` | logado | — | `{ codigoDemo }` (vale 5 min) |
| `PUT /usuarios/eu` | logado | `{ nome?, email?, senha?, codigo2fa }` | `Usuario` |
| `DELETE /usuarios/eu` | logado | — | 204 (exclusão lógica) |
| `POST /usuarios/eu/comprovante` | AO | multipart: `papel` (PS, PROF), arquivo `comprovante` | `Usuario` |

- Cadastro como PS ou PROF cria o usuário com `papel = AO`, `papelSolicitado` preenchido
  e `statusVerificacao = PENDENTE`. Cadastro como AO usa `NAO_APLICAVEL`.
- Comprovante: PDF, PNG ou JPG, até 5 MB. PS envia `LAUDO_MEDICO`; PROF envia `DIPLOMA_OU_CERTIFICADO`.
- E-mail repetido: 409. Usuário removido não faz login.

### Administração de cadastros

| Método e rota | Quem | Entrada | Saída |
|---|---|---|---|
| `GET /admin/cadastros?status=PENDENTE` | ADMIN | — | `[Cadastro]` |
| `POST /admin/cadastros/:comprovanteId/decisao` | ADMIN | `{ aprovado: bool }` | `Cadastro` |

Aprovado: `papel = papelSolicitado`, `statusVerificacao = APROVADO`, notificação `CADASTRO_APROVADO`.
Rejeitado: continua AO, `statusVerificacao = REJEITADO`, notificação `CADASTRO_REJEITADO`.

### Mídia

| Método e rota | Quem | Entrada | Saída |
|---|---|---|---|
| `POST /midias` | ADMIN | multipart: arquivo `arquivo` | 201 `{ url, tipo, tamanhoBytes }` |

Limites (400 se passar): vídeo 10 MB (mp4, webm), áudio 5 MB (mp3, wav, ogg),
imagem 5 MB (png, jpg, webp, svg). `tipo` é deduzido do arquivo.

### Sinais

| Método e rota | Quem | Entrada | Saída |
|---|---|---|---|
| `GET /sinais?q=&tipo=&regiao=&status=` | logado | `q` busca em palavra e descrição; `status` só vale para ADMIN | `[SinalResumo]` |
| `GET /sinais/:id` | logado | — | `Sinal` |
| `POST /sinais` | ADMIN | ver abaixo | 201 `Sinal` |
| `PUT /sinais/:id` | ADMIN | mesmos campos, todos opcionais | `Sinal` |
| `DELETE /sinais/:id` | ADMIN | — | 204 |
| `POST /sinais/:id/variantes` | ADMIN | `{ descricao, regiaoOrigem, localizacaoCorporal?, possuiMovimentacao, midias: [..] }` | 201 `Sinal` |
| `POST /sinais/:id/exemplos` | ADMIN | `{ frase, midias: [..] }` | 201 `Sinal` |

Corpo de `POST /sinais`:

```json
{
  "palavra": "Casa", "sentido": "moradia", "traducaoIngles": "House",
  "tipo": "SUBSTANTIVO", "descricao": "…", "localizacaoCorporal": "…",
  "possuiMovimentacao": true,
  "midias":   [{ "tipo": "VIDEO", "papel": "SINAL", "url": "/uploads/…", "tamanhoBytes": 123 }],
  "exemplos": [{ "frase": "…", "midias": [] }]
}
```

- Obrigatórios: `palavra`, `traducaoIngles`, `tipo`, `descricao`, `possuiMovimentacao`
  e uma mídia `VIDEO` com papel `SINAL`.
- Sinal novo nasce `EM_VALIDACAO`.
- Quem não é ADMIN: lista só `APROVADO`; `GET /sinais/:id` de sinal não aprovado dá 404,
  exceto para PS e PROF quando o sinal está `EM_VALIDACAO` (precisam ver para validar).
- ADMIN sem `status` na busca recebe todos, menos `REMOVIDO`.
- `PUT` em sinal `REJEITADO` devolve o status para `EM_VALIDACAO`. `PUT` em sinal `APROVADO`
  gera notificação `SINAL_ATUALIZADO` (D13).
- `DELETE` marca `status = REMOVIDO` e gera `SINAL_EXCLUIDO` (D13) se o sinal estava `APROVADO`.
- `regiao` filtra por `variantes.regiao_origem`.

### Validação

| Método e rota | Quem | Entrada | Saída |
|---|---|---|---|
| `GET /validacoes/pendentes` | ADMIN, PS, PROF | — | `[SinalResumo]` em `EM_VALIDACAO`, menos os criados por quem pede |
| `POST /sinais/:id/validacoes` | ADMIN, PS, PROF | `{ formatoVideoOk, configMaoOk, clarezaOk, comentario? }` | 201 `Sinal` |

- 403 se o validador criou o sinal. 409 se o sinal não está `EM_VALIDACAO`.
- Reprovação exige `comentario`.
- Aprovado: sinal `APROVADO`; requisições `ABERTA` com `expressao` igual à `palavra`
  (sem diferenciar maiúsculas) viram `CONCLUIDA` com `sinalId`; cada solicitante recebe `SINAL_CRIADO`.
- Reprovado: sinal `REJEITADO`; todos os ADMIN recebem `SINAL_REPROVADO` com o comentário.

### Avaliação comunitária (RF-23)

| Método e rota | Quem | Entrada | Saída |
|---|---|---|---|
| `PUT /sinais/:id/avaliacao` | AO, PS, PROF, ADMIN | `{ voto: "APROVO" \| "DESAPROVO" }` | 200 `{ aprovacoes, desaprovacoes, meuVoto }` |
| `DELETE /sinais/:id/avaliacao` | AO, PS, PROF, ADMIN | — | 200 `{ aprovacoes, desaprovacoes, meuVoto: null }` |

- Um voto por usuário por sinal; `PUT` cria ou troca o voto, `DELETE` retira.
- 400 voto inválido. 404 se o sinal não é visível para quem pede (mesma regra de `GET /sinais/:id`).
  409 se o sinal não está `APROVADO`. Sem notificações. Não altera o status do sinal nem substitui a validação formal.

### Requisições

| Método e rota | Quem | Entrada | Saída |
|---|---|---|---|
| `POST /requisicoes` | AO, PS, PROF | `{ expressao (1–128), descricao (1–256) }` | 201 `Requisicao` |
| `GET /requisicoes/minhas` | AO, PS, PROF | — | `[Requisicao]` |
| `GET /requisicoes?status=` | ADMIN | — | `[Requisicao]` |
| `POST /requisicoes/:id/decisao` | ADMIN | `{ status: "CONCLUIDA" \| "REJEITADA", sinalId?, resposta? }` | `Requisicao` |

A decisão manual gera `REQUISICAO_CONCLUIDA` ou `REQUISICAO_REJEITADA` para o solicitante.

### Notificações

| Método e rota | Quem | Saída |
|---|---|---|
| `GET /notificacoes` | logado | `[Notificacao]`, mais recentes primeiro |
| `POST /notificacoes/:id/lida` | logado | `Notificacao` |
| `POST /notificacoes/lidas` | logado | 204 (marca todas) |

## 6. Telas do frontend

| Rota | Quem | Conteúdo |
|---|---|---|
| `/login` | público | login |
| `/cadastro` | público | cadastro com escolha de papel e envio de comprovante |
| `/` | logado | busca por palavra/descrição, tipo e região; lista de sinais |
| `/sinais/:id` | logado | detalhe: vídeo, áudio, imagens, variantes, exemplos |
| `/requisicoes` | AO, PS, PROF | nova requisição e lista das minhas |
| `/notificacoes` | logado | lista, marcar como lida |
| `/perfil` | logado | atualizar dados (com 2FA), excluir conta, situação do comprovante, reenviar comprovante |
| `/validacao` | ADMIN, PS, PROF | sinais pendentes e formulário de validação |
| `/admin/sinais` | ADMIN | lista com status, criar, editar, excluir, adicionar variante e exemplo |
| `/admin/requisicoes` | ADMIN | requisições, concluir ou rejeitar |
| `/admin/cadastros` | ADMIN | comprovantes pendentes, aprovar ou rejeitar |

Requisitos de interface: responsiva em celular e desktop (RNF-6, RNF-17), tema escuro por padrão (D16),
alto contraste com botão no cabeçalho e preferência salva (RF-18), rótulos visíveis em todos os campos,
navegação por teclado, textos em português.
