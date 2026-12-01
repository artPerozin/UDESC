# Relatório do protótipo — Dicionário de Libras

Trabalho final de Análise e Modelagem de Sistemas (UDESC, 2026).
Grupo: Gabriel V. da Cruz, Arthur Perozin, Matheus Ribeiro e Kauan Duart.

> **Situação deste relatório:** as seções 1 a 6 foram escritas a partir do contrato (`docs/CONTRATO.md`)
> enquanto o código era implementado. As seções 7 a 9 foram preenchidas em 01/12/2026, depois de rodar
> o sistema integrado e os testes, e dizem o que foi verificado e o que não foi.

## 1. Objetivo

Construir um protótipo funcional do Dicionário da Língua Brasileira de Sinais modelado no documento
`Trabalho AMS - Dicionário da Língua Brasileira de Sinais.pdf`, para:

1. demonstrar os fluxos principais do sistema: consultar sinais, requisitar um sinal novo, criar,
   validar e publicar sinais, verificar o cadastro de pessoas surdas e professores e notificar os usuários;
2. testar a modelagem: ao implementar, encontrar onde os requisitos e diagramas originais estavam
   incompletos ou contraditórios, corrigir e registrar o porquê.

## 2. Documentos de apoio

| Documento | Conteúdo |
|---|---|
| [`CONTRATO.md`](CONTRATO.md) | Fonte de verdade do protótipo: stack, banco, API, permissões, telas, decisões D1–D21 e esclarecimentos E1–E6 |
| [`REQUISITOS.md`](REQUISITOS.md) | Requisitos revisados (RF-1 a RF-22, RNF-1 a RNF-18), casos de uso UC-01 a UC-16, matriz de rastreabilidade com a situação verificada |
| [`DECISOES.md`](DECISOES.md) | Decisões D1–D21 e simplificações S1–S10, no formato contexto / decisão / consequência |
| [`TELAS.md`](TELAS.md) | Fotos de todas as telas, por visão (visitante, AO, PS, PROF, ADMIN, conta pendente, celular, alto contraste), com o que cada uma faz e os requisitos que atende |
| [`../diagramas/atualizados/`](../diagramas/atualizados/) | Diagramas refeitos em Mermaid (classes, atividades, sequências, arquitetura) |
| `../diagramas/classe`, `../diagramas/atividades`, `../diagramas/sequencia` | Diagramas originais, mantidos sem alteração como registro do "antes" |

## 3. Escopo

### Dentro do protótipo
- Cadastro de usuário (AO, PS, PROF) com envio de comprovante para PS e PROF, e aprovação manual pelo ADMIN.
- Login com e-mail e senha (JWT), atualização de cadastro com 2FA simulado e exclusão lógica da conta.
- Consulta de sinais por palavra, descrição, tipo e região; detalhe com vídeo, áudio, imagens, variantes e exemplos.
- Criação, edição e exclusão lógica de sinais pelo ADMIN, com upload de mídia, variantes regionais e exemplos.
- Validação de sinais por ADMIN, PS e PROF (três critérios; o autor não valida o próprio sinal).
- Requisição de sinais novos, conclusão automática quando um sinal com a mesma palavra é aprovado,
  e conclusão ou rejeição manual pelo ADMIN.
- Notificações in-app para cada evento definido no contrato.
- Interface responsiva, em tema escuro (D16), com modo de alto contraste.

### Fora do protótipo
Balanceador de carga, storage de mídia com CDN e URL assinada, fila de mensagens, APIs externas de
verificação de diploma/laudo, envio de e-mail/SMS, logs e monitoramento, HTTPS. O motivo de cada corte
está em [`DECISOES.md`](DECISOES.md) (S1–S10). Requisitos de operação (RNF-4 latência de 500 ms,
RNF-8 operação 24/7, RNF-9 99% de disponibilidade) não são demonstráveis num protótipo local; a matriz de
rastreabilidade em [`REQUISITOS.md`](REQUISITOS.md) diz isso requisito por requisito.

## 4. Arquitetura implementada

Mantém o padrão do documento original: **arquitetura em camadas sobre cliente-servidor**, com API REST/JSON.

| Parte | Tecnologia | Porta |
|---|---|---|
| Cliente | React + Vite + react-router, CSS puro, `fetch` | 5173 |
| API | Node 22 + Express, em três camadas: Interface (rotas, middleware JWT + RBAC, `multer`), Aplicação (regras de negócio), Persistência (SQL puro com `pg`) | 3001 |
| Banco | PostgreSQL 16 em Docker (database `libras`) | 5432 |
| Mídia | Disco local `backend/uploads/`, servido em `/uploads/...`; o banco guarda só a URL | (via API) |

O Vite faz proxy de `/api` e `/uploads` para `http://localhost:3001`, então o navegador só fala com a porta 5173.
Diagrama e comparação com o design original: [`../diagramas/atualizados/arquitetura.md`](../diagramas/atualizados/arquitetura.md).

Modelo de dados: 9 tabelas (`usuarios`, `comprovantes`, `sinais`, `variantes`, `exemplos`, `midias`,
`validacoes`, `requisicoes`, `notificacoes`), descritas na seção 4 do contrato e no
[diagrama de classes](../diagramas/atualizados/classes.md).

## 5. Funcionalidades por papel de usuário

Permissões conforme a tabela RBAC do contrato (RNF-13). Rotas da API com prefixo `/api`.

### Visitante (sem login)
| Funcionalidade | Tela | API | Requisito |
|---|---|---|---|
| Criar conta como AO, PS ou PROF (PS e PROF enviam comprovante) | `/cadastro` | `POST /api/auth/cadastro` | RF-11 a RF-14 |
| Entrar | `/login` | `POST /api/auth/login` | RF-19 |

### Todos os usuários logados (AO, PS, PROF, ADMIN)
| Funcionalidade | Tela | API | Requisito |
|---|---|---|---|
| Buscar sinais por palavra/descrição, tipo e região | `/` | `GET /api/sinais` | RF-6, RNF-16 |
| Ver detalhe do sinal (vídeo, áudio, imagens, variantes, exemplos) | `/sinais/:id` | `GET /api/sinais/:id` | RF-6 |
| Ver e marcar notificações como lidas | `/notificacoes` | `GET /api/notificacoes`, `POST /api/notificacoes/:id/lida`, `POST /api/notificacoes/lidas` | RF-9, RF-10, RF-21, RF-22 |
| Atualizar nome, e-mail e senha com código 2FA | `/perfil` | `POST /api/usuarios/eu/2fa`, `PUT /api/usuarios/eu` | RF-17, RNF-12 |
| Excluir a própria conta (exclusão lógica) | `/perfil` | `DELETE /api/usuarios/eu` | RF-16, RNF-3 |
| Alternar alto contraste (preferência salva) | cabeçalho | — | RF-18 |

AO, PS e PROF só encontram sinais `APROVADO` (D4). O ADMIN vê todos, menos os `REMOVIDO`, e pode filtrar por status.

### AO, PS e PROF
| Funcionalidade | Tela | API | Requisito |
|---|---|---|---|
| Requisitar um sinal novo e acompanhar as próprias requisições | `/requisicoes` | `POST /api/requisicoes`, `GET /api/requisicoes/minhas` | RF-7 |
| Receber aviso quando o sinal requisitado é aprovado | `/notificacoes` | — | RF-10 |
| Receber aviso de sinal atualizado ou excluído | `/notificacoes` | — | RF-9 |

### AO (inclusive PS/PROF com comprovante pendente ou rejeitado)
| Funcionalidade | Tela | API | Requisito |
|---|---|---|---|
| Ver a situação do comprovante e enviar ou reenviar comprovante para virar PS ou PROF | `/perfil` | `POST /api/usuarios/eu/comprovante` | RF-13, RF-14, RF-17 |

### PS e PROF (comprovante aprovado) e ADMIN
| Funcionalidade | Tela | API | Requisito |
|---|---|---|---|
| Listar sinais em validação (menos os próprios) e validar pelos três critérios | `/validacao` | `GET /api/validacoes/pendentes`, `POST /api/sinais/:id/validacoes` | RF-8 |

### ADMIN
| Funcionalidade | Tela | API | Requisito |
|---|---|---|---|
| Enviar arquivos de mídia | `/admin/sinais` | `POST /api/midias` | RF-1 a RF-3, RNF-5 |
| Criar, editar e excluir sinais | `/admin/sinais` | `POST /api/sinais`, `PUT /api/sinais/:id`, `DELETE /api/sinais/:id` | RF-1, RF-4, RF-5 |
| Adicionar variante regional e exemplo | `/admin/sinais` | `POST /api/sinais/:id/variantes`, `POST /api/sinais/:id/exemplos` | RF-2, RF-3 |
| Aprovar ou rejeitar comprovantes de cadastro | `/admin/cadastros` | `GET /api/admin/cadastros?status=PENDENTE`, `POST /api/admin/cadastros/:comprovanteId/decisao` | RF-15 |
| Concluir ou rejeitar requisições | `/admin/requisicoes` | `GET /api/requisicoes?status=`, `POST /api/requisicoes/:id/decisao` | RF-20 |
| Receber aviso de sinal reprovado, com o comentário | `/notificacoes` | — | RF-21 |

O ADMIN não requisita sinais, não valida os sinais que ele mesmo criou e não se cadastra pela aplicação
(as contas ADMIN vêm dos dados de exemplo).

## 6. Como executar

Pré-requisitos: Docker com Docker Compose e Node 22.

```bash
# 1. Banco (na raiz do projeto)
docker compose up -d

# 2. Backend (porta 3001)
cd backend
npm install
npm run seed      # recria as tabelas e carrega os dados de exemplo (apaga o que houver)
npm run dev       # API em http://localhost:3001 (npm start: sem recarga automática)

# 3. Frontend (porta 5173), em outro terminal
cd frontend
npm install
npm run dev
```

Abrir `http://localhost:5173`. Testes do backend: `cd backend && npm test` (com o banco no ar).
Os comandos foram conferidos com `docker-compose.yml`, `backend/package.json` e `frontend/package.json`
no momento em que este relatório foi escrito; detalhes e variáveis de ambiente no [`README.md`](../README.md) da raiz.

Usuários de exemplo (senha de todos: `senha123`):

| E-mail | Nome | Papel |
|---|---|---|
| admin@libras.dev | Mariana Costa | ADMIN |
| admin2@libras.dev | Rafael Souza | ADMIN |
| prof@libras.dev | Carla Mendes | PROF |
| surda@libras.dev | Daniela Ribeiro | PS |
| aluno@libras.dev | Lucas Oliveira | AO |
| pendente@libras.dev | Juliana Ferreira | AO, pediu PROF, comprovante PENDENTE |

Roteiro sugerido de demonstração (um caminho que passa por todos os papéis):

1. `aluno@libras.dev` requisita um sinal novo em `/requisicoes` (fica `ABERTA`).
2. `admin@libras.dev` cria um sinal com essa palavra em `/admin/sinais` (nasce `EM_VALIDACAO`).
3. `prof@libras.dev` ou `admin2@libras.dev` valida o sinal em `/validacao`. Aprovado: o sinal aparece na busca,
   a requisição vira `CONCLUIDA` e o aluno recebe `SINAL_CRIADO`. Reprovado: os ADMIN recebem `SINAL_REPROVADO`.
4. `admin@libras.dev` aprova o comprovante de `pendente@libras.dev` em `/admin/cadastros`; ao entrar de novo, o usuário é PROF.
5. `admin@libras.dev` edita um sinal aprovado; AO, PS e PROF recebem `SINAL_ATUALIZADO`.

## 7. Resultados dos testes

Resultados de 01/12/2026.

### Testes automatizados do backend

`npm test` em `backend/` (`node:test` + `supertest`, banco separado `libras_test`):

```
# tests 50
# suites 9
# pass 50
# fail 0
```

Cobrem: permissões por papel em todas as rotas; cadastro com comprovante e aprovação ou rejeição pelo
ADMIN; validação de sinal (aprovar, reprovar, criador não valida o próprio sinal, comentário obrigatório
ao reprovar); busca só com sinais aprovados para quem não é ADMIN; requisição concluída ao aprovar o
sinal; notificações; limites de tamanho de upload; 2FA simulado; exclusão lógica de conta e de sinal.

### Sistema integrado (frontend em 5173 → proxy → backend em 3001 → PostgreSQL)

Verificado com os dados de exemplo:

| Verificação | Resultado |
|---|---|
| Login de `admin@`, `aluno@` e `prof@` pelo proxy do frontend | token devolvido |
| `GET /api/sinais` como ADMIN | 10 sinais (todos os status) |
| `GET /api/sinais` como AO | 7 sinais (só `APROVADO`, D4) |
| `GET /api/validacoes/pendentes` como PROF | 2 sinais |
| AO em `GET /api/admin/cadastros` | 403 |
| `GET /api/sinais` sem token | 401 |
| Vídeo de um sinal pelo proxy | 206, `video/mp4` |
| Navegador (Chromium), AO em 375 px: busca lista 7 sinais, detalhe abre, o vídeo toca | passou, sem rolagem horizontal |
| Navegador, AO abrindo `/admin/sinais` | "Esta página não está disponível para o seu perfil" |
| Navegador, ADMIN em 1280 px: `/admin/sinais`, `/admin/requisicoes`, `/admin/cadastros`, `/validacao`, `/notificacoes`, `/perfil` | todas carregam, sem erro de console e sem resposta 5xx |

### Fluxos completos pela interface

A equipe de frontend rodou um roteiro automatizado (Playwright) com 23 fluxos contra o mesmo código do
backend, em uma instância separada (porta 3101, banco próprio). Todos passaram: busca com dois sentidos
da mesma palavra, filtro por região, requisição, 2FA, alto contraste salvo, criação de sinal com upload,
reprovação e aprovação de sinal, requisição concluída com notificação, edição de sinal rejeitado,
variante e exemplo, exclusão de sinal, aprovação de cadastro com troca de papel sem novo login, cadastro
como PS com PDF e exclusão de conta. Esse roteiro não foi repetido contra a instância da porta 3001 e
não está no repositório.

### Segunda rodada (01/12/2026): tema escuro, polimento e vídeos reais

Mudanças: tema escuro como padrão no lugar do claro, com o alto contraste mantido (D16); polimento visual
das 11 telas e transições; vídeos reais da base MINDS-Libras nos 20 sinais de exemplo (D17, D18);
`videoUrl` no resumo do sinal (E6).

| Verificação | Resultado |
|---|---|
| `npm test` no backend | 53 testes, 53 passaram |
| `npm run build` no frontend | sem erro |
| Download da base (Sinalizador07.zip, 2,5 GB) | checksum MD5 conferido com o do Zenodo |
| Conversão dos 20 vídeos (H.264, 720p, sem áudio) | 20 arquivos, de 130 a 243 KB cada |
| `npm run seed` no banco `libras` com os vídeos reais | concluído |
| Navegador (Chromium), AO em 1280 px: busca | 17 sinais aprovados, 17 miniaturas em vídeo |
| Navegador: detalhe de "Acontecer" | o vídeo toca (1280×720, 4,7 s), sem erro |
| Navegador, 375 px, tema escuro e alto contraste | sem rolagem horizontal |
| Console e respostas 5xx durante o roteiro | nenhum erro |

A equipe de frontend reporta, e não foi repetido na integração: `npm run test:e2e` com 24 de 24 passos
(o roteiro agora está em `frontend/e2e/`), a transição da miniatura para o player conferida na ida e na
volta, e o contraste medido de todos os pares de cor (o texto mais fraco do tema escuro mede 5,63:1; a
tabela completa está em `frontend/README.md`). Esse roteiro rodou com os dados de exemplo antigos, antes
de os vídeos reais chegarem.

Corrigido na integração: o player do detalhe tinha proporção 4:3 e deixava uma faixa preta sobre os
vídeos, que são 16:9. Passou a 16:9.

### Terceira rodada (01/12/2026): descrições, narração, variantes e dois sentidos

Mudanças: descrições com o significado e "Como é o sinal", escritas a partir de quadros dos vídeos, sem
revisão de especialista (D18 revisto); áudio de narração em voz sintética em cada sinal da base (D19);
três variantes com região marcadas como dado de demonstração (D20); "Banco" com dois sentidos, um deles
com cartão de vídeo no lugar da gravação (D21). O seed passa a ter 21 sinais: 18 `APROVADO`,
2 `EM_VALIDACAO` (Vacina, Esquina) e 1 `REJEITADO` (Barulho).

Verificado pelo Project Lead:

| Verificação | Resultado |
|---|---|
| `npm test` no backend | 54 testes, 54 passaram |
| `npm run seed` no banco `libras` com os arquivos reais | concluído |
| Navegador (Chromium): busca por "banco" | os dois sentidos, numerados: Banco¹ (assento) e Banco² (instituição financeira) |
| Navegador: filtro de região "Sul" | Amarelo, com "Variante: Sul" |
| Navegador: detalhe de Amarelo | descrição em dois parágrafos, áudio de narração e a variante |
| Navegador: áudio de narração de Amarelo | toca (16,6 s), sem erro |

A equipe de backend reporta, e não foi repetido na integração: seed com os arquivos reais num banco
separado, com 21 sinais, 20 áudios e 3 variantes conferidos por HTTP.

Não verificado nesta rodada: a qualidade da voz sintética (ninguém ouviu as narrações) e
`npm run test:e2e` contra os dados novos.

As fotos de todas as telas, tiradas com estes dados, estão em [`TELAS.md`](TELAS.md).

### Não verificado

- `npm run test:e2e` contra o banco com os 20 sinais novos.
- A transição de volta pelo botão Voltar do navegador não anima (só pelo link "Voltar para a busca").
- Abas de cadastros aprovados/rejeitados e de requisições concluídas/rejeitadas na interface.
- Código 2FA errado ou vencido pela interface (o backend tem teste para código errado; a expiração de 5 minutos não foi testada).
- Leitor de tela, navegação só por teclado de ponta a ponta, Firefox e Safari.
- Duas pessoas decidindo o mesmo sinal ou o mesmo cadastro ao mesmo tempo.
- Tempo de resposta da busca (RNF-4) não foi medido.

### Situação por requisito

A coluna "Situação" da matriz de rastreabilidade em [`REQUISITOS.md`](REQUISITOS.md) foi atualizada linha a
linha com as verificações desta seção: cada "Atendido" cita a evidência (teste do backend, verificação no
navegador ou roteiro e2e do frontend, este último ainda com os dados antigos). Resultado: 29 atendidos,
1 implementado sem verificação (RNF-1, hash da senha), 6 parciais (RNF-6, RNF-7, RNF-11, RNF-12, RNF-14,
RNF-17), 1 fora do escopo (RNF-10) e 3 não demonstráveis num protótipo local (RNF-4, RNF-8, RNF-9).

## 8. Limitações

Conhecidas pelo contrato, antes de qualquer teste:

- **Infraestrutura:** uma instância, sem balanceador, sem HTTPS, sem monitoramento. RNF-8, RNF-9 e RNF-10 não são atendidos; RNF-4 não pode ser garantido.
- **Mídia:** arquivos em disco local, servidos pela própria API, sem CDN (RNF-14 parcial). Arquivos enviados por `POST /api/midias` e não usados em nenhum sinal ficam no disco sem referência.
- **2FA simulado:** o código volta na própria resposta (`codigoDemo`); demonstra o fluxo, mas não é um segundo fator real.
- **Verificação de cadastro manual:** o ADMIN abre o comprovante e decide; nenhuma checagem automática de autenticidade.
- **Notificações só in-app:** o usuário só vê o aviso quando entra na aplicação. Atualizar ou excluir um sinal aprovado gera uma notificação para cada usuário ativo não ADMIN.
- **Validação por uma pessoa:** uma única validação decide o sinal (D5).
- **Conclusão automática de requisição por texto exato:** `expressao` e `palavra` precisam ser iguais, só ignorando maiúsculas.
- **JWT sem revogação:** o token dura 8 horas e não pode ser revogado. O papel é lido do banco a cada requisição (E1), então a mudança de papel vale na hora.
- **Exclusão lógica sem anonimização:** dados de usuários removidos continuam no banco.
- **Testes automatizados só no backend:** a interface é verificada manualmente.

Limitações encontradas na integração:

- **Comprovantes acessíveis por URL:** laudos médicos e diplomas ficam em `/uploads`, servidos sem login. Só o nome aleatório do arquivo protege. Para dado sensível (LGPD) isso não basta em um sistema real.
- **Código 2FA em memória:** se o servidor reiniciar, o código pedido se perde.
- **Edição de sinal aprovado sem nova validação (E5):** o ADMIN pode trocar o vídeo de um sinal publicado sem que ninguém valide.
- **Acervo pequeno:** 21 sinais de exemplo, 20 deles da base MINDS-Libras (CC BY 4.0), todos gravados pela mesma pessoa.
- **Descrições por observação, sem especialista (D18):** o trecho "Como é o sinal", a localização corporal e a movimentação foram escritos observando 18 quadros de cada vídeo. Nenhuma descrição foi revista por especialista em Libras; a confiança registrada é alta em 1 (Vontade), média em 18 e baixa em 1 (Aproveitar). Servem para demonstrar os campos, não como referência sobre Libras.
- **Variantes regionais são dado de demonstração (D20):** as regiões de Amarelo (Sul), Banheiro (Nordeste) e Sapo (Sudeste) foram atribuídas para mostrar o filtro; a base não informa região, e o vídeo da variante é outra gravação do mesmo sinal pela mesma pessoa.
- **Segundo sentido de Banco sem gravação (D21):** "Banco (assento)" tem um cartão de texto no lugar do vídeo, sem narração e sem descrição de articulação.
- **Narração em voz sintética não avaliada (D19):** os 20 áudios foram gerados por síntese de voz e conferidos só quanto a tocar; ninguém os ouviu para avaliar pronúncia ou clareza.
- **Busca encontra palavras da articulação:** como a busca por texto procura também na descrição, buscar "mão" (ou outra palavra comum nas descrições de articulação) devolve muitos sinais que não têm a ver com a palavra procurada.
- **Imagens não demonstradas:** nenhum sinal de exemplo tem imagem de objeto, configuração de mão, localização corporal ou escrita de sinais; o envio dessas imagens existe no formulário, mas não aparece nos dados de exemplo.
- **Campos nativos do navegador:** o seletor de arquivo e o campo de data aparecem no idioma do navegador.

## 9. Pendências

- Rodar `npm run test:e2e` contra os dados de exemplo novos e ajustar o roteiro se ele depender dos sinais antigos.
- Ouvir as narrações em voz sintética e regravar as que estiverem ruins.
- Proteger os comprovantes atrás de login de ADMIN.
- Apagar o banco `libras_front_e2e`, que sobrou do teste da equipe de frontend no container PostgreSQL.
- Decidir os pontos em aberto do contrato listados na seção 10 (a situação de cada um está marcada lá).
- Ampliar o acervo além dos 21 sinais e revisar com um especialista em Libras as descrições de articulação (D18).

## 10. Pontos para o Project Lead

Furos ou inconsistências encontrados no `CONTRATO.md` durante a modelagem. O contrato **não** foi alterado
pela equipe de Documentação; onde foi preciso escolher, a documentação seguiu a interpretação indicada e a
marcou como tal. Ordenados por impacto. Situação em 01/12/2026, depois dos esclarecimentos E1 a E6:

| Item | Situação |
|---|---|
| 1 | Registrado como limitação conhecida (E5); `PUT` em `EM_VALIDACAO` e variante/exemplo em sinal aprovado seguem sem regra |
| 3 | Em parte: E2 fixa 400 para código errado ou vencido; exclusão de conta e envio de comprovante seguem sem 2FA |
| 6 | Em parte: E3 (decisão repetida, 409) e E4 (`sinalId` e `resposta` opcionais) |
| 10 | Respondido: E1 (papel lido do banco a cada requisição) |
| 11 | Resolvido no seed: `prof@` e `surda@` têm comprovante `APROVADO`, analisado por um ADMIN |
| 16 | Novo, desta rodada |
| demais | Em aberto |

1. **Sinal aprovado pode mudar sem nova validação.** `PUT` em sinal `APROVADO` mantém `APROVADO` (só notifica).
   O ADMIN pode trocar o vídeo de um sinal publicado sem ninguém validar, o que esvazia D4/RF-8.
   Também não está dito o que `PUT` faz com sinal `EM_VALIDACAO`, nem se `POST /sinais/:id/variantes` e
   `/exemplos` em sinal aprovado exigem validação ou geram `SINAL_ATUALIZADO`.
   Sugestão: `PUT` em `APROVADO` volta para `EM_VALIDACAO`, ou pelo menos quando muda mídia.
2. **URL e tamanho de mídia vêm do cliente.** Em `POST /sinais`, `midias[].url` e `tamanhoBytes` são enviados
   pelo navegador. Sem conferir que a URL aponta para um arquivo realmente enviado por `POST /midias`, dá para
   gravar qualquer URL e qualquer tamanho. Arquivos enviados e nunca usados ficam órfãos em `backend/uploads/`.
3. **2FA só cobre parte das atualizações (RNF-12).** Só `PUT /usuarios/eu` exige `codigo2fa`.
   `DELETE /usuarios/eu` e `POST /usuarios/eu/comprovante` (que muda `papelSolicitado` e `statusVerificacao`)
   não exigem. `PUT /usuarios/eu` troca a senha sem pedir a senha atual. O status HTTP para código errado ou
   vencido não está definido.
4. **RF-1 x obrigatórios.** O RF-1 diz que o sinal "contenha" configuração de mão, localização corporal e
   escrita de sinais; o contrato só obriga `palavra`, `traducaoIngles`, `tipo`, `descricao`,
   `possuiMovimentacao` e o vídeo `SINAL`. `REQUISITOS.md` trata os demais como opcionais. Também não diz
   como representar o "áudio narração" do vídeo (assumido: mídia `AUDIO` com `papel` `SINAL`).
5. **`sentido` opcional e sem unicidade (RNF-16).** Dois sinais "Banco" sem `sentido` ficariam indistinguíveis na busca (no seed os dois têm sentido).
   Sugestão: `sentido` obrigatório quando já existe sinal com a mesma `palavra`, ou `UNIQUE (palavra, sentido)`.
6. **Decisões repetidas e códigos de erro não definidos:** decidir requisição que não está `ABERTA` ou
   comprovante que não está `PENDENTE` (409?); comprovante ou requisição inexistente (404?); `sinalId` é
   obrigatório ao concluir? `resposta` ao rejeitar?; reenviar comprovante com outro já `PENDENTE`; ordem dos
   erros na validação (os diagramas usam 404, 403, 409, 400); status de sucesso do login (os diagramas usam 200).
7. **Contas ADMIN.** Nenhuma rota cria ADMIN (só o seed) e `DELETE /usuarios/eu` vale para qualquer logado:
   o último ADMIN pode excluir a própria conta e o sistema fica sem administrador. O RF-16 original só
   prevê exclusão para AO, PS e PROF.
8. **Variantes e exemplos sem edição nem remoção.** `variantes.removido` existe, mas nenhuma rota o usa;
   exemplos não têm remoção. RF-2/RF-3/RF-4 ficam parciais nesse ponto.
9. **Detalhes de visibilidade:** `GET /sinais/:id` de sinal `REMOVIDO` para o ADMIN não está definido
   (os diagramas assumem que o ADMIN vê qualquer status). A tela `/perfil` deve mostrar "situação do
   comprovante", mas nenhuma rota devolve os comprovantes do próprio usuário; só `statusVerificacao`.
10. **Papel no JWT.** Não está dito se o papel vem do token ou do banco a cada requisição. Se vier do token,
    um usuário promovido ou removido mantém o papel antigo até o token expirar (`JWT_EXPIRA`, padrão 8 h
    em `backend/src/config.js`).
11. **Seed:** `prof@libras.dev` e `surda@libras.dev` não têm comprovante `APROVADO`; o contrato não diz qual
    `statusVerificacao` eles têm. Para a demonstração ficar coerente com D2/D3, convém criar os comprovantes
    aprovados (com `analisadoPor`).
12. **Conclusão automática por texto exato:** `expressao` = `palavra` só ignora maiúsculas; espaços extras,
    acentos e plural impedem a conclusão. A requisição também é concluída por qualquer sentido da palavra.
13. **Sem logs (RNF-10)** e sem menção a streaming (RNF-14) no contrato. O `express.static` aceita
    requisições HTTP Range, mas isso precisa ser confirmado na integração.
14. **Conteúdo de `mensagem`** das notificações não está definido (texto livre de cada serviço).
15. **Nomes dos tipos enum** (`PapelUsuario`, `StatusSinal`, `TipoNotificacao` etc.) não estão no contrato,
    que só lista valores. A documentação fixou os nomes usados no diagrama de classes; vale incluí-los no
    contrato para o código usar os mesmos.
16. **Seção 4 do contrato desatualizada quanto aos dados de exemplo.** Ainda diz "pelo menos 6 sinais
    `APROVADO`" e "mídias de exemplo são arquivos pequenos gerados pelo seed", e a tabela de usuários não
    tem os nomes. Pela seção 3 (D17 a D21), o seed tem 21 sinais com vídeos reais, 20 áudios de narração,
    3 variantes e 4 exemplos. D17 fala em "20 sinais", o que só fecha somando o cartão de Banco (assento) de D21.
