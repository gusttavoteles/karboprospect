# Backup e recuperação

O sistema tem **três camadas** de backup. Use pelo menos duas.

## 1. Backup pela tela (manual)

**Backup e sistema > Baixar backup agora** gera um `.json` com todas as tabelas.
Guarde no Google Drive (sugestão: pasta “Karbo / Backups”).

Quando fazer: toda semana, e sempre antes de mexer no sistema, restaurar algo
ou aplicar uma migração.

## 2. Backup por comando

```bash
npm run backup
```

Salva em `backups/karbo-backup-AAAA-MM-DD-HH-MM-SS.json` e mantém os 30 mais
recentes. Funciona com o Supabase (usa as chaves do `.env.local`) e com o banco
local.

## 3. Backup diário automático (GitHub Actions)

> **Só funciona com o repositório privado.** O `karboprospect` hoje é público,
> e em repositório público os backups (que têm leads e faturamento) poderiam
> ser baixados por outras pessoas. Por isso o workflow não roda enquanto o
> repositório for público. Enquanto isso, use as camadas 1 e 2.
> Para ativar: Settings > General > Danger Zone > Change visibility > Private
> (o GitHub Pages gratuito deixa de funcionar com repositório privado).

1. **Settings > Secrets and variables > Actions > New repository secret**:
   `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
2. Pronto. Todo dia às 3h (Brasília) o workflow `Backup diário` roda.
3. Para baixar: **Actions > Backup diário > (execução do dia) > Artifacts**.
   Cada backup fica disponível por 90 dias.
4. Para rodar na hora: **Actions > Backup diário > Run workflow**.

> O plano gratuito do Supabase não inclui backups que você possa baixar.
> Por isso o backup diário próprio é importante. Nos planos pagos, o Supabase
> também guarda backups diários (Database > Backups).

## O que tem no arquivo

```json
{
  "sistema": "karbo-prospec",
  "versao": 1,
  "gerado_em": "2026-12-10T13:16:11.000Z",
  "banco": "Supabase",
  "totais": { "comercios": 120, "vendas": 8, "...": 0 },
  "tabelas": { "pesquisas": [], "comercios": [], "abordagens": [], "contatos": [], "vendas": [], "opt_outs": [], "registro": [] }
}
```

O arquivo tem dados de comércios e o faturamento. Guarde em local privado.

## Como recuperar

### Apaguei ou estraguei dados

1. Baixe um backup do estado atual (para não perder nada do que ainda está certo).
2. Escolha o backup mais recente de **antes** do problema.
3. Restaure de um dos jeitos:
   - **Pela tela:** Backup e sistema > Restaurar backup > escolha o arquivo > digite `RESTAURAR`.
   - **Por comando:**
     ```bash
     npm run restaurar -- backups/karbo-backup-2026-12-10-03-00-00.json --confirmar
     ```
     O comando faz sozinho um backup do estado atual antes de restaurar.

A restauração **substitui tudo** pelos dados do arquivo. O que foi feito depois
da data do backup se perde (por isso o passo 1).

### Excluí uma venda por engano

Toda exclusão de venda fica guardada no histórico (**Backup e sistema >
Histórico de ações**, ação `venda_removida`, com todos os dados). Registre a
venda de novo com esses valores.

### Perdi o projeto do Supabase

1. Crie um projeto novo e rode as migrações (veja INSTALACAO.md, etapa 2).
2. Troque `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
3. Restaure o último backup.

### Perdi o código

O código fica no GitHub (quando estiver lá) e no Library do projeto Claude
(`karbo-prospec.zip`). Baixe, rode `npm install`, recrie o `.env.local` e pronto.
As chaves não ficam no código: guarde-as num gerenciador de senhas.

## Teste de recuperação (uma vez por mês)

Para ter certeza de que o backup funciona, rode no seu computador, **sem** as
chaves do Supabase (modo local):

```bash
npm run restaurar -- <backup-mais-recente>.json --confirmar
npm run dev
```

Confira se os números do Painel batem com os do sistema publicado.
