import { test } from "node:test";
import assert from "node:assert/strict";
import { ehCelular, formatarTelefone, linkWhatsapp, paraWhatsapp } from "../lib/telefone.ts";

test("normaliza telefones brasileiros para o WhatsApp", () => {
  assert.equal(paraWhatsapp("+55 62 98195-6642"), "5562981956642");
  assert.equal(paraWhatsapp("(62) 98195-6642"), "5562981956642");
  assert.equal(paraWhatsapp("062 98195-6642"), "5562981956642");
  assert.equal(paraWhatsapp("(62) 3212-3456"), "556232123456");
  assert.equal(paraWhatsapp("+1 415 555 0100"), null);
  assert.equal(paraWhatsapp(""), null);
  assert.equal(paraWhatsapp(null), null);
});

test("detecta celular", () => {
  assert.equal(ehCelular("5562981956642"), true);
  assert.equal(ehCelular("556232123456"), false);
});

test("formata e monta o link", () => {
  assert.equal(formatarTelefone("5562981956642"), "(62) 98195-6642");
  assert.equal(formatarTelefone("556232123456"), "(62) 3212-3456");
  assert.equal(linkWhatsapp("5562981956642", "Oi, tudo bem?"), "https://wa.me/5562981956642?text=Oi%2C%20tudo%20bem%3F");
});
