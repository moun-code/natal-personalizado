import { getSiteConfig } from "@/config/siteConfig";

const MASCULINE_EXCEPTIONS = /^(luca|joshua|nikita|andrea|elias)$/i;

export function getGreetingPrefix(rawName: string, childGender?: string): string {
  const first = rawName.trim().split(/\s+/)[0] || "Criança";
  const isFem =
    childGender === "Menina"
      ? true
      : childGender === "Menino"
        ? false
        : /a$/i.test(first) && !MASCULINE_EXCEPTIONS.test(first);
  return `${isFem ? "Querida" : "Querido"} ${first},\nAqui do Polo Norte, separei um tempinho só para você...\n\n`;
}

export function stripDuplicateGreeting(body: string): string {
  return body
    .replace(/^\s*(querid[oa]s?|ol[áa]|oi)\b[^\n]{0,60}?[,!]\s*/i, "")
    .replace(/^\s*aqui do polo norte[^\n]*\n?/i, "")
    .trimStart();
}

export interface LetterParams {
  childName: string;
  childAge: number | string;
  childGender?: "Menino" | "Menina" | "";
  childLetter?: string;
  giftWish: string;
  behaviorNote: string;
  noteSender?: string;
  note?: string;
  tone?: "Carinhoso" | "Engraçado" | "Motivacional";
  beliefIndex?: number;
  variantIndex?: number;
}

export async function generateSantaLetter(params: LetterParams): Promise<string> {
  const cfg = getSiteConfig();
  if (cfg.customLetterApiUrl && /^https:\/\/|^http:\/\/localhost\b/i.test(cfg.customLetterApiUrl.trim())) {
    try {
      const res = await fetch(cfg.customLetterApiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.scriptText || data?.letter || data?.text) {
          return String(data.scriptText || data.letter || data.text);
        }
      }
    } catch (e) {
      console.warn("[letterGenerator] Custom API failed, using built-in North Pole template:", e);
    }
  }

  const first = params.childName.trim().split(/\s+/)[0] || "você";
  const isFem =
    params.childGender === "Menina"
      ? true
      : params.childGender === "Menino"
        ? false
        : /a$/i.test(first) && !MASCULINE_EXCEPTIONS.test(first);
  const ageNum = typeof params.childAge === "number" ? params.childAge : parseInt(String(params.childAge), 10) || 6;
  const ageStr = String(params.childAge).includes("+") ? "crescer tão rápido" : `completar ${ageNum} aninhos`;
  const gift = params.giftWish.trim().replace(/[.!?]+$/, "");
  const praise = params.behaviorNote.trim().replace(/[.!?]+$/, "");
  const note = params.note?.trim().replace(/[.!?]+$/, "");
  const tone = params.tone || "Carinhoso";
  const v = (params.variantIndex || 0) % 3;

  const prefix = getGreetingPrefix(first, params.childGender);

  const openings = [
    `As luzes da minha oficina brilharam mais forte hoje quando os duendes trouxeram o grande Livro Dourado até a minha mesa. Eu coloquei meus óculos, tomei um gole de chocolate quente e abri bem na página com o seu nome, ${first}!`,
    `Lá fora a neve está caindo mansinha e o Rodolfo já está fazendo barulho com os sinos do trenó, mas eu pedi silêncio na oficina porque queria escrever cada palavrinha desta carta pensando em você, ${first}.`,
    `Ho, ho, ho! Sabe quem acabou de aparecer no topo da Lista Especial aqui do Polo Norte? Isso mesmo, ${first}! Os meus duendes mensageiros vieram correndo me contar como foi lindo ver você ${ageStr} neste ano.`,
  ];

  const praiseLines =
    tone === "Engraçado"
      ? `Um passarinho do gelo — e dois duendes fofoqueiros que comem biscoito escondido! — me contaram que você ${praise.charAt(0).toLowerCase() + praise.slice(1)}. Eu dei uma risada tão gostosa de orgulho que até caiu neve do telhado!`
      : tone === "Motivacional"
        ? `Fiquei com o coração cheio de admiração ao saber que neste ano você ${praise.charAt(0).toLowerCase() + praise.slice(1)}. Ver uma criança tão dedicada e iluminada como você mostra o quanto você está crescendo ${isFem ? "forte e maravilhosa" : "forte e maravilhoso"}!`
        : `Meu coração ficou quentinho aqui no meio da neve quando descobri que neste ano você ${praise.charAt(0).toLowerCase() + praise.slice(1)}. Isso deixou toda a Oficina do Polo Norte muito orgulhosa de você!`;

  const beliefLine =
    params.beliefIndex === 2
      ? `Ah, e pode guardar um segredinho comigo: a verdadeira magia do Natal mora nos corações de quem espalha amor, e mesmo crescendo, eu continuo olhando por você com o mesmo carinho de sempre.`
      : `Continue guardando essa alegria linda e acreditando na magia do Natal, porque é o brilho nos olhos de crianças como você que faz o meu trenó voar!`;

  const giftLine = `Também já anotei com tinta dourada o seu pedido especial deste ano: ${gift}. Já chamei os duendes-chefes da bancada para capricharem em cada detalhe com muito carinho!`;

  const noteLine = note
    ? `\n\nAh! Quem te ama muito pediu para eu te entregar este recadinho especial: “${note}.”`
    : "";

  const closings = [
    `Na noite de Natal, olhe para o céu antes de dormir: se você vir uma estrelinha piscando bem forte, sou eu passando com as renas para deixar um abraço bem apertado em você.\n\nFeliz Natal, ${first}! Ho, ho, ho!`,
    `Continue espalhando esse carinho pela sua família todos os dias. Guarde esta cartinha com você para lembrar o quanto você é especial para mim!\n\nCom todo o meu carinho, Feliz Natal, ${first}!`,
    `Durma bem na véspera de Natal — e se quiser deixar um biscoitinho perto da árvore, o Rodolfo e eu vamos adorar!\n\nUm abraço bem quentinho do seu amigo, Feliz Natal, ${first}!`,
  ];

  const body = `${openings[v]}\n\n${praiseLines}\n\n${giftLine} ${beliefLine}${noteLine}\n\n${closings[v]}`;
  return prefix + stripDuplicateGreeting(body);
}
