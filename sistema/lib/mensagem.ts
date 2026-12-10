// Escreve a mensagem de abordagem para um comércio.
//  - Com ANTHROPIC_API_KEY: o Claude escreve uma mensagem personalizada seguindo
//    as instruções da abordagem (variante do teste A/B).
//  - Sem a chave (ou se o Claude falhar): usa o "modelo de texto" da abordagem.
// Em todos os casos o sistema acrescenta a frase de opt-out (LGPD).
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { config, usaClaude } from "./config";
import { motivos } from "./pontuacao";
import type { Abordagem, Comercio } from "./tipos";

export const FRASE_OPT_OUT = "Se preferir não receber mensagens nossas, é só responder SAIR.";

const FRASE_SITE: Record<Comercio["tipo_site"], string> = {
  nenhum: "o perfil ainda não tem um site próprio",
  rede_social: "o link do perfil leva só para uma rede social, sem um site próprio",
  proprio: "vocês já têm site, e um bio site deixa o Instagram e o Google ainda mais fortes",
};

export function preencherModelo(modelo: string, c: Comercio): string {
  const valores: Record<string, string> = {
    nome: c.nome.replace(/\s*\(demo\)$/, ""),
    cidade: c.cidade ?? "sua cidade",
    nicho: (c.nicho ?? c.categoria ?? "negócios").toLowerCase(),
    avaliacoes: String(c.avaliacoes),
    nota: c.nota != null ? c.nota.toFixed(1).replace(".", ",") : "—",
    remetente: config.remetente,
    site_frase: FRASE_SITE[c.tipo_site],
  };
  return modelo.replace(/\{(\w+)\}/g, (m, k: string) => valores[k] ?? m);
}

export function comOptOut(texto: string): string {
  const t = texto.trim();
  return t.includes("responder SAIR") ? t : `${t}\n\n${FRASE_OPT_OUT}`;
}

const SISTEMA = `Você escreve a PRIMEIRA mensagem de WhatsApp da Karbo System para um comércio local.
A Karbo cria bio sites e sites para pequenos negócios:
- Bio Essencial (R$ 297, pagamento único): página com todos os links, botões de WhatsApp, Instagram, agendamento e mapa.
- Bio Profissional (R$ 497, pagamento único): mini-site com serviços e preços, galeria, horário, mapa e SEO local, ideal para o Google Meu Negócio.
Os dois incluem domínio .com.br por 12 meses, hospedagem com SSL, QR Code e 6 meses de suporte.
Contexto útil: em 2024 o Google encerrou os sites gratuitos do Perfil da Empresa.

Regras:
- Português do Brasil, tom humano e respeitoso, como uma pessoa real escrevendo no WhatsApp.
- No máximo 600 caracteres. Sem markdown, sem listas, no máximo 1 emoji.
- Use só os fatos fornecidos sobre o comércio. Nunca invente números, nomes ou elogios específicos.
- Não inclua links nem a frase de descadastro (o sistema acrescenta).
- Assine com o nome do remetente informado.
- Responda APENAS com o texto da mensagem, sem comentários.`;

export interface MensagemGerada {
  texto: string;
  gerada_por: "claude" | "modelo";
  aviso?: string;
}

export async function gerarMensagem(c: Comercio, a: Abordagem): Promise<MensagemGerada> {
  const reserva = (aviso?: string): MensagemGerada => ({
    texto: comOptOut(preencherModelo(a.modelo_texto, c)),
    gerada_por: "modelo",
    aviso,
  });
  if (!usaClaude()) return reserva();

  const dados = [
    `Nome: ${c.nome.replace(/\s*\(demo\)$/, "")}`,
    `Nicho: ${c.nicho ?? c.categoria ?? "não informado"}`,
    `Cidade: ${c.cidade ?? "não informada"}`,
    `Avaliações no Google: ${c.avaliacoes}${c.nota != null ? ` (nota ${c.nota.toFixed(1)})` : ""}`,
    `Site no perfil: ${c.site ?? "nenhum"}`,
    `Observações: ${motivos(c).join("; ")}`,
  ].join("\n");

  try {
    const cliente = new Anthropic({ apiKey: config.anthropicKey });
    const resp = await cliente.beta.messages.create({
      model: config.anthropicModelo,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: SISTEMA,
      messages: [
        {
          role: "user",
          content: `Abordagem a seguir (teste A/B): ${a.nome}\nInstruções da abordagem: ${a.instrucoes}\n\nDados do comércio:\n${dados}\n\nRemetente: ${config.remetente}, da Karbo System.`,
        },
      ],
    });
    if (resp.stop_reason === "refusal") return reserva("O Claude recusou; usei o modelo de texto.");
    const texto = resp.content
      .flatMap((b) => (b.type === "text" ? [b.text] : []))
      .join("")
      .trim();
    if (!texto) return reserva("O Claude não devolveu texto; usei o modelo de texto.");
    return { texto: comOptOut(texto), gerada_por: "claude" };
  } catch (e) {
    console.error("[mensagem] erro no Claude:", e);
    const msg =
      e instanceof Anthropic.AuthenticationError
        ? "Chave do Claude inválida"
        : e instanceof Anthropic.RateLimitError
          ? "Limite de uso do Claude atingido"
          : e instanceof Anthropic.APIError
            ? `Erro do Claude (${e.status ?? "conexão"})`
            : "Erro ao chamar o Claude";
    return reserva(`${msg}; usei o modelo de texto.`);
  }
}
