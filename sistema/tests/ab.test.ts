import { test } from "node:test";
import assert from "node:assert/strict";
import { compararVariantes, escolherVariante, resultados, type ContatoMin } from "../lib/ab.ts";

const A = { id: "a", ativa: true };
const B = { id: "b", ativa: true };
const C = { id: "c", ativa: false };

test("escolhe a variante ativa com menos envios", () => {
  const contatos = [{ abordagem_id: "a" }, { abordagem_id: "a" }, { abordagem_id: "b" }];
  assert.equal(escolherVariante([A, B, C], contatos)?.id, "b");
});

test("ignora variantes pausadas e devolve null sem ativas", () => {
  assert.equal(escolherVariante([C], []), null);
  assert.equal(escolherVariante([A, C], [{ abordagem_id: "a" }])?.id, "a");
});

test("distribui por igual ao longo de muitos envios", () => {
  const contatos: { abordagem_id: string }[] = [];
  for (let i = 0; i < 100; i++) contatos.push({ abordagem_id: escolherVariante([A, B], contatos)!.id });
  assert.equal(contatos.filter((c) => c.abordagem_id === "a").length, 50);
});

test("calcula taxas do funil e faturamento por variante", () => {
  const contatos: ContatoMin[] = [
    { abordagem_id: "a", status: "fechado", comercio_id: "1" },
    { abordagem_id: "a", status: "enviado", comercio_id: "2" },
    { abordagem_id: "b", status: "respondeu", comercio_id: "3" },
    { abordagem_id: "b", status: "sem_interesse", comercio_id: "4" },
  ];
  const [ra, rb] = resultados(["a", "b"], contatos, [{ comercio_id: "1", valor: 497 }]);
  assert.deepEqual([ra.enviados, ra.respostas, ra.interessados, ra.fechados, ra.faturamento], [2, 1, 1, 1, 497]);
  assert.equal(ra.taxaResposta, 0.5);
  assert.deepEqual([rb.respostas, rb.interessados, rb.faturamento], [2, 0, 0]);
});

test("só declara vencedor com dados suficientes", () => {
  assert.equal(compararVariantes({ enviados: 10, respostas: 8 }, { enviados: 10, respostas: 1 }), "poucos_dados");
  assert.equal(compararVariantes({ enviados: 100, respostas: 40 }, { enviados: 100, respostas: 15 }), "a");
  assert.equal(compararVariantes({ enviados: 100, respostas: 20 }, { enviados: 100, respostas: 22 }), "empate");
});
