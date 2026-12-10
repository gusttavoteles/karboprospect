# Como o sistema funciona

## 1. Pesquisa no Google Maps

Arquivo: `lib/places.ts`, ação `pesquisar` em `lib/acoes.ts`.

1. O sistema busca “*nicho* em *cidade*” na Text Search da Places API (New),
   em português e restrito ao Brasil.
2. A Google entrega até 20 por página e no máximo 60 por pesquisa. Para mais
   resultados, pesquise por bairro.
3. Comércios fechados definitivamente são ignorados.
4. Comércios que já estão no banco (mesmo `place_id`) **não** são duplicados.
5. Para cada comércio novo, o sistema calcula o WhatsApp, o tipo de site e a
   pontuação, e confere a lista de opt-out.

## 2. WhatsApp

Arquivo: `lib/telefone.ts`.

- O telefone do Google é convertido para o formato do WhatsApp: `55 + DDD + número`.
- Números de outros países são descartados.
- **Celular** (9 na frente, 11 dígitos com DDD) é marcado como “provável WhatsApp”.
  Fixo aparece com o aviso “pode não ter WhatsApp” (muitos fixos usam WhatsApp Business, então o botão continua disponível).

## 3. Pontuação de interesse (0 a 100)

Arquivo: `lib/pontuacao.ts` (os pesos ficam na constante `PESOS`).

| Critério | Pontos |
|---|---|
| Sem site no perfil do Google | +40 |
| “Site” é só Instagram, Facebook, Linktree, wa.me ou site antigo do Google (business.site) | +30 |
| Site próprio | 0 |
| 50 avaliações ou mais | +25 |
| 20 a 49 avaliações | +20 |
| 5 a 19 avaliações | +10 |
| 1 a 4 avaliações | +3 |
| Nota 4,5 ou mais | +15 |
| Nota 4,0 a 4,4 | +10 |
| Nota 3,5 a 3,9 | +5 |
| Telefone celular (provável WhatsApp) | +20 |

Classificação: **Quente** 70 ou mais, **Morno** 45 a 69, **Frio** abaixo de 45.

A lógica: o melhor lead é quem tem clientes (avaliações e boa nota), mas não
tem site, então perde quem procura no Google. Para mudar os pesos, edite `PESOS`
e atualize esta tabela e `tests/pontuacao.test.ts`. A pontuação de leads já
salvos não muda sozinha.

## 4. Mensagens

Arquivo: `lib/mensagem.ts`.

- Com a chave do Claude, ele recebe as **instruções da abordagem** e os
  **dados reais do comércio** e escreve uma mensagem curta, em tom humano, sem
  inventar fatos. O texto de sistema descreve os produtos e preços da Karbo
  (Bio Essencial R$ 297 e Bio Profissional R$ 497). **Se os preços mudarem,
  edite a constante `SISTEMA` nesse arquivo.**
- Sem a chave, ou se o Claude falhar, o sistema usa o **modelo de texto** da
  abordagem, trocando `{nome}`, `{cidade}`, `{nicho}`, `{avaliacoes}`, `{nota}`,
  `{site_frase}` e `{remetente}`.
- A frase de opt-out é acrescentada sempre, pelo sistema.
- A mensagem pode ser editada antes de enviar.

### Envio

O botão **Abrir no WhatsApp e registrar** abre `wa.me` com o texto pronto
(no WhatsApp Web ou no app) e registra o contato. Quem envia é você: confira e
aperte enviar. Esse formato não arrisca banimento do número.

**Próximo passo (futuro):** envio automático pela API oficial do WhatsApp
Business (Meta). O banco já tem o campo `contatos.canal` (`whatsapp_link` ou
`whatsapp_api`) para isso. A API oficial exige modelo de mensagem aprovado para
o primeiro contato.

## 5. Teste A/B das abordagens

Arquivos: `lib/ab.ts`, tela `app/(sistema)/abordagens`.

- Cada abordagem tem **instruções para o Claude** e um **modelo de texto**.
- No modo **Automática**, o lead recebe a abordagem ativa com **menos envios**,
  então todas são testadas em quantidades parecidas.
- Depois do envio, marque no lead o que aconteceu:
  **Enviado → Respondeu → Interessado → Fechou**, ou **Sem interesse**.
- A tela mostra, por abordagem: enviados, taxa de resposta, de interesse, de
  fechamento e o faturamento das vendas ligadas aos leads dela.
- O sistema só declara vencedora com **30 envios ou mais de cada** e diferença
  confiável (teste estatístico de 95%). Antes disso, mostra “poucos dados”.
- Para testar uma ideia nova, crie uma abordagem nova em vez de editar uma que
  já está no teste. Pause as que perderem.

## 6. Faturamento

Tela `app/(sistema)/faturamento`, cálculos em `lib/consultas.ts`.

- Registre cada venda com cliente, serviço, valor, data e forma de pagamento.
- Quando um contato é marcado como **Fechou**, o lead mostra o link
  “Registrar o valor da venda”, que já liga a venda ao lead (assim ela conta no
  teste A/B).
- Vendas antigas, de antes do sistema, podem ser registradas sem lead.
- O painel mostra total, mês, ano, ticket médio, últimos 12 meses e por serviço.
- Excluir uma venda guarda uma cópia dela no histórico de ações (tabela `registro`).

## 7. LGPD

- Toda mensagem termina com “Se preferir não receber mensagens nossas, é só responder SAIR.”
- Quando alguém pedir para parar, abra o lead e clique em **Marcar opt-out**.
  O número vai para a tabela `opt_outs` e todos os leads com o mesmo número
  ficam bloqueados, inclusive em pesquisas futuras.
- O sistema guarda só dados públicos de perfis comerciais e o histórico de contato.
- Se alguém pedir para apagar os dados: apague o lead no Supabase (Table Editor >
  comercios) e mantenha só o número em `opt_outs`, para não contatar de novo.

## 8. Acesso

Com `APP_PASSWORD` preenchida, todas as telas pedem senha (cookie de 30 dias).
Trocar a senha derruba as sessões abertas. Arquivo: `proxy.ts`.
