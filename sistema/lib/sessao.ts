// Sessão simples por senha (APP_PASSWORD). O cookie guarda um hash da senha,
// nunca a senha. Trocar a senha no .env.local derruba todas as sessões.
export const COOKIE_SESSAO = "karbo_sessao";

export async function hashSessao(senha: string): Promise<string> {
  const dados = new TextEncoder().encode(`karbo-prospec:${senha}`);
  const h = await crypto.subtle.digest("SHA-256", dados);
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, "0")).join("");
}
