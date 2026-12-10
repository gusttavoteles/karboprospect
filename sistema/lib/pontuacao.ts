// Pontuação de interesse de um comércio (0 a 100).
// A ideia: quem NÃO tem site, mas tem movimento no Google (avaliações e boa nota)
// e um celular para WhatsApp, é o melhor lead para o bio site da Karbo.
// Sem dependências, para ser testável (tests/pontuacao.test.ts).

export type TipoSite = "nenhum" | "rede_social" | "proprio";
export type Classificacao = "quente" | "morno" | "frio";

const REDES_SOCIAIS = [
  "instagram.com",
  "facebook.com",
  "fb.com",
  "linktr.ee",
  "linktree",
  "wa.me",
  "whatsapp.com",
  "api.whatsapp.com",
  "tiktok.com",
  "beacons.ai",
  "bio.link",
  "linkbio",
  "ifood.com.br",
  "goo.gl",
  "g.page",
  "business.site", // sites gratuitos do Google, desativados em 2024
];

/** Classifica o campo "site" do Google: sem site, só rede social, ou site próprio. */
export function classificarSite(site: string | null | undefined): TipoSite {
  if (!site || !site.trim()) return "nenhum";
  const s = site.toLowerCase();
  if (REDES_SOCIAIS.some((r) => s.includes(r))) return "rede_social";
  return "proprio";
}

export interface EntradaPontuacao {
  tipo_site: TipoSite;
  avaliacoes: number;
  nota: number | null;
  whatsapp_provavel: boolean;
}

/** Os pesos estão documentados em docs/FUNCIONAMENTO.md. Mude os dois juntos. */
export const PESOS = {
  semSite: 40,
  soRedeSocial: 30,
  siteProprio: 0,
  avaliacoes50: 25,
  avaliacoes20: 20,
  avaliacoes5: 10,
  avaliacoes1: 3,
  nota45: 15,
  nota40: 10,
  nota35: 5,
  celular: 20,
  limiteQuente: 70,
  limiteMorno: 45,
};

export function pontuar(e: EntradaPontuacao): number {
  let p = 0;
  if (e.tipo_site === "nenhum") p += PESOS.semSite;
  else if (e.tipo_site === "rede_social") p += PESOS.soRedeSocial;

  if (e.avaliacoes >= 50) p += PESOS.avaliacoes50;
  else if (e.avaliacoes >= 20) p += PESOS.avaliacoes20;
  else if (e.avaliacoes >= 5) p += PESOS.avaliacoes5;
  else if (e.avaliacoes >= 1) p += PESOS.avaliacoes1;

  if (e.nota != null) {
    if (e.nota >= 4.5) p += PESOS.nota45;
    else if (e.nota >= 4.0) p += PESOS.nota40;
    else if (e.nota >= 3.5) p += PESOS.nota35;
  }

  if (e.whatsapp_provavel) p += PESOS.celular;
  return Math.min(100, p);
}

export function classificar(score: number): Classificacao {
  if (score >= PESOS.limiteQuente) return "quente";
  if (score >= PESOS.limiteMorno) return "morno";
  return "frio";
}

/** Motivos em texto, para mostrar na tela e para o Claude usar na mensagem. */
export function motivos(e: EntradaPontuacao): string[] {
  const m: string[] = [];
  if (e.tipo_site === "nenhum") m.push("Não tem site no perfil do Google");
  if (e.tipo_site === "rede_social") m.push("O 'site' do perfil é só uma rede social ou link de bio");
  if (e.tipo_site === "proprio") m.push("Já tem site próprio");
  if (e.avaliacoes >= 20) m.push(`Bastante movimento: ${e.avaliacoes} avaliações`);
  else if (e.avaliacoes > 0) m.push(`Poucas avaliações (${e.avaliacoes})`);
  else m.push("Sem avaliações no Google");
  if (e.nota != null && e.nota >= 4.5) m.push(`Nota alta (${e.nota.toFixed(1)})`);
  m.push(e.whatsapp_provavel ? "Telefone é celular (provável WhatsApp)" : "Sem celular no perfil");
  return m;
}
