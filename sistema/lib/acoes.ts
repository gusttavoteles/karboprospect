"use server";
// Ações do sistema (chamadas pelos formulários e botões das telas).
// Cada ação grava no banco e deixa uma linha na tabela "registro".
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { escolherVariante } from "./ab";
import { db, registrar } from "./db";
import { gerarMensagem } from "./mensagem";
import { buscarComercios } from "./places";
import { classificar, classificarSite, pontuar } from "./pontuacao";
import { ehCelular, paraWhatsapp } from "./telefone";
import type { Servico, StatusComercio, StatusContato } from "./tipos";

const texto = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

// ---------------------------------------------------------------------------
// Pesquisa no Google Maps
// ---------------------------------------------------------------------------
export async function pesquisar(_: unknown, f: FormData): Promise<{ erro?: string }> {
  const nicho = texto(f, "nicho");
  const cidade = texto(f, "cidade");
  const quantidade = Math.max(1, Math.min(60, Number(texto(f, "quantidade")) || 20));
  if (!nicho || !cidade) return { erro: "Informe o nicho e a cidade." };

  let resultado;
  try {
    resultado = await buscarComercios(nicho, cidade, quantidade);
  } catch (e) {
    await registrar("pesquisa_erro", { nicho, cidade, erro: String(e) });
    return { erro: `Não consegui pesquisar: ${(e as Error).message}` };
  }

  const [existentes, bloqueados] = await Promise.all([db.listar("comercios"), db.listar("opt_outs")]);
  const jaTem = new Set(existentes.map((c) => c.place_id));
  const bloqueio = new Set(bloqueados.map((o) => o.whatsapp));

  const [pesquisa] = await db.inserir("pesquisas", [
    {
      nicho,
      cidade,
      quantidade,
      fonte: resultado.fonte,
      total_encontrado: resultado.lugares.length,
      total_novos: 0,
    },
  ]);

  const novos = resultado.lugares
    .filter((l) => !jaTem.has(l.place_id))
    .map((l) => {
      const whatsapp = paraWhatsapp(l.telefone);
      const tipo_site = classificarSite(l.site);
      const whatsapp_provavel = ehCelular(whatsapp);
      const score = pontuar({ tipo_site, avaliacoes: l.avaliacoes, nota: l.nota, whatsapp_provavel });
      const opt_out = whatsapp ? bloqueio.has(whatsapp) : false;
      return {
        ...l,
        pesquisa_id: pesquisa.id,
        nicho,
        cidade,
        whatsapp,
        whatsapp_provavel,
        tipo_site,
        score,
        classificacao: classificar(score),
        status: (opt_out ? "perdido" : "novo") as StatusComercio,
        opt_out,
        notas: null,
      };
    });
  await db.inserir("comercios", novos);
  await db.atualizar("pesquisas", pesquisa.id, { total_novos: novos.length });
  await registrar("pesquisa", { nicho, cidade, quantidade, fonte: resultado.fonte, novos: novos.length });

  revalidatePath("/", "layout");
  redirect(`/leads?pesquisa=${pesquisa.id}`);
}

// ---------------------------------------------------------------------------
// Mensagens e contatos
// ---------------------------------------------------------------------------
export async function gerarMensagemAcao(comercioId: string, abordagemId?: string) {
  const comercio = await db.obter("comercios", comercioId);
  if (!comercio) return { erro: "Comércio não encontrado." };
  if (comercio.opt_out) return { erro: "Este comércio pediu para não receber contato (LGPD)." };

  const abordagens = await db.listar("abordagens");
  let abordagem = abordagemId ? abordagens.find((a) => a.id === abordagemId) : undefined;
  if (!abordagem) {
    const contatos = await db.listar("contatos");
    abordagem = escolherVariante(abordagens, contatos) ?? undefined;
  }
  if (!abordagem) return { erro: "Cadastre ou ative ao menos uma abordagem." };

  const m = await gerarMensagem(comercio, abordagem);
  return { texto: m.texto, gerada_por: m.gerada_por, aviso: m.aviso, abordagem_id: abordagem.id };
}

export async function registrarEnvio(dados: {
  comercio_id: string;
  abordagem_id: string | null;
  mensagem: string;
  gerada_por: "claude" | "modelo";
}) {
  const comercio = await db.obter("comercios", dados.comercio_id);
  if (!comercio) return { erro: "Comércio não encontrado." };
  if (comercio.opt_out) return { erro: "Contato bloqueado (opt-out)." };
  const [contato] = await db.inserir("contatos", [
    {
      ...dados,
      canal: "whatsapp_link",
      status: "enviado",
      enviado_em: new Date().toISOString(),
      respondeu_em: null,
      fechado_em: null,
    },
  ]);
  if (comercio.status === "novo") await db.atualizar("comercios", comercio.id, { status: "contatado" });
  await registrar("contato_enviado", { comercio: comercio.nome, abordagem_id: dados.abordagem_id });
  revalidatePath("/", "layout");
  return { ok: true, contato_id: contato.id };
}

const STATUS_DO_COMERCIO: Record<StatusContato, StatusComercio> = {
  enviado: "contatado",
  respondeu: "respondeu",
  interessado: "interessado",
  fechado: "fechado",
  sem_interesse: "perdido",
};

export async function atualizarStatusContato(contatoId: string, status: StatusContato) {
  const c = await db.obter("contatos", contatoId);
  if (!c) return;
  const agora = new Date().toISOString();
  await db.atualizar("contatos", contatoId, {
    status,
    respondeu_em: status === "enviado" ? null : (c.respondeu_em ?? agora),
    fechado_em: status === "fechado" ? (c.fechado_em ?? agora) : null,
  });
  await db.atualizar("comercios", c.comercio_id, { status: STATUS_DO_COMERCIO[status] });
  await registrar("contato_status", { contato_id: contatoId, status });
  revalidatePath("/", "layout");
}

export async function salvarNotas(comercioId: string, f: FormData) {
  await db.atualizar("comercios", comercioId, { notas: texto(f, "notas") || null });
  revalidatePath(`/leads/${comercioId}`);
}

// ---------------------------------------------------------------------------
// LGPD: opt-out
// ---------------------------------------------------------------------------
export async function marcarOptOut(comercioId: string, f: FormData) {
  const c = await db.obter("comercios", comercioId);
  if (!c) return;
  const motivo = texto(f, "motivo") || "Pediu para não receber mensagens";
  if (c.whatsapp) {
    const ja = await db.listar("opt_outs", { filtro: { whatsapp: c.whatsapp } });
    if (ja.length === 0) await db.inserir("opt_outs", [{ whatsapp: c.whatsapp, nome: c.nome, motivo }]);
    // Bloqueia também outros cadastros com o mesmo número.
    const mesmos = await db.listar("comercios", { filtro: { whatsapp: c.whatsapp } });
    for (const m of mesmos) await db.atualizar("comercios", m.id, { opt_out: true, status: "perdido" });
  } else {
    await db.atualizar("comercios", c.id, { opt_out: true, status: "perdido" });
  }
  await registrar("opt_out", { comercio: c.nome, whatsapp: c.whatsapp, motivo });
  revalidatePath("/", "layout");
}

export async function removerOptOut(optOutId: string) {
  const o = await db.obter("opt_outs", optOutId);
  if (!o) return;
  await db.remover("opt_outs", optOutId);
  const mesmos = await db.listar("comercios", { filtro: { whatsapp: o.whatsapp } });
  for (const m of mesmos) await db.atualizar("comercios", m.id, { opt_out: false });
  await registrar("opt_out_removido", { whatsapp: o.whatsapp });
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Abordagens (teste A/B)
// ---------------------------------------------------------------------------
export async function salvarAbordagem(f: FormData) {
  const id = texto(f, "id");
  const dados = {
    nome: texto(f, "nome"),
    descricao: texto(f, "descricao") || null,
    instrucoes: texto(f, "instrucoes"),
    modelo_texto: texto(f, "modelo_texto"),
  };
  if (!dados.nome || !dados.instrucoes || !dados.modelo_texto) return;
  if (id) await db.atualizar("abordagens", id, dados);
  else await db.inserir("abordagens", [{ ...dados, ativa: true }]);
  await registrar(id ? "abordagem_editada" : "abordagem_criada", { nome: dados.nome });
  revalidatePath("/abordagens");
  redirect("/abordagens");
}

export async function alternarAbordagem(id: string) {
  const a = await db.obter("abordagens", id);
  if (!a) return;
  await db.atualizar("abordagens", id, { ativa: !a.ativa });
  await registrar("abordagem_ativa", { nome: a.nome, ativa: !a.ativa });
  revalidatePath("/abordagens");
}

// ---------------------------------------------------------------------------
// Faturamento
// ---------------------------------------------------------------------------
export async function salvarVenda(f: FormData) {
  const id = texto(f, "id");
  const valor = Number(texto(f, "valor").replace(/\./g, "").replace(",", "."));
  const dados = {
    cliente: texto(f, "cliente"),
    servico: (texto(f, "servico") || "outro") as Servico,
    valor: Number.isFinite(valor) ? Math.round(valor * 100) / 100 : 0,
    data_venda: texto(f, "data_venda") || new Date().toISOString().slice(0, 10),
    forma_pagamento: texto(f, "forma_pagamento") || null,
    observacao: texto(f, "observacao") || null,
    comercio_id: texto(f, "comercio_id") || null,
  };
  if (!dados.cliente || dados.valor <= 0) return;
  if (id) await db.atualizar("vendas", id, dados);
  else await db.inserir("vendas", [dados]);
  if (dados.comercio_id) await db.atualizar("comercios", dados.comercio_id, { status: "fechado" as const });
  await registrar(id ? "venda_editada" : "venda_registrada", { cliente: dados.cliente, valor: dados.valor });
  revalidatePath("/", "layout");
  redirect("/faturamento");
}

export async function removerVenda(id: string) {
  const v = await db.obter("vendas", id);
  if (!v) return;
  await db.remover("vendas", id);
  await registrar("venda_removida", { venda: v as unknown as Record<string, unknown> });
  revalidatePath("/", "layout");
}

