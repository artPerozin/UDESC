# Registro de decisões — Dicionário de Libras (protótipo)

Este arquivo registra, em formato ADR curto (contexto, decisão, consequência), por que o protótipo
se afasta do documento original (`Trabalho AMS - Dicionário da Língua Brasileira de Sinais.pdf`).

- **D1 a D15** são as decisões da seção 3 de [`CONTRATO.md`](CONTRATO.md), com a mesma numeração.
  Elas corrigem furos e contradições do documento original.
- **D16 a D21** são decisões da segunda e da terceira rodada (tema escuro e dados de exemplo), também
  com a numeração do contrato. Os esclarecimentos E1 a E6 estão só no contrato.
- **S1 a S10** são simplificações do protótipo frente ao Design do Sistema original
  (balanceador, CDN, fila, APIs externas etc.). Elas não corrigem o documento: só reduzem o escopo
  para caber num protótipo local.

O contrato é a fonte de verdade. Se este arquivo e o contrato divergirem, vale o contrato.
Requisitos citados (RF/RNF/UC) seguem a numeração revisada em [`REQUISITOS.md`](REQUISITOS.md).

## Resumo

| # | Decisão | Afeta |
|---|---|---|
| D1 | Papel do usuário é um campo (`papel`), não herança | Diagrama de classes, RF-11 a RF-15 |
| D2 | ADMIN aprova cadastro de PS/PROF manualmente; sem serviço externo | RF-15, RNF-15 |
| D3 | Com comprovante pendente ou rejeitado, o usuário é AO | RNF-15 |
| D4 | Quem não é ADMIN só encontra sinais `APROVADO` | RF-6 |
| D5 | Uma validação decide o sinal; o autor não valida | RF-8 |
| D6 | Aprovado = os três critérios verdadeiros | RF-8 |
| D7 | Sinal reprovado fica `REJEITADO` e volta a `EM_VALIDACAO` ao ser editado | RF-4, RF-8 |
| D8 | Requisição `ABERTA` / `CONCLUIDA` / `REJEITADA`, conclusão automática e manual | RF-7, RF-20 |
| D9 | Cada sentido é um sinal (`sentido`); variação regional é `variantes` | RF-2, RNF-16 |
| D10 | Login com e-mail e senha (JWT) | RF-19 |
| D11 | 2FA simulado (`codigoDemo`) | RNF-12 |
| D12 | Notificações só in-app | RF-9, RF-10 |
| D13 | Atualização/exclusão de sinal notifica todos os usuários ativos não ADMIN | RF-9 |
| D14 | `midias.papel` inclui `LOCALIZACAO_CORPORAL` | RF-1, RF-2 |
| D15 | Exclusão de sinal e de cadastro é lógica | RF-5, RF-16, RNF-2, RNF-3 |
| D16 | Tema escuro como padrão, alto contraste mantido | RF-18, RNF-11 |
| D17 | Vídeos de exemplo da base MINDS-Libras (CC BY 4.0) | Dados de exemplo |
| D18 | Descrições de exemplo escritas por observação dos vídeos, sem especialista | RF-1, dados de exemplo |
| D19 | Áudio de narração em voz sintética | RF-1 |
| D20 | Três variantes regionais de demonstração | RF-2, RF-6 |
| D21 | Dois sentidos de "Banco", um sem gravação | RNF-16 |
| S1 | Sem balanceador de carga | RNF-8, RNF-9 |
| S2 | Mídia em disco local, upload pela API | RNF-5, RNF-14 |
| S3 | Sem fila de mensagens | RF-9, RF-10 |
| S4 | Sem APIs externas de verificação | RNF-15 |
| S5 | Sem e-mail/SMS | RF-9, RF-10, RNF-12 |
| S6 | Sem logs e monitoramento dedicados | RNF-10 |
| S7 | SQL puro com `pg`, sem ORM | Camada de Persistência |
| S8 | JWT stateless e RBAC por middleware | RNF-13, RF-19 |
| S9 | Execução local, sem HTTPS | Design do Sistema |
| S10 | Testes automatizados só no backend | Relatório |

---

## Decisões que corrigem o documento original (D1–D15)

### D1 — Papel do usuário é um campo, não herança
- **Contexto:** o diagrama de classes original modela `PessoaSurda`, `Professor`, `AlunoOuvinte` e
  `Administrador` como subclasses de `Usuario`. Mas o RNF-15 diz que o usuário é AO enquanto o comprovante
  está pendente e depois passa a PS ou PROF. Um objeto não troca de classe, então a herança não representa
  a promoção. A entidade Usuários do documento também não tinha o "tipo de usuário" que o RF-12 pede.
- **Decisão:** `usuarios.papel` (`AO`, `PS`, `PROF`, `ADMIN`) é um campo. O papel pedido no cadastro fica
  em `papel_solicitado` e a situação da análise em `status_verificacao`.
- **Consequência:** promover é atualizar um campo. As permissões passam a depender do valor de `papel`
  (RBAC, RNF-13) e não do tipo do objeto. O diagrama de classes atualizado não tem subclasses de usuário.

### D2 — O ADMIN aprova o cadastro de PS e PROF manualmente
- **Contexto:** o RF-15 diz que o ADMIN confirma cadastros; o RNF-15 diz que um serviço externo
  (Diploma Digital API, API da Pessoa com Deficiência) aprova ou rejeita. Os dois não podem valer ao mesmo
  tempo, e o protótipo não tem acesso a esses serviços.
- **Decisão:** vale o RF-15. O ADMIN vê os comprovantes pendentes (`GET /api/admin/cadastros?status=PENDENTE`,
  tela `/admin/cadastros`) e decide (`POST /api/admin/cadastros/:comprovanteId/decisao`). O RNF-15 foi reescrito.
- **Consequência:** some o módulo de Verificação de Credenciais como adaptador de APIs externas (ver S4).
  A análise depende de uma pessoa, o que é aceitável para o volume de um protótipo.

### D3 — Enquanto o comprovante está pendente ou rejeitado, o usuário é AO
- **Contexto:** regra que o RNF-15 original já tinha e que continua necessária com a análise manual.
- **Decisão:** cadastro como PS ou PROF cria o usuário com `papel = AO`, `papelSolicitado` preenchido e
  `statusVerificacao = PENDENTE`. Se o ADMIN rejeita, o usuário continua AO com `statusVerificacao = REJEITADO`
  e pode reenviar o comprovante (`POST /api/usuarios/eu/comprovante`).
- **Consequência:** ninguém valida sinais sem ter o comprovante aprovado. O usuário consegue usar o
  dicionário (consultar, requisitar) desde o primeiro acesso.

### D4 — A busca de quem não é ADMIN só retorna sinais `APROVADO`
- **Contexto:** a sequência de consulta original filtrava apenas `removido=false`, então mostraria sinais
  ainda em validação ou reprovados.
- **Decisão:** `GET /api/sinais` para AO, PS e PROF filtra `status = APROVADO`. O ADMIN vê todos, menos
  `REMOVIDO`, e pode filtrar por `status`. `GET /api/sinais/:id` de sinal não aprovado responde 404, exceto
  para PS e PROF quando o sinal está `EM_VALIDACAO` (precisam ver para validar).
- **Consequência:** o dicionário só mostra conteúdo validado. A tela `/validacao` é a única via de PS e PROF
  para sinais em validação.

### D5 — Uma validação decide o sinal; quem criou não valida
- **Contexto:** o RF-8 não diz quantas validações são necessárias, e a história do ADMIN fala em
  "validar a adição de um sinal por **outros** administradores".
- **Decisão:** a primeira validação registrada decide o sinal. Quem criou o sinal recebe 403 ao tentar
  validá-lo; `GET /api/validacoes/pendentes` já exclui os sinais criados por quem pede.
- **Consequência:** fluxo simples e demonstrável. Um único validador decide sozinho; um esquema com
  quórum (por exemplo, duas aprovações) fica como evolução.

### D6 — Aprovado = os três critérios verdadeiros
- **Contexto:** o RF-8 lista os critérios (formato do vídeo, configuração de mão, clareza), mas não diz
  como combiná-los.
- **Decisão:** `aprovado = formatoVideoOk && configMaoOk && clarezaOk`. Reprovar exige `comentario`.
- **Consequência:** a decisão é derivada dos critérios, não um campo livre. O comentário obrigatório
  dá ao ADMIN o que corrigir.

### D7 — Sinal reprovado fica `REJEITADO` e volta a `EM_VALIDACAO` ao ser editado
- **Contexto:** o enum original tinha `REJEITADO`, mas nenhuma operação levava o sinal até lá; o
  diagrama de atividades tinha um laço "corrigir e reenviar" sem estado correspondente.
- **Decisão:** reprovação muda o status para `REJEITADO` e notifica todos os ADMIN (`SINAL_REPROVADO`).
  `PUT /api/sinais/:id` em sinal `REJEITADO` devolve o status para `EM_VALIDACAO`.
- **Consequência:** o laço do diagrama de atividades vira transições de estado explícitas. O histórico
  de validações fica guardado em `validacoes`.

### D8 — Estados e fechamento da requisição
- **Contexto:** a entidade Requisição tinha data de conclusão, mas nenhum fluxo concluía a requisição, e não
  havia como recusar um pedido.
- **Decisão:** status `ABERTA`, `CONCLUIDA`, `REJEITADA`. Ao aprovar um sinal, as requisições `ABERTA` com
  `expressao` igual à `palavra` (sem diferenciar maiúsculas) viram `CONCLUIDA` com `sinalId`, e cada autor
  recebe `SINAL_CRIADO`. O ADMIN também conclui ou rejeita à mão (`POST /api/requisicoes/:id/decisao`),
  gerando `REQUISICAO_CONCLUIDA` ou `REQUISICAO_REJEITADA`.
- **Consequência:** surge o RF-20 (ADMIN gere requisições). A comparação automática é exata (só ignora
  maiúsculas): "sapo" e "sapos" não casam; esses casos ficam para a decisão manual.

### D9 — Sentido é um sinal próprio; variação regional é `variantes`
- **Contexto:** o diagrama original usava `numeroVariante` no Sinal, misturando dois conceitos: sentidos
  diferentes da mesma palavra (RNF-16) e variações regionais do mesmo sinal (RF-2).
- **Decisão:** cada sentido é um registro em `sinais`, diferenciado pelo campo `sentido`. Variação regional é
  um registro em `variantes`, ligado ao sinal, com `regiao_origem`.
- **Consequência:** a busca por "banco" mostra um item por sentido (Banco¹ assento, Banco² instituição financeira, D21). O filtro `regiao` da busca usa
  `variantes.regiao_origem`.

### D10 — Login com e-mail e senha (JWT)
- **Contexto:** o documento não tinha requisito nem caso de uso de login, embora todas as permissões
  dependam de saber quem é o usuário.
- **Decisão:** `POST /api/auth/login` devolve um JWT; as rotas protegidas exigem `Authorization: Bearer <jwt>`.
  Usuário removido não faz login.
- **Consequência:** novo RF-19 e UC-03. Ver também S8.

### D11 — 2FA simulado
- **Contexto:** o RNF-12 exige 2FA para atualizar o cadastro, mas o protótipo não tem serviço de e-mail ou SMS.
- **Decisão:** `POST /api/usuarios/eu/2fa` gera um código de 6 dígitos válido por 5 minutos e o devolve na
  própria resposta (`codigoDemo`). `PUT /api/usuarios/eu` exige esse código em `codigo2fa`.
- **Consequência:** o fluxo de 2FA é demonstrável, mas não é um segundo fator de verdade: quem tem o token
  também recebe o código. O RNF-12 fica **parcial**.

### D12 — Notificações só in-app
- **Contexto:** o design original previa fila de mensagens e envio por e-mail e in-app.
- **Decisão:** notificações são linhas na tabela `notificacoes`, lidas por `GET /api/notificacoes` e
  marcadas com `POST /api/notificacoes/:id/lida` e `POST /api/notificacoes/lidas`.
- **Consequência:** o usuário só vê a notificação quando abre a aplicação (tela `/notificacoes`). Ver S3 e S5.

### D13 — Quem recebe aviso de atualização e exclusão
- **Contexto:** o RF-9 diz que AO, PS e PROF "devem receber notificações sobre a atualização e/ou exclusão de
  sinais", sem dizer quais usuários.
- **Decisão:** `PUT` em sinal `APROVADO` gera `SINAL_ATUALIZADO` e `DELETE` em sinal `APROVADO` gera
  `SINAL_EXCLUIDO`, para todos os usuários ativos que não são ADMIN.
- **Consequência:** regra simples, sem "seguir" sinais. Com muitos usuários, cada edição gera uma linha por
  usuário; aceitável no protótipo.

### D14 — `midias.papel` inclui `LOCALIZACAO_CORPORAL`
- **Contexto:** o RF-1 pede localização corporal, mas o enum original `TipoImagem` só tinha `OBJETO`,
  `CONFIGURACAO_MAO` e `ESCRITA_SINAIS`.
- **Decisão:** uma única tabela `midias`, com `tipo` (`VIDEO`, `AUDIO`, `IMAGEM`) e `papel` (`SINAL`,
  `DESCRICAO`, `EXEMPLO`, `OBJETO`, `CONFIGURACAO_MAO`, `LOCALIZACAO_CORPORAL`, `ESCRITA_SINAIS`).
  A localização corporal também existe como texto (`localizacao_corporal`) em `sinais` e `variantes`.
- **Consequência:** as subclasses `Video`, `Audio` e `Imagem` do diagrama original viram um campo `tipo`.
  A duração de vídeo e áudio deixa de ser guardada; guarda-se `tamanho_bytes`.

### D15 — Exclusão lógica de sinal e de cadastro
- **Contexto:** RNF-2 e RNF-3 pedem rastreabilidade e LGPD.
- **Decisão:** `DELETE /api/sinais/:id` marca `status = REMOVIDO`; `DELETE /api/usuarios/eu` marca
  `removido = true`. Nada é apagado do banco.
- **Consequência:** sinais removidos somem da busca e usuários removidos não fazem login, mas os dados
  continuam no banco (e os arquivos em `backend/uploads/`). Uma política de anonimização para LGPD fica fora
  do protótipo.

---

## Decisões da segunda e da terceira rodada (D16–D21)

### D16 — Tema escuro como padrão, alto contraste mantido
- **Contexto:** o grupo pediu um modo escuro. O RF-18 exige alto contraste para usuários com baixa visão.
- **Decisão:** o tema padrão é escuro ("lousa": fundo verde-ardósia, texto cor de giz, um acento amarelo) e
  substitui o tema claro. O modo de alto contraste continua, com botão no cabeçalho e preferência salva.
- **Consequência:** não existe mais tema claro. O tema escuro mantém contraste de texto acima de 4,5:1
  (medido; o mais fraco é 5,63:1), e o alto contraste segue cobrindo o RF-18.

### D17 — Vídeos de exemplo da base MINDS-Libras
- **Contexto:** os vídeos de exemplo eram cartões de 2 segundos com o nome da palavra.
- **Decisão:** usar a base pública MINDS-Libras (UFMG, DOI 10.5281/zenodo.2667329), Sinalizador 7, primeira
  gravação de cada um dos 20 sinais, recomprimida para H.264 720p sem áudio.
- **Consequência:** a licença CC BY 4.0 permite redistribuir com crédito; o crédito está no rodapé da
  interface, no README e em `backend/db/seed-media/minds/LICENCA.md`. A base V-LIBRASIL (UFPE), com mais
  termos, foi descartada porque suas condições de uso proíbem redistribuição sem permissão.

### D18 — Descrições de exemplo escritas por observação dos vídeos (revista na terceira rodada)
- **Contexto:** a base MINDS-Libras traz só o vídeo e a palavra, sem descrição de mão, lugar no corpo ou
  movimento, e ninguém do grupo é especialista em Libras. Na segunda rodada a descrição dizia só o
  significado e os campos de articulação ficavam vazios, o que deixava o RF-1 sem demonstração.
- **Decisão:** cada um dos 20 sinais da base tem uma descrição em duas partes: o significado da palavra e
  "Como é o sinal", escrita observando 18 quadros do vídeo (mão usada, forma, lugar no corpo, movimento).
  `localizacaoCorporal` e `possuiMovimentacao` vêm da mesma observação. A confiança de cada descrição foi
  registrada: 1 alta (Vontade), 18 média e 1 baixa (Aproveitar).
- **Consequência:** os campos de articulação aparecem preenchidos na busca e na ficha, e a busca por texto
  passa a encontrar palavras dessas descrições (por exemplo, "mão"). Nenhuma descrição foi revista por
  especialista: são material de demonstração, não referência sobre Libras, e precisam de revisão antes de
  qualquer uso real.

### D19 — Áudio de narração em voz sintética
- **Contexto:** o RF-1 pede vídeo com áudio de narração para acessibilidade, e os vídeos da base são mudos.
- **Decisão:** cada sinal da base ganha uma mídia `AUDIO` com papel `SINAL`: a palavra, o significado e a
  descrição do sinal lidos por voz sintética (Piper, voz `pt_BR-faber-medium`, licença CC0).
- **Consequência:** a ficha do sinal tem narração (20 áudios; Banco "assento" não tem). A licença CC0
  permite redistribuir sem restrição. A qualidade da voz não foi avaliada: ninguém do grupo ouviu as
  narrações, só se conferiu que o áudio toca.

### D20 — Variantes regionais de demonstração
- **Contexto:** o filtro por região (RF-6) e as variantes (RF-2) precisavam de dados para serem vistos
  funcionando, mas a base não informa a região de nenhuma gravação.
- **Decisão:** três sinais (Amarelo, Banheiro, Sapo) ganham uma variante com região (Sul, Nordeste,
  Sudeste). O vídeo é outra gravação do mesmo sinal pela mesma pessoa, e a descrição da variante diz que é
  dado de demonstração.
- **Consequência:** o filtro por região e a seção de variantes podem ser demonstrados. As regiões são
  atribuídas, não observadas: o grupo não afirma que esses sinais são as variantes dessas regiões, e a
  tela repete o aviso.

### D21 — Dois sentidos de "Banco", um sem gravação
- **Contexto:** o RNF-16 (cada sentido é um sinal próprio) precisava de um exemplo, e a base só tem um
  sinal para "Banco" (instituição financeira).
- **Decisão:** o seed tem "Banco" com sentido "instituição financeira", com o vídeo real, e "Banco" com
  sentido "assento", cujo vídeo é um cartão de texto avisando que o sinal ainda não foi gravado. O vídeo do
  sentido financeiro não é reaproveitado, porque são sinais diferentes.
- **Consequência:** a busca por "banco" mostra os dois sentidos numerados (Banco¹ e Banco²). O sentido
  "assento" fica sem vídeo real, sem narração e sem descrição de articulação até alguém gravar o sinal.

---

## Simplificações do protótipo frente ao design original (S1–S10)

O Design do Sistema original descreve uma implantação de produção. O protótipo mantém a **arquitetura em
camadas sobre cliente-servidor** (cliente web, API REST com Interface, Aplicação e Persistência,
PostgreSQL), que é o padrão arquitetural escolhido pelo grupo, e corta a infraestrutura em volta.
O diagrama está em [`../diagramas/atualizados/arquitetura.md`](../diagramas/atualizados/arquitetura.md).

### S1 — Sem balanceador de carga
- **Contexto:** o balanceador sustentaria a operação 24/7 com 99% de disponibilidade (RNF-8, RNF-9).
- **Decisão:** uma única instância da API Express na porta 3001; o cliente fala direto com ela (pelo proxy do Vite).
- **Consequência:** RNF-8 e RNF-9 **não são demonstráveis** no protótipo. A API não guarda estado de sessão
  (JWT, S8), então colocar um balanceador depois não exige mudar o código.

### S2 — Mídia em disco local, upload pela própria API
- **Contexto:** o design previa storage de mídia + CDN, upload direto do cliente por URL assinada e
  reprodução por streaming, sem passar arquivos pela API.
- **Decisão:** o ADMIN envia cada arquivo para `POST /api/midias` (multer), que grava em `backend/uploads/`
  e devolve a URL. Os arquivos são servidos pela própria API em `/uploads/...`. O banco guarda só a URL (RNF-5).
- **Consequência:** RNF-5 mantido. RNF-14 fica **parcial**: há entrega de arquivo estático, mas sem CDN; os
  arquivos grandes passam pela API. Limites de tamanho (RNF-18) protegem o servidor.

### S3 — Sem fila de mensagens
- **Contexto:** o design previa API publicando eventos numa fila (Redis ou RabbitMQ) e um serviço de
  notificações consumindo de forma assíncrona.
- **Decisão:** a notificação é gravada em `notificacoes` na mesma operação que a gera (aprovar, reprovar,
  editar, excluir, decidir requisição ou cadastro).
- **Consequência:** mais simples e consistente (a notificação existe se a operação existiu). Se a operação
  gerar muitas notificações (D13), ela fica mais lenta; a fila volta a fazer sentido em produção.

### S4 — Sem APIs externas de verificação de comprovante
- **Contexto:** o módulo de Verificação de Credenciais consultaria APIs de diplomas e laudos.
- **Decisão:** substituído pela análise manual do ADMIN (D2). O comprovante é guardado como arquivo e o ADMIN
  o abre pela URL.
- **Consequência:** sem dependência externa; o RNF-15 original foi substituído.

### S5 — Sem e-mail nem SMS
- **Contexto:** notificações por e-mail e 2FA normalmente dependem de um canal externo.
- **Decisão:** notificações só in-app (D12) e código 2FA devolvido na resposta (D11).
- **Consequência:** nada sai da máquina local. O 2FA é uma demonstração do fluxo, não segurança real.

### S6 — Sem logs e monitoramento dedicados
- **Contexto:** o design previa uma camada transversal de logs e monitoramento (RNF-10).
- **Decisão:** o contrato não define rotina de logs nem verificação de disponibilidade.
- **Consequência:** RNF-10 fica **fora do escopo do protótipo**. O que existir de log será a saída do
  console do backend.

### S7 — SQL puro com `pg`, sem ORM
- **Contexto:** a camada de Persistência do design isola o acesso ao PostgreSQL.
- **Decisão:** repositórios escritos com SQL e o driver `pg`. O schema fica em `backend/db/schema.sql`.
- **Consequência:** o SQL fica visível e fácil de conferir contra o modelo; mudanças de schema são manuais.

### S8 — Autenticação stateless com JWT e RBAC por middleware
- **Contexto:** o design pede RBAC (RNF-13) centralizado na camada de Aplicação.
- **Decisão:** o login gera um JWT (D10). Um middleware lê o token e aplica a tabela de permissões do
  contrato antes de cada rota (nos diagramas de sequência, o participante `ControleAcesso`).
- **Consequência:** a mesma regra vale para qualquer cliente. Não há revogação de token antes da expiração:
  um usuário promovido ou removido pode precisar entrar de novo para o token refletir a mudança.

### S9 — Execução local, sem HTTPS
- **Contexto:** o design previa comunicação HTTPS entre cliente e servidor.
- **Decisão:** tudo roda em `localhost` (frontend 5173, backend 3001, banco 5432 em Docker).
- **Consequência:** adequado para demonstração; em produção, HTTPS é obrigatório porque o JWT e a senha
  trafegam nas requisições.

### S10 — Testes automatizados só no backend
- **Contexto:** o contrato define `node:test` + `supertest` para o backend (`npm test`) e não define testes
  de frontend.
- **Decisão:** a verificação automática cobre a API; a interface é verificada manualmente.
- **Consequência:** requisitos de interface (RF-18, RNF-6, RNF-11, RNF-17) dependem de verificação manual,
  registrada no relatório.
