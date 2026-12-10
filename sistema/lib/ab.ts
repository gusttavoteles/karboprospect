// Teste A/B das abordagens: escolhe a próxima variante e calcula os resultados.
// Sem dependências, para ser testável (tests/ab.test.ts).

export interface VarianteMin {
  id: string;
  ativa: boolean;
}

export interface ContatoMin {
  abordagem_id: string | null;
  status: "enviado" | "respondeu" | "interessado" | "fechado" | "sem_interesse";
  comercio_id: string;
}

/**
 * Distribuição equilibrada: escolhe a variante ativa com MENOS envios.
 * Assim as variantes recebem quantidades parecidas e a comparação é justa.
 * Em empate, sorteia (aleatorio permite testar com valor fixo).
 */
export function escolherVariante<T extends VarianteMin>(
  variantes: T[],
  contatos: Pick<ContatoMin, "abordagem_id">[],
  aleatorio: () => number = Math.random,
): T | null {
  const ativas = variantes.filter((v) => v.ativa);
  if (ativas.length === 0) return null;
  const envios = new Map<string, number>();
  for (const v of ativas) envios.set(v.id, 0);
  for (const c of contatos) {
    if (c.abordagem_id && envios.has(c.abordagem_id)) {
      envios.set(c.abordagem_id, envios.get(c.abordagem_id)! + 1);
    }
  }
  const menor = Math.min(...envios.values());
  const empatadas = ativas.filter((v) => envios.get(v.id) === menor);
  return empatadas[Math.floor(aleatorio() * empatadas.length)] ?? empatadas[0];
}

export interface ResultadoVariante {
  abordagem_id: string;
  enviados: number;
  respostas: number;
  interessados: number;
  fechados: number;
  taxaResposta: number; // 0 a 1
  taxaInteresse: number;
  taxaFechamento: number;
  faturamento: number;
}

// Cada status já conta como os anteriores do funil (quem fechou, respondeu).
const RESPONDEU = new Set(["respondeu", "interessado", "fechado", "sem_interesse"]);
const INTERESSE = new Set(["interessado", "fechado"]);

export function resultados(
  ids: string[],
  contatos: ContatoMin[],
  vendas: { comercio_id: string | null; valor: number }[] = [],
): ResultadoVariante[] {
  // A venda conta para a abordagem do contato mais recente com aquele comércio
  // (contatos chegam do mais novo para o mais antigo).
  const abordagemDoComercio = new Map<string, string>();
  for (const c of contatos) {
    if (c.abordagem_id && !abordagemDoComercio.has(c.comercio_id)) {
      abordagemDoComercio.set(c.comercio_id, c.abordagem_id);
    }
  }
  return ids.map((id) => {
    const cs = contatos.filter((c) => c.abordagem_id === id);
    const enviados = cs.length;
    const respostas = cs.filter((c) => RESPONDEU.has(c.status)).length;
    const interessados = cs.filter((c) => INTERESSE.has(c.status)).length;
    const fechados = cs.filter((c) => c.status === "fechado").length;
    const faturamento = vendas
      .filter((v) => v.comercio_id && abordagemDoComercio.get(v.comercio_id) === id)
      .reduce((s, v) => s + Number(v.valor), 0);
    const taxa = (n: number) => (enviados ? n / enviados : 0);
    return {
      abordagem_id: id,
      enviados,
      respostas,
      interessados,
      fechados,
      taxaResposta: taxa(respostas),
      taxaInteresse: taxa(interessados),
      taxaFechamento: taxa(fechados),
      faturamento,
    };
  });
}

/**
 * Diz se a diferença de taxa de resposta entre duas variantes já é confiável
 * (teste z de duas proporções, 95%). Com poucos envios, devolve "poucos_dados".
 */
export function compararVariantes(
  a: { enviados: number; respostas: number },
  b: { enviados: number; respostas: number },
): "poucos_dados" | "empate" | "a" | "b" {
  const MINIMO = 30;
  if (a.enviados < MINIMO || b.enviados < MINIMO) return "poucos_dados";
  const pa = a.respostas / a.enviados;
  const pb = b.respostas / b.enviados;
  const p = (a.respostas + b.respostas) / (a.enviados + b.enviados);
  const erro = Math.sqrt(p * (1 - p) * (1 / a.enviados + 1 / b.enviados));
  if (erro === 0) return "empate";
  const z = (pa - pb) / erro;
  if (z > 1.96) return "a";
  if (z < -1.96) return "b";
  return "empate";
}
