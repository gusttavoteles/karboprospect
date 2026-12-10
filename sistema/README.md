# Karbo Prospec

> Este é o código do sistema. Ele roda num servidor Node (Vercel), não no GitHub Pages. A prévia estática fica na raiz do repositório.

Sistema de prospecção de clientes da **Karbo System**. Ele procura comércios no
Google Maps por nicho e cidade, avalia quem é um bom cliente para o bio site,
escreve a mensagem de abordagem com o Claude, abre o WhatsApp com um clique,
compara abordagens (teste A/B) e mostra quanto a Karbo já faturou.

## O que o sistema faz

| Tela | Para que serve |
|---|---|
| **Painel** | Faturamento, leads, mensagens enviadas, funil e últimas pesquisas. |
| **Nova pesquisa** | Escolhe nicho, cidade e quantidade (até 60) e busca no Google Maps. |
| **Leads** | Lista com site, WhatsApp, avaliações, nota e pontuação de interesse. Filtros e exportação para planilha. |
| **Lead** | Dados do Google, motivo da pontuação, mensagem gerada pelo Claude, botão “Abrir no WhatsApp”, status do contato, anotações e opt-out. |
| **Abordagens (A/B)** | Variantes de mensagem, distribuição automática e taxas de resposta, interesse, fechamento e faturamento por variante. |
| **Faturamento** | Registro de vendas e gráficos por mês e por serviço. |
| **LGPD (opt-out)** | Números bloqueados, que nunca mais recebem mensagem. |
| **Backup e sistema** | Baixar e restaurar backup, ver conexões e histórico de ações. |

## Começar em 3 passos (modo demonstração)

Precisa do [Node.js 22 ou mais novo](https://nodejs.org).

```bash
npm install
npm run dev
```

Abra http://localhost:3000. Sem nenhuma chave, o sistema funciona em **modo
demonstração**: guarda os dados em `data/karbo-db.json`, a pesquisa gera
comércios fictícios (marcados com “demo”) e as mensagens usam os modelos de
texto. Depois é só preencher as chaves (veja abaixo) e tudo passa a ser real.

## Ligar as integrações

Copie `.env.example` para `.env.local` e preencha. O passo a passo completo
(criar conta, onde achar cada chave, aplicar o banco) está em
[docs/INSTALACAO.md](docs/INSTALACAO.md).

| Variável | Liga o quê |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Banco de dados na nuvem (Supabase) |
| `GOOGLE_PLACES_API_KEY` | Pesquisa real no Google Maps |
| `ANTHROPIC_API_KEY` | Mensagens personalizadas escritas pelo Claude |
| `APP_PASSWORD` | Senha para entrar no sistema (obrigatória quando publicar) |

## Documentação

- [docs/INSTALACAO.md](docs/INSTALACAO.md): instalar, conectar Supabase, Google e Claude, e publicar.
- [docs/FUNCIONAMENTO.md](docs/FUNCIONAMENTO.md): pontuação, mensagens, teste A/B, faturamento e LGPD.
- [docs/ARQUITETURA.md](docs/ARQUITETURA.md): pastas, arquivos e tabelas do banco.
- [docs/BACKUP.md](docs/BACKUP.md): rotina de backup e como recuperar dados.
- [docs/PROBLEMAS.md](docs/PROBLEMAS.md): erros comuns e como resolver.
- [CHANGELOG.md](CHANGELOG.md): histórico de versões.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Roda no seu computador, com recarga automática |
| `npm run build` e `npm start` | Versão de produção |
| `npm test` | Testes da pontuação, telefones e teste A/B |
| `npm run typecheck` | Confere os tipos do código |
| `npm run backup` | Salva todos os dados em `backups/` |
| `npm run restaurar -- <arquivo> --confirmar` | Restaura um backup |
