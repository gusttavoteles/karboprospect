# Instalação e configuração

Este guia leva o sistema do modo demonstração até o uso real. Faça na ordem.
Cada etapa é independente: o que não estiver configurado continua em modo
demonstração.

## 1. Rodar no computador

1. Instale o [Node.js 22](https://nodejs.org) ou mais novo.
2. Na pasta do projeto:
   ```bash
   npm install
   cp .env.example .env.local
   npm run dev
   ```
3. Abra http://localhost:3000.

## 2. Banco de dados (Supabase)

1. Crie a conta em https://supabase.com e clique em **New project**.
   Região sugerida: **South America (São Paulo)**. Guarde a senha do banco.
2. No projeto, abra **SQL Editor**, cole o conteúdo de
   `supabase/migrations/0001_schema_inicial.sql` e clique em **Run**.
3. Repita com `supabase/migrations/0002_abordagens_iniciais.sql`.
4. Em **Project Settings > API** copie:
   - **Project URL** para `SUPABASE_URL`
   - a chave **service_role** (secreta) para `SUPABASE_SERVICE_ROLE_KEY`
5. Reinicie o `npm run dev`. Na tela **Backup e sistema**, “Banco de dados”
   deve aparecer como OK.

> A chave service_role dá acesso total ao banco. Ela fica só no servidor
> (`.env.local` ou nas variáveis do provedor). Nunca coloque no código, num
> print ou numa mensagem.

**Já testou em modo demonstração e quer levar os dados?** Antes de preencher
as chaves do Supabase, vá em **Backup e sistema > Baixar backup**. Depois de
conectar, use **Restaurar backup** com esse arquivo.

## 3. Google Maps (Places API)

1. Acesse https://console.cloud.google.com e crie um projeto (ex.: “Karbo Prospec”).
2. Ative o faturamento do projeto (a Google pede cartão, mas dá uma cota
   mensal gratuita; confira os valores atuais em
   https://developers.google.com/maps/billing-and-pricing/pricing).
3. Em **APIs e serviços > Biblioteca**, ative **Places API (New)**.
4. Em **APIs e serviços > Credenciais**, crie uma **Chave de API**.
   Em “Restrições de API”, deixe só a **Places API (New)**.
5. Coloque a chave em `GOOGLE_PLACES_API_KEY`.
6. Recomendado: em **Faturamento > Orçamentos e alertas**, crie um alerta
   (ex.: R$ 50) para não ter surpresa.

Cada pesquisa de 20 comércios é 1 chamada à API (60 comércios = 3 chamadas).
O sistema pede telefone, site, nota e avaliações, que ficam na faixa de preço
“Enterprise” da Text Search.

## 4. Claude (mensagens personalizadas)

1. Crie a conta em https://console.anthropic.com e adicione créditos.
2. Em **API Keys**, crie uma chave e coloque em `ANTHROPIC_API_KEY`.
3. O modelo padrão é `claude-opus-5-5` (`ANTHROPIC_MODEL`). Cada mensagem é
   curta, então o custo por mensagem é baixo (centavos).

Se o Claude falhar ou a chave acabar, o sistema usa o modelo de texto da
abordagem e avisa na tela. Nada trava.

## 5. Dados da Karbo nas mensagens

- `KARBO_NOME_REMETENTE`: nome que assina as mensagens (ex.: Gusttavo).
- `KARBO_WHATSAPP`: número da Karbo (só dígitos, com 55).
- `KARBO_LINK_DEMO`: reservado para o link do bio site de demonstração.

## 6. Publicar na internet (para usar de qualquer lugar)

Recomendado: **Vercel** (gratuito para começar) + **Supabase**.

1. O código está no GitHub, na pasta `sistema/` do repositório `karboprospect`.
2. Em https://vercel.com, **Add New > Project**, escolha o repositório e, em
   **Root Directory**, selecione `sistema`.
3. Em **Environment Variables**, cadastre todas as variáveis do `.env.local`,
   **incluindo `APP_PASSWORD`** (sem ela, qualquer pessoa com o link entra).
4. Clique em **Deploy**.

> Na Vercel o modo de arquivo local não funciona (o disco é só leitura).
> Conecte o Supabase antes de publicar.

## 7. Backup diário automático

O workflow `.github/workflows/backup-diario.yml` (na raiz do repositório) gera
um backup todo dia às 3h (Brasília), **mas só em repositório privado**: num
repositório público, os arquivos de backup poderiam ser baixados por outras
pessoas. Detalhes em [BACKUP.md](BACKUP.md).
