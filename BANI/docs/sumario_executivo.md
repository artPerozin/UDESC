Este trabalho modela o banco de dados de uma **plataforma de compra de ingressos** online, na qual organizadores divulgam eventos (shows, peças de teatro, jogos e festivais) e clientes compram seus ingressos.

**Contexto.** Hoje a venda de ingressos exige controlar, ao mesmo tempo, quem organiza o evento, onde ele acontece, quantas pessoas cabem em cada área do local e quanto já foi vendido. Uma plataforma que centraliza esses dados evita vendas acima da capacidade e permite ao organizador acompanhar a receita de cada evento.

**Pessoas envolvidas.** Toda pessoa cadastrada é um *usuário* com nome, e-mail único e senha. Um usuário é **ou** *cliente* (com CPF e data de nascimento) **ou** *organizador* (com CNPJ e razão social); nunca os dois. Só clientes compram, e só organizadores criam eventos.

**Locais e eventos.** Um *local* (arena, teatro, estádio) tem nome, endereço e cidade, e é dividido em *setores* (pista, camarote, plateia), cada um com sua capacidade; um setor só existe dentro de um local. Cada *evento* tem título, descrição e classificação etária, pertence a uma *categoria* (show, teatro, esporte), a um organizador e a um local. Um evento pode ter várias *sessões*, cada uma com data e hora próprias.

**Oferta de ingressos.** Para cada sessão, o organizador define, por setor, os *tipos de ingresso* à venda (inteira, meia, VIP), informando preço e quantidade disponível. O tipo de ingresso é, portanto, o vínculo entre uma sessão e um setor e carrega seus próprios dados.

**Compra.** O cliente abre um *pedido*, que pode usar um *cupom* de desconto (código, percentual e validade), e escolhe os ingressos; cada *ingresso* vendido é uma unidade com código único, vinculada a um tipo de ingresso. O pedido passa pelos estados *pendente*, *pago* ou *cancelado* e é quitado por um ou mais *pagamentos* (Pix, cartão ou boleto), cada um com valor e data.

**Regras de negócio principais.**

- Um tipo de ingresso não pode vender mais unidades do que a quantidade definida; ingressos de pedidos cancelados voltam ao estoque.
- Não se vende ingresso de uma sessão que já ocorreu.
- Preços não podem ser negativos e quantidades devem ser positivas.
- O total de um pedido é a soma dos preços de seus ingressos menos o desconto do cupom.

**Perguntas que o banco deve responder.** Quais ingressos foram vendidos, para qual evento, sessão e cliente? Quais eventos arrecadaram acima da média? Quantos ingressos ainda restam em cada tipo? Quanto cada organizador faturou?

**Escopo da aplicação.** A aplicação desktop (Python, Tkinter e PostgreSQL, sem ORM) permite inserir, remover e listar as tuplas das 13 tabelas e executar duas consultas: uma junção que lista os ingressos vendidos e uma subconsulta com agregação que lista os eventos com receita acima da média. Ficam fora do escopo pagamento real, envio de e-mail e mapa de assentos numerados.
