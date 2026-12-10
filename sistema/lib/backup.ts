// Formato do arquivo de backup (o mesmo usado pela tela, pela API e pelos scripts).
import "server-only";
import { db, qualBanco } from "./db";
import { TABELAS, type NomeTabela } from "./tipos";

export const VERSAO_BACKUP = 1;

export interface ArquivoBackup {
  sistema: "karbo-prospec";
  versao: number;
  gerado_em: string;
  banco: string;
  totais: Record<string, number>;
  tabelas: Partial<Record<NomeTabela, unknown[]>>;
}

export async function montarBackup(): Promise<ArquivoBackup> {
  const tabelas: Partial<Record<NomeTabela, unknown[]>> = {};
  for (const t of TABELAS) tabelas[t] = await db.listar(t);
  return {
    sistema: "karbo-prospec",
    versao: VERSAO_BACKUP,
    gerado_em: new Date().toISOString(),
    banco: qualBanco(),
    totais: Object.fromEntries(TABELAS.map((t) => [t, tabelas[t]!.length])),
    tabelas,
  };
}

export function lerBackup(json: unknown): ArquivoBackup {
  const b = json as ArquivoBackup;
  if (!b || b.sistema !== "karbo-prospec") throw new Error("não é um backup do Karbo Prospec");
  if (b.versao !== VERSAO_BACKUP) throw new Error(`versão ${b.versao} não suportada`);
  for (const t of Object.keys(b.tabelas ?? {})) {
    if (!TABELAS.includes(t as NomeTabela)) throw new Error(`tabela desconhecida: ${t}`);
    if (!Array.isArray(b.tabelas[t as NomeTabela])) throw new Error(`tabela ${t} inválida`);
  }
  b.totais = Object.fromEntries(TABELAS.map((t) => [t, b.tabelas[t]?.length ?? 0]));
  return b;
}
