// GET /api/exportar?filtros -> planilha CSV dos leads (abre no Excel / Google Planilhas)
import { db } from "@/lib/db";
import { filtrarLeads, type Filtros } from "@/lib/filtros";
import { formatarTelefone } from "@/lib/telefone";

export const dynamic = "force-dynamic";

const celula = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // Evita que o Excel interprete fórmulas (=, +, -, @) vindas de dados externos.
  const seguro = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${seguro.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const f = Object.fromEntries(new URL(req.url).searchParams) as Filtros;
  const lista = filtrarLeads(await db.listar("comercios"), f);
  const colunas = ["Nome", "Categoria", "Cidade", "Endereço", "WhatsApp", "Celular?", "Site", "Tipo de site", "Avaliações", "Nota", "Pontuação", "Classificação", "Status", "Opt-out", "Google Maps", "Link WhatsApp"];
  const linhas = lista.map((c) => [
    c.nome, c.categoria, c.cidade, c.endereco, formatarTelefone(c.whatsapp), c.whatsapp_provavel ? "sim" : "não",
    c.site, c.tipo_site, c.avaliacoes, c.nota?.toString().replace(".", ","), c.score, c.classificacao, c.status,
    c.opt_out ? "sim" : "não", c.maps_url, c.whatsapp && !c.opt_out ? `https://wa.me/${c.whatsapp}` : "",
  ]);
  const csv = "﻿" + [colunas, ...linhas].map((l) => l.map(celula).join(";")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="karbo-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
