// Protege todas as telas com a senha do .env.local (APP_PASSWORD).
// Sem APP_PASSWORD, o sistema fica aberto (use assim só no seu computador).
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSAO, hashSessao } from "./lib/sessao";

export async function proxy(req: NextRequest) {
  const senha = process.env.APP_PASSWORD?.trim();
  if (!senha) return NextResponse.next();
  const cookie = req.cookies.get(COOKIE_SESSAO)?.value;
  if (cookie && cookie === (await hashSessao(senha))) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }
  const url = new URL("/entrar", req.url);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!entrar|_next/static|_next/image|karbo-logo.svg|karbo-icone.svg|icon.svg|favicon.ico).*)"],
};
