// Coleta de comércios no Google Maps pela API oficial "Places API (New)" (Text Search).
// Documentação: https://developers.google.com/maps/documentation/places/web-service/text-search
// Sem GOOGLE_PLACES_API_KEY, gera comércios FICTÍCIOS para testar o sistema.
import "server-only";
import { config, usaGoogle } from "./config";

export interface LugarEncontrado {
  place_id: string;
  nome: string;
  categoria: string | null;
  endereco: string | null;
  telefone: string | null;
  site: string | null;
  avaliacoes: number;
  nota: number | null;
  maps_url: string | null;
}

// Pedimos só os campos usados: a Google cobra pelo nível de campo pedido.
const CAMPOS = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.rating",
  "places.userRatingCount",
  "places.googleMapsUri",
  "places.primaryTypeDisplayName",
  "places.businessStatus",
  "nextPageToken",
].join(",");

interface RespostaGoogle {
  places?: {
    id: string;
    displayName?: { text: string };
    formattedAddress?: string;
    nationalPhoneNumber?: string;
    internationalPhoneNumber?: string;
    websiteUri?: string;
    rating?: number;
    userRatingCount?: number;
    googleMapsUri?: string;
    primaryTypeDisplayName?: { text: string };
    businessStatus?: string;
  }[];
  nextPageToken?: string;
  error?: { message: string };
}

/** A Text Search devolve até 20 por página e no máximo 60 no total. */
export async function buscarNoGoogle(nicho: string, cidade: string, quantidade: number) {
  const encontrados: LugarEncontrado[] = [];
  let pageToken: string | undefined;
  do {
    const resp = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": config.googleKey,
        "X-Goog-FieldMask": CAMPOS,
      },
      body: JSON.stringify({
        textQuery: `${nicho} em ${cidade}`,
        languageCode: "pt-BR",
        regionCode: "BR",
        pageSize: Math.min(20, quantidade - encontrados.length),
        ...(pageToken ? { pageToken } : {}),
      }),
      cache: "no-store",
    });
    const json = (await resp.json()) as RespostaGoogle;
    if (!resp.ok) {
      throw new Error(`Google Places respondeu ${resp.status}: ${json.error?.message ?? "erro desconhecido"}`);
    }
    for (const p of json.places ?? []) {
      if (p.businessStatus && p.businessStatus !== "OPERATIONAL") continue; // fechados
      encontrados.push({
        place_id: p.id,
        nome: p.displayName?.text ?? "Sem nome",
        categoria: p.primaryTypeDisplayName?.text ?? null,
        endereco: p.formattedAddress ?? null,
        telefone: p.internationalPhoneNumber ?? p.nationalPhoneNumber ?? null,
        site: p.websiteUri ?? null,
        avaliacoes: p.userRatingCount ?? 0,
        nota: p.rating ?? null,
        maps_url: p.googleMapsUri ?? null,
      });
    }
    pageToken = json.nextPageToken;
  } while (pageToken && encontrados.length < quantidade);
  return encontrados.slice(0, quantidade);
}

// ---------------------------------------------------------------------------
// Modo demonstração: dados fictícios, marcados com "(demo)" no nome.
// ---------------------------------------------------------------------------
const PREFIXOS = ["Studio", "Espaço", "Casa", "Ponto", "Cantinho", "Atelier", "Clube", "Central"];
const SUFIXOS = ["Bela Vista", "Centro", "do Bairro", "Prime", "Express", "Família", "Arte", "Top"];
const SITES = [null, null, null, "https://instagram.com/exemplo", "https://www.exemplo-demo.com.br", null];

function sementeAleatoria(texto: string) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function gerarDemo(nicho: string, cidade: string, quantidade: number): LugarEncontrado[] {
  const r = sementeAleatoria(`${nicho}|${cidade}`);
  const escolha = <T,>(l: T[]) => l[Math.floor(r() * l.length)];
  return Array.from({ length: quantidade }, (_, i) => {
    const celular = r() > 0.3;
    const numero = String(Math.floor(r() * 1e8)).padStart(8, "0");
    const nome = `${escolha(PREFIXOS)} ${nicho} ${escolha(SUFIXOS)} (demo)`;
    return {
      place_id: `demo-${nicho}-${cidade}-${i}`.toLowerCase().replace(/\s+/g, "-"),
      nome,
      categoria: nicho,
      endereco: `Rua Exemplo, ${100 + i} · ${cidade}`,
      telefone: celular ? `+55 62 9${numero.slice(0, 4)}-${numero.slice(4)}` : `(62) 3${numero.slice(1, 4)}-${numero.slice(4)}`,
      site: escolha(SITES),
      avaliacoes: Math.floor(r() * r() * 300),
      nota: Math.round((3.2 + r() * 1.8) * 10) / 10,
      maps_url: null,
    };
  });
}

export async function buscarComercios(nicho: string, cidade: string, quantidade: number) {
  if (usaGoogle()) {
    return { fonte: "google_places" as const, lugares: await buscarNoGoogle(nicho, cidade, quantidade) };
  }
  return { fonte: "demo" as const, lugares: gerarDemo(nicho, cidade, quantidade) };
}
