import React, { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ChamadaPage } from "@/pages/ChamadaPage";
import { trackFunnelEvent, trackPageView } from "@/lib/tracking";
import { applyRouteSeo } from "@/lib/seo";
import { bindQuizSoundListeners } from "@/lib/soundEffects";

const MagicLayer = lazy(() => import("@/components/MagicLayer").then((m) => ({ default: m.MagicLayer })));
const HomePage = lazy(() => import("@/pages/HomePage").then((m) => ({ default: m.HomePage })));
const PedidoPage = lazy(() => import("@/pages/PedidoPage").then((m) => ({ default: m.PedidoPage })));
const CriandoPage = lazy(() => import("@/pages/CriandoPage").then((m) => ({ default: m.CriandoPage })));
const RevisarPage = lazy(() => import("@/pages/RevisarPage").then((m) => ({ default: m.RevisarPage })));
const PagamentoPage = lazy(() => import("@/pages/PagamentoPage").then((m) => ({ default: m.PagamentoPage })));
const ObrigadoPage = lazy(() => import("@/pages/ObrigadoPage").then((m) => ({ default: m.ObrigadoPage })));
const ObrigadoProvisorioPage = lazy(() =>
  import("@/pages/ObrigadoPage").then((m) => ({ default: m.ObrigadoProvisorioPage }))
);
const AgradecimentoPage = lazy(() =>
  import("@/pages/AgradecimentoPage").then((m) => ({ default: m.AgradecimentoPage }))
);
const VideoPage = lazy(() => import("@/pages/VideoPage").then((m) => ({ default: m.VideoPage })));
const LigacaoPage = lazy(() => import("@/pages/LigacaoPage").then((m) => ({ default: m.LigacaoPage })));
const AvaliarPage = lazy(() => import("@/pages/ExtrasPages").then((m) => ({ default: m.AvaliarPage })));
const CompletarPage = lazy(() => import("@/pages/ExtrasPages").then((m) => ({ default: m.CompletarPage })));
const ExclusaoDeDadosPage = lazy(() =>
  import("@/pages/ExtrasPages").then((m) => ({ default: m.ExclusaoDeDadosPage }))
);
const ParentConsentPage = lazy(() => import("@/pages/ExtrasPages").then((m) => ({ default: m.ParentConsentPage })));
const PrivacidadePage = lazy(() => import("@/pages/ExtrasPages").then((m) => ({ default: m.PrivacidadePage })));
const TermosPage = lazy(() => import("@/pages/ExtrasPages").then((m) => ({ default: m.TermosPage })));
const WaitlistConfirmPage = lazy(() =>
  import("@/pages/ExtrasPages").then((m) => ({ default: m.WaitlistConfirmPage }))
);
const AdminPage = lazy(() => import("@/pages/AdminPage").then((m) => ({ default: m.AdminPage })));

function RouteObserver() {
  const { pathname } = useLocation();
  useEffect(() => bindQuizSoundListeners(), []);
  useEffect(() => {
    window.scrollTo(0, 0);
    applyRouteSeo(pathname);
    trackPageView(pathname);
    trackFunnelEvent("visita", pathname);
  }, [pathname]);
  return null;
}

function ConditionalMagicLayer() {
  const { pathname } = useLocation();
  if (
    pathname.startsWith("/chamada") ||
    pathname.startsWith("/ligacao") ||
    pathname.startsWith("/agradecimento")
  ) {
    return null;
  }
  return (
    <Suspense fallback={null}>
      <MagicLayer />
    </Suspense>
  );
}

function PageFallback() {
  return <div className="scene-night min-h-screen" aria-busy="true" />;
}

export function App() {
  return (
    <BrowserRouter>
      <RouteObserver />
      <ConditionalMagicLayer />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/chamada" element={<ChamadaPage />} />
          <Route path="/pedido" element={<PedidoPage />} />
          <Route path="/criando" element={<CriandoPage />} />
          <Route path="/criando/:orderId" element={<CriandoPage />} />
          <Route path="/revisar" element={<RevisarPage />} />
          <Route path="/revisar/:orderId" element={<RevisarPage />} />
          <Route path="/pagamento" element={<PagamentoPage />} />
          <Route path="/pagamento/:orderId" element={<PagamentoPage />} />
          <Route path="/obrigado" element={<ObrigadoPage />} />
          <Route path="/obrigado/:orderId" element={<ObrigadoPage />} />
          <Route path="/obrigado-provisorio" element={<ObrigadoProvisorioPage />} />
          <Route path="/agradecimento" element={<AgradecimentoPage />} />
          <Route path="/video" element={<VideoPage />} />
          <Route path="/video/:orderId" element={<VideoPage />} />
          <Route path="/ligacao" element={<LigacaoPage />} />
          <Route path="/ligacao/:token" element={<LigacaoPage />} />
          <Route path="/completar/:orderId" element={<CompletarPage />} />
          <Route path="/avaliar/:orderId" element={<AvaliarPage />} />
          <Route path="/privacidade" element={<PrivacidadePage />} />
          <Route path="/privacy" element={<PrivacidadePage />} />
          <Route path="/privacidad" element={<PrivacidadePage />} />
          <Route path="/termos" element={<TermosPage />} />
          <Route path="/terms" element={<TermosPage />} />
          <Route path="/terminos" element={<TermosPage />} />
          <Route path="/exclusao-de-dados" element={<ExclusaoDeDadosPage />} />
          <Route path="/parent-consent" element={<ParentConsentPage />} />
          <Route path="/waitlist-confirm" element={<WaitlistConfirmPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/chamada" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
export default App;
