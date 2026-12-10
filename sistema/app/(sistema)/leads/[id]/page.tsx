import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { atualizarStatusContato, marcarOptOut, salvarNotas } from "@/lib/acoes";
import { dataHora } from "@/lib/formato";
import { motivos } from "@/lib/pontuacao";
import { formatarTelefone } from "@/lib/telefone";
import { NOMES_STATUS_COMERCIO, NOMES_STATUS_CONTATO, type StatusContato } from "@/lib/tipos";
import { Pontuacao, SeloClasse, SeloSite } from "@/components/Selos";
import { Abordar } from "./Abordar";

export default async function Lead({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await db.obter("comercios", id);
  if (!c) notFound();
  const [contatos, abordagens] = await Promise.all([
    db.listar("contatos", { filtro: { comercio_id: id }, ordem: { coluna: "enviado_em", asc: false } }),
    db.listar("abordagens", { ordem: { coluna: "created_at" } }),
  ]);
  const nomeAbordagem = (aid: string | null) => abordagens.find((a) => a.id === aid)?.nome ?? "—";
  const fechou = contatos.some((x) => x.status === "fechado");

  return (
    <div className="pilha">
      <header className="cabeca">
        <div>
          <span className="etiqueta"><Link href="/leads">Leads</Link> · {NOMES_STATUS_COMERCIO[c.status]}</span>
          <h1>{c.nome}</h1>
          <p>{c.categoria ?? c.nicho} · {c.endereco}</p>
        </div>
        <div className="acoes">
          <Pontuacao valor={c.score} />
          <SeloClasse c={c.classificacao} />
          {c.opt_out && <span className="selo selo--erro">Opt-out (LGPD)</span>}
        </div>
      </header>

      <div className="grade grade--2">
        <section className="cartao">
          <h2>Dados do Google</h2>
          <dl className="lista-dados">
            <dt>WhatsApp</dt>
            <dd>
              {formatarTelefone(c.whatsapp)}{" "}
              {c.whatsapp && <span className="suave pequeno">{c.whatsapp_provavel ? "(celular)" : "(fixo, pode não ter WhatsApp)"}</span>}
            </dd>
            <dt>Site</dt>
            <dd><SeloSite tipo={c.tipo_site} /> {c.site && <a href={c.site} target="_blank" rel="noopener noreferrer" className="pequeno">{c.site}</a>}</dd>
            <dt>Avaliações</dt>
            <dd>{c.avaliacoes} {c.nota != null && `· nota ${c.nota.toFixed(1).replace(".", ",")}`}</dd>
            <dt>Google Maps</dt>
            <dd>{c.maps_url ? <a href={c.maps_url} target="_blank" rel="noopener noreferrer">Abrir perfil</a> : "—"}</dd>
            <dt>Encontrado em</dt>
            <dd>{dataHora(c.created_at)}</dd>
          </dl>
          <h3 style={{ margin: "18px 0 8px" }}>Por que esta pontuação</h3>
          <ul className="lista-motivos">{motivos(c).map((m) => <li key={m}>{m}</li>)}</ul>
        </section>

        <section className="cartao">
          <h2>Abordar pelo WhatsApp</h2>
          {c.opt_out ? (
            <p className="alerta alerta--erro">Este comércio pediu para não receber mensagens. O contato está bloqueado.</p>
          ) : !c.whatsapp ? (
            <p className="alerta alerta--aviso">O perfil não tem telefone. Tente pelo Instagram ou pessoalmente.</p>
          ) : (
            <Abordar
              comercioId={c.id}
              numero={c.whatsapp}
              abordagens={abordagens.filter((a) => a.ativa).map((a) => ({ id: a.id, nome: a.nome }))}
            />
          )}
        </section>
      </div>

      <section className="cartao">
        <h2>Histórico de contatos</h2>
        {contatos.length === 0 ? (
          <p className="suave">Nenhuma mensagem enviada ainda.</p>
        ) : (
          <div className="pilha">
            {contatos.map((x) => (
              <div key={x.id} className="grade grade--2" style={{ alignItems: "start" }}>
                <div className="bolha">{x.mensagem}</div>
                <div className="pilha" style={{ gap: 10 }}>
                  <p className="pequeno suave">
                    Enviado em {dataHora(x.enviado_em)} · {nomeAbordagem(x.abordagem_id)} ·{" "}
                    {x.gerada_por === "claude" ? "escrita pelo Claude" : "modelo de texto"}
                  </p>
                  <p>Status: <b>{NOMES_STATUS_CONTATO[x.status]}</b></p>
                  <div className="acoes">
                    {(Object.keys(NOMES_STATUS_CONTATO) as StatusContato[]).map((s) => (
                      <form key={s} action={atualizarStatusContato.bind(null, x.id, s)}>
                        <button className={`botao botao--pequeno ${x.status === s ? "" : "botao--contorno"}`} disabled={x.status === s}>
                          {NOMES_STATUS_CONTATO[s]}
                        </button>
                      </form>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        {fechou && (
          <p className="alerta alerta--ok" style={{ marginTop: 14 }}>
            Fechou negócio! <Link href={`/faturamento?comercio=${c.id}`}>Registrar o valor da venda</Link>
          </p>
        )}
      </section>

      <div className="grade grade--2">
        <form className="cartao campos" action={salvarNotas.bind(null, c.id)}>
          <h2>Anotações</h2>
          <textarea name="notas" defaultValue={c.notas ?? ""} placeholder="Nome do dono, melhor horário, o que respondeu…" />
          <div><button className="botao botao--contorno">Salvar anotações</button></div>
        </form>
        {!c.opt_out && (
          <form className="cartao campos" action={marcarOptOut.bind(null, c.id)}>
            <h2>LGPD: não contatar mais</h2>
            <p className="ajuda">Use quando o comércio responder SAIR ou pedir para não receber mensagens. O número fica bloqueado, inclusive em pesquisas futuras.</p>
            <input name="motivo" placeholder="Motivo (opcional)" />
            <div><button className="botao botao--perigo">Marcar opt-out</button></div>
          </form>
        )}
      </div>
    </div>
  );
}
