# Telas do protótipo — Dicionário de Libras

Este documento mostra o protótipo funcionando, tela por tela, para quem não o viu rodar.
Cada foto vem acompanhada do que a tela faz, do que a pessoa pode fazer ali, do que acontece depois
e de quais requisitos ela atende. Os números de requisito (RF, RNF) são os de [`REQUISITOS.md`](REQUISITOS.md);
as decisões (D, E) são as de [`CONTRATO.md`](CONTRATO.md) e [`DECISOES.md`](DECISOES.md).

## Como ler

O protótipo é um dicionário web de Libras. Há cinco visões, uma para quem não entrou e uma para cada
papel de usuário:

- **Visitante**: ainda sem conta ou sem login.
- **Aluno Ouvinte (AO)**: consulta sinais, pede sinais novos e recebe avisos.
- **Pessoa Surda (PS)** e **Professor (PROF)**: o mesmo que o AO e, além disso, validam sinais novos.
- **Administrador (ADMIN)**: cadastra, edita e exclui sinais, valida sinais de outras pessoas, decide
  requisições e aprova cadastros de PS e PROF.

Há ainda um caso intermediário: a **conta com comprovante pendente**. Quem se cadastra como PS ou PROF
começa como AO e só muda de papel quando um administrador aprova o comprovante (D2, D3).

As fotos foram tiradas em 01/12/2026, com os dados de exemplo do seed, em 1280 px de largura,
página inteira e tema escuro, salvo onde a legenda diz outra coisa. Os usuários de exemplo são
Mariana Costa (`admin@libras.dev`, ADMIN), Rafael Souza (`admin2@libras.dev`, ADMIN),
Carla Mendes (`prof@libras.dev`, PROF), Daniela Ribeiro (`surda@libras.dev`, PS),
Lucas Oliveira (`aluno@libras.dev`, AO) e Juliana Ferreira (`pendente@libras.dev`, AO que pediu PROF).

> **Sobre os dados de exemplo.** Os vídeos são gravações reais da base MINDS-Libras (UFMG, CC BY 4.0, D17),
> todas da mesma pessoa. Todo o resto é material de demonstração preparado pelo grupo e **não deve ser lido
> como referência sobre Libras**: as descrições de "como é o sinal" foram escritas observando quadros dos
> vídeos, sem revisão de especialista (D18); a narração em áudio é voz sintética (D19); as regiões das
> variantes foram atribuídas para demonstrar o filtro, porque a base não informa região (D20); e o
> sentido "assento" de Banco não tem gravação, só um cartão de texto (D21). Cada tela em que isso aparece
> repete o aviso.

### Tela × quem acessa

| Tela (rota) | Visitante | AO | PS | PROF | ADMIN | Fotos |
|---|---|---|---|---|---|---|
| Entrar (`/login`) | sim | — | — | — | — | 01 |
| Criar conta (`/cadastro`) | sim | — | — | — | — | 02, 03 |
| Buscar sinais (`/`) | — | sim | sim | sim | sim (vê todos os status) | 10, 11, 12, 18, 20, 40, 60, 70 |
| Detalhe do sinal (`/sinais/:id`) | — | sim | sim | sim | sim (com validações) | 13, 46, 61, 62, 71 |
| Requisições (`/requisicoes`) | — | sim | sim | sim | — | 14, 32 |
| Notificações (`/notificacoes`) | — | sim | sim | sim | sim | 15, 50 |
| Perfil (`/perfil`) | — | sim | sim | sim | sim | 16, 19, 51 |
| Validar sinais (`/validacao`) | — | — | sim | sim | sim | 21, 30, 31, 47 |
| Sinais, novo, editar, variante, exemplo (`/admin/sinais`) | — | — | — | — | sim | 41 a 45 |
| Requisições de todos (`/admin/requisicoes`) | — | — | — | — | sim | 48 |
| Cadastros de PS e PROF (`/admin/cadastros`) | — | — | — | — | sim | 49 |
| Página não disponível (qualquer rota sem permissão) | — | sim | sim | sim | — | 17 |

Em todas as telas o cabeçalho fica numa faixa só, com o nome do dicionário à esquerda, o menu do papel,
o botão **Alto contraste** e o sino de **Notificações** com o número de avisos não lidos. O rodapé traz o
crédito dos vídeos (MINDS-Libras, licença CC BY 4.0, DOI da base).

---

## 1. Visitante

### 1.1 Entrar

![Tela de login em tema escuro: título "Entrar", campos E-mail e Senha, botão amarelo Entrar e link "Criar uma conta"](telas/01-visitante-login.png)

Primeira tela de quem abre o sistema. A pessoa informa e-mail e senha e clica em **Entrar**. Se os dados
conferem, o sistema abre a busca de sinais com o menu do papel da pessoa; se não conferem, ou se a conta foi
excluída, aparece uma mensagem de erro e ela continua nesta tela. Quem ainda não tem conta segue pelo link
**Criar uma conta**. No cabeçalho já existe o botão de alto contraste, para quem precisa dele antes de entrar.

Atende RF-19 (login com e-mail e senha, D10). A senha é guardada como hash (RNF-1).

### 1.2 Criar conta

![Formulário "Criar conta" com Nome, E-mail, Senha (mínimo de 6 caracteres), Data de nascimento e a escolha do tipo de usuário, com Aluno Ouvinte marcado](telas/02-visitante-cadastro.png)

A pessoa informa nome, e-mail, senha (mínimo de 6 caracteres) e data de nascimento e escolhe o tipo de
usuário: **Aluno Ouvinte**, **Pessoa Surda** ou **Professor**. Cada opção explica em uma linha o que exige.
Com Aluno Ouvinte marcado (como na foto), basta clicar em **Criar conta**: a conta nasce como AO e a pessoa
já entra no dicionário. Um e-mail já cadastrado é recusado.

O campo de data aparece no formato do navegador (na foto, `mm/dd/yyyy`, porque o navegador estava em inglês);
é um campo nativo e não foi traduzido pela aplicação (limitação registrada no relatório).

Atende RF-11 e RF-12 (cadastro com nome, e-mail, senha, data de nascimento e tipo de usuário).

### 1.3 Criar conta como Professor

![O mesmo formulário com Professor marcado: aparece um aviso de que a conta começa como Aluno Ouvinte e o campo "Comprovante: Diploma ou certificado" com o botão Escolher arquivo](telas/03-visitante-cadastro-professor.png)

Ao marcar **Professor**, o formulário mostra dois elementos novos. O primeiro é um aviso: a conta começa
como Aluno Ouvinte e só passa a Professor depois que um administrador aprovar o comprovante, e a pessoa
recebe uma notificação com a decisão. O segundo é o campo **Comprovante: Diploma ou certificado**, com o
seletor de arquivo próprio da aplicação (PDF, PNG ou JPG, até 5 MB). Para **Pessoa Surda** o campo pede o
laudo médico. Sem comprovante, ou com arquivo fora do formato ou do tamanho, o cadastro é recusado.

Depois de criar a conta, a pessoa entra como AO e vê o aviso de "cadastro em análise" (seção 3), e o
comprovante aparece para os administradores em Cadastros (foto 49).

Atende RF-13 e RF-14 (comprovante de PS e PROF), D2 e D3 (análise manual; enquanto isso, a conta é AO) e
RNF-18 (limites de arquivo).

---

## 2. Aluno Ouvinte

Visão de Lucas Oliveira (`aluno@libras.dev`). O menu tem **Dicionário**, **Requisições**, **Perfil** e
**Sair**. É a visão mais simples e serve de base para as outras: as telas desta seção aparecem também para
PS, PROF e ADMIN, e nas seções seguintes só se descreve o que muda.

### 2.1 Buscar sinais

![Busca de sinais com 18 resultados em duas colunas; cada item tem uma miniatura em vídeo, a palavra, o tipo, a tradução em inglês e o começo da descrição](telas/10-ao-busca.png)

Tela inicial depois do login. No alto ficam os filtros: **Palavra ou descrição** (texto livre), **Tipo**
(substantivo, verbo, adjetivo etc.) e **Região** (texto livre, por exemplo "Sul"), e o botão **Buscar**.
Sem filtro, a lista mostra todos os sinais publicados: na foto, 18. Cada verbete tem a miniatura do vídeo do
sinal, a palavra, o sentido (em itálico, quando a palavra tem mais de um), o tipo, a tradução em inglês, a
região da variante quando houver ("Variante: Sul") e o começo da descrição. Clicar num verbete abre o
detalhe (2.4).

Como todos os vídeos da base começam com a pessoa parada, as miniaturas paradas parecem iguais; o sinal
aparece quando o vídeo da miniatura toca, ao passar o mouse (ver seção 8). O primeiro verbete aparece
destacado na foto porque o cursor estava sobre ele.

A busca por texto procura na palavra e na descrição, inclusive no trecho "Como é o sinal" (buscar "mão"
encontra os sinais cuja descrição fala da mão). Para o Aluno Ouvinte a lista só tem sinais **aprovados**:
sinais em validação ou reprovados não aparecem (D4). Por isso o AO vê 18 sinais e o administrador vê 21 (foto 40).

*Dados de demonstração:* os textos "Como é o sinal" foram escritos pelo grupo a partir de quadros dos
vídeos, sem revisão de especialista em Libras (D18).

Atende RF-6 (consulta por palavra, descrição, tipo e região) e D4. A miniatura em vídeo usa o campo
`videoUrl` do resumo do sinal (E6).

### 2.2 Uma palavra, dois sentidos

![Busca por "banco" com dois resultados: Banco¹ (assento), com um cartão de texto no lugar do vídeo, e Banco² (instituição financeira), com o vídeo](telas/11-ao-busca-dois-sentidos.png)

Busca por "banco". A palavra tem dois sentidos e cada um é um sinal próprio, numerado: **Banco¹ — assento**
e **Banco² — instituição financeira**. É assim que o sistema trata palavras com mais de um significado:
cada sentido tem vídeo, descrição e validação próprios, e a busca mostra todos (RNF-16, D9).

*Dado de demonstração:* o sentido "assento" não tem gravação na base MINDS-Libras. A miniatura é um
cartão de texto que diz "Sinal de exemplo ainda sem gravação", e a descrição repete o aviso (D21). O vídeo
do sentido financeiro não foi reaproveitado, porque são sinais diferentes.

### 2.3 Filtro por região

![Busca com o filtro Região preenchido com "Sul": um resultado, Amarelo, com a etiqueta "Variante: Sul"](telas/12-ao-busca-regiao.png)

Com **Região** = "Sul", a lista mostra só os sinais que têm uma variante regional dessa região: aqui,
**Amarelo**, com a etiqueta "Variante: Sul". O filtro procura nas variantes cadastradas para cada sinal.

*Dado de demonstração:* a base MINDS-Libras não informa região. As três variantes do seed (Amarelo/Sul,
Banheiro/Nordeste, Sapo/Sudeste) são outra gravação do mesmo sinal pela mesma pessoa, com uma região
atribuída só para mostrar o filtro funcionando (D20). **O grupo não afirma que esses sinais são as
variantes dessas regiões.**

Atende RF-6 (filtro por região) e RF-2 do lado da consulta.

### 2.4 Detalhe do sinal

![Página do sinal Amarelo: vídeo grande à esquerda, player de áudio de narração abaixo, e à direita a descrição em dois parágrafos, localização corporal e movimentação; abaixo, a variante regional Sul com vídeo e o aviso de dado de demonstração, e a seção Exemplos vazia](telas/13-ao-sinal.png)

Ficha completa de um sinal, aberta a partir da busca. Mostra:

- o **vídeo do sinal**, com controles de reprodução, e abaixo o **áudio de narração**, que lê a palavra, o
  significado e a descrição do sinal (para acessibilidade);
- a palavra, o tipo e a tradução em inglês;
- a **descrição** em dois parágrafos: primeiro o significado da palavra, depois "Como é o sinal";
- **localização corporal** e se o sinal **possui movimentação**;
- as **variantes regionais**, cada uma com vídeo, região e descrição;
- os **exemplos** de uso (Amarelo não tem nenhum; no seed, Aluno, Banheiro, Medo e Cinco têm uma frase de
  exemplo cada, sem vídeo);
- quem criou o sinal e quando.

O link **Voltar para a busca** retorna à lista. O áudio de Amarelo tem 16,6 s e tocou sem erro
na verificação.

*Dados de demonstração:* a descrição "Como é o sinal", a localização corporal e a movimentação vêm da
observação de quadros do vídeo, sem especialista (D18); a narração é voz sintética e ninguém do grupo a
ouviu para avaliar a qualidade (D19); a variante "Sul" é dado de demonstração, e o próprio texto da
variante diz isso (D20).

Atende RF-6 (acesso aos mesmos campos da criação), RF-2 (variantes) e RF-3 (exemplos). O vídeo e o áudio
são arquivos servidos pela API e o banco guarda só o endereço (RNF-5, RNF-14 parcial).

### 2.5 Requisições

![Tela "Requisições de sinais": à esquerda o formulário "Pedir um sinal" com Expressão (0 de 128 caracteres) e Descrição (0 de 256), à direita "Minhas requisições" com Amarelo rejeitada e resposta do administrador, e Vacina aberta](telas/14-ao-requisicoes.png)

Para pedir um sinal que ainda não existe. À esquerda, o formulário: **Expressão** (até 128 caracteres) e
**Descrição** do contexto de uso (até 256), com contadores; **Enviar requisição** grava o pedido como
**Aberta**. À direita, **Minhas requisições**, com o estado de cada pedido:

- **Vacina — Aberta**: aguardando. Há um sinal "Vacina" em validação; quando ele for aprovado, esta
  requisição passa sozinha a **Concluída** e o aluno recebe um aviso (D8).
- **Amarelo — Rejeitada**: o administrador recusou o pedido e a resposta dele aparece logo abaixo
  ("O sinal de amarelo já está no dicionário").

Atende RF-7 (requisitar sinal), RF-22 (aviso da decisão) e D8 (requisição aberta, concluída ou rejeitada).

### 2.6 Notificações

![Tela de notificações com duas não lidas, "Sinal atualizado" e "Requisição rejeitada", cada uma com link e botão Marcar como lida, e a seção Lidas vazia](telas/15-ao-notificacoes.png)

Avisos do sistema para o usuário, mais recentes primeiro, separados em **Não lidas** e **Lidas**. Cada aviso
tem título, texto, data e hora, um link para o que ele trata (**Ver sinal**, **Ver requisições**) e o botão
**Marcar como lida**; **Marcar todas como lidas** limpa a lista de uma vez. O número no sino do cabeçalho
acompanha as não lidas.

Na foto, o aluno tem dois avisos: um sinal que ele pode consultar foi atualizado (todo AO, PS e PROF ativo
recebe esse aviso quando um sinal publicado muda, D13) e a decisão sobre a requisição "Amarelo".
Os avisos ficam só dentro da aplicação; não há e-mail (D12).

Atende RF-9 (aviso de sinal atualizado ou excluído), RF-10 (aviso de sinal requisitado que foi aprovado) e
RF-22 (aviso das decisões).

### 2.7 Perfil

![Tela "Seu perfil": quadro Seus dados (Lucas Oliveira, Aluno Ouvinte), quadro Comprovante com a escolha entre Pessoa Surda e Professor e o envio de arquivo, quadro Atualizar dados com Nome, E-mail, Nova senha e o botão "Pedir código de confirmação", e a área Excluir conta](telas/16-ao-perfil.png)

A tela reúne quatro coisas:

1. **Seus dados**: nome, e-mail, data de nascimento e tipo de conta.
2. **Atualizar dados**: nome, e-mail e nova senha (opcional). Para salvar, a pessoa clica em **Pedir código
   de confirmação** e confirma com o código de 6 dígitos (2FA). No protótipo o código aparece na própria
   tela, porque não há envio por e-mail ou SMS (D11); o fluxo não foi fotografado (seção 8).
3. **Comprovante**: o AO pode pedir para virar Pessoa Surda ou Professor a qualquer momento. Escolhe o tipo,
   anexa o laudo ou o diploma e clica em **Pedir mudança para Pessoa Surda ou Professor**. A conta continua
   AO até um administrador aprovar.
4. **Excluir conta**: desativa a conta. Os dados ficam guardados por rastreabilidade (exclusão lógica) e a
   pessoa não consegue mais entrar.

Atende RF-17 com RNF-12 (atualização com 2FA simulado), RF-16 com RNF-3 (exclusão lógica), e RF-13/RF-14
pelo caminho de quem já tem conta (UC-15). A troca de papel não é um campo livre: passa sempre pelo
comprovante e pela aprovação do ADMIN.

### 2.8 Página não disponível

![Mensagem "Esta página não está disponível para o seu perfil", com o texto "Seu tipo de conta não dá acesso a esta área" e o link "Voltar ao dicionário"](telas/17-ao-acesso-negado.png)

O que o aluno vê ao digitar o endereço de uma área de administrador (aqui, `/admin/sinais`). A interface
não mostra a tela, e a API também recusa a operação (403), então esconder o menu não é a única proteção.

Atende RNF-13 (permissões por papel, RBAC).

---

## 3. Conta com comprovante pendente

Visão de Juliana Ferreira (`pendente@libras.dev`), que se cadastrou como Professor e ainda espera a
análise do comprovante. Enquanto isso, ela tem exatamente o que o AO tem (D3).

### 3.1 Busca com aviso de cadastro em análise

![Busca de sinais igual à do aluno, com uma faixa no topo: "Seu pedido de cadastro como Professor está em análise. Até um administrador aprovar o comprovante, sua conta funciona como Aluno Ouvinte. Ver situação"](telas/18-pendente-busca.png)

A busca e o menu são os do Aluno Ouvinte (18 sinais, sem o item Validação). A diferença é a faixa no alto
de todas as páginas, que explica a situação e leva ao perfil pelo link **Ver situação**. Quando o
administrador decidir, ela recebe um aviso; se for aprovada, o menu ganha **Validação** sem precisar sair e
entrar de novo (E1).

### 3.2 Perfil com comprovante em análise

![Perfil de Juliana Ferreira, tipo de conta Aluno Ouvinte, quadro Comprovante com situação "Em análise" e tipo solicitado Professor](telas/19-pendente-perfil.png)

O quadro **Comprovante** mostra a situação **Em análise** e o tipo pedido (**Professor**). Enquanto há um
comprovante em análise, o formulário para enviar outro não aparece. Se o administrador rejeitar, o
formulário volta, como na foto 16, com o aviso "Seu último comprovante foi rejeitado", para ela poder reenviar. O resto do perfil é igual ao do AO.

Atende D2 e D3 e a parte "situação do comprovante" do perfil.

---

## 4. Pessoa Surda

Visão de Daniela Ribeiro (`surda@libras.dev`), com o comprovante aprovado.

### 4.1 Busca

![Busca de sinais com os mesmos 18 resultados do aluno; o menu tem o item a mais Validação](telas/20-ps-busca.png)

A busca, o detalhe, as requisições, as notificações e o perfil funcionam como para o Aluno Ouvinte, e a
lista tem os mesmos 18 sinais aprovados (D4). A única diferença visível é o menu, que ganha o item
**Validação**.

### 4.2 Validar sinais (lista)

![Tela "Validar sinais": à direita a lista "Esperando validação" com Esquina e Vacina, cada um com o botão Validar; à esquerda o quadro "Nenhum sinal escolhido"](telas/21-ps-validacao.png)

Sinais novos só entram no dicionário depois de validados por outra pessoa. Esta tela lista, à direita, os
sinais **esperando validação** (Esquina e Vacina, criados pelos dois administradores). Quem pede a lista não
vê os sinais que criou (D5). Ao clicar em **Validar**, o sinal abre à esquerda com o formulário, explicado
na foto 31.

Atende RF-8 (PS valida sinais).

---

## 5. Professor

Visão de Carla Mendes (`prof@libras.dev`), com o comprovante aprovado. O menu é o mesmo da Pessoa Surda.

### 5.1 Validar sinais (lista)

![Mesma tela de validação da Pessoa Surda, com Esquina e Vacina esperando validação](telas/30-prof-validacao.png)

Igual à da Pessoa Surda: PS e PROF têm a mesma permissão de validar. A lista é a mesma porque nenhuma das
duas criou esses sinais.

### 5.2 Validar um sinal

![Sinal Esquina aberto para validação: vídeo, áudio de narração, tipo, descrição, localização corporal e movimentação; link "Abrir ficha completa"; três caixas de critério desmarcadas; campo Comentário obrigatório; "Resultado: reprovar" e o botão vermelho "Reprovar sinal"](telas/31-prof-validacao-sinal.png)

Com o sinal **Esquina** aberto, a validadora vê o vídeo, a narração, o tipo, a descrição, a localização
corporal e a movimentação, e pode abrir a ficha completa. Depois marca os três **critérios de validação**:

- o formato do vídeo é adequado;
- a configuração de mão está correta;
- a comunicação está clara.

O sinal só é aprovado com os três marcados (D6). A tela mostra o resultado enquanto a pessoa marca: na
foto, sem nenhuma caixa marcada, o resultado é **reprovar**, o **Comentário** fica obrigatório (os
administradores recebem esse texto) e o botão é **Reprovar sinal**. Com os três marcados, o botão passa a
aprovar e o comentário deixa de ser obrigatório (esse estado não foi fotografado).

O que acontece depois:

- **Aprovado**: o sinal entra no dicionário. Requisições abertas com a mesma palavra passam a Concluídas e
  quem pediu recebe um aviso (D8; aqui, a requisição "Esquina" de Daniela Ribeiro, foto 48).
- **Reprovado**: o sinal fica Rejeitado e todos os administradores recebem um aviso com o comentário
  (foto 50). O administrador corrige o sinal e ele volta para validação (D7, foto 43).

Uma única validação decide o sinal, e quem criou o sinal não pode validá-lo (D5).

*Dados de demonstração:* a descrição e a localização corporal de Esquina vêm da observação dos quadros do
vídeo, sem especialista (D18).

Atende RF-8 (validação pelos três critérios), RF-10 e RF-21 (avisos depois da decisão) e D5 a D7.

### 5.3 Requisições

![Requisições da professora: formulário "Pedir um sinal" e, em Minhas requisições, "Filho — Concluída", pedido em 21/11/2026, concluído em 29/11/2026, com o link Ver sinal](telas/32-prof-requisicoes.png)

A mesma tela do aluno (2.5), mostrando aqui o terceiro estado de uma requisição: **Filho — Concluída**, com
o link **Ver sinal**, que abre o sinal que atendeu o pedido.

---

## 6. Administrador

Visão de Mariana Costa (`admin@libras.dev`). O menu tem **Dicionário**, **Validação**, **Sinais**,
**Requisições**, **Cadastros**, **Perfil** e **Sair**. Aqui **Requisições** é a lista de pedidos de todos
os usuários, não um formulário: o administrador não faz requisições.

### 6.1 Buscar sinais

![Busca do administrador com 21 sinais; Barulho aparece com a marca Rejeitado, Esquina e Vacina com a marca Em validação](telas/40-admin-busca.png)

A mesma busca, com uma diferença de conteúdo: o administrador vê **todos os sinais** que não foram
excluídos, com o status marcado quando não é aprovado. Na foto, 21 sinais: os 18 aprovados, **Esquina** e
**Vacina** "Em validação" e **Barulho** "Rejeitado". AO, PS e PROF não veem esses três (D4).

### 6.2 Sinais

![Tabela "Sinais" com botão Novo sinal, busca por palavra, abas Todos, Em validação, Aprovados e Rejeitados, e para cada sinal o tipo, o status e as ações Ver, Editar, Adicionar variante, Adicionar exemplo e Excluir](telas/41-admin-sinais.png)

Área de gestão do acervo. Mostra todos os sinais numa tabela, com tipo e status; as abas filtram por status
e a busca, por palavra. Os sentidos aparecem entre parênteses, como "Banco (assento)" e "Banco (instituição
financeira)". Para cada sinal há **Ver** (ficha, foto 46), **Editar** (foto 43), **Adicionar variante**
(foto 44), **Adicionar exemplo** (foto 45) e **Excluir**. **Novo sinal** abre a foto 42.

**Excluir** pede confirmação (não fotografada) e marca o sinal como removido: ele some da busca e da tabela,
mas continua no banco (exclusão lógica). Se o sinal estava publicado, AO, PS e PROF recebem um aviso (D13).

Atende RF-5 e RNF-2 (exclusão lógica) e dá acesso a RF-1 a RF-4.

### 6.3 Novo sinal

![Formulário "Novo sinal" com aviso de que o sinal fica em validação; à esquerda Palavra, Sentido (opcional), Tradução em inglês, Tipo, Descrição em português, Localização corporal (opcional) e Possui movimentação; à direita os envios de arquivo: vídeo do sinal, áudio de narração, descrição em vídeo e em áudio, e imagens do objeto, configuração de mão, localização corporal e escrita de sinais](telas/42-admin-novo-sinal.png)

Formulário de criação. À esquerda, os dados: **Palavra**, **Sentido** (opcional; usado quando a mesma
palavra tem mais de um significado), **Tradução em inglês**, **Tipo**, **Descrição em português**,
**Localização corporal** (opcional) e **Possui movimentação das mãos**. À direita, os arquivos, cada um
com o formato e o tamanho aceitos: o **vídeo do sinal** (obrigatório, MP4 ou WebM, até 10 MB), o áudio de
narração, a descrição em vídeo e em áudio, e as imagens do objeto, da configuração de mão, da localização
corporal e da escrita de sinais (opcionais, até 5 MB). Um arquivo fora do formato ou acima do limite é
recusado com mensagem.

O aviso no topo diz o que acontece ao clicar em **Criar sinal**: o sinal nasce **Em validação** e só
aparece no dicionário depois que outra pessoa o aprovar. Exemplos de uso são adicionados depois, pela
foto 45.

Atende RF-1 (criação com todos os campos pedidos), D14 (imagem de localização corporal), RNF-5 (o banco
guarda só o endereço dos arquivos) e RNF-18 (limites de mídia).

### 6.4 Editar um sinal rejeitado

![Formulário "Editar sinal" para Barulho, com o quadro "Status atual: Rejeitado" e o comentário da validação reprovada; os campos preenchidos, o vídeo barulho.mp4 e o áudio barulho.mp3 com botões Trocar arquivo e Remover](telas/43-admin-editar-rejeitado.png)

O mesmo formulário da criação, preenchido. A foto mostra o caso mais importante: **Barulho**, reprovado na
validação. O quadro no topo mostra o status atual e o comentário de quem reprovou ("Não consegui confirmar
a clareza do sinal só com este vídeo; peço outra gravação para comparar") e avisa que, ao salvar, o sinal
volta para validação. Os arquivos já enviados aparecem com nome e tamanho e podem ser trocados ou removidos.

Depois de **Salvar alterações**, Barulho volta a "Em validação" e reaparece na lista de quem pode validá-lo
(D7). Editar um sinal já aprovado não exige nova validação (E5, limitação conhecida); nesse caso AO, PS e
PROF recebem o aviso "Sinal atualizado" (D13).

Atende RF-4 (atualizar sinal) e D7 (corrigir e reenviar).

### 6.5 Adicionar variante

![Formulário "Adicionar variante" para o sinal Amarelo, com a variante já cadastrada (Sul, com o aviso de dado de demonstração), os campos Região de origem, Descrição, Localização corporal e Possui movimentação, e os envios de vídeo da variante, áudio, descrição em mídia e imagens](telas/44-admin-variante.png)

Para registrar como o sinal é feito em outra região. No topo, as variantes que o sinal já tem (Amarelo
tem a do Sul). O formulário pede **Região de origem**, **Descrição**, localização corporal e movimentação,
e o **vídeo da variante** (obrigatório), mais áudio, descrição em mídia e imagens opcionais. A nova
variante aparece na ficha do sinal e passa a valer no filtro de região da busca.

*Dado de demonstração:* a variante "Sul" de Amarelo e o texto dela foram criados para demonstrar o filtro;
a base não informa região (D20).

Atende RF-2 (variações regionais) e D9 (variante regional é diferente de sentido).

### 6.6 Adicionar exemplo

![Formulário "Adicionar exemplo" para Amarelo: "Este sinal ainda não tem exemplos", campo Frase em português e envios opcionais de vídeo e áudio de narração do exemplo](telas/45-admin-exemplo.png)

Para acrescentar uma frase de uso do sinal. Pede a **Frase em português** e aceita **vídeo** e **áudio de
narração** do exemplo, ambos opcionais. O exemplo aparece na seção Exemplos da ficha do sinal.

Atende RF-3. O RF-3 original pede vídeo e áudio em todo exemplo; na tela eles são opcionais, e os quatro
exemplos do seed são só frase.

### 6.7 Ficha do sinal com as validações

![Ficha de Barulho vista pelo administrador: marca Rejeitado, botão Editar sinal, vídeo, áudio, descrição e, no fim, a seção Validações com a validação de Carla Mendes (Professor): formato do vídeo Sim, configuração de mão Sim, clareza Não, resultado Reprovado e o comentário](telas/46-admin-sinal-validacoes.png)

A ficha do sinal (2.4) vista pelo administrador tem duas coisas a mais: o status do sinal com o botão
**Editar sinal**, e a seção **Validações**, com o histórico de cada validação: quem validou, com que papel,
quando, os três critérios, o resultado e o comentário. Na foto, Carla Mendes (Professor) reprovou Barulho
porque a clareza não foi confirmada.

O histórico não se perde quando o sinal é corrigido e validado de novo.

Atende RF-8 (registro da validação) e D5 a D7.

### 6.8 Validar sinais

![Tela de validação do administrador com só um sinal esperando: Esquina](telas/47-admin-validacao.png)

A mesma tela de validação de PS e PROF (fotos 21 e 31), mas com **um sinal só**: Esquina. **Vacina** não
aparece porque foi a própria Mariana Costa que o criou, e quem cria não valida (D5). Esquina foi criado
pelo outro administrador, Rafael Souza, então ela pode validá-lo.

### 6.9 Requisições de todos

![Tela "Requisições de sinais" do administrador com abas Abertas, Concluídas, Rejeitadas e Todas; duas requisições abertas, Esquina (pedida por Daniela Ribeiro) e Vacina (pedida por Lucas Oliveira), cada uma com os botões Concluir e Rejeitar](telas/48-admin-requisicoes.png)

Todos os pedidos de sinal, com abas por estado. Cada pedido mostra a expressão, a descrição, quem pediu e
quando. O administrador pode **Concluir** ou **Rejeitar**; os dois abrem um pequeno formulário (não
fotografado) com a escolha do sinal que atende o pedido e uma resposta, ambos opcionais (E4). A resposta
aparece para quem pediu, como na foto 14. Quem pediu recebe um aviso com a decisão. Decidir
de novo um pedido já decidido é recusado (E3).

Os dois pedidos abertos da foto correspondem aos dois sinais em validação: quando Esquina ou Vacina for
aprovado, o pedido correspondente é concluído sozinho, sem passar por esta tela (D8).

Atende RF-20 (gerir requisições), RF-22 (aviso ao solicitante) e D8.

### 6.10 Cadastros de Pessoa Surda e Professor

![Tela "Cadastros de Pessoa Surda e Professor", aba Pendentes, com o pedido de Juliana Ferreira: em análise, papel solicitado Professor, comprovante Diploma ou certificado enviado em 28/11/2026, link "Abrir comprovante (abre em nova aba)" e botões Aprovar cadastro e Rejeitar cadastro](telas/49-admin-cadastros.png)

Onde o administrador confere os comprovantes. Cada pedido mostra a pessoa, o papel pedido, o tipo de
comprovante e a data de envio. **Abrir comprovante** mostra o arquivo numa nova aba. **Aprovar cadastro**
muda o papel da pessoa para o pedido (aqui, Professor) e ela recebe o aviso; **Rejeitar cadastro** mantém a
conta como Aluno Ouvinte, e ela pode enviar outro comprovante pelo perfil. As abas Aprovados e Rejeitados
guardam o histórico.

Atende RF-15 (o administrador confirma o cadastro) e o RNF-15 revisado (análise manual, sem serviço
externo; D2, D3).

### 6.11 Notificações

![Notificações da administradora: uma não lida, "Sinal reprovado: O sinal Barulho foi reprovado", com o comentário do validador](telas/50-admin-notificacoes.png)

A mesma tela de notificações (2.6). O administrador recebe outro tipo de aviso: **Sinal reprovado**, com o
comentário de quem reprovou, para saber o que corrigir. Todos os administradores recebem esse aviso.
Administradores não recebem os avisos de sinal atualizado ou excluído, que são para AO, PS e PROF.

Atende RF-21.

### 6.12 Perfil

![Perfil de Mariana Costa, tipo de conta Administrador, quadro Comprovante com "Administradores não precisam de comprovante", formulário Atualizar dados e área Excluir conta](telas/51-admin-perfil.png)

Igual ao perfil do aluno (2.7), sem o envio de comprovante: o quadro diz que administradores não precisam
de comprovante. O administrador também pode atualizar os dados com 2FA e excluir a própria conta.

---

## 7. Celular e alto contraste

### 7.1 Celular (375 px)

![Busca no celular: cabeçalho compacto com o nome, o ícone de contraste, o sino com 2 e o botão Menu; filtros empilhados; lista de 18 sinais em uma coluna](telas/60-celular-busca.png)

![Ficha de Amarelo no celular: vídeo, áudio, descrição, localização, movimentação e a variante Sul empilhados em uma coluna](telas/61-celular-sinal.png)

![Cabeçalho do celular com o menu aberto: Dicionário, Requisições, Perfil e Sair](telas/62-celular-menu.png)

Em 375 px de largura (tamanho de um celular comum), a interface se reorganiza em uma coluna. O cabeçalho
fica com o nome, o ícone de alto contraste, o sino e o botão **Menu**, que abre os itens do papel (foto 62,
só a área visível). Na busca, os filtros ficam empilhados e os verbetes vêm um embaixo do outro; na ficha
do sinal, vídeo, áudio, descrição e variante também. Não há rolagem horizontal. As fotos são do Aluno
Ouvinte; as telas de administrador não foram fotografadas nessa largura.

Atende RNF-6 e RNF-17 (responsividade) em parte: a largura de celular foi verificada no navegador do
computador, não em aparelhos reais.

### 7.2 Alto contraste

![Busca em alto contraste: fundo preto puro, texto branco, bordas brancas nos campos e etiquetas, sentidos e botão Buscar em amarelo vivo; o botão Alto contraste aparece contornado, indicando que está ligado](telas/70-contraste-busca.png)

![Ficha de Amarelo em alto contraste, com fundo preto, bordas brancas no vídeo e nas divisões](telas/71-contraste-sinal.png)

O botão **Alto contraste** do cabeçalho troca o tema escuro padrão (D16) por um tema de fundo preto puro,
texto branco, bordas brancas em campos, etiquetas e vídeos, e destaques em amarelo vivo. O botão fica
contornado enquanto o modo está ligado. A escolha fica salva no navegador e vale nas próximas visitas.

Atende RF-18 (alto contraste para baixa visão).

---

## 8. O que as fotos não mostram

**Movimento e som.**

- **Miniaturas em vídeo:** na busca, a miniatura de cada verbete toca o vídeo do sinal quando o mouse passa
  por cima ou quando o verbete recebe o foco pelo teclado, exceto se o sistema da pessoa pedir movimento
  reduzido. Parada, ela mostra o primeiro quadro, por isso
  as miniaturas das fotos parecem iguais.
- **Da miniatura ao player:** ao abrir um sinal, a miniatura cresce até virar o vídeo grande da ficha, e
  volta ao tamanho de miniatura pelo link "Voltar para a busca". Pelo botão Voltar do navegador a volta
  não é animada.
- **Itens saindo da lista:** ao validar um sinal, decidir uma requisição ou um cadastro, excluir um sinal ou
  marcar um aviso como lido, o item sai da lista com uma transição curta, para a pessoa ver o que mudou.
  Entre uma página e outra há uma transição suave de troca de tela.
- **Áudio de narração:** voz sintética que lê a palavra, o significado e a descrição do sinal (D19). Ninguém do grupo
  ouviu as narrações para avaliar a qualidade.

**Telas e estados não fotografados.**

- Diálogos de confirmação: excluir sinal, excluir conta, aprovar ou rejeitar cadastro (o diálogo diz o
  que vai acontecer com a conta da pessoa).
- O formulário que abre ao concluir ou rejeitar uma requisição: escolha do sinal que atende o pedido
  (opcional) e resposta ou motivo da rejeição (opcional).
- O código 2FA na tela do perfil (ver abaixo) e o aviso "Seu último comprovante foi rejeitado", que aparece
  no perfil de quem teve o comprovante recusado.
- Mensagens de erro: login com senha errada, e-mail já cadastrado, arquivo acima do limite ou de formato
  errado, requisição com campos vazios, reprovação sem comentário.
- O formulário de validação com os três critérios marcados (resultado "aprovar").
- O aviso "Sinal criado" que chega a quem pediu um sinal quando ele é aprovado.
- A ficha de Banco¹ (assento), com o cartão de texto no lugar do vídeo, e a ficha de um sinal com exemplo.
- As abas de cadastros aprovados e rejeitados e de requisições concluídas e rejeitadas.
- Telas de administrador em 375 px.

**Fluxo de 2FA do perfil.** Para salvar nome, e-mail ou senha, a pessoa clica em **Pedir código de
confirmação**; o sistema gera um código de 6 dígitos, válido por 5 minutos, e, como o protótipo não envia
e-mail nem SMS, mostra o código na própria tela, num aviso "Código de confirmação" (D11). Enquanto o código
está pendente, os campos ficam travados. A pessoa digita o código e confirma. Código errado ou
vencido é recusado. Esse fluxo não foi fotografado; ele demonstra o passo de confirmação, mas não é um
segundo fator de verdade.
