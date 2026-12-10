# Problemas comuns

Antes de tudo: **Backup e sistema** mostra quais conexões estão OK e as últimas
ações (inclusive erros de pesquisa). O terminal onde o sistema roda (ou os
logs da Vercel) mostra o detalhe técnico.

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| “Google Places respondeu 403” | Places API (New) não ativada, chave restrita a outra API ou faturamento desligado | Google Cloud > APIs e serviços: ative **Places API (New)**, confira as restrições da chave e o faturamento. |
| “Google Places respondeu 400” | Chave inválida ou pesquisa vazia | Confira `GOOGLE_PLACES_API_KEY` (sem espaços). |
| “Google Places respondeu 429” | Cota estourada | Espere alguns minutos ou aumente a cota no Google Cloud. |
| Pesquisa trouxe poucos resultados novos | Comércios já estavam no banco | Normal: o sistema não duplica. Pesquise outro bairro ou nicho. |
| Comércios com “(demo)” no nome | Sem `GOOGLE_PLACES_API_KEY` | São fictícios. Configure a chave. Pode apagar os demo no Supabase (filtro `place_id` começando com `demo-`). |
| “Chave do Claude inválida; usei o modelo de texto” | `ANTHROPIC_API_KEY` errada ou revogada | Gere outra no console da Anthropic. |
| “Limite de uso do Claude atingido” | Muitos pedidos ou créditos acabaram | Espere um minuto ou adicione créditos. |
| “Supabase (comercios): relation ... does not exist” | Migrações não aplicadas | Rode `0001` e `0002` no SQL Editor. |
| “Supabase: Invalid API key” | Chave errada (talvez a anon em vez da service_role) | Use a chave **service_role**. |
| WhatsApp não abre | Navegador bloqueou a nova aba | Permita pop-ups para o site. O link também aparece na tela após registrar. |
| WhatsApp diz que o número não existe | Número fixo sem WhatsApp | Marque o contato como “Sem interesse” e tente por outro canal. |
| Tela pede senha em loop | `APP_PASSWORD` mudou ou cookies bloqueados | Entre de novo; libere cookies do site. |
| Na Vercel, erro ao gravar `data/karbo-db.json` | Supabase não configurado | Na Vercel só funciona com Supabase. |
| Dados sumiram | Restauração ou exclusão | Veja [BACKUP.md](BACKUP.md), seção “Como recuperar”. |

## Conferir se o código está saudável

```bash
npm test           # regras de pontuação, telefone e A/B
npm run typecheck  # tipos
npm run build      # build de produção
```
