// Lê as variáveis de ambiente num lugar só. Veja .env.example.
import "server-only";

const v = (nome: string) => (process.env[nome] ?? "").trim();

export const config = {
  supabaseUrl: v("SUPABASE_URL"),
  supabaseKey: v("SUPABASE_SERVICE_ROLE_KEY"),
  googleKey: v("GOOGLE_PLACES_API_KEY"),
  anthropicKey: v("ANTHROPIC_API_KEY"),
  anthropicModelo: v("ANTHROPIC_MODEL") || "claude-opus-5-5",
  senha: v("APP_PASSWORD"),
  remetente: v("KARBO_NOME_REMETENTE") || "equipe Karbo",
  whatsappKarbo: v("KARBO_WHATSAPP"),
  linkDemo: v("KARBO_LINK_DEMO"),
};

export const usaSupabase = () => Boolean(config.supabaseUrl && config.supabaseKey);
export const usaGoogle = () => Boolean(config.googleKey);
export const usaClaude = () => Boolean(config.anthropicKey);
