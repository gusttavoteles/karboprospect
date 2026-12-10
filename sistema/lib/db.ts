// Acesso ao banco. Duas implementações com a mesma interface:
//  - Supabase (quando SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY estão no .env.local)
//  - Arquivo local data/karbo-db.json (modo demonstração, sem conta)
// O resto do sistema só usa as funções exportadas no fim deste arquivo.
import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config, usaSupabase } from "./config";
import { ABORDAGENS_INICIAIS } from "./sementes";
import { TABELAS, type NomeTabela, type Tabelas } from "./tipos";

type Linha<N extends NomeTabela> = Tabelas[N];
type Novo<N extends NomeTabela> = Omit<Linha<N>, "id" | "created_at" | "updated_at"> &
  Partial<Pick<Linha<N>, "id" | "created_at">>;

export interface OpcoesLista<N extends NomeTabela> {
  filtro?: Partial<Linha<N>>;
  ordem?: { coluna: keyof Linha<N> & string; asc?: boolean };
  limite?: number;
}

interface Banco {
  listar<N extends NomeTabela>(t: N, o?: OpcoesLista<N>): Promise<Linha<N>[]>;
  obter<N extends NomeTabela>(t: N, id: string): Promise<Linha<N> | null>;
  inserir<N extends NomeTabela>(t: N, linhas: Novo<N>[]): Promise<Linha<N>[]>;
  atualizar<N extends NomeTabela>(t: N, id: string, dados: Partial<Linha<N>>): Promise<Linha<N>>;
  remover(t: NomeTabela, id: string): Promise<void>;
  /** Apaga tudo e grava as linhas dadas (usado só na restauração de backup). */
  substituirTudo(dados: Partial<Record<NomeTabela, unknown[]>>): Promise<void>;
}

// ---------------------------------------------------------------------------
// Banco local (JSON)
// ---------------------------------------------------------------------------
const ARQUIVO = path.join(process.cwd(), "data", "karbo-db.json");
type Conteudo = { [N in NomeTabela]: Linha<N>[] };
let fila: Promise<unknown> = Promise.resolve(); // grava uma coisa de cada vez

async function lerLocal(): Promise<Conteudo> {
  try {
    const bruto = JSON.parse(await fs.readFile(ARQUIVO, "utf8"));
    for (const t of TABELAS) bruto[t] ??= [];
    return bruto as Conteudo;
  } catch (e: unknown) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    const agora = new Date().toISOString();
    const vazio = Object.fromEntries(TABELAS.map((t) => [t, []])) as unknown as Conteudo;
    vazio.abordagens = ABORDAGENS_INICIAIS.map((a) => ({
      ...a,
      id: randomUUID(),
      created_at: agora,
      updated_at: agora,
    }));
    await gravarLocal(vazio);
    return vazio;
  }
}

async function gravarLocal(c: Conteudo) {
  await fs.mkdir(path.dirname(ARQUIVO), { recursive: true });
  const tmp = ARQUIVO + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(c, null, 2));
  await fs.rename(tmp, ARQUIVO); // troca atômica: nunca deixa o arquivo pela metade
}

function emFila<T>(fn: () => Promise<T>): Promise<T> {
  const r = fila.then(fn, fn);
  fila = r.catch(() => undefined);
  return r;
}

function ordenar<T>(linhas: T[], coluna: string, asc = true): T[] {
  return [...linhas].sort((a, b) => {
    const x = (a as Record<string, unknown>)[coluna] as string | number | null;
    const y = (b as Record<string, unknown>)[coluna] as string | number | null;
    if (x === y) return 0;
    if (x == null) return 1;
    if (y == null) return -1;
    return (x < y ? -1 : 1) * (asc ? 1 : -1);
  });
}

const bancoLocal: Banco = {
  async listar(t, o = {}) {
    const c = await emFila(lerLocal);
    let linhas = c[t] as Linha<typeof t>[];
    if (o.filtro) {
      const f = Object.entries(o.filtro);
      linhas = linhas.filter((l) => f.every(([k, v]) => (l as unknown as Record<string, unknown>)[k] === v));
    }
    if (o.ordem) linhas = ordenar(linhas, o.ordem.coluna, o.ordem.asc ?? true);
    return o.limite ? linhas.slice(0, o.limite) : linhas;
  },
  async obter(t, id) {
    const c = await emFila(lerLocal);
    return (c[t] as Linha<typeof t>[]).find((l) => l.id === id) ?? null;
  },
  inserir(t, novas) {
    return emFila(async () => {
      const c = await lerLocal();
      const agora = new Date().toISOString();
      const linhas = novas.map((n) => ({
        created_at: agora,
        ...n,
        id: n.id ?? randomUUID(),
        updated_at: agora,
      })) as unknown as Linha<typeof t>[];
      (c[t] as unknown[]).push(...linhas);
      await gravarLocal(c);
      return linhas;
    });
  },
  atualizar(t, id, dados) {
    return emFila(async () => {
      const c = await lerLocal();
      const lista = c[t] as Linha<typeof t>[];
      const i = lista.findIndex((l) => l.id === id);
      if (i < 0) throw new Error(`Registro não encontrado em ${t}: ${id}`);
      lista[i] = { ...lista[i], ...dados, id, updated_at: new Date().toISOString() };
      await gravarLocal(c);
      return lista[i];
    });
  },
  remover(t, id) {
    return emFila(async () => {
      const c = await lerLocal();
      (c[t] as unknown[]) = (c[t] as { id: string }[]).filter((l) => l.id !== id);
      await gravarLocal(c);
    });
  },
  substituirTudo(dados) {
    return emFila(async () => {
      const c = Object.fromEntries(TABELAS.map((t) => [t, dados[t] ?? []])) as unknown as Conteudo;
      await gravarLocal(c);
    });
  },
};

// ---------------------------------------------------------------------------
// Supabase
// ---------------------------------------------------------------------------
let cliente: SupabaseClient | null = null;
function sb() {
  cliente ??= createClient(config.supabaseUrl, config.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cliente;
}

function erro(t: string, e: { message: string } | null) {
  if (e) throw new Error(`Supabase (${t}): ${e.message}`);
}

const PAGINA = 1000; // o Supabase devolve no máximo 1000 linhas por vez

const bancoSupabase: Banco = {
  async listar(t, o = {}) {
    const todas: Linha<typeof t>[] = [];
    for (let de = 0; ; de += PAGINA) {
      let q = sb().from(t).select("*");
      for (const [k, v] of Object.entries(o.filtro ?? {})) q = v === null ? q.is(k, null) : q.eq(k, v);
      if (o.ordem) q = q.order(o.ordem.coluna, { ascending: o.ordem.asc ?? true });
      const ate = o.limite ? Math.min(de + PAGINA, o.limite) - 1 : de + PAGINA - 1;
      const { data, error } = await q.range(de, ate);
      erro(t, error);
      todas.push(...((data ?? []) as Linha<typeof t>[]));
      if (!data || data.length < ate - de + 1 || (o.limite && todas.length >= o.limite)) break;
    }
    return todas;
  },
  async obter(t, id) {
    const { data, error } = await sb().from(t).select("*").eq("id", id).maybeSingle();
    erro(t, error);
    return (data as Linha<typeof t>) ?? null;
  },
  async inserir(t, linhas) {
    if (linhas.length === 0) return [];
    const { data, error } = await sb().from(t).insert(linhas).select("*");
    erro(t, error);
    return data as Linha<typeof t>[];
  },
  async atualizar(t, id, dados) {
    const { data, error } = await sb()
      .from(t)
      .update({ ...dados, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    erro(t, error);
    return data as Linha<typeof t>;
  },
  async remover(t, id) {
    const { error } = await sb().from(t).delete().eq("id", id);
    erro(t, error);
  },
  async substituirTudo(dados) {
    // Apaga na ordem inversa das dependências e grava na ordem certa.
    const ordem: NomeTabela[] = ["pesquisas", "abordagens", "comercios", "contatos", "vendas", "opt_outs", "registro"];
    for (const t of [...ordem].reverse()) {
      const { error } = await sb().from(t).delete().not("id", "is", null);
      erro(t, error);
    }
    for (const t of ordem) {
      const linhas = dados[t] ?? [];
      for (let i = 0; i < linhas.length; i += 500) {
        const { error } = await sb().from(t).insert(linhas.slice(i, i + 500) as object[]);
        erro(t, error);
      }
    }
  },
};

// ---------------------------------------------------------------------------
export const db: Banco = new Proxy({} as Banco, {
  get: (_, prop: keyof Banco) => (usaSupabase() ? bancoSupabase : bancoLocal)[prop],
});

export const qualBanco = () => (usaSupabase() ? "Supabase" : "Arquivo local (demonstração)");

/** Guarda um histórico das ações importantes. Nunca derruba a ação principal. */
export async function registrar(acao: string, detalhes: Record<string, unknown> = {}) {
  try {
    await db.inserir("registro", [{ acao, detalhes }]);
  } catch (e) {
    console.error("[registro] falhou:", e);
  }
}
