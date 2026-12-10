// Funções comuns aos scripts de backup e restauração.
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

export const TABELAS = ["pesquisas", "comercios", "abordagens", "contatos", "vendas", "opt_outs", "registro"];
export const ARQUIVO_LOCAL = "data/karbo-db.json";

export function carregarAmbiente() {
  for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);
  const url = process.env.SUPABASE_URL?.trim();
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return url && chave
    ? { tipo: "supabase", cliente: createClient(url, chave, { auth: { persistSession: false } }) }
    : { tipo: "local" };
}
