# Arquitetura

## Tecnologias

- **Next.js 16** (App Router, Server Components e Server Actions), **React 19**, **TypeScript**.
- **Supabase** (Postgres) como banco, acessado só pelo servidor com a chave service_role.
- **Google Places API (New)**, Text Search, para a coleta.
- **Claude** (`@anthropic-ai/sdk`, modelo `claude-opus-5-5`) para as mensagens.
- CSS próprio com a paleta da Karbo System (sem biblioteca de componentes).

## Pastas

```
app/
  layout.tsx              estrutura HTML, fontes e estilos
  globals.css             paleta e componentes visuais da Karbo
  entrar/                 tela de senha e ações de entrar/sair
  (sistema)/              telas com menu lateral
    page.tsx              Painel
    pesquisar/            Nova pesquisa
    leads/                Lista de leads
    leads/[id]/           Detalhe do lead + componente Abordar (gera e abre WhatsApp)
    abordagens/           Teste A/B
    faturamento/          Dashboard e registro de vendas
    lgpd/                 Lista de opt-out
    backup/               Backup, restauração, conexões e histórico
  api/backup/route.ts     GET baixa backup, POST restaura
  api/exportar/route.ts   CSV dos leads
components/               Menu e selos visuais
lib/
  config.ts               lê as variáveis de ambiente
  db.ts                   banco: Supabase ou arquivo local, mesma interface
  tipos.ts                tipos de cada tabela
  acoes.ts                todas as ações que gravam dados
  places.ts               Google Places + gerador de demonstração
  mensagem.ts             Claude + modelos de texto + opt-out
  pontuacao.ts            pontuação e classificação
  telefone.ts             WhatsApp e formatação de telefone
  ab.ts                   distribuição e resultados do A/B
  consultas.ts            cálculos do painel e faturamento
  backup.ts               formato do arquivo de backup
  filtros.ts              filtros da lista de leads
  sessao.ts               cookie de sessão
proxy.ts                  exige senha em todas as telas
scripts/                  backup.mjs e restaurar.mjs (linha de comando)
supabase/migrations/      SQL do banco (rode na ordem)
tests/                    testes automáticos (npm test)
data/                     banco local do modo demonstração (não vai para o Git)
backups/                  backups gerados pelo script (não vão para o Git)
.github/workflows/        backup diário automático
```

## Banco de dados

Definição completa em `supabase/migrations/0001_schema_inicial.sql`.

| Tabela | Guarda | Campos principais |
|---|---|---|
| `pesquisas` | Cada busca feita | nicho, cidade, quantidade, fonte (google_places ou demo), total_encontrado, total_novos |
| `comercios` | Os leads | place_id (único), nome, whatsapp, whatsapp_provavel, site, tipo_site, avaliacoes, nota, score, classificacao, status, opt_out, notas |
| `abordagens` | Variantes do A/B | nome, instrucoes (Claude), modelo_texto, ativa |
| `contatos` | Cada mensagem enviada | comercio_id, abordagem_id, mensagem, gerada_por, canal, status, enviado_em, respondeu_em, fechado_em |
| `vendas` | Faturamento | cliente, servico, valor, data_venda, forma_pagamento, comercio_id (opcional) |
| `opt_outs` | LGPD | whatsapp (único), nome, motivo |
| `registro` | Histórico de ações | acao, detalhes (JSON), created_at |

Todas as tabelas têm `id` (uuid), `created_at` e `updated_at`.

**Valores possíveis**

- `comercios.status`: novo, contatado, respondeu, interessado, fechado, perdido
- `contatos.status`: enviado, respondeu, interessado, fechado, sem_interesse
- `comercios.tipo_site`: nenhum, rede_social, proprio
- `comercios.classificacao`: quente, morno, frio
- `vendas.servico`: bio_essencial, bio_profissional, site, continuidade, outro

**Segurança:** o RLS (Row Level Security) está ligado em todas as tabelas, sem
políticas públicas. Só o servidor, com a chave service_role, lê e grava.

## Banco local (modo demonstração)

Sem as chaves do Supabase, `lib/db.ts` usa `data/karbo-db.json`. As gravações
passam por uma fila (uma de cada vez) e trocam o arquivo de forma atômica, para
não corromper. Serve para testes num computador só; em produção, use o Supabase.

## Mudanças no banco

Toda mudança de estrutura vira um novo arquivo em `supabase/migrations/`
(`0003_...sql`, `0004_...sql`), nunca uma edição dos antigos. Atualize também
`lib/tipos.ts`, esta página e o `CHANGELOG.md`. Faça um backup antes de aplicar.
