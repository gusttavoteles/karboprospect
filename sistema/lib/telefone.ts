// Telefones brasileiros: normaliza para o formato do WhatsApp (55 + DDD + número)
// e diz se é celular (provável WhatsApp). Sem dependências, para ser testável.

/** Deixa só os dígitos e garante o 55 na frente. Devolve null se não parecer um telefone BR. */
export function paraWhatsapp(telefone: string | null | undefined): string | null {
  if (!telefone) return null;
  const internacional = /^\s*(\+|00)/.test(telefone); // veio com código de país
  let d = telefone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (internacional && !d.startsWith("55")) return null; // número de outro país
  if (d.startsWith("0")) d = d.slice(1); // 0 de discagem a distância
  if (d.length === 10 || d.length === 11) d = "55" + d;
  if (!d.startsWith("55")) return null;
  if (d.length !== 12 && d.length !== 13) return null;
  return d;
}

/** Celular brasileiro: 55 + DDD + 9 + 8 dígitos. Fixos raramente têm WhatsApp. */
export function ehCelular(whatsapp: string | null): boolean {
  if (!whatsapp) return false;
  return whatsapp.length === 13 && whatsapp[4] === "9";
}

/** Formata para leitura: (62) 98195-6642 */
export function formatarTelefone(whatsapp: string | null): string {
  if (!whatsapp) return "—";
  const d = whatsapp.startsWith("55") ? whatsapp.slice(2) : whatsapp;
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  if (resto.length === 9) return `(${ddd}) ${resto.slice(0, 5)}-${resto.slice(5)}`;
  if (resto.length === 8) return `(${ddd}) ${resto.slice(0, 4)}-${resto.slice(4)}`;
  return whatsapp;
}

/** Link "abrir no WhatsApp" com a mensagem já escrita. */
export function linkWhatsapp(whatsapp: string, mensagem: string): string {
  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(mensagem)}`;
}
