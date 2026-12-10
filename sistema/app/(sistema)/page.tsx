import Link from "next/link";
import { db } from "@/lib/db";
import { resultadosAbordagens, resumoFaturamento } from "@/lib/consultas";
import { data, dinheiro, numero, porcento } from "@/lib/formato";
import { usaClaude, usaGoogle, usaSupabase } from "@/lib/config";

export default async function Painel() {
  const [comercios, contatos, pesquisas, fat, abordagens] = await Promise.all([
    db.listar("comercios"),
    db.listar("contatos"),
    db.listar("pesquisas", { ordem: { coluna: "created_at", asc: false }, limite: 5 }),
    resumoFaturamento(),
    resultadosAbordagens(),
  ]);

  const quentes = comercios.filter((c) => c.classificacao === "quente" && !c.opt_out);
  const naoContatadosQuentes = quentes.filter((c) => c.status === "novo").length;
  const respondeu = contatos.filter((c) => c.status !== "enviado").length;
  const interessados = contatos.filter((c) => c.status === "interessado" || c.status === "fechado").length;
  const fechados = contatos.filter((c) => c.status === "fechado").length;
  const funil = [
    { rotulo: "Enviados", valor: contatos.length },
    { rotulo: "Responderam", valor: respondeu },
    { rotulo: "Interessados", valor: interessados },
    { rotulo: "Fecharam", valor: fechados },
  ];
  const ativas = abordagens.filter((a) => a.abordagem.ativa && a.enviados > 0);
  const melhor = [...ativas].sort((a, b) => b.taxaResposta - a.taxaResposta)[0];
  const modoDemo = !usaSupabase() || !usaGoogle() || !usaClaude();

  return (
    <div className="pilha">
      <header className="cabeca">
        <div>
          <span className="etiqueta">Painel</span>
          <h1>Prospecção Karbo</h1>
          <p>Leads do Google Maps, abordagens e faturamento num lugar só.</p>
        </div>
        <div className="acoes">
          <Link href="/pesquisar" className="botao">Nova pesquisa</Link>
          <Link href="/faturamento" className="botao botao--contorno">Registrar venda</Link>
        </div>
      </header>

      {modoDemo && (
        <p className="alerta alerta--aviso">
          Parte do sistema está em modo demonstração ({[!usaSupabase() && "banco local", !usaGoogle() && "pesquisa fictícia", !usaClaude() && "mensagens por modelo de texto"].filter(Boolean).join(", ")}).
          Veja em <Link href="/backup">Backup e sistema</Link> como conectar as chaves.
        </p>
      )}

      <section className="grade grade--kpi">
        <div className="cartao kpi kpi--destaque">
          <span className="kpi__rotulo">Faturamento total</span>
          <span className="kpi__valor">{dinheiro(fat.total)}</span>
          <span className="kpi__nota">{dinheiro(fat.doMes)} neste mês</span>
        </div>
        <div className="cartao kpi">
          <span className="kpi__rotulo">Leads encontrados</span>
          <span className="kpi__valor">{numero(comercios.length)}</span>
          <span className="kpi__nota">{numero(quentes.length)} quentes, {numero(naoContatadosQuentes)} ainda sem contato</span>
        </div>
        <div className="cartao kpi">
          <span className="kpi__rotulo">Mensagens enviadas</span>
          <span className="kpi__valor">{numero(contatos.length)}</span>
          <span className="kpi__nota">{porcento(contatos.length ? respondeu / contatos.length : 0)} responderam</span>
        </div>
        <div className="cartao kpi">
          <span className="kpi__rotulo">Vendas fechadas</span>
          <span className="kpi__valor">{numero(fat.qtd)}</span>
          <span className="kpi__nota">Ticket médio {dinheiro(fat.ticketMedio)}</span>
        </div>
      </section>

      <section className="grade grade--2">
        <div className="cartao">
          <h2>Funil de contatos</h2>
          <div className="funil">
            {funil.map((f) => (
              <div className="funil__etapa" key={f.rotulo}>
                <span className="suave">{f.rotulo}</span>
                <span className="barras__trilho">
                  <i style={{ width: `${contatos.length ? (f.valor / contatos.length) * 100 : 0}%` }} />
                </span>
                <span className="barras__valor">{numero(f.valor)}</span>
              </div>
            ))}
          </div>
          <p className="ajuda" style={{ marginTop: 14 }}>
            {melhor
              ? <>Melhor abordagem até agora: <b>{melhor.abordagem.nome}</b> ({porcento(melhor.taxaResposta)} de resposta em {melhor.enviados} envios).</>
              : "Envie mensagens para começar a comparar as abordagens."}{" "}
            <Link href="/abordagens">Ver teste A/B</Link>
          </p>
        </div>

        <div className="cartao">
          <h2>Últimas pesquisas</h2>
          {pesquisas.length === 0 ? (
            <p className="suave">Nenhuma pesquisa ainda. <Link href="/pesquisar">Fazer a primeira</Link>.</p>
          ) : (
            <table>
              <thead>
                <tr><th>Nicho</th><th>Cidade</th><th className="num">Novos</th><th>Data</th></tr>
              </thead>
              <tbody>
                {pesquisas.map((p) => (
                  <tr key={p.id}>
                    <td><Link href={`/leads?pesquisa=${p.id}`}>{p.nicho}</Link>{p.fonte === "demo" && <span className="suave pequeno"> (demo)</span>}</td>
                    <td>{p.cidade}</td>
                    <td className="num">{p.total_novos}</td>
                    <td>{data(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
