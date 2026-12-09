# PENDENTE (backend/planilha): gravar os códigos das opções do funil

**Status:** o site já envia os dados. A planilha (Google Apps Script) ainda **ignora** o campo novo. Falta só o lado da planilha.

## O que mudou no funil
Na etapa de personalização (`/chamada`) o cliente não digita mais idade, presente, conquista, quem manda nem recado. Ele **escolhe opções**. Cada opção tem um **código estável** (catálogo em `src/config/opcoes.ts`). Esses códigos são usados pelo painel/editor para achar a cena pronta (`<tipo>_<codigo>.mp4`).

Só o **nome da criança** continua texto livre.

## O que o site envia agora
`POST /api/order-sync` (`src/lib/orderSync.ts` → `api/order-sync.ts` → Apps Script) leva um campo novo, **`selecoes`**: uma **string JSON** (máx. 600 caracteres), por exemplo:

```json
{"idade_cod":"6","presente_cod":"boneca","conquista_cod":["ler","cuidou_irmao"],"remetente_cod":"mamae","combinado_cod":["escola","dentes"]}
```

| Chave | Tipo | Valores |
|---|---|---|
| `idade_cod` | texto | `1` a `12` ou `mais12` |
| `presente_cod` | texto | código de `PRESENTES` ou `surpresa` |
| `conquista_cod` | lista (até 2) | códigos de `CONQUISTAS` |
| `remetente_cod` | texto | `mamae`, `papai`, `mamae_papai`, `vovo`, `vovo_m`, `avos`, `familia`, `dinda`, `titia`, `tio`, `outra` |
| `combinado_cod` | lista (até 3, pode ser vazia) | `chupeta`, `caminha`, `comida`, `dentes`, `brinquedos`, `celular`, `obedecer`, `escola` |

Os campos antigos continuam sendo preenchidos **com o texto da opção**, então as colunas 1–29 seguem funcionando:
`childAge` (Idade), `giftWish` (Presente), `behaviorNote` (Conquista), `noteSender`/`relationship` (Quem Manda o Recado). O campo `note` (Recado) agora vai **vazio**.

## O que falta fazer
1. **`integrations/google-apps-script.js`**: adicionar colunas **depois da 29** (nunca reordenar as 1–29). Sugestão:

   | Col. | Cabeçalho | Origem (`JSON.parse(p.selecoes)`) |
   |---|---|---|
   | 30 | `idade_cod` | `idade_cod` |
   | 31 | `presente_cod` | `presente_cod` |
   | 32 | `conquista_cod` | `conquista_cod.join(",")` |
   | 33 | `remetente_cod` | `remetente_cod` |
   | 34 | `combinado_cod` | `combinado_cod.join(",")` |

   - Incluir os 5 cabeçalhos no array `COLUNAS`.
   - Em `salvarOuAtualizarPedido`, preencher `rowData[29..33]`, e no ramo de pedido já existente manter `existing[29..33]` quando o payload vier vazio (igual às UTMs).
   - Fazer `JSON.parse` dentro de `try/catch` (se vier vazio ou inválido, gravar vazio, nunca quebrar o pedido) e passar cada valor por `sanitizeCell`.
2. **Painel / editor:** ler essas colunas para montar o vídeo **por código** (idade → remetente → conquista → presente → combinado). Detalhes e a lista das 60 cenas: `docs/plano-biblioteca-generica.md` no repositório do painel (`oficina-polo-norte`, seções 4 a 8 e 16).
3. Pedidos **antigos** (antes desta mudança) não têm os códigos: o painel deve cair no caminho atual (gerar a cena) quando a coluna estiver vazia.

## Observações
- `selecoes` foi liberado em `api/order-sync.ts` (lista de campos aceitos). Campo novo que não estiver lá é descartado.
- Se mudar ou renomear um código em `src/config/opcoes.ts`, renomeie também a cena na biblioteca. Não reaproveite códigos.
- Falas dos clipes do Papai Noel no funil (C08 quem manda, C09 combinados): seção 16 do plano do painel. Hoje o funil ainda usa a C07 e abre os combinados sem vídeo, até esses clipes existirem.
