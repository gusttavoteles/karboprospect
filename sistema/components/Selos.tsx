import type { Classificacao, TipoSite } from "@/lib/tipos";

const NOME_CLASSE: Record<Classificacao, string> = { quente: "Quente", morno: "Morno", frio: "Frio" };
export function SeloClasse({ c }: { c: Classificacao }) {
  return <span className={`selo selo--${c}`}>{NOME_CLASSE[c]}</span>;
}

export function SeloSite({ tipo }: { tipo: TipoSite }) {
  if (tipo === "nenhum") return <span className="selo selo--quente">Sem site</span>;
  if (tipo === "rede_social") return <span className="selo selo--morno">Só rede social</span>;
  return <span className="selo">Tem site</span>;
}

export function Pontuacao({ valor }: { valor: number }) {
  return (
    <span className="pontuacao" title={`Pontuação de interesse: ${valor} de 100`}>
      <span className="pontuacao__barra"><i style={{ width: `${valor}%` }} /></span>
      {valor}
    </span>
  );
}
