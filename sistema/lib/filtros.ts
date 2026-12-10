// Filtros da lista de leads (usados na tela e na exportação CSV).
import type { Comercio } from "./tipos";

export type Filtros = { pesquisa?: string; classe?: string; status?: string; site?: string; busca?: string };

export function filtrarLeads(lista: Comercio[], f: Filtros) {
  const busca = f.busca?.toLowerCase().trim();
  return lista
    .filter((c) => !f.pesquisa || c.pesquisa_id === f.pesquisa)
    .filter((c) => !f.classe || c.classificacao === f.classe)
    .filter((c) => !f.status || (f.status === "opt_out" ? c.opt_out : c.status === f.status && !c.opt_out))
    .filter((c) => !f.site || c.tipo_site === f.site)
    .filter((c) => !busca || `${c.nome} ${c.endereco ?? ""} ${c.categoria ?? ""}`.toLowerCase().includes(busca))
    .sort((a, b) => b.score - a.score || b.avaliacoes - a.avaliacoes);
}
