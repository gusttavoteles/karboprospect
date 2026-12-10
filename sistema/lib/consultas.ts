// Cálculos usados pelas telas (painel, faturamento, abordagens).
import "server-only";
import { resultados } from "./ab";
import { db } from "./db";
import type { Servico, Venda } from "./tipos";

export async function resumoFaturamento(vendas?: Venda[]) {
  vendas ??= await db.listar("vendas");
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }); // AAAA-MM-DD
  const mesAtual = hoje.slice(0, 7);
  const anoAtual = hoje.slice(0, 4);
  const total = vendas.reduce((s, v) => s + Number(v.valor), 0);
  const doMes = vendas.filter((v) => v.data_venda.startsWith(mesAtual)).reduce((s, v) => s + Number(v.valor), 0);
  const doAno = vendas.filter((v) => v.data_venda.startsWith(anoAtual)).reduce((s, v) => s + Number(v.valor), 0);

  // Últimos 12 meses, incluindo os meses sem venda.
  const meses: { mes: string; valor: number; qtd: number }[] = [];
  const [a, m] = mesAtual.split("-").map(Number);
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(a, m - 1 - i, 1));
    const chave = d.toISOString().slice(0, 7);
    const doMesI = vendas.filter((v) => v.data_venda.startsWith(chave));
    meses.push({ mes: chave, valor: doMesI.reduce((s, v) => s + Number(v.valor), 0), qtd: doMesI.length });
  }

  const porServico = new Map<Servico, { valor: number; qtd: number }>();
  for (const v of vendas) {
    const atual = porServico.get(v.servico) ?? { valor: 0, qtd: 0 };
    porServico.set(v.servico, { valor: atual.valor + Number(v.valor), qtd: atual.qtd + 1 });
  }

  return {
    total,
    doMes,
    doAno,
    qtd: vendas.length,
    ticketMedio: vendas.length ? total / vendas.length : 0,
    meses,
    porServico: [...porServico.entries()]
      .map(([servico, x]) => ({ servico, ...x }))
      .sort((x, y) => y.valor - x.valor),
  };
}

export async function resultadosAbordagens() {
  const [abordagens, contatos, vendas] = await Promise.all([
    db.listar("abordagens", { ordem: { coluna: "created_at" } }),
    db.listar("contatos", { ordem: { coluna: "enviado_em", asc: false } }),
    db.listar("vendas"),
  ]);
  const r = resultados(
    abordagens.map((a) => a.id),
    contatos,
    vendas,
  );
  return abordagens.map((a, i) => ({ abordagem: a, ...r[i] }));
}
