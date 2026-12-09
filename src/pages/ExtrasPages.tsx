import React, { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { LoaderCircle, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { getSiteConfig } from "@/config/siteConfig";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { generateSantaLetter } from "@/lib/letterGenerator";
import { getOrder, updateOrder } from "@/lib/orderStore";

function LegalShell({ title, children }: { title: string; children: React.ReactNode }) {
  const isPrivacy = /Privacidade|Privacy|Privacidad/.test(title);
  return (
    <div className="min-h-screen bg-cream font-body text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 pt-8 pb-16">
        <article className="tactile-card p-6 text-[15.5px] leading-relaxed text-ink/90 sm:p-10 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-ink [&_li]:mt-1.5 [&_p]:mt-3.5 [&_ul]:mt-3.5 [&_ul]:list-disc [&_ul]:pl-5">
          <h1 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">{title}</h1>
          {children}
          {isPrivacy ? (
            <>
              <h2>Cookies, Meta Pixel, Utmify e Microsoft Clarity</h2>
              <p>
                Usamos cookies de medição de anúncios (Meta Pixel) e de atribuição de campanhas (Utmify) para saber
                quais anúncios funcionam. Nunca enviamos dados da criança. Você pode desligá-los neste navegador pelo
                link “Preferências de privacidade” no rodapé. Também usamos o Microsoft Clarity para entender como o
                site é usado: campos do formulário, a carta e o nome da criança ficam ocultos, páginas privadas nunca
                são gravadas.
              </p>
            </>
          ) : null}
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}

function ContactEmailSpan() {
  const cfg = getSiteConfig();
  return cfg.supportEmail ? (
    <a className="font-semibold underline" href={`mailto:${cfg.supportEmail}`}>
      {cfg.supportEmail}
    </a>
  ) : (
    <span>(e-mail de contato em configuração)</span>
  );
}

export function PrivacidadePage() {
  return (
    <LegalShell title="Política de Privacidade">
      <p>Versão de 7 de novembro de 2026. Este texto é uma base e deve ser revisado por um profissional jurídico.</p>
      <h2>Quais dados coletamos</h2>
      <ul>
        <li>Do responsável: nome, e-mail, WhatsApp (opcional) e país.</li>
        <li>Da criança: primeiro nome, idade, presente desejado e o que ela fez de especial — informados pelo responsável.</li>
        <li>Técnicos: um código irreversível (hash) do endereço IP, usado para evitar abusos e registrar o consentimento.</li>
        <li>Pagamento: processado pelos provedores (Asaas, Mercado Pago, Hotmart). Não guardamos dados de cartão.</li>
      </ul>
      <h2>Para que usamos</h2>
      <p>
        Somente para escrever a carta, gerar a voz e o vídeo do Papai Noel, processar o pagamento e entregar o vídeo por
        e-mail e, se você autorizar, por WhatsApp. Não vendemos nem usamos os dados para publicidade.
      </p>
      <h2>Com quem compartilhamos</h2>
      <p>
        Com os serviços necessários para produzir e entregar o pedido: inteligência artificial para o texto, síntese de
        voz (ElevenLabs), geração de vídeo (HeyGen), pagamentos e envio de mensagens. Cada um recebe apenas o
        necessário.
      </p>
      <h2>Por quanto tempo guardamos</h2>
      <ul>
        <li>Pedidos não pagos: apagados automaticamente após 30 dias.</li>
        <li>Pedidos entregues: o link do vídeo vale 12 meses; depois disso, arquivos e dados pessoais são apagados.</li>
        <li>Mantemos apenas a identificação financeira mínima exigida por lei.</li>
      </ul>
      <h2>Seus direitos</h2>
      <p>
        Você pode pedir acesso, correção ou exclusão dos dados a qualquer momento pelo e-mail <ContactEmailSpan />.
        Atendemos em até 15 dias. Veja{" "}
        <Link to="/exclusao-de-dados" className="underline">
          como pedir a exclusão de dados
        </Link>
        .
      </p>
    </LegalShell>
  );
}

export function TermosPage() {
  return (
    <LegalShell title="Termos de Uso">
      <p>Versão de 7 de novembro de 2026. Este texto é uma base e deve ser revisado por um profissional jurídico.</p>
      <h2>O serviço</h2>
      <p>
        Criamos um vídeo personalizado do Papai Noel, gerado por inteligência artificial, a partir das informações que
        você envia. Você lê e aprova a carta antes de pagar.
      </p>
      <h2>Responsável pelo pedido</h2>
      <p>
        O pedido deve ser feito por um adulto responsável pela criança, que autoriza o uso das informações dela para
        esta finalidade.
      </p>
      <h2>Conteúdo</h2>
      <p>
        Cartas editadas passam por verificação automática. Não aceitamos links, contatos nem conteúdo impróprio para
        crianças.
      </p>
      <h2>Entrega</h2>
      <p>O vídeo é entregue por um link privado válido por 12 meses. Guarde uma cópia baixando o arquivo.</p>
      <h2>Privacidade</h2>
      <p>
        Veja a{" "}
        <Link to="/privacidade" className="underline">
          Política de Privacidade
        </Link>
        . Dúvidas: <ContactEmailSpan />.
      </p>
    </LegalShell>
  );
}

export function ExclusaoDeDadosPage() {
  return (
    <LegalShell title="Exclusão de dados">
      <h2>Como pedir</h2>
      <p>
        Envie um e-mail para <ContactEmailSpan /> com o assunto <strong>"Exclusão de dados"</strong>, informando o e-mail
        usado na compra. Respondemos em até 15 dias.
      </p>
      <h2>O que é apagado</h2>
      <ul>
        <li>Dados do pedido e da criança.</li>
        <li>A carta e o vídeo do Papai Noel.</li>
        <li>Seus dados de contato (nome e e-mail).</li>
        <li>Seu número de WhatsApp e o histórico de mensagens.</li>
      </ul>
      <h2>O que pode ser mantido</h2>
      <p>
        Por obrigação legal, mantemos apenas a identificação financeira mínima (registros fiscais e de pagamento).
      </p>
      <h2>WhatsApp</h2>
      <p>
        Para parar de receber mensagens, responda SAIR na conversa. Para apagar seu número e o histórico, use o pedido
        por e-mail acima.
      </p>
      <p>
        Veja também a{" "}
        <Link to="/privacidade" className="underline">
          Política de Privacidade
        </Link>{" "}
        e os{" "}
        <Link to="/termos" className="underline">
          Termos de Uso
        </Link>
        .
      </p>
    </LegalShell>
  );
}

export function CompletarPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [childName, setChildName] = useState("");
  const [behaviorNote, setBehaviorNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId) return;
    setBusy(true);
    setErr("");
    try {
      const scriptText = await generateSantaLetter({
        childName,
        childAge: 6,
        giftWish: "um presente mágico",
        behaviorNote,
      });
      updateOrder(orderId, (prev) => ({
        ...prev,
        children: prev.children.map((c, idx) =>
          idx === 0 ? { ...c, childName: childName.trim(), behaviorNote: behaviorNote.trim(), scriptText } : c
        ),
      }));
      navigate(`/criando/${orderId}`);
    } catch {
      setErr("Não foi possível continuar. Tente novamente.");
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-4 py-10">
        <form onSubmit={handleSubmit} className="tactile-card p-6 sm:p-8">
          <h1 className="font-display text-3xl font-extrabold">Complete o pedido do Papai Noel</h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-muted-foreground">
            Seu pagamento foi confirmado. Escreva estes dados para criar a carta e revisá-la antes do vídeo.
          </p>
          <label className="mt-6 block text-sm font-bold">
            Nome da criança
            <input
              required
              minLength={2}
              maxLength={80}
              placeholder="Digite aqui o nome da criança..."
              className="field mt-1"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
            />
          </label>
          <label className="mt-5 block text-sm font-bold">
            Uma conquista deste ano
            <textarea
              required
              minLength={5}
              maxLength={500}
              rows={4}
              placeholder="Digite aqui uma conquista ou elogio deste ano..."
              className="field mt-1"
              value={behaviorNote}
              onChange={(e) => setBehaviorNote(e.target.value)}
            />
          </label>
          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border-[1.5px] border-[#e5dfd5] bg-[#faf7f2] p-3.5 text-sm leading-snug">
            <input
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]"
            />
            <span>
              Sou o pai, mãe ou responsável e autorizo usar estes dados para criar a carta e o vídeo personalizado.
            </span>
          </label>
          {err ? (
            <p role="alert" className="mt-4 text-sm font-semibold text-destructive">
              {err}
            </p>
          ) : null}
          <button type="submit" disabled={busy || !consent} className="tactile-cta mt-6">
            {busy ? "Salvando…" : "Criar a carta"}
          </button>
        </form>
      </main>
      <SiteFooter />
    </div>
  );
}

export function AvaliarPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const order = getOrder(orderId);
  const childFirst = order?.children[0]?.childName.split(" ")[0] || "sua criança";

  const [rating, setRating] = useState<number>(() => Number(searchParams.get("r") || 0));
  const [comment, setComment] = useState("");
  const [consent, setConsent] = useState(false);
  const [firstName, setFirstName] = useState(order?.customerName.split(" ")[0] || "");
  const [done, setDone] = useState(!!order?.review);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handleSend = () => {
    if (!rating) {
      setErr("Escolha uma nota");
      return;
    }
    setBusy(true);
    setErr("");
    if (order) {
      updateOrder(order.orderId, (prev) => ({
        ...prev,
        review: { rating, comment, firstName, consent },
      }));
    }
    setTimeout(() => {
      setBusy(false);
      setDone(true);
    }, 400);
  };

  return (
    <div className="min-h-screen bg-cream text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-lg px-4 py-10">
        {done ? (
          <div className="tactile-card p-8 text-center">
            <p role="status" className="font-display text-2xl font-extrabold">
              Obrigado! Sua avaliação foi recebida. 🎅
            </p>
          </div>
        ) : (
          <div className="tactile-card p-6 sm:p-8">
            <h1 className="text-center font-display text-3xl font-extrabold">Como foi a reação de {childFirst}?</h1>
            <div role="radiogroup" aria-label="Escolha uma nota" className="mt-6 flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} de 5 estrelas`}
                  onClick={() => setRating(n)}
                  className="grid size-12 cursor-pointer place-items-center rounded-2xl border-[1.5px] border-[#e5dfd5] bg-white shadow-[0_3px_0_#dfd8cc] transition active:translate-y-[1.5px]"
                >
                  <Star className={`size-7 text-amber-500 ${n <= rating ? "fill-current" : ""}`} />
                </button>
              ))}
            </div>
            <label className="mt-6 block text-sm font-bold">
              Comentário (opcional)
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Digite aqui seu comentário ou depoimento sobre a experiência..."
                maxLength={600}
                rows={4}
                className="field mt-1"
              />
            </label>
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border-[1.5px] border-[#e5dfd5] bg-[#faf7f2] p-3.5 text-sm leading-snug">
              <input
                type="checkbox"
                className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              Autorizo publicar meu primeiro nome e meu comentário no site
            </label>
            {consent ? (
              <label className="mt-4 block text-sm font-bold">
                Seu primeiro nome
                <input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Digite aqui seu primeiro nome..."
                  maxLength={40}
                  className="field mt-1"
                />
              </label>
            ) : null}
            {err ? (
              <p role="alert" className="mt-3 text-sm font-semibold text-destructive">
                {err}
              </p>
            ) : null}
            <button
              type="button"
              className="tactile-cta mt-6"
              disabled={busy}
              onClick={handleSend}
            >
              {busy ? <LoaderCircle className="size-5 motion-safe:animate-spin" /> : null}
              Enviar avaliação
            </button>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

export function ParentConsentPage() {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <LegalShell title="Confirm parent permission">
      <p>
        I confirm that I am the adult parent or legal guardian. I authorize using the first name, age and letter details
        I provided to create a Santa letter, voice and video through the production services named in the Privacy
        Policy.
      </p>
      <Button className="mt-6" disabled={confirmed} onClick={() => setConfirmed(true)}>
        Confirm my permission
      </Button>
      {confirmed ? (
        <p role="status" className="mt-3 font-semibold text-pine">
          Permission confirmed. Return to your original order tab and continue.
        </p>
      ) : null}
    </LegalShell>
  );
}

export function WaitlistConfirmPage() {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <LegalShell title={confirmed ? "Your email is confirmed" : "Confirm your launch email"}>
      {confirmed ? (
        <p role="status">
          You're on the confirmed launch list. We'll email you when Santa video orders open. No payment has been taken.
        </p>
      ) : (
        <>
          <p>Confirm that you are an adult and want an email when Santa video orders open.</p>
          <Button className="mt-6 min-h-12" onClick={() => setConfirmed(true)}>
            Confirm my email
          </Button>
        </>
      )}
    </LegalShell>
  );
}
