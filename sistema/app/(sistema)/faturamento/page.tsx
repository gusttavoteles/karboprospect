import Link from "next/link";
import { db } from "@/lib/db";
import { removerVenda, salvarVenda } from "@/lib/acoes";
import { resumoFaturamento } from "@/lib/consultas";
import { data, dinheiro, nomeMes, numero } from "@/lib/formato";
import { NOMES_SERVICO, type Servico } from "@/lib/tipos";

export const metadata = { title: "Faturamento" };

export default async function Faturamento({ searchParams }: { searchParams: Promise<{ comercio?: string; editar?: string }> }) {
  const sp = await searchParams;
  const [vendas, comercios] = await Promise.all([
    db.listar("vendas", { ordem: { coluna: "data_venda", asc: false } }),
    db.listar("comercios"),
  ]);
  const r = await resumoFaturamento(vendas);
  const maiorMes = Math.max(1, ...r.meses.map((m) => m.valor));
  const maiorServico = Math.max(1, ...r.porServico.map((s) => s.valor));
  const comercio = comercios.find((c) => c.id === sp.comercio);
  const editando = vendas.find((v) => v.id === sp.editar);
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const nomeComercio = (id: string | null) => comercios.find((c) => c.id === id)?.nome;

  return (
    <div className="pilha">
      <header className="cabeca">
        <div>
          <span className="etiqueta">Faturamento</span>
          <h1>Quanto a Karbo já faturou</h1>
          <p>Registre cada venda para acompanhar a receita e saber qual abordagem traz dinheiro.</p>
        </div>
      </header>

      <section className="grade grade--kpi">
        <div className="cartao kpi kpi--destaque">
          <span className="kpi__rotulo">Total faturado</span>
          <span className="kpi__valor">{dinheiro(r.total)}</span>
          <span className="kpi__nota">{numero(r.qtd)} vendas</span>
        </div>
        <div className="cartao kpi">
          <span className="kpi__rotulo">Este mês</span>
          <span className="kpi__valor">{dinheiro(r.doMes)}</span>
        </div>
        <div className="cartao kpi">
          <span className="kpi__rotulo">Este ano</span>
          <span className="kpi__valor">{dinheiro(r.doAno)}</span>
        </div>
        <div className="cartao kpi">
          <span className="kpi__rotulo">Ticket médio</span>
          <span className="kpi__valor">{dinheiro(r.ticketMedio)}</span>
        </div>
      </section>

      <div className="grade grade--2">
        <section className="cartao">
          <h2>Últimos 12 meses</h2>
          <div className="colunas" role="img" aria-label="Faturamento por mês nos últimos 12 meses">
            {r.meses.map((m) => (
              <div className="colunas__item" key={m.mes} title={`${nomeMes(m.mes)}: ${dinheiro(m.valor)} (${m.qtd} vendas)`}>
                <div className="colunas__barra" style={{ height: `${(m.valor / maiorMes) * 100}%` }}>
                  {m.valor > 0 && <span>{dinheiro(m.valor).replace(/,\d{2}$/, "")}</span>}
                </div>
                <span className="colunas__rotulo">{nomeMes(m.mes)}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="cartao">
          <h2>Por serviço</h2>
          {r.porServico.length === 0 ? (
            <p className="suave">Nenhuma venda registrada ainda.</p>
          ) : (
            <div className="barras">
              {r.porServico.map((s) => (
                <div className="barras__linha" key={s.servico}>
                  <span className="barras__rotulo">{NOMES_SERVICO[s.servico]}</span>
                  <span className="barras__trilho"><i style={{ width: `${(s.valor / maiorServico) * 100}%` }} /></span>
                  <span className="barras__valor">{dinheiro(s.valor)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="cartao" id="nova-venda">
        <h2>{editando ? "Editar venda" : "Registrar venda"}</h2>
        <form action={salvarVenda} className="campos">
          {editando && <input type="hidden" name="id" value={editando.id} />}
          <input type="hidden" name="comercio_id" value={editando?.comercio_id ?? comercio?.id ?? ""} />
          {comercio && !editando && <p className="alerta alerta--ok">Venda ligada ao lead <b>{comercio.nome}</b> (conta no teste A/B).</p>}
          <div className="campos campos--linha">
            <label>
              Cliente
              <input name="cliente" defaultValue={editando?.cliente ?? comercio?.nome.replace(/\s*\(demo\)$/, "")} required />
            </label>
            <label>
              Serviço
              <select name="servico" defaultValue={editando?.servico ?? "bio_profissional"}>
                {(Object.keys(NOMES_SERVICO) as Servico[]).map((s) => <option key={s} value={s}>{NOMES_SERVICO[s]}</option>)}
              </select>
            </label>
            <label>
              Valor (R$)
              <input name="valor" inputMode="decimal" placeholder="497,00" defaultValue={editando ? String(editando.valor).replace(".", ",") : ""} required />
            </label>
            <label>
              Data
              <input name="data_venda" type="date" defaultValue={editando?.data_venda ?? hoje} required />
            </label>
            <label>
              Pagamento
              <select name="forma_pagamento" defaultValue={editando?.forma_pagamento ?? "Pix"}>
                <option>Pix</option><option>Cartão</option><option>Boleto</option><option>Dinheiro</option><option>Transferência</option><option>Outro</option>
              </select>
            </label>
          </div>
          <label>
            Observação
            <input name="observacao" defaultValue={editando?.observacao ?? ""} />
          </label>
          <div className="acoes">
            <button className="botao">{editando ? "Salvar alterações" : "Registrar venda"}</button>
            {editando && <Link className="botao botao--contorno" href="/faturamento">Cancelar</Link>}
          </div>
        </form>
      </section>

      <div className="tabela-envoltorio">
        <table>
          <thead>
            <tr><th>Data</th><th>Cliente</th><th>Serviço</th><th>Pagamento</th><th className="num">Valor</th><th></th></tr>
          </thead>
          <tbody>
            {vendas.length === 0 && <tr><td colSpan={6} className="vazio">Nenhuma venda registrada.</td></tr>}
            {vendas.map((v) => (
              <tr key={v.id}>
                <td>{data(v.data_venda)}</td>
                <td>
                  {v.cliente}
                  {v.comercio_id && <div className="pequeno"><Link href={`/leads/${v.comercio_id}`}>lead: {nomeComercio(v.comercio_id) ?? "ver"}</Link></div>}
                  {v.observacao && <div className="suave pequeno">{v.observacao}</div>}
                </td>
                <td>{NOMES_SERVICO[v.servico]}</td>
                <td>{v.forma_pagamento ?? "—"}</td>
                <td className="num"><b>{dinheiro(Number(v.valor))}</b></td>
                <td>
                  <div className="acoes">
                    <Link className="botao botao--pequeno botao--contorno" href={`/faturamento?editar=${v.id}#nova-venda`}>Editar</Link>
                    <form action={removerVenda.bind(null, v.id)}>
                      <button className="botao botao--pequeno botao--perigo">Excluir</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
