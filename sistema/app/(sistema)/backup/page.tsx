import { db, qualBanco } from "@/lib/db";
import { config, usaClaude, usaGoogle, usaSupabase } from "@/lib/config";
import { dataHora } from "@/lib/formato";
import { TABELAS } from "@/lib/tipos";
import { Restaurar } from "./Restaurar";

export const metadata = { title: "Backup e sistema" };

export default async function Backup() {
  const contagens = await Promise.all(TABELAS.map(async (t) => [t, (await db.listar(t)).length] as const));
  const registro = await db.listar("registro", { ordem: { coluna: "created_at", asc: false }, limite: 40 });
  const status = [
    { nome: "Banco de dados", ok: usaSupabase(), sim: "Supabase conectado", nao: "Arquivo local data/karbo-db.json (preencha SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY)" },
    { nome: "Google Maps", ok: usaGoogle(), sim: "Places API conectada", nao: "Modo demonstração (preencha GOOGLE_PLACES_API_KEY)" },
    { nome: "Claude", ok: usaClaude(), sim: `Conectado (${config.anthropicModelo})`, nao: "Usando modelos de texto (preencha ANTHROPIC_API_KEY)" },
    { nome: "Senha de acesso", ok: Boolean(config.senha), sim: "Ativa", nao: "Sem senha (preencha APP_PASSWORD antes de publicar)" },
  ];

  return (
    <div className="pilha">
      <header className="cabeca">
        <div>
          <span className="etiqueta">Backup e sistema</span>
          <h1>Backup, restauração e conexões</h1>
          <p>Banco atual: {qualBanco()}. Guia completo em docs/BACKUP.md.</p>
        </div>
        <a className="botao" href="/api/backup">Baixar backup agora (.json)</a>
      </header>

      <div className="grade grade--2">
        <section className="cartao">
          <h2>Conexões</h2>
          <dl className="lista-dados">
            {status.map((s) => (
              <div key={s.nome} style={{ display: "contents" }}>
                <dt>{s.nome}</dt>
                <dd><span className={`selo ${s.ok ? "selo--quente" : "selo--morno"}`}>{s.ok ? "OK" : "Pendente"}</span> <span className="pequeno suave">{s.ok ? s.sim : s.nao}</span></dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="cartao">
          <h2>O que está guardado</h2>
          <dl className="lista-dados">
            {contagens.map(([t, n]) => (
              <div key={t} style={{ display: "contents" }}><dt>{t}</dt><dd>{n} registros</dd></div>
            ))}
          </dl>
        </section>
      </div>

      <section className="cartao">
        <h2>Restaurar um backup</h2>
        <p className="ajuda" style={{ marginBottom: 12 }}>
          Substitui TODOS os dados atuais pelos do arquivo. Antes de restaurar, baixe um backup do estado atual.
        </p>
        <Restaurar />
      </section>

      <section className="cartao">
        <h2>Histórico de ações (últimas 40)</h2>
        <div className="tabela-envoltorio">
          <table>
            <thead><tr><th>Quando</th><th>Ação</th><th>Detalhes</th></tr></thead>
            <tbody>
              {registro.length === 0 && <tr><td colSpan={3} className="vazio">Nada registrado ainda.</td></tr>}
              {registro.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{dataHora(r.created_at)}</td>
                  <td>{r.acao}</td>
                  <td className="pequeno suave"><code>{JSON.stringify(r.detalhes)}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
