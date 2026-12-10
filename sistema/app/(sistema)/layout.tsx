import { Menu } from "@/components/Menu";
import { sair } from "@/app/entrar/acao";
import { qualBanco } from "@/lib/db";
import { usaClaude, usaGoogle } from "@/lib/config";

// Sempre lê o banco na hora (nada de página em cache com dado velho).
export const dynamic = "force-dynamic";

export default function SistemaLayout({ children }: { children: React.ReactNode }) {
  const temSenha = Boolean(process.env.APP_PASSWORD?.trim());
  return (
    <div className="app">
      <Menu>
        <span>Banco: {qualBanco()}</span>
        <span>Google Maps: {usaGoogle() ? "conectado" : "demonstração"}</span>
        <span>Claude: {usaClaude() ? "conectado" : "modelos de texto"}</span>
        {temSenha && (
          <form action={sair}>
            <button>Sair</button>
          </form>
        )}
      </Menu>
      <main className="conteudo">{children}</main>
    </div>
  );
}
