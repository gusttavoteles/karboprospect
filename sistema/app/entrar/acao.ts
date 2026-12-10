"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_SESSAO, hashSessao } from "@/lib/sessao";

export async function entrar(_: unknown, f: FormData): Promise<{ erro?: string }> {
  const senha = process.env.APP_PASSWORD?.trim();
  if (!senha) redirect("/");
  if (String(f.get("senha") ?? "") !== senha) return { erro: "Senha incorreta." };
  (await cookies()).set(COOKIE_SESSAO, await hashSessao(senha), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
  redirect("/");
}

export async function sair() {
  (await cookies()).delete(COOKIE_SESSAO);
  redirect("/entrar");
}
