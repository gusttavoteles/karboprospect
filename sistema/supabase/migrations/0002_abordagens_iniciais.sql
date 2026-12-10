-- =====================================================================
-- Karbo Prospec — abordagens iniciais para o teste A/B
-- Rode depois do 0001. Só insere se a tabela estiver vazia.
-- =====================================================================
insert into abordagens (nome, descricao, instrucoes, modelo_texto)
select * from (values
  (
    'A · Direta com prova (Google)',
    'Mostra o dado do Google (avaliações) e oferece o site como solução.',
    'Abra elogiando as avaliações reais do negócio no Google. Diga que o perfil não tem site (ou só tem rede social) e que clientes que procuram no Google acabam indo para o concorrente. Ofereça o Bio Site Profissional da Karbo (domínio .com.br, hospedagem e 6 meses de suporte, pagamento único). Termine com uma pergunta simples de sim ou não.',
    'Oi, tudo bem? Vi a {nome} no Google Maps: {avaliacoes} avaliações e nota {nota}, parabéns! Reparei que {site_frase}. Quem procura {nicho} em {cidade} pelo Google acaba indo para quem tem. A Karbo cria um bio site com domínio .com.br, hospedagem e 6 meses de suporte, pagamento único. Posso te mostrar um exemplo de como ficaria o da {nome}?'
  ),
  (
    'B · Curiosidade (exemplo pronto)',
    'Mensagem curta que desperta curiosidade com um exemplo do nicho.',
    'Mensagem curta, no máximo 3 frases. Diga que você montou um exemplo de bio site para negócios do mesmo nicho e pergunte se pode mandar o link para a pessoa ver. Não fale preço. Tom leve e próximo.',
    'Oi! Aqui é da Karbo. Montei um exemplo de bio site para {nicho} aqui de {cidade}, com WhatsApp, agendamento e mapa num link só. Posso te mandar para você ver como ficaria com a cara da {nome}?'
  )
) as v(nome, descricao, instrucoes, modelo_texto)
where not exists (select 1 from abordagens);
