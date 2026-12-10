// GET  /api/backup  -> baixa todos os dados num arquivo .json
// POST /api/backup  -> restaura um arquivo .json (campo "arquivo" + confirmacao=RESTAURAR)
import { NextResponse } from "next/server";
import { db, qualBanco, registrar } from "@/lib/db";
import { lerBackup, montarBackup } from "@/lib/backup";

export const dynamic = "force-dynamic";

export async function GET() {
  const backup = await montarBackup();
  await registrar("backup_baixado", { totais: backup.totais });
  const nome = `karbo-backup-${backup.gerado_em.slice(0, 19).replace(/[:T]/g, "-")}.json`;
  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nome}"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(req: Request) {
  const form = await req.formData();
  if (form.get("confirmacao") !== "RESTAURAR") {
    return NextResponse.json({ erro: "Confirmação ausente." }, { status: 400 });
  }
  const arquivo = form.get("arquivo");
  if (!(arquivo instanceof File)) return NextResponse.json({ erro: "Envie o arquivo." }, { status: 400 });
  let dados;
  try {
    dados = lerBackup(JSON.parse(await arquivo.text()));
  } catch (e) {
    return NextResponse.json({ erro: `Arquivo inválido: ${(e as Error).message}` }, { status: 400 });
  }
  await db.substituirTudo(dados.tabelas);
  await registrar("backup_restaurado", { banco: qualBanco(), totais: dados.totais, gerado_em: dados.gerado_em });
  return NextResponse.json({ ok: true, resumo: dados.totais });
}
