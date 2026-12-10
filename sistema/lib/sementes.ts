// Abordagens iniciais do teste A/B. Usadas pelo banco local na primeira vez.
// No Supabase, as mesmas entram pela migração 0002_abordagens_iniciais.sql.
import type { Abordagem } from "./tipos";

export const ABORDAGENS_INICIAIS: Omit<Abordagem, "id" | "created_at" | "updated_at">[] = [
  {
    nome: "A · Direta com prova (Google)",
    descricao: "Mostra o dado do Google (avaliações) e oferece o site como solução.",
    instrucoes:
      "Abra elogiando as avaliações reais do negócio no Google. Diga que o perfil não tem site (ou só tem rede social) e que clientes que procuram no Google acabam indo para o concorrente. Ofereça o Bio Site Profissional da Karbo (domínio .com.br, hospedagem e 6 meses de suporte, pagamento único). Termine com uma pergunta simples de sim ou não.",
    modelo_texto:
      "Oi, tudo bem? Vi a {nome} no Google Maps: {avaliacoes} avaliações e nota {nota}, parabéns! Reparei que {site_frase}. Quem procura {nicho} em {cidade} pelo Google acaba indo para quem tem. A Karbo cria um bio site com domínio .com.br, hospedagem e 6 meses de suporte, pagamento único. Posso te mostrar um exemplo de como ficaria o da {nome}?",
    ativa: true,
  },
  {
    nome: "B · Curiosidade (exemplo pronto)",
    descricao: "Mensagem curta que desperta curiosidade com um exemplo do nicho.",
    instrucoes:
      "Mensagem curta, no máximo 3 frases. Diga que você montou um exemplo de bio site para negócios do mesmo nicho e pergunte se pode mandar o link para a pessoa ver. Não fale preço. Tom leve e próximo.",
    modelo_texto:
      "Oi! Aqui é da Karbo. Montei um exemplo de bio site para {nicho} aqui de {cidade}, com WhatsApp, agendamento e mapa num link só. Posso te mandar para você ver como ficaria com a cara da {nome}?",
    ativa: true,
  },
];
