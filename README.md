# Papai Noel Mágico — Clone Completo 1:1 (Todas as Páginas + Todos os Vídeos)

Clone completo e autônomo em **React + TypeScript + Vite + Tailwind CSS v4**, compatível com Lovable, Vercel, Netlify ou servidor próprio, contendo **todas as rotas, fluxos interativos, fontes originais, imagens e todos os vídeos originais baixados localmente**.

## 🚀 Como rodar localmente

```bash
npm install
npm run dev
```

Acesse:
- **Chamada Interativa do Papai Noel**: `http://localhost:8080/chamada`
- **Landing Page Principal**: `http://localhost:8080/`
- **Painel de Configuração e Testes em 1 Clique**: `http://localhost:8080/admin`

---

## 📄 Todas as Páginas Clonadas

| Rota | Descrição |
| --- | --- |
| `/chamada` | Chamada em vídeo interativa completa (C01 → C01B → C02..C07 → Contato → Escrita ao vivo C10/C11 → Lacre C12 → Trenó C13 → Envelope com partículas → Carta aberta + vídeo exemplo + bolha circular C14 + Ingresso do Polo Norte) |
| `/` | Landing Page completa ( luzes de Natal, neve em canvas, VSL/exemplo 720p, contador para o Natal, Como funciona, O que tem no vídeo, Extras, Avaliações, FAQ e CTA flutuante) |
| `/pedido` | Formulário em papel envelhecido ("Querido Papai Noel", selo de cera Carinhoso/Engraçado/Motivacional, até 5 crianças, endereço e animação do envelope voando) |
| `/criando/:orderId` | Oficina do Papai Noel com pegadas das renas e mensagens animadas |
| `/revisar/:orderId` | Pergaminho desenrolando letra por letra com destaque do nome, edição manual, até 3 novas versões, vídeo de exemplo e aprovação |
| `/pagamento` e `/pagamento/:orderId` | Checkout completo (variantes `A_antigo` com banner e 5 order bumps ilustrados, `B_novo` com 3 pacotes, `A_enxuto` e redirecionamento externo `B_cakto`), QR Code Pix copia-e-cola real + cartão + modal Exit-Intent de R$ 19,90 + Rastreador do Trenó |
| `/obrigado`, `/obrigado/:orderId`, `/obrigado-provisorio` | Pós-compra com barra de gravação, opt-in de WhatsApp, vídeo extra e Upsells (`Contagem Regressiva` de 5 vídeos + `Ligação na noite de Natal`) |
| `/video/:orderId` | Página de entrega do vídeo com player customizado, barra de progresso, tela cheia, download, compartilhamento no WhatsApp, certificado e contagem regressiva |
| `/ligacao/:token` | Simulador de ligação de vídeo recebida do Papai Noel com toque sonoro, botão Atender, cronômetro e legendas sincronizadas |
| `/completar/:orderId` | Preenchimento pós-pagamento (fluxo Hotmart/externo) |
| `/avaliar/:orderId` | Página de avaliação de 1 a 5 estrelas |
| `/privacidade`, `/termos`, `/exclusao-de-dados` | Páginas jurídicas completas (incluindo aliases `/privacy`, `/privacidad`, `/terms`, `/terminos`, `/parent-consent`, `/waitlist-confirm`) |
| `/admin` | Painel local para editar preços, chave Pix, link externo de checkout (Cakto/Kiwify/Hotmart) e testar qualquer tela em 1 clique |

---

## 🎬 Onde ficam os vídeos (para usar ou substituir pelos seus)

Todos os **18 arquivos de vídeo** originais já estão salvos em `public/videos/`:

- `public/videos/chamada/pt/C01.mp4` — Abertura ("Você está preparando uma surpresa?")
- `public/videos/chamada/pt/C01B.mp4` — Explicação da chamada ("Vamos começar! 🎅")
- `public/videos/chamada/pt/C02.mp4` — Pergunta: Nome da criança
- `public/videos/chamada/pt/C03.mp4` — Pergunta: Idade da criança
- `public/videos/chamada/pt/C04.mp4` — Pergunta: Ainda acredita na magia do Natal?
- `public/videos/chamada/pt/C04B.mp4` — Resposta extra quando "Está começando a desconfiar…"
- `public/videos/chamada/pt/C05.mp4` — Pergunta: Presente pedido
- `public/videos/chamada/pt/C06.mp4` — Pergunta: Conquista / o que fez de bonito
- `public/videos/chamada/pt/C07.mp4` — Pergunta: Recadinho opcional
- `public/videos/chamada/pt/C10.mp4` — Transição pós-contato ("Deixa eu escrever essa carta agora mesmo!")
- `public/videos/chamada/pt/C11.mp4` — Papai Noel escrevendo a carta ao vivo
- `public/videos/chamada/pt/C12.mp4` — Duende lacrando o envelope com cera
- `public/videos/chamada/pt/C13.mp4` — Trenó decolando para entregar o envelope
- `public/videos/chamada/pt/C14.mp4` — Bolha circular flutuante na tela da carta pronta
- `public/videos/chamada/pt/lite/C12.mp4`, `C13.mp4`, `C14.mp4` — Versões leves p/ conexões lentas
- `public/videos/chamada/pt/poster/C01.webp` e `envelope.webp` — Capa inicial e envelope do Polo Norte
- `public/data/chamada-media-pt.json` — Legendas sincronizadas palavra por palavra (karaokê dourado)
- `public/videos/exemplo/exemplo-papai-noel.mp4` — Vídeo VSL 16:9 (720p) de exemplo

Para alterar preços, link de checkout externo, chave Pix ou URLs de mídia no código-fonte, edite `src/config/siteConfig.ts` (ou use `/admin` diretamente no navegador).
