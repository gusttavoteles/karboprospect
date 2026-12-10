"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS = [
  { href: "/", rotulo: "Painel" },
  { href: "/pesquisar", rotulo: "Nova pesquisa" },
  { href: "/leads", rotulo: "Leads" },
  { href: "/abordagens", rotulo: "Abordagens (A/B)" },
  { href: "/faturamento", rotulo: "Faturamento" },
  { href: "/lgpd", rotulo: "LGPD (opt-out)" },
  { href: "/backup", rotulo: "Backup e sistema" },
];

export function Menu({ children }: { children?: React.ReactNode }) {
  const atual = usePathname();
  return (
    <nav className="menu" aria-label="Menu principal">
      <Link href="/" className="menu__logo">
        <img src="/karbo-logo.svg" alt="Karbo System" width={74} height={32} />
        <span>Prospec</span>
      </Link>
      {ITENS.map((i) => {
        const ativo = i.href === "/" ? atual === "/" : atual.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} className="menu__item" aria-current={ativo ? "page" : undefined}>
            {i.rotulo}
          </Link>
        );
      })}
      <div className="menu__rodape">{children}</div>
    </nav>
  );
}
