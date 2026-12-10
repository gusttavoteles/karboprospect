import Link from "next/link";
import { db } from "@/lib/db";
import { Pontuacao, SeloClasse, SeloSite } from "@/components/Selos";
import { formatarTelefone } from "@/lib/telefone";
import { NOMES_STATUS_COMERCIO } from "@/lib/tipos";
import { filtrarLeads, type Filtros } from "@/lib/filtros";

export const metadata = { title: "Leads" };

export default async function Leads({ searchParams }: { searchParams: Promise<Filtros> }) {
  const f = await searchParams;
  const [comercios, pesquisas] = await Promise.all([
    db.listar("comercios"),
    db.listar("pesquisas", { ordem: { coluna: "created_at", asc: false } }),
  ]);
  const lista = filtrarLeads(comercios, f);
  const pesquisa = pesquisas.find((p) => p.id === f.pesquisa);
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="pilha">
      <header className="cabeca">
        <div>
          <span className="etiqueta">Leads</span>
          <h1>{pesquisa ? `${pesquisa.nicho} em ${pesquisa.cidade}` : "Todos os comércios"}</h1>
          <p>
            {lista.length} de {comercios.length} comércios, do mais interessante para o menos.
            {pesquisa && ` Pesquisa trouxe ${pesquisa.total_encontrado}, ${pesquisa.total_novos} novos.`}
          </p>
        </div>
        <div className="acoes">
          <a className="botao botao--contorno" href={`/api/exportar?${qs}`}>Exportar planilha (CSV)</a>
          <Link href="/pesquisar" className="botao">Nova pesquisa</Link>
        </div>
      </header>

      <form className="cartao campos campos--linha" method="get">
        <label>
          Pesquisa
          <select name="pesquisa" defaultValue={f.pesquisa ?? ""}>
            <option value="">Todas</option>
            {pesquisas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nicho} · {p.cidade} ({new Date(p.created_at).toLocaleDateString("pt-BR")})
              </option>
            ))}
          </select>
        </label>
        <label>
          Classificação
          <select name="classe" defaultValue={f.classe ?? ""}>
            <option value="">Todas</option>
            <option value="quente">Quente</option>
            <option value="morno">Morno</option>
            <option value="frio">Frio</option>
          </select>
        </label>
        <label>
          Site
          <select name="site" defaultValue={f.site ?? ""}>
            <option value="">Todos</option>
            <option value="nenhum">Sem site</option>
            <option value="rede_social">Só rede social</option>
            <option value="proprio">Tem site</option>
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={f.status ?? ""}>
            <option value="">Todos</option>
            {Object.entries(NOMES_STATUS_COMERCIO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            <option value="opt_out">Opt-out (LGPD)</option>
          </select>
        </label>
        <label>
          Buscar
          <input name="busca" defaultValue={f.busca ?? ""} placeholder="Nome ou endereço" />
        </label>
        <div className="acoes">
          <button className="botao">Filtrar</button>
          <Link href="/leads" className="botao botao--contorno">Limpar</Link>
        </div>
      </form>

      <div className="tabela-envoltorio">
        <table>
          <thead>
            <tr>
              <th>Comércio</th>
              <th>Site</th>
              <th>WhatsApp</th>
              <th className="num">Avaliações</th>
              <th className="num">Nota</th>
              <th>Pontuação</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {lista.length === 0 && (
              <tr><td colSpan={8} className="vazio">Nenhum comércio com esses filtros.</td></tr>
            )}
            {lista.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link href={`/leads/${c.id}`}><b>{c.nome}</b></Link>
                  <div className="suave pequeno">{c.categoria ?? c.nicho} · {c.cidade}</div>
                </td>
                <td><SeloSite tipo={c.tipo_site} /></td>
                <td>
                  {formatarTelefone(c.whatsapp)}
                  {c.whatsapp && !c.whatsapp_provavel && <div className="suave pequeno">fixo</div>}
                </td>
                <td className="num">{c.avaliacoes}</td>
                <td className="num">{c.nota?.toFixed(1).replace(".", ",") ?? "—"}</td>
                <td><span className="acoes"><Pontuacao valor={c.score} /><SeloClasse c={c.classificacao} /></span></td>
                <td>{c.opt_out ? <span className="selo selo--erro">Opt-out</span> : NOMES_STATUS_COMERCIO[c.status]}</td>
                <td>
                  {!c.opt_out && c.whatsapp && (
                    <Link href={`/leads/${c.id}`} className="botao botao--pequeno">Abordar</Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
