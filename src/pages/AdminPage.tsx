import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import {
  formatCurrencyBRL,
  getSiteConfig,
  resetSiteConfig,
  saveSiteConfig,
  SiteConfig,
} from "@/config/siteConfig";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { createOrder, getAllOrdersList, updateOrder } from "@/lib/orderStore";

export function AdminPage() {
  const navigate = useNavigate();
  const [cfg, setCfg] = useState<SiteConfig>(() => getSiteConfig());
  const [orders, setOrders] = useState(() => getAllOrdersList());
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = saveSiteConfig(cfg);
    setCfg(updated);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleReset = () => {
    const def = resetSiteConfig();
    setCfg(def);
  };

  const handleCreateDemoOrder = async (target: "revisar" | "pagamento" | "obrigado" | "video" | "ligacao") => {
    const demo = await createOrder({
      childName: "Helena",
      childAge: 6,
      giftWish: "Bicicleta rosa",
      behaviorNote: "Aprendeu a ler e cuidou com muito carinho do irmãozinho",
      note: "Mamãe e papai têm muito orgulho de você!",
      customerName: "Camila Silva",
      customerEmail: "camila@exemplo.com",
      phone: "(11) 99999-9999",
      consent: true,
      autoApprove: target !== "revisar",
    });
    if (target === "obrigado" || target === "video" || target === "ligacao") {
      updateOrder(demo.orderId, (prev) => ({
        ...prev,
        status: "paid",
        bumps: { ...prev.bumps, certificate: true, christmas_call: true },
      }));
    }
    setOrders(getAllOrdersList());
    if (target === "revisar") navigate(`/revisar/${demo.orderId}`);
    else if (target === "pagamento") navigate(`/pagamento/${demo.orderId}`);
    else if (target === "obrigado") navigate(`/obrigado/${demo.orderId}`);
    else if (target === "video") navigate(`/video/${demo.orderId}?k=${demo.accessToken}`);
    else navigate(`/ligacao/${demo.callSchedule.linkToken}?simulate=true`);
  };

  return (
    <div className="min-h-screen bg-cream font-body text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/15 pb-5">
          <div>
            <p className="text-xs font-bold tracking-widest text-holly uppercase">Painel Local de Configuração</p>
            <h1 className="mt-1 font-display text-3xl font-semibold">Administração · Papai Noel Mágico</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/chamada">Abrir /chamada</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/">Abrir Home (/)</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/pedido">Abrir /pedido</Link>
            </Button>
          </div>
        </div>

        {/* One-Click Flow Testers */}
        <section className="rounded-2xl border border-gold/50 bg-parchment p-5">
          <h2 className="font-display text-xl font-semibold">🚀 Testar qualquer página do funil em 1 clique</h2>
          <p className="mt-1 text-sm text-ink/70">
            Cria um pedido de demonstração ("Helena, 6 anos") e abre direto a tela escolhida:
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => void handleCreateDemoOrder("revisar")}>Testar /revisar (Carta)</Button>
            <Button onClick={() => void handleCreateDemoOrder("pagamento")}>Testar /pagamento (Checkout)</Button>
            <Button onClick={() => void handleCreateDemoOrder("obrigado")}>Testar /obrigado (Upsells)</Button>
            <Button onClick={() => void handleCreateDemoOrder("video")}>Testar /video (Entrega)</Button>
            <Button onClick={() => void handleCreateDemoOrder("ligacao")}>Testar /ligacao (Chamada Recebida)</Button>
          </div>
        </section>

        {/* Configuration Form */}
        <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-ink/15 bg-snow p-6 shadow-sm">
          <h2 className="font-display text-2xl font-semibold">⚙️ Configurações de Checkout, Preços e Integrações</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold">
              Modelo de Checkout
              <select
                className="field mt-1"
                value={cfg.checkoutVariant}
                onChange={(e) =>
                  setCfg((prev) => ({
                    ...prev,
                    checkoutVariant: e.target.value as SiteConfig["checkoutVariant"],
                  }))
                }
              >
                <option value="A_antigo">Checkout Completo com Banner + 5 Bumps (A_antigo)</option>
                <option value="B_novo">Checkout de 3 Pacotes: Vídeo / Mágico / Completo (B_novo)</option>
                <option value="A_enxuto">Checkout Enxuto (A_enxuto)</option>
                <option value="B_cakto">Redirecionar para Link Externo — Cakto / Kiwify / Hotmart (B_cakto)</option>
              </select>
            </label>

            <label className="text-sm font-semibold">
              URL do Checkout Externo (usado quando B_cakto está ativo)
              <input
                type="url"
                placeholder="https://pay.cakto.com.br/seu-link"
                className="field mt-1"
                value={cfg.externalCheckoutUrl}
                onChange={(e) => setCfg((prev) => ({ ...prev, externalCheckoutUrl: e.target.value }))}
              />
            </label>

            <label className="text-sm font-semibold">
              Preço do Vídeo Principal (R$)
              <input
                type="number"
                step="0.10"
                className="field mt-1"
                value={cfg.prices.video}
                onChange={(e) =>
                  setCfg((prev) => ({ ...prev, prices: { ...prev.prices, video: Number(e.target.value) } }))
                }
              />
            </label>

            <label className="text-sm font-semibold">
              Oferta de Saída / Exit-Intent Pix (R$)
              <input
                type="number"
                step="0.10"
                className="field mt-1"
                value={cfg.prices.exitOfferPix}
                onChange={(e) =>
                  setCfg((prev) => ({ ...prev, prices: { ...prev.prices, exitOfferPix: Number(e.target.value) } }))
                }
              />
            </label>

            <label className="text-sm font-semibold">
              Chave Pix (para QR Code interno)
              <input
                type="text"
                className="field mt-1"
                value={cfg.pixKey}
                onChange={(e) => setCfg((prev) => ({ ...prev, pixKey: e.target.value }))}
              />
            </label>

            <label className="text-sm font-semibold">
              WhatsApp de Suporte (com DDI, ex: 5511999999999)
              <input
                type="text"
                className="field mt-1"
                value={cfg.supportWhatsapp}
                onChange={(e) => setCfg((prev) => ({ ...prev, supportWhatsapp: e.target.value }))}
              />
            </label>

            <label className="text-sm font-semibold">
              E-mail de Suporte
              <input
                type="email"
                className="field mt-1"
                value={cfg.supportEmail}
                onChange={(e) => setCfg((prev) => ({ ...prev, supportEmail: e.target.value }))}
              />
            </label>

            <label className="text-sm font-semibold">
              Endpoint de IA p/ Carta (opcional, vazio usa gerador nativo)
              <input
                type="text"
                placeholder="https://seu-backend.com/api/gerar-carta"
                className="field mt-1"
                value={cfg.customLetterApiUrl}
                onChange={(e) => setCfg((prev) => ({ ...prev, customLetterApiUrl: e.target.value }))}
              />
            </label>

            <label className="text-sm font-semibold sm:col-span-2">
              URL do Google Apps Script (Planilha de Pedidos + Webhook Cakto)
              <input
                type="url"
                placeholder="https://script.google.com/macros/s/SEU_ID/exec"
                className="field mt-1"
                value={cfg.orderSyncWebhookUrl}
                onChange={(e) => setCfg((prev) => ({ ...prev, orderSyncWebhookUrl: e.target.value }))}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" className="min-h-11 px-6">
              Salvar configurações
            </Button>
            <Button type="button" variant="outline" className="min-h-11" onClick={handleReset}>
              Restaurar padrões originais
            </Button>
            {savedBanner ? <span className="text-sm font-semibold text-pine">✓ Configurações salvas!</span> : null}
          </div>
        </form>

        {/* Videos Map Reference */}
        <section className="rounded-2xl border border-ink/15 bg-snow p-6 shadow-sm">
          <h2 className="font-display text-2xl font-semibold">🎬 Mapa de todos os vídeos baixados localmente</h2>
          <p className="mt-1 text-sm text-ink/70">
            Todos os vídeos originais já foram baixados em <code>public/videos/</code>! Se quiser substituir qualquer um
            pelos seus próprios vídeos, basta substituir o arquivo correspondente na pasta:
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink/15">
                  <th className="py-2 pr-4">Slot</th>
                  <th className="py-2 pr-4">Arquivo Local</th>
                  <th className="py-2">Momento na Chamada / Site</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {[
                  ["C01", "/videos/chamada/pt/C01.mp4", "Abertura da chamada: 'Você está preparando uma surpresa?'"],
                  ["C01B", "/videos/chamada/pt/C01B.mp4", "Explicação do vídeo personalizado ('Vamos começar! 🎅')"],
                  ["C02", "/videos/chamada/pt/C02.mp4", "Pergunta 1: Qual é o nome da criança?"],
                  ["C03", "/videos/chamada/pt/C03.mp4", "Pergunta 2: Quantos aninhos ela tem?"],
                  ["C04", "/videos/chamada/pt/C04.mp4", "Pergunta 3: Ainda acredita na magia do Natal?"],
                  ["C04B", "/videos/chamada/pt/C04B.mp4", "Resposta extra quando marca 'Está começando a desconfiar…'"],
                  ["C05", "/videos/chamada/pt/C05.mp4", "Pergunta 4: O que pediu de presente este ano?"],
                  ["C06", "/videos/chamada/pt/C06.mp4", "Pergunta 5: O que fez de bonito este ano?"],
                  ["C07", "/videos/chamada/pt/C07.mp4", "Pergunta 6: Quer deixar um recadinho especial?"],
                  ["C10", "/videos/chamada/pt/C10.mp4", "Transição pós-contato: 'Deixa eu escrever essa carta agora!'"],
                  ["C11", "/videos/chamada/pt/C11.mp4", "Papai Noel escrevendo a carta ao vivo na tela"],
                  ["C12", "/videos/chamada/pt/C12.mp4", "Duende lacrando o envelope com cera"],
                  ["C13", "/videos/chamada/pt/C13.mp4", "Trenó decolando do Polo Norte para entregar o envelope"],
                  ["C14", "/videos/chamada/pt/C14.mp4", "Bolha circular flutuante na tela da carta convidando p/ o vídeo"],
                  [
                    "Exemplo VSL",
                    "/videos/exemplo/exemplo-papai-noel.mp4",
                    "Vídeo 16:9 de exemplo na Home, /chamada, /revisar e /pagamento",
                  ],
                ].map(([slot, file, desc]) => (
                  <tr key={slot}>
                    <td className="py-2 pr-4 font-bold text-pk-red">{slot}</td>
                    <td className="py-2 pr-4 font-mono text-xs">{file}</td>
                    <td className="py-2 text-ink/80">{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent Local Orders */}
        <section className="rounded-2xl border border-ink/15 bg-snow p-6 shadow-sm">
          <h2 className="font-display text-2xl font-semibold">📋 Pedidos criados neste navegador ({orders.length})</h2>
          {orders.length === 0 ? (
            <p className="mt-2 text-sm text-ink/60">Nenhum pedido ainda.</p>
          ) : (
            <ul className="mt-4 divide-y divide-ink/10 text-sm">
              {orders.map((o) => (
                <li key={o.orderId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <b>{o.children[0]?.childName}</b> ({o.children[0]?.childAge} anos) · {o.customerEmail} ·{" "}
                    <span className="font-semibold text-pine">{o.status}</span> · {formatCurrencyBRL(cfg.prices[o.package])}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/revisar/${o.orderId}`} className="underline">
                      Revisar
                    </Link>
                    <Link to={`/pagamento/${o.orderId}`} className="underline">
                      Checkout
                    </Link>
                    <Link to={`/obrigado/${o.orderId}`} className="underline">
                      Obrigado
                    </Link>
                    <Link to={`/video/${o.orderId}?k=${o.accessToken}`} className="underline">
                      Vídeo
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
