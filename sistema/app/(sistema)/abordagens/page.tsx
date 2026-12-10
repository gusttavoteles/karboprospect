import { alternarAbordagem, salvarAbordagem } from "@/lib/acoes";
import { compararVariantes } from "@/lib/ab";
import { resultadosAbordagens } from "@/lib/consultas";
import { dinheiro, porcento } from "@/lib/formato";
import type { Abordagem } from "@/lib/tipos";

export const metadata = { title: "Abordagens (A/B)" };

function FormAbordagem({ a }: { a?: Abordagem }) {
  return (
    <form action={salvarAbordagem} className="campos">
      {a && <input type="hidden" name="id" value={a.id} />}
      <label>
        Nome
        <input name="nome" defaultValue={a?.nome} placeholder="Ex.: C · Prova social do bairro" required />
      </label>
      <label>
        Descrição (para vocês)
        <input name="descricao" defaultValue={a?.descricao ?? ""} />
      </label>
      <label>
        Instruções para o Claude
        <textarea name="instrucoes" defaultValue={a?.instrucoes} rows={4} required
          placeholder="Como a mensagem deve ser: tom, tamanho, o que destacar, se fala preço…" />
      </label>
      <label>
        Modelo de texto (usado sem o Claude)
        <textarea name="modelo_texto" defaultValue={a?.modelo_texto} rows={4} required />
        <span className="ajuda">Use {"{nome}"}, {"{cidade}"}, {"{nicho}"}, {"{avaliacoes}"}, {"{nota}"}, {"{site_frase}"} (situação do site) e {"{remetente}"}. A frase de opt-out entra sozinha.</span>
      </label>
      <div><button className="botao">{a ? "Salvar alterações" : "Criar abordagem"}</button></div>
    </form>
  );
}

const VEREDITO = {
  poucos_dados: "Ainda poucos dados: espere ao menos 30 envios de cada abordagem para comparar.",
  empate: "Até agora não há diferença confiável entre as duas melhores. Continue o teste.",
} as const;

export default async function Abordagens() {
  const lista = await resultadosAbordagens();
  const ativas = lista.filter((l) => l.abordagem.ativa).sort((a, b) => b.taxaResposta - a.taxaResposta);
  const [x, y] = ativas;
  const veredito = x && y ? compararVariantes(x, y) : null;

  return (
    <div className="pilha">
      <header className="cabeca">
        <div>
          <span className="etiqueta">Teste A/B</span>
          <h1>Qual abordagem traz mais resultado</h1>
          <p>No modo automático, cada novo lead recebe a abordagem ativa com menos envios. Assim todas são testadas por igual.</p>
        </div>
      </header>

      <div className="tabela-envoltorio">
        <table>
          <thead>
            <tr>
              <th>Abordagem</th>
              <th className="num">Enviados</th>
              <th className="num">Responderam</th>
              <th className="num">Interessados</th>
              <th className="num">Fecharam</th>
              <th className="num">Faturamento</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {lista.map((l) => (
              <tr key={l.abordagem.id} style={{ opacity: l.abordagem.ativa ? 1 : 0.55 }}>
                <td>
                  <b>{l.abordagem.nome}</b>
                  <div className="suave pequeno">{l.abordagem.descricao}</div>
                </td>
                <td className="num">{l.enviados}</td>
                <td className="num">{l.respostas} <span className="suave">({porcento(l.taxaResposta)})</span></td>
                <td className="num">{l.interessados} <span className="suave">({porcento(l.taxaInteresse)})</span></td>
                <td className="num">{l.fechados} <span className="suave">({porcento(l.taxaFechamento)})</span></td>
                <td className="num">{dinheiro(l.faturamento)}</td>
                <td>
                  <form action={alternarAbordagem.bind(null, l.abordagem.id)}>
                    <button className="botao botao--pequeno botao--contorno">{l.abordagem.ativa ? "Pausar" : "Ativar"}</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {veredito && (
        <p className={`alerta ${veredito === "a" || veredito === "b" ? "alerta--ok" : ""}`}>
          {veredito === "a" || veredito === "b"
            ? <>A abordagem <b>{(veredito === "a" ? x : y).abordagem.nome}</b> responde mais, com 95% de confiança. Considere pausar a outra e criar um novo desafiante.</>
            : VEREDITO[veredito]}
        </p>
      )}

      <div className="grade grade--2">
        <section className="cartao">
          <h2>Nova abordagem</h2>
          <FormAbordagem />
        </section>
        <section className="cartao">
          <h2>Editar abordagens</h2>
          <div className="pilha">
            {lista.map((l) => (
              <details key={l.abordagem.id}>
                <summary>{l.abordagem.nome}</summary>
                <div style={{ marginTop: 12 }}><FormAbordagem a={l.abordagem} /></div>
              </details>
            ))}
          </div>
          <p className="ajuda" style={{ marginTop: 14 }}>Dica: mudar muito uma abordagem que já está no teste mistura os resultados. Prefira criar uma nova.</p>
        </section>
      </div>
    </div>
  );
}
