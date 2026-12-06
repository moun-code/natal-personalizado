interface RouteSeoMeta {
  title: string;
  description: string;
  noindex?: boolean;
}

const DEFAULT_META: RouteSeoMeta = {
  title: "Papai Noel Mágico — Vídeo e Carta Personalizada do Polo Norte",
  description:
    "Converse ao vivo com o Papai Noel, veja ele escrever a carta da sua criança na sua frente e receba um vídeo mágico personalizado com nome, idade, presente e conquista.",
};

export function getRouteSeoMeta(pathname: string): RouteSeoMeta {
  if (pathname === "/") {
    return {
      title: "Papai Noel Mágico — Mensagem em Vídeo e Carta Personalizada de Natal",
      description:
        "Surpreenda quem você ama neste Natal! Vídeo personalizado em que o Papai Noel fala o nome, a idade, o presente pedido e a conquista da criança + carta pronta para imprimir.",
    };
  }
  if (pathname.startsWith("/chamada")) {
    return {
      title: "Falando com o Papai Noel Ao Vivo — Crie a Carta da Sua Criança",
      description:
        "Responda algumas perguntas rápidas ao Papai Noel na oficina do Polo Norte e veja a carta personalizada da sua criança nascer ao vivo na sua tela.",
    };
  }
  if (pathname.startsWith("/pedido")) {
    return {
      title: "Escrever Cartinha para o Papai Noel — Papai Noel Mágico",
      description:
        "Preencha os dados da criança para o Papai Noel gravar um vídeo emocionante e enviar uma carta oficial do Polo Norte.",
    };
  }
  if (pathname.startsWith("/revisar")) {
    return {
      title: "Revisar Carta do Papai Noel — Papai Noel Mágico",
      description: "Confira e aprove a carta personalizada escrita pelo Papai Noel antes da gravação do vídeo.",
      noindex: true,
    };
  }
  if (pathname.startsWith("/criando")) {
    return {
      title: "Escrevendo a Carta no Polo Norte… — Papai Noel Mágico",
      description: "O Papai Noel está preparando a cartinha personalizada da sua família.",
      noindex: true,
    };
  }
  if (pathname.startsWith("/pagamento")) {
    return {
      title: "Pagamento Seguro — Papai Noel Mágico",
      description: "Finalize sua surpresa de Natal com segurança e garantia de 7 dias.",
      noindex: true,
    };
  }
  if (pathname.startsWith("/obrigado") || pathname.startsWith("/agradecimento")) {
    return {
      title: "Pedido Confirmado! 🎅 — Papai Noel Mágico",
      description: "Seu pedido foi recebido na oficina do Polo Norte.",
      noindex: true,
    };
  }
  if (pathname.startsWith("/video")) {
    return {
      title: "Mensagem Especial do Papai Noel 🎅 — Polo Norte",
      description: "Uma mensagem mágica em vídeo gravada pelo Papai Noel especialmente para você!",
      noindex: true,
    };
  }
  if (pathname.startsWith("/ligacao")) {
    return {
      title: "Ligação do Papai Noel — Polo Norte",
      description: "O Papai Noel está ligando diretamente do Polo Norte!",
      noindex: true,
    };
  }
  if (pathname.startsWith("/privacidade") || pathname.startsWith("/privacy") || pathname.startsWith("/privacidad")) {
    return {
      title: "Política de Privacidade e LGPD — Papai Noel Mágico",
      description: "Saiba como protegemos os dados da sua família com total segurança e respeito à LGPD.",
    };
  }
  if (pathname.startsWith("/termos") || pathname.startsWith("/terms") || pathname.startsWith("/terminos")) {
    return {
      title: "Termos de Uso — Papai Noel Mágico",
      description: "Termos e condições de uso do serviço Papai Noel Mágico.",
    };
  }
  if (pathname.startsWith("/exclusao-de-dados")) {
    return {
      title: "Exclusão de Dados — Papai Noel Mágico",
      description: "Solicite a exclusão imediata dos dados do seu pedido a qualquer momento.",
    };
  }
  if (pathname.startsWith("/admin")) {
    return {
      title: "Painel Administrativo — Papai Noel Mágico",
      description: "Configurações internas do sistema.",
      noindex: true,
    };
  }
  return DEFAULT_META;
}

function upsertMetaTag(attr: "name" | "property", key: string, content: string): void {
  if (typeof document === "undefined") return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function applyRouteSeo(pathname: string): void {
  if (typeof document === "undefined") return;
  const meta = getRouteSeoMeta(pathname);
  document.title = meta.title;
  upsertMetaTag("name", "description", meta.description);
  upsertMetaTag("property", "og:title", meta.title);
  upsertMetaTag("property", "og:description", meta.description);
  upsertMetaTag("name", "twitter:title", meta.title);
  upsertMetaTag("name", "twitter:description", meta.description);
  upsertMetaTag("name", "robots", meta.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large");

  if (typeof window !== "undefined") {
    const cleanUrl = `${window.location.origin}${pathname}`;
    upsertMetaTag("property", "og:url", cleanUrl);
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", cleanUrl);
  }
}
