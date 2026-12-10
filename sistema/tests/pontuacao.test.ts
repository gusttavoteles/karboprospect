import { test } from "node:test";
import assert from "node:assert/strict";
import { classificar, classificarSite, pontuar } from "../lib/pontuacao.ts";

test("classifica o site do perfil", () => {
  assert.equal(classificarSite(null), "nenhum");
  assert.equal(classificarSite(""), "nenhum");
  assert.equal(classificarSite("https://www.instagram.com/barbearia"), "rede_social");
  assert.equal(classificarSite("https://linktr.ee/x"), "rede_social");
  assert.equal(classificarSite("https://barbearia.business.site"), "rede_social");
  assert.equal(classificarSite("https://www.barbeariax.com.br"), "proprio");
});

test("lead ideal (sem site, muitas avaliações, nota alta, celular) é quente e vale 100", () => {
  const s = pontuar({ tipo_site: "nenhum", avaliacoes: 120, nota: 4.8, whatsapp_provavel: true });
  assert.equal(s, 100);
  assert.equal(classificar(s), "quente");
});

test("quem já tem site e poucas avaliações é frio", () => {
  const s = pontuar({ tipo_site: "proprio", avaliacoes: 3, nota: 4.0, whatsapp_provavel: true });
  assert.equal(s, 33);
  assert.equal(classificar(s), "frio");
});

test("faixas de classificação", () => {
  assert.equal(classificar(70), "quente");
  assert.equal(classificar(69), "morno");
  assert.equal(classificar(45), "morno");
  assert.equal(classificar(44), "frio");
});
