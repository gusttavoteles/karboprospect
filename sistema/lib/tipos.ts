// Tipos de cada tabela do banco. Os nomes batem com as colunas do
// arquivo supabase/migrations/0001_schema_inicial.sql.

export type TipoSite = "nenhum" | "rede_social" | "proprio";
export type Classificacao = "quente" | "morno" | "frio";
export type StatusComercio =
  | "novo"
  | "contatado"
  | "respondeu"
  | "interessado"
  | "fechado"
  | "perdido";
export type StatusContato =
  | "enviado"
  | "respondeu"
  | "interessado"
  | "fechado"
  | "sem_interesse";
export type Servico =
  | "bio_essencial"
  | "bio_profissional"
  | "site"
  | "continuidade"
  | "outro";

export interface Base {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface Pesquisa extends Base {
  nicho: string;
  cidade: string;
  quantidade: number;
  fonte: "google_places" | "demo";
  total_encontrado: number;
  total_novos: number;
}

export interface Comercio extends Base {
  pesquisa_id: string | null;
  place_id: string | null;
  nome: string;
  categoria: string | null;
  nicho: string | null;
  cidade: string | null;
  endereco: string | null;
  telefone: string | null;
  whatsapp: string | null;
  whatsapp_provavel: boolean;
  site: string | null;
  tipo_site: TipoSite;
  avaliacoes: number;
  nota: number | null;
  maps_url: string | null;
  score: number;
  classificacao: Classificacao;
  status: StatusComercio;
  opt_out: boolean;
  notas: string | null;
}

export interface Abordagem extends Base {
  nome: string;
  descricao: string | null;
  instrucoes: string;
  modelo_texto: string;
  ativa: boolean;
}

export interface Contato extends Base {
  comercio_id: string;
  abordagem_id: string | null;
  mensagem: string;
  gerada_por: "claude" | "modelo";
  canal: "whatsapp_link" | "whatsapp_api";
  status: StatusContato;
  enviado_em: string;
  respondeu_em: string | null;
  fechado_em: string | null;
}

export interface Venda extends Base {
  comercio_id: string | null;
  cliente: string;
  servico: Servico;
  valor: number;
  data_venda: string; // AAAA-MM-DD
  forma_pagamento: string | null;
  observacao: string | null;
}

export interface OptOut extends Base {
  whatsapp: string;
  nome: string | null;
  motivo: string | null;
}

export interface Registro extends Base {
  acao: string;
  detalhes: Record<string, unknown> | null;
}

export interface Tabelas {
  pesquisas: Pesquisa;
  comercios: Comercio;
  abordagens: Abordagem;
  contatos: Contato;
  vendas: Venda;
  opt_outs: OptOut;
  registro: Registro;
}
export type NomeTabela = keyof Tabelas;
export const TABELAS: NomeTabela[] = [
  "pesquisas",
  "comercios",
  "abordagens",
  "contatos",
  "vendas",
  "opt_outs",
  "registro",
];

export const NOMES_SERVICO: Record<Servico, string> = {
  bio_essencial: "Bio Essencial",
  bio_profissional: "Bio Profissional",
  site: "Site completo",
  continuidade: "Plano Continuidade",
  outro: "Outro",
};

export const NOMES_STATUS_COMERCIO: Record<StatusComercio, string> = {
  novo: "Novo",
  contatado: "Contatado",
  respondeu: "Respondeu",
  interessado: "Interessado",
  fechado: "Fechou",
  perdido: "Perdido",
};

export const NOMES_STATUS_CONTATO: Record<StatusContato, string> = {
  enviado: "Enviado",
  respondeu: "Respondeu",
  interessado: "Interessado",
  fechado: "Fechou",
  sem_interesse: "Sem interesse",
};
