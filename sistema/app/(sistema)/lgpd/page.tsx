import { db } from "@/lib/db";
import { removerOptOut } from "@/lib/acoes";
import { dataHora } from "@/lib/formato";
import { FRASE_OPT_OUT } from "@/lib/mensagem";
import { formatarTelefone } from "@/lib/telefone";

export const metadata = { title: "LGPD (opt-out)" };

export default async function Lgpd() {
  const lista = await db.listar("opt_outs", { ordem: { coluna: "created_at", asc: false } });
  return (
    <div className="pilha">
      <header className="cabeca">
        <div>
          <span className="etiqueta">LGPD</span>
          <h1>Quem pediu para não receber contato</h1>
          <p>Números desta lista nunca recebem mensagem, mesmo se aparecerem numa nova pesquisa.</p>
        </div>
      </header>
      <div className="cartao">
        <h2>Como o sistema cuida disso</h2>
        <ul className="lista-motivos">
          <li>Toda mensagem termina com: “{FRASE_OPT_OUT}”</li>
          <li>Quando alguém responder SAIR (ou pedir para parar), abra o lead e clique em “Marcar opt-out”.</li>
          <li>Guardamos só dados públicos do perfil comercial no Google e o histórico de contato.</li>
          <li>Se o comércio pedir para apagar os dados, exclua o lead no painel do Supabase e mantenha o número aqui (só o número, para garantir que não será contatado de novo).</li>
        </ul>
      </div>
      <div className="tabela-envoltorio">
        <table>
          <thead><tr><th>WhatsApp</th><th>Nome</th><th>Motivo</th><th>Desde</th><th></th></tr></thead>
          <tbody>
            {lista.length === 0 && <tr><td colSpan={5} className="vazio">Ninguém pediu opt-out ainda.</td></tr>}
            {lista.map((o) => (
              <tr key={o.id}>
                <td>{formatarTelefone(o.whatsapp)}</td>
                <td>{o.nome ?? "—"}</td>
                <td>{o.motivo ?? "—"}</td>
                <td>{dataHora(o.created_at)}</td>
                <td>
                  <form action={removerOptOut.bind(null, o.id)}>
                    <button className="botao botao--pequeno botao--contorno" title="Só use se o próprio comércio pedir para voltar a receber">Desbloquear</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
