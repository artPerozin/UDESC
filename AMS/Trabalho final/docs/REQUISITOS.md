# Requisitos revisados — Dicionário de Libras

## 1. Introdução

Este documento revisa a "Engenharia de Requisitos" do documento original do trabalho (Modelagem do Dicionário da Língua Brasileira de Sinais). A numeração original de RF-1 a RF-18 e RNF-1 a RNF-16 foi mantida; o que é novo ou renumerado está marcado (RF-19 a RF-23, RNF-17, RNF-18). A fonte de verdade para nomes de campos, enums, rotas e telas é `docs/CONTRATO.md`; as decisões D1 a D21 e os esclarecimentos E1 a E6 vêm dele e S1 a S10 (simplificações do protótipo) estão em `docs/DECISOES.md`.

A coluna "Situação" da matriz (seção 11) foi atualizada em 01/12/2026 com base no que foi verificado (`RELATORIO.md`, seção 7). Nada é marcado como atendido sem evidência: cada linha cita o teste automatizado ou a verificação no navegador que a sustenta, e o que existe mas ninguém testou fica como "Implementado, não verificado". Todas as rotas da API são citadas com o prefixo `/api`. Os esclarecimentos E1 a E6 e as decisões D16 a D21 do contrato também valem aqui.

Papéis: AO (Aluno Ouvinte), PS (Pessoa Surda), PROF (Professor), ADMIN (Administrador).

## 2. Resumo das correções

| Problema no original | Correção | Referência |
|---|---|---|
| O último RNF está rotulado "RF-17", colidindo com o RF-17 real; o Design do Sistema também o cita como "RF-17" | Renumerado para RNF-17; citações corrigidas | RNF-17 |
| O Design do Sistema cita o RNF-5 como streaming (RNF-5 é "guardar só URLs") | Streaming é RNF-14; RNF-5 fica só para URLs | RNF-5, RNF-14 |
| Caso de uso de criação: o passo 11 não existe (a numeração pula de 10 para 12) | Numeração refeita, sem pulos | UC-01 |
| Mesmo rótulo de exceção (4a) para duas exceções diferentes (vídeo acima de 10 MB e áudio acima de 5 MB) | Cada exceção tem rótulo único (ex.: 5b para vídeo, 6a para áudio) | UC-01 |
| Não há passo para a imagem do elemento (OBJETO) que o RF-1 pede | Novo passo 7 | RF-1, UC-01 |
| A exceção "ALL - campo não preenchido" obriga campos que o RF-1 diz serem opcionais (ex.: imagem do elemento, "se aplicável") | Só os obrigatórios do contrato geram erro (palavra, traducaoIngles, tipo, descricao, possuiMovimentacao e o vídeo do sinal) | RF-1, UC-01 |
| Entidade Sinais sem configuração de mão, localização corporal e escrita de sinais | Mídias com `papel` CONFIGURACAO_MAO, LOCALIZACAO_CORPORAL, ESCRITA_SINAIS; `localizacaoCorporal` também como texto | D14, seção 4 |
| Usuários sem tipo de usuário (o RF-12 pede) | Campo `papel` (e `papelSolicitado`, `statusVerificacao`) | D1, D3 |
| Sem entidades Validação e Notificação | Criadas: `validacoes` e `notificacoes` | D5, D6, seção 4 |
| RF-15 (ADMIN confirma cadastro) contradiz RNF-15 (serviço externo aprova) | O ADMIN decide, sem serviço externo; RNF-15 substituído | D2, D3, S4, RF-15, RNF-15 |
| RF-17 deixa o usuário trocar o "tipo de usuário" sem comprovante | Troca de papel só pelo envio de comprovante e aprovação do ADMIN | RF-17, RF-15, UC-15 |
| Sem RF nem caso de uso de login | RF-19 e UC-03 | D10 |
| Não define quem recebe cada notificação | Tabela da seção 8 | D13, RF-9, RF-10, RF-21, RF-22 |
| Requisição tem data de conclusão, mas nenhum fluxo a conclui | Estados ABERTA, CONCLUIDA, REJEITADA; conclusão automática ou manual | D8, RF-20, UC-08 |
| Requisição usa "Título" na entidade e "palavra ou expressão" no RF-7 | Um só nome: `expressao` | RF-7, seção 4 |
| Dois casos de uso para 18 RFs | 16 casos de uso | seção 10 |
| Os três links de diagrama apontam para a mesma pasta do Drive | Diagramas atualizados em `diagramas/atualizados/` | — |
| Design cita serviço externo, fila de mensagens, balanceador, CDN, logs | Simplificações assumidas e listadas | S1 a S6, S9 |

Nota sobre o caso de uso de criação: as referências de exceção do original (4a/7a/10a para vídeo e 5a/8a/9a para imagem) apontam para os passos certos na numeração original. Os defeitos reais são os quatro listados acima: o passo 11 ausente, o rótulo repetido, a falta do passo da imagem do elemento e a exceção "ALL" que contradiz o RF-1.

## 3. Tipos de usuário

Permissões conforme a tabela RBAC do contrato (RNF-13).

| Ação | AO | PS | PROF | ADMIN |
|---|---|---|---|---|
| Consultar sinais | sim | sim | sim | sim |
| Requisitar sinal | sim | sim | sim | não |
| Validar sinal (nunca o próprio, D5) | não | sim | sim | sim |
| Criar, atualizar e excluir sinal (e variantes, exemplos, mídia) | não | não | não | sim |
| Aprovar ou rejeitar cadastro | não | não | não | sim |
| Gerir requisições (listar, concluir, rejeitar) | não | não | não | sim |
| Enviar comprovante depois do cadastro | sim | não | não | não |
| Receber notificações | sim | sim | sim | sim (só SINAL_REPROVADO) |

Regras:
- PS e PROF **começam como AO**. O cadastro cria `papel = AO`, `papelSolicitado` = PS ou PROF e `statusVerificacao = PENDENTE`. O papel só muda quando o ADMIN aprova o comprovante (D2, D3). Se rejeitar, a pessoa continua AO.
- Contas ADMIN **não se cadastram pela aplicação**. Elas vêm dos dados de exemplo (`npm run seed`); nenhum RF nem rota cria ADMIN (`POST /api/auth/cadastro` só aceita `papel` AO, PS ou PROF).
- O ADMIN não requisita sinais.

## 4. Entidades

Nome em linguagem clara e, entre crases, o nome técnico (tabela do schema, contrato seção 4).

**Usuários** (`usuarios`): `nome`, `email` (único), `senhaHash` (guarda só o hash da senha, RNF-1), data de nascimento (`dataNascimento`), tipo de usuário (`papel`: AO, PS, PROF, ADMIN; D1), papel que a pessoa pediu (`papelSolicitado`: PS, PROF ou vazio), situação da verificação (`statusVerificacao`: NAO_APLICAVEL, PENDENTE, APROVADO, REJEITADO), `removido` (exclusão lógica, RNF-3) e `criadoEm`.

**Comprovantes** (`comprovantes`): dono (`usuarioId`), `tipo` (LAUDO_MEDICO para PS; DIPLOMA_OU_CERTIFICADO para PROF), `url` do arquivo (PDF, PNG ou JPG, até 5 MB), `dataEnvio`, `status` (PENDENTE, APROVADO, REJEITADO), quem analisou (`analisadoPor`) e quando (`analisadoEm`).

**Sinais** (`sinais`): `palavra`; `sentido` (distingue sentidos diferentes da mesma palavra, D9 e RNF-16); `traducaoIngles`; `tipo` (SUBSTANTIVO, VERBO, ADJETIVO, ADVERBIO, EXPRESSAO, OUTRO); `descricao` em português; `localizacaoCorporal` (texto); `possuiMovimentacao` (sim ou não); `status` (EM_VALIDACAO, APROVADO, REJEITADO, REMOVIDO); quem criou (`criadoPor`, base da regra "quem criou não valida"); `criadoEm`; `atualizadoEm`. Configuração de mão, localização corporal em imagem e escrita de sinais são **mídias** do sinal (ver `midias`).

**Variantes** (`variantes`): variação regional de um sinal (D9). Campos: `sinalId`, `descricao`, região de origem (`regiaoOrigem`), `localizacaoCorporal`, `possuiMovimentacao`, `removido`. Vídeo, áudio e imagens da variante são mídias com `varianteId`.

**Exemplos** (`exemplos`): `sinalId` e a frase em português (`frase`). Vídeo e áudio do exemplo são mídias com `exemploId`.

**Mídias** (`midias`): substitui as antigas entidades Vídeos, Áudios e Imagens. Campos: `tipo` (VIDEO, AUDIO, IMAGEM), `papel` (SINAL, DESCRICAO, EXEMPLO, OBJETO, CONFIGURACAO_MAO, LOCALIZACAO_CORPORAL, ESCRITA_SINAIS), `url` (o banco guarda só a URL, RNF-5), `tamanhoBytes`, `dataUpload`, e a ligação com um `sinalId`, `varianteId` ou `exemploId`.

| `papel` | O que é |
|---|---|
| SINAL | vídeo do sinal (obrigatório) e seu áudio de narração |
| DESCRICAO | vídeo ou áudio da descrição do sinal |
| EXEMPLO | vídeo ou áudio de um exemplo |
| OBJETO | imagem do elemento, se aplicável |
| CONFIGURACAO_MAO | imagem da configuração de mão |
| LOCALIZACAO_CORPORAL | imagem da localização corporal (D14) |
| ESCRITA_SINAIS | imagem da escrita de sinais |

**Validações** (`validacoes`): nova entidade. `sinalId`, quem validou (`validadorId`), os três critérios (`formatoVideoOk`, `configMaoOk`, `clarezaOk`), resultado (`aprovado`), `comentario` (obrigatório na reprovação) e `data`.

**Requisições** (`requisicoes`): `usuarioId` (autor), `expressao` (até 128 caracteres; substitui o "Título"), `descricao` (até 256), `status` (ABERTA, CONCLUIDA, REJEITADA), `dataRequisicao`, `dataConclusao`, `sinalId` (sinal que atendeu o pedido, opcional) e `resposta` (opcional).

**Notificações** (`notificacoes`): nova entidade. `usuarioId` (destinatário), `tipo` (SINAL_CRIADO, SINAL_ATUALIZADO, SINAL_EXCLUIDO, SINAL_REPROVADO, REQUISICAO_CONCLUIDA, REQUISICAO_REJEITADA, CADASTRO_APROVADO, CADASTRO_REJEITADO), `mensagem`, `sinalId` e `requisicaoId` (opcionais), `lida`, `data`.

O que saiu: a **duração** de vídeo e áudio não é guardada (o contrato guarda `tipo`, `papel` e `tamanhoBytes`); a herança de usuário por classe (substituída pelo campo `papel`, D1); o campo "Título" da requisição; as colunas "Palavra, Tradução, Tipo" na variante (a variante herda do sinal).

## 5. Estados

### 5.1 Sinal (`sinais.status`)

| De | Evento | Para |
|---|---|---|
| (criação) | ADMIN envia `POST /api/sinais` | EM_VALIDACAO |
| EM_VALIDACAO | validação com os 3 critérios verdadeiros (D6) | APROVADO |
| EM_VALIDACAO | validação reprovada (comentário obrigatório) | REJEITADO |
| REJEITADO | ADMIN edita (`PUT /api/sinais/:id`) (D7) | EM_VALIDACAO |
| APROVADO | ADMIN edita (`PUT`) | APROVADO (notifica SINAL_ATUALIZADO) |
| qualquer | ADMIN exclui (`DELETE /api/sinais/:id`) (D15) | REMOVIDO |

Quem criou o sinal não pode validá-lo (403, D5). Validar sinal fora de EM_VALIDACAO dá 409.

### 5.2 Requisição (`requisicoes.status`)

| De | Evento | Para |
|---|---|---|
| (criação) | `POST /api/requisicoes` | ABERTA |
| ABERTA | sinal aprovado com `palavra` igual à `expressao` (sem diferenciar maiúsculas); preenche `sinalId` | CONCLUIDA |
| ABERTA | ADMIN conclui em `POST /api/requisicoes/:id/decisao` | CONCLUIDA |
| ABERTA | ADMIN rejeita na mesma rota | REJEITADA |

`dataConclusao` é preenchida ao sair de ABERTA.

### 5.3 Verificação do cadastro (`usuarios.statusVerificacao`, `comprovantes.status`)

| Situação | `papel` | `statusVerificacao` | Comprovante |
|---|---|---|---|
| Cadastro como AO | AO | NAO_APLICAVEL | — |
| Cadastro como PS ou PROF | AO | PENDENTE | PENDENTE |
| ADMIN aprova | `papelSolicitado` (PS ou PROF) | APROVADO | APROVADO |
| ADMIN rejeita | AO | REJEITADO | REJEITADO |
| AO envia (ou reenvia) comprovante em `POST /api/usuarios/eu/comprovante` | AO | PENDENTE | novo, PENDENTE |

## 6. Requisitos funcionais

Texto original mantido quando não há "(revisado)".

- **RF-1 (revisado)** ADMIN pode criar um novo sinal. Obrigatórios: palavra, tradução em inglês, tipo, descrição em português, movimentação das mãos (sim ou não) e o vídeo do sinal. Opcionais: sentido, áudio de narração, imagem do elemento (OBJETO), configuração de mão, localização corporal (texto e/ou imagem), escrita de sinais, descrição em vídeo/áudio e exemplos. *Mudou:* separa obrigatórios de opcionais conforme o contrato; o sinal nasce EM_VALIDACAO. Nos sinais de exemplo, o áudio de narração é voz sintética (D19).
- **RF-2** ADMIN pode adicionar variações aos sinais existentes (descrição, região de origem, localização corporal, movimentação e mídias).
- **RF-3** ADMIN pode adicionar exemplos aos sinais existentes (frase em português, vídeo e áudio de narração).
- **RF-4** ADMIN pode atualizar os sinais existentes, modificando os campos necessários.
- **RF-5** ADMIN pode excluir sinais existentes (exclusão lógica, RNF-2).
- **RF-6** ADMIN, AO, PS e PROF podem consultar sinais por palavra, descrição, tipo e região. Quem não é ADMIN vê só sinais APROVADO (D4).
- **RF-7** AO, PS e PROF podem requisitar um novo sinal aos administradores, enviando a expressão (até 128 caracteres) e a descrição (até 256).
- **RF-8** ADMIN, PS e PROF podem validar um sinal pelos três critérios (formato do vídeo, configuração de mão, clareza), exceto o sinal que criaram (D5, D6).
- **RF-9 (revisado)** Atualização e exclusão de sinal APROVADO notificam todos os usuários ativos que não são ADMIN (D13). *Mudou:* define quem recebe.
- **RF-10 (revisado)** O autor de cada requisição ABERTA com `expressao` igual à `palavra` é notificado (SINAL_CRIADO) quando o sinal é **APROVADO**, não quando é criado. *Mudou:* o gatilho é a aprovação.
- **RF-11** AO, PS e PROF podem cadastrar-se na aplicação conforme o seu tipo de usuário.
- **RF-12** O cadastro tem nome, e-mail, senha, data de nascimento e tipo de usuário (`papel`; PS e PROF começam como AO, D3).
- **RF-13** PS comprova perda auditiva enviando laudo médico (`LAUDO_MEDICO`).
- **RF-14** PROF comprova a licenciatura enviando diploma ou certificado de proficiência em Libras (`DIPLOMA_OU_CERTIFICADO`).
- **RF-15 (revisado)** ADMIN aprova ou rejeita o cadastro (comprovante) de PS e PROF (D2). *Mudou:* é decisão manual, não de serviço externo.
- **RF-16** AO, PS e PROF podem excluir seu cadastro (exclusão lógica, RNF-3). No contrato a rota aceita qualquer usuário logado, inclusive ADMIN (ver `RELATORIO.md`, seção 10).
- **RF-17 (revisado)** AO, PS e PROF podem atualizar nome, e-mail e senha, confirmando com 2FA (RNF-12). *Mudou:* sem troca livre de "tipo de usuário"; a mudança de papel passa pelo envio de comprovante (`POST /api/usuarios/eu/comprovante`) e pela aprovação do ADMIN (RF-15). No contrato, a atualização vale para qualquer usuário logado, inclusive ADMIN.
- **RF-18** A interface permite alto contraste para usuários com baixa visão. O tema padrão é escuro (D16); o alto contraste é ligado e desligado por um botão no cabeçalho e a preferência fica salva.
- **RF-19 (novo)** Login com e-mail e senha (JWT) (D10). Usuário removido não faz login.
- **RF-20 (novo)** ADMIN gerencia requisições: lista (filtro por status), conclui (opcionalmente ligando a um sinal e com resposta) ou rejeita (D8).
- **RF-21 (novo)** ADMIN é notificado (SINAL_REPROVADO) quando um sinal é reprovado, com o comentário do validador.
- **RF-22 (novo)** AO, PS e PROF são notificados da decisão sobre o próprio cadastro (CADASTRO_APROVADO, CADASTRO_REJEITADO) e sobre as próprias requisições decididas à mão (REQUISICAO_CONCLUIDA, REQUISICAO_REJEITADA).
- **RF-23 (novo)** Usuários logados (AO, PS, PROF, ADMIN) podem aprovar ou desaprovar um sinal aprovado, um voto por usuário, alterável e removível. Distinto da validação formal (RF-8).

## 7. Requisitos não funcionais

- **RNF-1** Senhas armazenadas como hash (segurança e LGPD).
- **RNF-2** Sinais excluídos só marcados como removidos (`status = REMOVIDO`).
- **RNF-3** Cadastros excluídos só marcados como removidos (`removido`).
- **RNF-4** Buscas por sinais com latência de até 500 ms.
- **RNF-5** O banco guarda somente as URLs dos arquivos de imagem, vídeo e áudio.
- **RNF-6** Suporte a dispositivos desktop e mobile.
- **RNF-7** Suporte aos principais sistemas operacionais (aplicação web).
- **RNF-8** Operar 24/7.
- **RNF-9** Disponibilidade de 99% do tempo de operação.
- **RNF-10** Rotina de logs para verificar serviços e disponibilidade.
- **RNF-11** Interface limpa e intuitiva (testes de usabilidade).
- **RNF-12** Atualizações de usuários confirmadas com 2FA (no protótipo, simulado: `codigoDemo`, D11).
- **RNF-13** Permissões definidas com RBAC.
- **RNF-14** Mídias (vídeo e áudio) transmitidas por stream.
- **RNF-15 (substituído)**
  - Texto original: "Os comprovantes de cadastro (laudo médico, diploma ou certificado) devem ser analisados por um serviço externo (e.g. Diploma Digital API, API da Pessoa com Deficiência), que aprova ou rejeita o cadastro. Enquanto o cadastro estiver pendente, o usuário é apenas um Aluno Ouvinte."
  - Texto novo: os comprovantes são analisados manualmente pelo ADMIN (RF-15), sem serviço externo (D2, S4). Enquanto o comprovante estiver pendente ou rejeitado, o usuário é AO (D3).
- **RNF-16** Cada sentido de uma palavra é um sinal próprio, diferenciado pelo campo `sentido` (D9); a busca exibe todos.
- **RNF-17 (renumerado)** Interface responsiva em todos os dispositivos. Era rotulado "RF-17" no original.
- **RNF-18 (novo)** Limites de mídia: vídeo 10 MB (mp4, webm), áudio 5 MB (mp3, wav, ogg), imagem 5 MB (png, jpg, webp, svg); comprovante PDF, PNG ou JPG até 5 MB. Acima do limite, a API responde 400.

## 8. Quem recebe cada notificação

| Tipo | Quando | Quem recebe |
|---|---|---|
| SINAL_CRIADO | um validador aprova o sinal | autor de cada requisição ABERTA cuja `expressao` = `palavra` do sinal (sem diferenciar maiúsculas); essas requisições viram CONCLUIDA com `sinalId` |
| SINAL_ATUALIZADO | ADMIN faz PUT em sinal APROVADO | todos os usuários ativos (não removidos) que não são ADMIN (D13) |
| SINAL_EXCLUIDO | ADMIN faz DELETE em sinal APROVADO | todos os usuários ativos que não são ADMIN (D13) |
| SINAL_REPROVADO | um validador reprova o sinal | todos os ADMIN, com o comentário |
| REQUISICAO_CONCLUIDA / REQUISICAO_REJEITADA | ADMIN decide a requisição à mão (`POST /api/requisicoes/:id/decisao`) | o autor da requisição |
| CADASTRO_APROVADO / CADASTRO_REJEITADO | ADMIN decide o comprovante (`POST /api/admin/cadastros/:comprovanteId/decisao`) | o usuário dono do comprovante |

## 9. Histórias de usuário

| História (original, repetidas por papel agrupadas) | RF |
|---|---|
| Como administrador, adicionar novos sinais | RF-1 |
| Como administrador, adicionar variações a sinais existentes | RF-2 |
| Como administrador, adicionar exemplos a sinais existentes | RF-3 |
| Como administrador, atualizar um sinal existente | RF-4 |
| Como administrador, excluir um sinal existente | RF-5 |
| Como administrador, AO, PS ou PROF, buscar sinal por palavra, descrição, tipo ou região | RF-6 |
| Como AO, PS ou PROF, requisitar um sinal que não existe | RF-7 |
| Como administrador, validar a adição de um sinal por outros administradores; como PS ou PROF, validar novos sinais | RF-8 |
| Como AO, PS ou PROF, receber notificações sobre sinais atualizados e/ou excluídos | RF-9 |
| Como AO, PS ou PROF, receber notificações sobre sinais que requisitei e foram criados | RF-10 |
| Como AO, PS ou PROF, realizar meu próprio cadastro (PS e PROF enviando comprovante) | RF-11 a RF-14 |
| Como AO, PS ou PROF, excluir meu cadastro | RF-16 |
| Como AO, PS ou PROF, atualizar meu próprio cadastro | RF-17 |
| **Nova:** Como usuário com baixa visão, usar alto contraste (o original tinha o RF-18 sem história) | RF-18 |
| **Nova:** Como usuário (todos os papéis), entrar com e-mail e senha | RF-19 |
| **Nova:** Como administrador, aprovar ou rejeitar o cadastro de PS e PROF | RF-15 |
| **Nova:** Como administrador, concluir ou rejeitar requisições | RF-20 |
| **Nova:** Como administrador, ser avisado quando um sinal é reprovado, com o comentário | RF-21 |
| **Nova:** Como AO, PS ou PROF, acompanhar minhas requisições e saber a decisão sobre meu cadastro | RF-7, RF-22 |

## 10. Casos de uso

Rotas da API com prefixo `/api`; telas são as rotas do frontend. Em todos os casos, sem token válido a API responde 401 e a tela leva a `/login` (exceto `/login` e `/cadastro`).

### UC-01 Criação de um novo sinal (revisado do original)

Caso de Uso: Criação de um Novo Sinal

Ator: Administrador

Pré-condição: ADMIN logado.

Fluxo:

1. Informar a palavra
2. Informar o sentido (opcional; usado quando a mesma palavra tem sentidos diferentes, D9)
3. Informar a tradução da palavra em inglês
4. Informar o tipo (SUBSTANTIVO, VERBO, ADJETIVO, ADVERBIO, EXPRESSAO ou OUTRO)
5. Adicionar o vídeo do sinal (envio por `POST /api/midias`; papel SINAL)
6. Adicionar o áudio de narração do vídeo (opcional; AUDIO, papel SINAL)
7. Adicionar a imagem do elemento, se aplicável (IMAGEM, papel OBJETO)
8. Adicionar a configuração de mão (IMAGEM, papel CONFIGURACAO_MAO)
9. Informar a localização corporal das mãos (texto `localizacaoCorporal` e, opcionalmente, imagem com papel LOCALIZACAO_CORPORAL)
10. Adicionar a escrita de sinais (IMAGEM, papel ESCRITA_SINAIS)
11. Informar a descrição do sinal em língua portuguesa
12. Adicionar a descrição do sinal em vídeo e/ou áudio (papel DESCRICAO)
13. Informar se existe movimentação das mãos
14. Informar um exemplo do sinal em língua portuguesa (frase)
15. Adicionar o exemplo em vídeo e/ou áudio com narração (papel EXEMPLO)
16. Confirmar a criação do sinal (`POST /api/sinais`)

Exceções:

- 1a, 3a, 4a, 11a, 13a - Se um campo obrigatório (palavra, tradução em inglês, tipo, descrição, movimentação) não for preenchido, a API responde 400 e a tela pede o preenchimento. Campos opcionais não geram erro
- 5a - Se não houver vídeo do sinal, a API responde 400 e a tela pede o vídeo
- 5b, 12a, 15a - Se o vídeo passar de 10 MB ou não for mp4/webm, a API responde 400 e a tela pede novo vídeo
- 6a, 12b, 15b - Se o áudio passar de 5 MB ou não for mp3/wav/ogg, a API responde 400 e a tela pede novo áudio
- 7a, 8a, 9a, 10a - Se a imagem passar de 5 MB ou não for png/jpg/webp/svg, a API responde 400 e a tela pede nova imagem
- 16a - Sem token válido, 401
- 16b - Usuário que não é ADMIN, 403

Pós-condição: o sinal é criado com `status = EM_VALIDACAO` (não aparece na busca de quem não é ADMIN) e passa a constar em `GET /api/validacoes/pendentes` para os outros validadores.

Rota/Tela: `POST /api/midias` (cada arquivo), `POST /api/sinais`; tela `/admin/sinais`.

### UC-02 Envio de requisição para um novo sinal (revisado do original)

Caso de Uso: Envio de Requisição para um Novo Sinal

Ator: Professores, Alunos Ouvintes e Pessoas Surdas (ADMIN não requisita)

Pré-condição: usuário AO, PS ou PROF logado.

Fluxo:

1. Usuário abre a tela de requisições
2. Usuário insere a palavra ou expressão desejada
3. Usuário insere a descrição para a palavra ou expressão
4. Confirma o envio da requisição (`POST /api/requisicoes`)
5. A requisição aparece como ABERTA para o usuário (`GET /api/requisicoes/minhas`)

Exceções:

- 2a - Se a expressão estiver vazia ou tiver mais de 128 caracteres, não permitir o envio (400)
- 3a - Se a descrição estiver vazia ou tiver mais de 256 caracteres, não permitir o envio (400)
- 4a - Usuário ADMIN, 403
- 4b - Sem token válido, 401

Pós-condição: requisição `ABERTA`, com `dataRequisicao` preenchida.

Rota/Tela: `POST /api/requisicoes`, `GET /api/requisicoes/minhas`; tela `/requisicoes`.

### UC-03 Login

Caso de Uso: Login

Ator: AO, PS, PROF, ADMIN

Pré-condição: conta existente e não removida.

Fluxo:

1. Usuário abre a tela de login
2. Informa e-mail e senha
3. Confirma (`POST /api/auth/login`)
4. O sistema devolve `{ token, usuario }` e leva o usuário à tela `/`

Exceções:

- 2a - E-mail ou senha vazios, 400
- 3a - E-mail ou senha incorretos, 401
- 3b - Conta removida: não faz login (401)

Pós-condição: usuário autenticado; o token JWT vai no cabeçalho `Authorization: Bearer`.

Rota/Tela: `POST /api/auth/login`, `GET /api/auth/eu`; tela `/login`.

### UC-04 Cadastro de usuário (com comprovante para PS/PROF)

Caso de Uso: Cadastro de Usuário

Ator: visitante (futuro AO, PS ou PROF)

Pré-condição: nenhuma.

Fluxo:

1. Visitante abre a tela de cadastro
2. Informa nome, e-mail, senha (mínimo 6) e data de nascimento (AAAA-MM-DD)
3. Escolhe o papel (AO, PS ou PROF)
4. Se PS (laudo médico) ou PROF (diploma ou certificado), anexa o comprovante (PDF, PNG ou JPG, até 5 MB)
5. Confirma o cadastro (`POST /api/auth/cadastro`)
6. O sistema cria a conta e devolve `{ token, usuario }`

Exceções:

- 2a - Campo obrigatório vazio ou senha com menos de 6 caracteres, 400
- 4a - PS ou PROF sem comprovante, 400
- 4b - Comprovante acima de 5 MB ou fora de PDF/PNG/JPG, 400
- 5a - E-mail já cadastrado, 409
- 5b - Tentativa de cadastrar como ADMIN: não existe (papel inválido, 400)

Pós-condição: AO nasce com `papel = AO` e `statusVerificacao = NAO_APLICAVEL`. PS ou PROF nasce com `papel = AO`, `papelSolicitado` preenchido, `statusVerificacao = PENDENTE` e comprovante PENDENTE.

Rota/Tela: `POST /api/auth/cadastro`; tela `/cadastro`.

### UC-05 Aprovação de cadastro pelo ADMIN

Caso de Uso: Aprovação de Cadastro

Ator: Administrador

Pré-condição: ADMIN logado; existe comprovante PENDENTE.

Fluxo:

1. ADMIN abre a tela de cadastros pendentes (`GET /api/admin/cadastros?status=PENDENTE`)
2. Abre o comprovante e confere
3. Escolhe aprovar ou rejeitar
4. Confirma (`POST /api/admin/cadastros/:comprovanteId/decisao` com `{ aprovado }`)
5. O usuário dono do comprovante recebe a notificação CADASTRO_APROVADO ou CADASTRO_REJEITADO

Exceções:

- 1a - Usuário que não é ADMIN, 403
- 4a - Comprovante inexistente, 404
- 4b - Sem token válido, 401
- 4c - Comprovante já decidido, 409 (E3)

Pós-condição: aprovado, `papel = papelSolicitado`, `statusVerificacao = APROVADO`, comprovante APROVADO. Rejeitado, continua AO, `statusVerificacao = REJEITADO`, comprovante REJEITADO. `analisadoPor` e `analisadoEm` ficam preenchidos.

Rota/Tela: `GET /api/admin/cadastros`, `POST /api/admin/cadastros/:comprovanteId/decisao`; tela `/admin/cadastros`.

### UC-06 Consulta de sinais

Caso de Uso: Consulta de Sinais

Ator: AO, PS, PROF, ADMIN

Pré-condição: usuário logado.

Fluxo:

1. Usuário abre a tela inicial
2. Informa palavra ou descrição, e/ou escolhe tipo e região
3. Confirma a busca (`GET /api/sinais?q=&tipo=&regiao=`)
4. O sistema lista os sinais (todos os sentidos da palavra)
5. Usuário abre um sinal (`GET /api/sinais/:id`) e vê vídeo, áudio, imagens, variantes e exemplos

Exceções:

- 3a - Sem resultados: a tela informa que nada foi encontrado
- 5a - Sinal inexistente ou, para quem não é ADMIN, não aprovado, 404 (PS e PROF veem sinal EM_VALIDACAO, para poder validar)
- 5b - Sem token válido, 401

Pós-condição: nenhuma alteração. Quem não é ADMIN só recebe sinais APROVADO (D4); ADMIN sem filtro de `status` recebe todos, menos REMOVIDO.

Rota/Tela: `GET /api/sinais`, `GET /api/sinais/:id`; telas `/` e `/sinais/:id`.

### UC-07 Validação de sinal (aprovar ou reprovar)

Caso de Uso: Validação de Sinal

Ator: ADMIN, PS, PROF

Pré-condição: usuário logado; sinal EM_VALIDACAO criado por outra pessoa.

Fluxo:

1. Validador abre a tela de validação (`GET /api/validacoes/pendentes`, sem os sinais criados por ele)
2. Abre o sinal e confere
3. Marca os três critérios: formato do vídeo, configuração de mão e clareza
4. Se reprovar, escreve o comentário
5. Confirma (`POST /api/sinais/:id/validacoes`)
6. Com os três critérios verdadeiros, o sinal fica APROVADO; as requisições ABERTA de mesma `expressao` viram CONCLUIDA e cada solicitante recebe SINAL_CRIADO
7. Caso contrário, o sinal fica REJEITADO e todos os ADMIN recebem SINAL_REPROVADO com o comentário

Exceções:

- 2a - Sinal inexistente, 404
- 5a - Validador criou o sinal, 403
- 5b - Sinal fora de EM_VALIDACAO, 409
- 5c - Reprovação sem comentário, 400
- 5d - AO tenta validar, 403
- 5e - Sem token válido, 401

Pós-condição: registro em `validacoes` com o validador e os critérios; o sinal sai de EM_VALIDACAO. Uma validação decide o sinal (D5).

Rota/Tela: `GET /api/validacoes/pendentes`, `POST /api/sinais/:id/validacoes`; tela `/validacao`.

### UC-08 Decisão manual sobre requisição

Caso de Uso: Decisão sobre Requisição

Ator: Administrador

Pré-condição: ADMIN logado; existe requisição ABERTA.

Fluxo:

1. ADMIN abre a tela de requisições (`GET /api/requisicoes?status=ABERTA`)
2. Escolhe uma requisição
3. Escolhe concluir (opcionalmente informando o sinal e uma resposta) ou rejeitar
4. Confirma (`POST /api/requisicoes/:id/decisao` com `{ status, sinalId?, resposta? }`; `sinalId` e `resposta` são opcionais, E4)
5. O autor recebe REQUISICAO_CONCLUIDA ou REQUISICAO_REJEITADA

Exceções:

- 1a - Usuário que não é ADMIN, 403
- 4a - Requisição inexistente, 404
- 4b - `status` diferente de CONCLUIDA ou REJEITADA, 400
- 4c - Sem token válido, 401
- 4d - Requisição já decidida, 409 (E3)

Pós-condição: status CONCLUIDA ou REJEITADA e `dataConclusao` preenchida.

Rota/Tela: `GET /api/requisicoes`, `POST /api/requisicoes/:id/decisao`; tela `/admin/requisicoes`.

### UC-09 Atualização de sinal

Caso de Uso: Atualização de Sinal

Ator: Administrador

Pré-condição: ADMIN logado; sinal existe e não está REMOVIDO.

Fluxo:

1. ADMIN abre a lista de sinais
2. Escolhe o sinal e a opção de editar
3. Altera os campos necessários
4. Confirma (`PUT /api/sinais/:id`)
5. Se o sinal estava APROVADO, os usuários ativos não ADMIN recebem SINAL_ATUALIZADO (D13)

Exceções:

- 2a - Sinal inexistente, 404
- 3a - Valor inválido (ex.: `tipo` fora do enum), 400
- 4a - Usuário que não é ADMIN, 403
- 4b - Sem token válido, 401

Pós-condição: sinal APROVADO continua APROVADO; REJEITADO volta para EM_VALIDACAO (D7); `atualizadoEm` é atualizado.

Rota/Tela: `PUT /api/sinais/:id`; tela `/admin/sinais`.

### UC-10 Exclusão de sinal

Caso de Uso: Exclusão de Sinal

Ator: Administrador

Pré-condição: ADMIN logado; sinal existe.

Fluxo:

1. ADMIN abre a lista de sinais
2. Escolhe o sinal e a opção de excluir
3. Confirma (`DELETE /api/sinais/:id`)
4. Se o sinal estava APROVADO, os usuários ativos não ADMIN recebem SINAL_EXCLUIDO (D13)

Exceções:

- 2a - Sinal inexistente, 404
- 3a - Usuário que não é ADMIN, 403
- 3b - Sem token válido, 401

Pós-condição: `status = REMOVIDO` (exclusão lógica, D15); resposta 204.

Rota/Tela: `DELETE /api/sinais/:id`; tela `/admin/sinais`.

### UC-11 Adição de variante

Caso de Uso: Adição de Variante

Ator: Administrador

Pré-condição: ADMIN logado; sinal existe.

Fluxo:

1. ADMIN escolhe o sinal na lista
2. Informa a descrição da variante
3. Informa a região de origem
4. Informa a localização corporal (opcional) e se há movimentação
5. Adiciona vídeo, áudio e imagens da variante (`POST /api/midias`)
6. Confirma (`POST /api/sinais/:id/variantes`)

Exceções:

- 2a, 3a - Descrição ou região vazias, 400
- 5a - Arquivo acima do limite (RNF-18), 400
- 6a - Sinal inexistente, 404
- 6b - Usuário que não é ADMIN, 403

Pós-condição: variante ligada ao sinal; a região passa a valer no filtro `regiao` da busca. Resposta 201 com o `Sinal`.

Rota/Tela: `POST /api/sinais/:id/variantes`; tela `/admin/sinais`.

### UC-12 Adição de exemplo

Caso de Uso: Adição de Exemplo

Ator: Administrador

Pré-condição: ADMIN logado; sinal existe.

Fluxo:

1. ADMIN escolhe o sinal na lista
2. Informa a frase em português
3. Adiciona vídeo e áudio de narração do exemplo (`POST /api/midias`)
4. Confirma (`POST /api/sinais/:id/exemplos`)

Exceções:

- 2a - Frase vazia, 400
- 3a - Arquivo acima do limite (RNF-18), 400
- 4a - Sinal inexistente, 404
- 4b - Usuário que não é ADMIN, 403

Pós-condição: exemplo ligado ao sinal. Resposta 201 com o `Sinal`.

Rota/Tela: `POST /api/sinais/:id/exemplos`; tela `/admin/sinais`.

### UC-13 Atualização de cadastro com 2FA

Caso de Uso: Atualização de Cadastro

Ator: AO, PS, PROF (a rota aceita qualquer usuário logado, inclusive ADMIN)

Pré-condição: usuário logado.

Fluxo:

1. Usuário abre o perfil
2. Pede o código de confirmação (`POST /api/usuarios/eu/2fa`); no protótipo o código vem na resposta (`codigoDemo`, vale 5 minutos, D11)
3. Altera nome, e-mail e/ou senha
4. Informa o código
5. Confirma (`PUT /api/usuarios/eu` com `codigo2fa`)

Exceções:

- 4a - Código errado ou vencido, 400 (E2)
- 5a - E-mail já usado por outra conta, 409
- 5b - Sem token válido, 401

Pós-condição: dados atualizados; o papel não muda por aqui.

Rota/Tela: `POST /api/usuarios/eu/2fa`, `PUT /api/usuarios/eu`; tela `/perfil`.

### UC-14 Exclusão de cadastro

Caso de Uso: Exclusão de Cadastro

Ator: AO, PS, PROF (a rota aceita qualquer usuário logado, inclusive ADMIN)

Pré-condição: usuário logado.

Fluxo:

1. Usuário abre o perfil
2. Escolhe excluir a conta
3. Confirma (`DELETE /api/usuarios/eu`)
4. O sistema encerra a sessão

Exceções:

- 3a - Sem token válido, 401

Pós-condição: `removido = true` (exclusão lógica, D15); resposta 204; a pessoa não faz mais login.

Rota/Tela: `DELETE /api/usuarios/eu`; tela `/perfil`.

### UC-15 Envio de comprovante após o cadastro

Caso de Uso: Envio de Comprovante

Ator: AO

Pré-condição: usuário AO logado (inclui quem teve o comprovante rejeitado).

Fluxo:

1. Usuário abre o perfil e vê a situação do comprovante
2. Escolhe o papel desejado (PS ou PROF)
3. Anexa o comprovante (PDF, PNG ou JPG, até 5 MB)
4. Confirma (`POST /api/usuarios/eu/comprovante`)

Exceções:

- 2a - Papel diferente de PS ou PROF, 400
- 3a - Arquivo ausente, acima de 5 MB ou de formato inválido, 400
- 4a - Usuário que não é AO, 403
- 4b - Sem token válido, 401

Pós-condição: `papelSolicitado` preenchido, `statusVerificacao = PENDENTE`, novo comprovante PENDENTE; o ADMIN decide como no UC-05.

Rota/Tela: `POST /api/usuarios/eu/comprovante`; tela `/perfil`.

### UC-16 Consulta de notificações

Caso de Uso: Consulta de Notificações

Ator: AO, PS, PROF, ADMIN

Pré-condição: usuário logado.

Fluxo:

1. Usuário abre a tela de notificações (`GET /api/notificacoes`)
2. O sistema lista, da mais recente para a mais antiga
3. Usuário marca uma como lida (`POST /api/notificacoes/:id/lida`) ou todas (`POST /api/notificacoes/lidas`)

Exceções:

- 3a - Notificação inexistente ou de outro usuário, 404
- 3b - Sem token válido, 401

Pós-condição: `lida = true` nas notificações marcadas.

Rota/Tela: `GET /api/notificacoes`, `POST /api/notificacoes/:id/lida`, `POST /api/notificacoes/lidas`; tela `/notificacoes`.

### UC-17 Avaliação comunitária de sinal

Caso de Uso: Avaliação Comunitária de Sinal

Ator: AO, PS, PROF, ADMIN

Pré-condição: usuário logado; sinal `APROVADO` e visível para ele.

Fluxo:

1. Usuário abre a página do sinal (`GET /api/sinais/:id`) e vê `avaliacao` (contagens e `meuVoto`)
2. Escolhe Aprovo ou Desaprovo (`PUT /api/sinais/:id/avaliacao`)
3. O sistema grava ou troca o voto e devolve as contagens
4. Opcionalmente retira o voto (`DELETE /api/sinais/:id/avaliacao`)

Exceções:

- 2a - Voto diferente de APROVO/DESAPROVO, 400
- 2b - Sinal inexistente ou não visível, 404; sinal não `APROVADO`, 409
- 2c - Sem token válido, 401

Pós-condição: no máximo um registro em `avaliacoes` por usuário e sinal; o status do sinal não muda.

Rota/Tela: `PUT` e `DELETE /api/sinais/:id/avaliacao`; página do sinal.

## 11. Matriz de rastreabilidade

Legenda de Situação (atualizada em 01/12/2026):
- **Atendido (verificado em ...)**: a evidência vem entre parênteses (teste do backend, navegador na 3ª rodada, roteiro e2e do frontend com dados antigos). "Teste do backend" é o `npm test` (54 de 54 na 3ª rodada).
- **Implementado, não verificado**: a rota ou tela existe, mas ninguém testou aquele ponto; a observação diz qual.
- **Parcial**: atende uma parte; a observação diz o que falta.
- **Fora do escopo do protótipo**: não será feito; a observação diz o motivo.
- **Não demonstrável no protótipo**: requisito de infraestrutura ou operação.

Siglas de evidência: "e2e (dados antigos)" é o roteiro e2e do frontend (24 passos, `frontend/e2e/fluxos.mjs`), que rodou com os dados de exemplo antigos e não foi repetido com os novos. "3ª rodada" é a verificação no Chromium contra o banco `libras` com os 21 sinais atuais (18 APROVADO, 2 EM_VALIDACAO, 1 REJEITADO).

| ID | Resumo | Situação | Onde | UC / Decisão | Observação |
|---|---|---|---|---|---|
| RF-1 | ADMIN cria sinal | Atendido (teste do backend: `sinais` criação; `midias` mp4 e png; e2e (dados antigos): admin cria dois sentidos) | `POST /api/sinais`, `POST /api/midias`; `/admin/sinais` | UC-01, D9, D14 | Obrigatórios e opcionais conforme o contrato. Áudio de narração dos sinais de exemplo é voz sintética (D19; qualidade da voz não verificada) |
| RF-2 | ADMIN adiciona variante | Atendido (teste do backend: `sinais` variante e exemplo; e2e (dados antigos): admin adiciona variante) | `POST /api/sinais/:id/variantes`; `/admin/sinais` | UC-11, D9 | Não há rota para editar ou excluir variante. Variantes do seed (Amarelo Sul) verificadas na 3ª rodada |
| RF-3 | ADMIN adiciona exemplo | Atendido (teste do backend: `sinais` variante e exemplo; e2e (dados antigos): admin adiciona exemplo) | `POST /api/sinais/:id/exemplos`; `/admin/sinais` | UC-12 | Não há rota para editar ou excluir exemplo. Vídeo e áudio do exemplo são opcionais na tela (o RF-3 original os exige); os 4 exemplos do seed (Aluno, Banheiro, Medo, Cinco) são só frase, sem mídia |
| RF-4 | ADMIN atualiza sinal | Atendido (teste do backend: D7 PUT em REJEITADO volta para EM_VALIDACAO; e2e (dados antigos): admin edita sinal reprovado) | `PUT /api/sinais/:id`; `/admin/sinais` | UC-09, D7 | REJEITADO volta a EM_VALIDACAO; editar APROVADO não exige nova validação (E5) |
| RF-5 | ADMIN exclui sinal | Atendido (teste do backend: D13 PUT e DELETE de APROVADO; e2e (dados antigos): admin exclui sinal) | `DELETE /api/sinais/:id`; `/admin/sinais` | UC-10, D15 | Exclusão lógica |
| RF-6 | Consulta por palavra, descrição, tipo, região | Atendido (teste do backend: `sinais` busca e filtros, D4; navegador, 3ª rodada) | `GET /api/sinais`, `GET /api/sinais/:id`; `/`, `/sinais/:id` | UC-06, D4 | 3ª rodada: "banco" devolve os dois sentidos numerados (Banco¹ assento, Banco² instituição financeira); filtro "Sul" devolve Amarelo. `q` busca em palavra e descrição, inclusive nas palavras da articulação (ex.: "mão") |
| RF-7 | Requisitar sinal | Atendido (teste do backend: `requisicoes` cria e valida entrada; e2e (dados antigos): requisição válida e envia) | `POST /api/requisicoes`, `GET /api/requisicoes/minhas`; `/requisicoes` | UC-02 | Limites 128 e 256; ADMIN não requisita |
| RF-8 | Validar sinal | Atendido (teste do backend: `validacoes` aprovar, reprovar, PS e PROF podem validar; e2e (dados antigos): aprova e reprova) | `GET /api/validacoes/pendentes`, `POST /api/sinais/:id/validacoes`; `/validacao` | UC-07, D5, D6 | Quem criou não valida (403); fora de EM_VALIDACAO, 409 |
| RF-9 | Notificar atualização/exclusão | Atendido (teste do backend: D13 PUT e DELETE de APROVADO notificam não-admins) | `GET /api/notificacoes`; `/notificacoes` | UC-09, UC-10, UC-16, D13 | Só sinal APROVADO; não ADMIN |
| RF-10 | Notificar sinal requisitado criado | Atendido (teste do backend: `validacoes` aprovar notifica o solicitante; e2e (dados antigos): aluno vê requisição concluída) | `GET /api/notificacoes`; `/notificacoes` | UC-07, D8 | Sai na aprovação, não na criação |
| RF-11 | Cadastro conforme o tipo | Atendido (teste do backend: `auth` cadastro AO, PROF, PS; e2e (dados antigos): cadastros) | `POST /api/auth/cadastro`; `/cadastro` | UC-04, D3 | PS e PROF começam como AO |
| RF-12 | Dados do cadastro | Atendido (teste do backend: `auth` cadastro e validações de cadastro: 400) | `POST /api/auth/cadastro`; `/cadastro` | UC-04, D1 | `papel` é campo, não herança |
| RF-13 | PS envia laudo | Atendido (teste do backend: `auth` PS vira LAUDO_MEDICO; `usuarios` comprovante; e2e (dados antigos): cadastro como PS com PDF) | `POST /api/auth/cadastro`, `POST /api/usuarios/eu/comprovante`; `/cadastro`, `/perfil` | UC-04, UC-15 | `LAUDO_MEDICO` |
| RF-14 | PROF envia diploma/certificado | Atendido (teste do backend: `auth` cadastro PROF com PDF; e2e (dados antigos): candidata se cadastra como professor) | `POST /api/auth/cadastro`, `POST /api/usuarios/eu/comprovante`; `/cadastro`, `/perfil` | UC-04, UC-15 | `DIPLOMA_OU_CERTIFICADO` |
| RF-15 | ADMIN aprova/rejeita cadastro | Atendido (teste do backend: `cadastros` fluxo e RBAC; e2e (dados antigos): admin aprova cadastro) | `GET /api/admin/cadastros`, `POST /api/admin/cadastros/:comprovanteId/decisao`; `/admin/cadastros` | UC-05, D2 | Análise manual; decidir de novo, 409 (E3). Abas de aprovados e rejeitados na interface não verificadas |
| RF-16 | Excluir cadastro | Atendido (teste do backend: `usuarios` exclusão lógica; e2e (dados antigos): aluno exclui a conta) | `DELETE /api/usuarios/eu`; `/perfil` | UC-14, D15 | Exclusão lógica; o contrato não exige 2FA aqui |
| RF-17 | Atualizar cadastro com 2FA | Atendido (teste do backend: `usuarios` 2FA e comprovante; e2e (dados antigos): aluno altera nome com 2FA) | `POST /api/usuarios/eu/2fa`, `PUT /api/usuarios/eu`; `/perfil` | UC-13, UC-15, D11 | Troca de papel só via comprovante; E1: papel lido do banco, sem novo login |
| RF-18 | Alto contraste | Atendido (e2e (dados antigos): alto contraste persiste; navegador, 2ª rodada: 375 px, tema escuro e alto contraste) | tela: botão no cabeçalho, preferência salva | contrato seção 6 | Tema padrão escuro (D16); sem rota de API. Sem leitor de tela |
| RF-19 | Login (JWT) | Atendido (teste do backend: `auth` login ok e errado, GET /auth/eu, conta removida) | `POST /api/auth/login`, `GET /api/auth/eu`; `/login` | UC-03, D10 | Novo |
| RF-20 | ADMIN gere requisições | Atendido (teste do backend: `requisicoes` admin lista, decisão e erros da decisão; e2e (dados antigos): admin rejeita requisição) | `GET /api/requisicoes`, `POST /api/requisicoes/:id/decisao`; `/admin/requisicoes` | UC-08, D8 | Novo; `sinalId` e `resposta` opcionais (E4); já decidida, 409 (E3). Abas de concluídas e rejeitadas na interface não verificadas |
| RF-21 | ADMIN avisado da reprovação | Atendido (teste do backend: `validacoes` reprovar notifica admins) | `POST /api/sinais/:id/validacoes`, `GET /api/notificacoes`; `/notificacoes` | UC-07 | Novo; SINAL_REPROVADO com comentário |
| RF-22 | Notificar decisão de cadastro e de requisição | Atendido (teste do backend: `cadastros` fluxo notifica; `requisicoes` decisão notifica; e2e (dados antigos): aluno vê requisição concluída) | `GET /api/notificacoes`; `/notificacoes` | UC-05, UC-08, UC-16 | Novo |
| RF-23 | Aprovar ou desaprovar sinal | Atendido (teste do backend: `avaliacoes` votar, trocar, retirar, 400, 401, 404, 409) | `PUT` e `DELETE /api/sinais/:id/avaliacao`, `GET /api/sinais/:id`; página do sinal | UC-17 | Novo; um voto por usuário; sem notificações |
| RNF-1 | Senha como hash | Implementado, não verificado | coluna `senha_hash` | — | O serviço de autenticação usa hash, mas nenhum teste confere o hash gravado no banco (só login e resposta sem `senhaHash`). O contrato não fixa o algoritmo |
| RNF-2 | Exclusão lógica de sinal | Atendido (teste do backend: D13 DELETE de APROVADO; e2e (dados antigos): admin exclui sinal) | `DELETE /api/sinais/:id` | UC-10, D15 | `status = REMOVIDO` |
| RNF-3 | Exclusão lógica de cadastro | Atendido (teste do backend: `usuarios` exclusão lógica) | `DELETE /api/usuarios/eu` | UC-14, D15 | `removido = true`; a pessoa não faz mais login |
| RNF-4 | Busca em até 500 ms | Não demonstrável no protótipo | `GET /api/sinais` | UC-06, S1 | Não pode ser garantido: sem carga real nem ambiente de produção. Uma medição local com os dados de exemplo pode ser registrada no relatório, mas não prova o requisito |
| RNF-5 | Banco guarda só URLs | Atendido (teste do backend: `midias` mp4 e png, `seed` base) | `midias.url`, `comprovantes.url`; arquivos em `/uploads` | S2 | Só URLs em `/uploads`; arquivos em disco local |
| RNF-6 | Desktop e mobile | Parcial | todas as telas | contrato seção 6 | Verificado só no Chromium, em 375 px e 1280 px; sem dispositivo real |
| RNF-7 | Principais sistemas operacionais | Parcial | aplicação web | — | Só Chromium; Firefox, Safari e outros sistemas operacionais não foram testados |
| RNF-8 | Operação 24/7 | Não demonstrável no protótipo | — | S1, S9 | Execução local, uma instância |
| RNF-9 | Disponibilidade de 99% | Não demonstrável no protótipo | — | S1, S9 | Não há como medir num protótipo local |
| RNF-10 | Rotina de logs | Fora do escopo do protótipo | — | S6 | Não está no contrato |
| RNF-11 | Interface limpa e intuitiva | Parcial | todas as telas | — | Sem teste de usabilidade com usuários, leitor de tela ou navegação só por teclado de ponta a ponta; só Chromium |
| RNF-12 | 2FA nas atualizações | Parcial | `POST /api/usuarios/eu/2fa`, `PUT /api/usuarios/eu` | UC-13, D11, S5 | 2FA simulado (`codigoDemo`), sem e-mail ou SMS; código errado, 400 (E2), coberto por teste do backend `usuarios`; expiração de 5 min não testada |
| RNF-13 | RBAC | Atendido (teste do backend: RBAC em `sinais`, `midias`, `requisicoes`, `validacoes`, `cadastros`; navegador: AO em `/admin/sinais`) | todas as rotas protegidas | S8 | Tabela da seção 3 |
| RNF-14 | Mídia por stream | Parcial | `/uploads` | S2 | Vídeo pelo proxy respondeu 206 (Range) na 1ª rodada; servida estaticamente pelo Express, sem CDN |
| RNF-15 | Análise do comprovante (original: serviço externo; revisado: ADMIN) | Atendido (teste do backend: `cadastros` fluxo; e2e (dados antigos): admin aprova cadastro) | `POST /api/admin/cadastros/:comprovanteId/decisao`; `/admin/cadastros` | UC-05, D2, D3, S4 | Substituído; sem serviço externo |
| RNF-16 | Sentido como sinal próprio | Atendido (teste do backend: seed com dois sentidos de Banco; navegador, 3ª rodada) | `POST /api/sinais`, `GET /api/sinais` | UC-01, UC-06, D9 | Campo `sentido`; busca por "banco" devolve Banco¹ e Banco² |
| RNF-17 | Interface responsiva | Parcial | todas as telas | contrato seção 6 | 375 px e 1280 px no Chromium, sem rolagem horizontal (2ª rodada); sem dispositivo real. Antigo "RF-17" |
| RNF-18 | Limites de mídia | Atendido (teste do backend: `midias` rejeita formato e tamanho; `auth` comprovante acima de 5 MB) | `POST /api/midias`, `POST /api/auth/cadastro`, `POST /api/usuarios/eu/comprovante` | UC-01, UC-04, UC-15 | 400 acima do limite. O limite de áudio (5 MB) não tem teste próprio |

## 12. Pontos em aberto

- **Respondido: E2, E3.** O status HTTP para código 2FA errado ou vencido é 400 (E2); decidir requisição ou comprovante já decidido dá 409 (E3).
- Não há rotas para editar ou excluir variantes e exemplos, nem para listar os comprovantes do próprio usuário (a tela `/perfil` usa `statusVerificacao`).
- `DELETE /api/usuarios/eu` não exige 2FA; só `PUT` exige (RNF-12 fala em "atualizações").
- **Respondido: E4.** `sinalId` e `resposta` são opcionais na decisão manual de requisição. **Respondido: E1.** O papel é lido do banco a cada requisição, então a promoção vale sem novo login.
- E5: editar um sinal APROVADO não exige nova validação (limitação conhecida).
- Não verificado: `npm run test:e2e` contra os dados novos; qualidade da voz sintética; tempo da busca (RNF-4); expiração do 2FA; Firefox, Safari e leitor de tela.
