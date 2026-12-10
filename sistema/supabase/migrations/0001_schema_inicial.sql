-- =====================================================================
-- Karbo Prospec — esquema inicial do banco (Supabase / Postgres)
-- Como aplicar: Supabase > SQL Editor > cole este arquivo > Run.
-- Pode rodar mais de uma vez: usa "if not exists".
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- pesquisas: cada busca feita no Google Maps (nicho + cidade + quantidade)
-- ---------------------------------------------------------------------
create table if not exists pesquisas (
  id               uuid primary key default gen_random_uuid(),
  nicho            text not null,
  cidade           text not null,
  quantidade       int  not null check (quantidade between 1 and 60),
  fonte            text not null default 'google_places', -- google_places | demo
  total_encontrado int  not null default 0,
  total_novos      int  not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- comercios: os leads encontrados
-- ---------------------------------------------------------------------
create table if not exists comercios (
  id              uuid primary key default gen_random_uuid(),
  pesquisa_id     uuid references pesquisas(id) on delete set null,
  place_id        text unique,                 -- id do Google (evita duplicados)
  nome            text not null,
  categoria       text,
  nicho           text,
  cidade          text,
  endereco        text,
  telefone        text,                        -- como veio do Google
  whatsapp        text,                        -- só dígitos, com 55 (ex.: 5562999998888)
  whatsapp_provavel boolean not null default false, -- celular = provável WhatsApp
  site            text,
  tipo_site       text not null default 'nenhum', -- nenhum | rede_social | proprio
  avaliacoes      int  not null default 0,
  nota            numeric(2,1),
  maps_url        text,
  score           int  not null default 0,     -- 0 a 100
  classificacao   text not null default 'frio',-- quente | morno | frio
  status          text not null default 'novo',-- novo | contatado | respondeu | interessado | fechado | perdido
  opt_out         boolean not null default false,
  notas           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists comercios_pesquisa_idx on comercios(pesquisa_id);
create index if not exists comercios_whatsapp_idx on comercios(whatsapp);
create index if not exists comercios_status_idx   on comercios(status);

-- ---------------------------------------------------------------------
-- abordagens: as variantes de mensagem do teste A/B
-- ---------------------------------------------------------------------
create table if not exists abordagens (
  id           uuid primary key default gen_random_uuid(),
  nome         text not null,
  descricao    text,
  instrucoes   text not null,     -- orientação para o Claude escrever a mensagem
  modelo_texto text not null,     -- texto usado sem IA (com {nome}, {cidade}...)
  ativa        boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- contatos: cada mensagem enviada a um comércio, e o que aconteceu depois
-- ---------------------------------------------------------------------
create table if not exists contatos (
  id            uuid primary key default gen_random_uuid(),
  comercio_id   uuid not null references comercios(id) on delete cascade,
  abordagem_id  uuid references abordagens(id) on delete set null,
  mensagem      text not null,
  gerada_por    text not null default 'modelo', -- claude | modelo
  canal         text not null default 'whatsapp_link', -- whatsapp_link | whatsapp_api
  status        text not null default 'enviado', -- enviado | respondeu | interessado | fechado | sem_interesse
  enviado_em    timestamptz not null default now(),
  respondeu_em  timestamptz,
  fechado_em    timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists contatos_comercio_idx  on contatos(comercio_id);
create index if not exists contatos_abordagem_idx on contatos(abordagem_id);

-- ---------------------------------------------------------------------
-- vendas: faturamento da Karbo (alimenta o dashboard)
-- ---------------------------------------------------------------------
create table if not exists vendas (
  id               uuid primary key default gen_random_uuid(),
  comercio_id      uuid references comercios(id) on delete set null,
  cliente          text not null,
  servico          text not null, -- bio_essencial | bio_profissional | site | continuidade | outro
  valor            numeric(12,2) not null check (valor >= 0),
  data_venda       date not null default current_date,
  forma_pagamento  text,
  observacao       text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists vendas_data_idx on vendas(data_venda);

-- ---------------------------------------------------------------------
-- opt_outs (LGPD): telefones que pediram para não receber contato
-- Mesmo que o comércio volte numa nova pesquisa, fica bloqueado.
-- ---------------------------------------------------------------------
create table if not exists opt_outs (
  id          uuid primary key default gen_random_uuid(),
  whatsapp    text not null unique,
  nome        text,
  motivo      text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- registro: histórico de ações (auditoria e ajuda para achar erros)
-- ---------------------------------------------------------------------
create table if not exists registro (
  id          uuid primary key default gen_random_uuid(),
  acao        text not null,
  detalhes    jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists registro_data_idx on registro(created_at desc);

-- ---------------------------------------------------------------------
-- Segurança: liga o RLS sem políticas públicas. Só o servidor do sistema
-- (com a chave service_role) lê e grava. A chave "anon" não acessa nada.
-- ---------------------------------------------------------------------
alter table pesquisas  enable row level security;
alter table comercios  enable row level security;
alter table abordagens enable row level security;
alter table contatos   enable row level security;
alter table vendas     enable row level security;
alter table opt_outs   enable row level security;
alter table registro   enable row level security;
