// Catálogo das opções do funil (/chamada). Cada opção tem um CÓDIGO estável: é ele que o painel usa para achar a
// cena pronta na biblioteca (arquivo `<tipo>_<codigo>.mp4`). Veja docs/plano-biblioteca-generica.md do painel.
// Não renomeie um código sem renomear a cena correspondente.

export type Opcao = {
  codigo: string;
  /** Texto do botão. Também entra nas frases da carta ("você <rótulo em minúscula>"). */
  rotulo: string;
  emoji?: string;
};

export type PresenteOpcao = Opcao & { grupo: string; destaque?: boolean };

export const IDADE_MAIS_DE_12 = "12+"; // a carta já trata texto com "+" como "crescer tão rápido"

export const IDADES: Opcao[] = [
  ...Array.from({ length: 12 }, (_, i) => ({
    codigo: String(i + 1),
    rotulo: i === 0 ? "1 ano" : `${i + 1} anos`,
  })),
  { codigo: "mais12", rotulo: "Mais de 12" },
];

export const GRUPOS_PRESENTE = ["Mais pedidos", "Bonecas e casinhas", "Veículos e esportes", "Tecnologia", "Brinquedos"] as const;

export const PRESENTES: PresenteOpcao[] = [
  // Mais pedidos
  { codigo: "boneca", rotulo: "Boneca", emoji: "🪆", grupo: "Mais pedidos", destaque: true },
  { codigo: "bicicleta", rotulo: "Bicicleta", emoji: "🚲", grupo: "Mais pedidos", destaque: true },
  { codigo: "carrinho", rotulo: "Carrinho", emoji: "🚗", grupo: "Mais pedidos", destaque: true },
  { codigo: "videogame", rotulo: "Videogame", emoji: "🎮", grupo: "Mais pedidos", destaque: true },
  { codigo: "tablet", rotulo: "Tablet", emoji: "📱", grupo: "Mais pedidos", destaque: true },
  { codigo: "patinete", rotulo: "Patinete", emoji: "🛴", grupo: "Mais pedidos", destaque: true },
  { codigo: "pelucia", rotulo: "Ursinho de pelúcia", emoji: "🧸", grupo: "Mais pedidos", destaque: true },
  { codigo: "maquiagem", rotulo: "Maquiagem", emoji: "💄", grupo: "Mais pedidos", destaque: true },
  { codigo: "bola_futebol", rotulo: "Bola de futebol", emoji: "⚽", grupo: "Mais pedidos", destaque: true },
  { codigo: "blocos_montar", rotulo: "Blocos de montar", emoji: "🧱", grupo: "Mais pedidos", destaque: true },
  { codigo: "dinossauro", rotulo: "Dinossauro", emoji: "🦖", grupo: "Mais pedidos", destaque: true },
  { codigo: "casa_boneca", rotulo: "Casinha de boneca", emoji: "🏠", grupo: "Mais pedidos", destaque: true },

  // Bonecas e casinhas
  { codigo: "boneca_fala", rotulo: "Boneca que fala", emoji: "🗣️", grupo: "Bonecas e casinhas" },
  { codigo: "bebe_reborn", rotulo: "Bebê reborn", emoji: "👶", grupo: "Bonecas e casinhas" },
  { codigo: "barbie", rotulo: "Barbie", emoji: "👸", grupo: "Bonecas e casinhas" },
  { codigo: "casa_barbie", rotulo: "Casa da Barbie", emoji: "🏡", grupo: "Bonecas e casinhas" },
  { codigo: "carrinho_boneca", rotulo: "Carrinho de boneca", emoji: "🍼", grupo: "Bonecas e casinhas" },
  { codigo: "cozinha", rotulo: "Cozinha de brinquedo", emoji: "🍳", grupo: "Bonecas e casinhas" },
  { codigo: "cabeleireiro", rotulo: "Kit de cabeleireiro", emoji: "💇", grupo: "Bonecas e casinhas" },
  { codigo: "fantasia_princesa", rotulo: "Fantasia de princesa", emoji: "👗", grupo: "Bonecas e casinhas" },

  // Veículos e esportes
  { codigo: "patins", rotulo: "Patins", emoji: "⛸️", grupo: "Veículos e esportes" },
  { codigo: "skate", rotulo: "Skate", emoji: "🛹", grupo: "Veículos e esportes" },
  { codigo: "moto_eletrica", rotulo: "Moto elétrica", emoji: "🏍️", grupo: "Veículos e esportes" },
  { codigo: "quadriciclo", rotulo: "Quadriciclo", emoji: "🛞", grupo: "Veículos e esportes" },
  { codigo: "carrinho_controle", rotulo: "Carrinho de controle remoto", emoji: "🕹️", grupo: "Veículos e esportes" },
  { codigo: "pista_hotwheels", rotulo: "Pista de carrinhos", emoji: "🏁", grupo: "Veículos e esportes" },
  { codigo: "tenis_rodinha", rotulo: "Tênis de rodinha", emoji: "👟", grupo: "Veículos e esportes" },
  { codigo: "cama_elastica", rotulo: "Cama elástica", emoji: "🤸", grupo: "Veículos e esportes" },

  // Tecnologia
  { codigo: "celular", rotulo: "Celular", emoji: "📲", grupo: "Tecnologia" },
  { codigo: "playstation", rotulo: "PlayStation", emoji: "🎮", grupo: "Tecnologia" },
  { codigo: "microfone", rotulo: "Microfone de karaokê", emoji: "🎤", grupo: "Tecnologia" },

  // Brinquedos
  { codigo: "cavalo", rotulo: "Cavalo", emoji: "🐴", grupo: "Brinquedos" },
  { codigo: "robo", rotulo: "Robô", emoji: "🤖", grupo: "Brinquedos" },
  { codigo: "boneco_heroi", rotulo: "Boneco de super-herói", emoji: "🦸", grupo: "Brinquedos" },
  { codigo: "fantasia_heroi", rotulo: "Fantasia de super-herói", emoji: "🦹", grupo: "Brinquedos" },
  { codigo: "squishy", rotulo: "Squishy", emoji: "🫧", grupo: "Brinquedos" },
  { codigo: "pistola_agua", rotulo: "Pistola de água", emoji: "💦", grupo: "Brinquedos" },
  { codigo: "piscina", rotulo: "Piscina", emoji: "🏊", grupo: "Brinquedos" },
  { codigo: "violao", rotulo: "Violão", emoji: "🎸", grupo: "Brinquedos" },
  { codigo: "trem", rotulo: "Trenzinho", emoji: "🚂", grupo: "Brinquedos" },
  { codigo: "massinha_pintura", rotulo: "Massinha e pintura", emoji: "🎨", grupo: "Brinquedos" },
  { codigo: "livro", rotulo: "Livro", emoji: "📕", grupo: "Brinquedos" },
  { codigo: "muitos_brinquedos", rotulo: "Muitos brinquedos", emoji: "🎁", grupo: "Brinquedos" },
];

// "Outro" não existe: quem não acha o presente escolhe a surpresa (o painel usa a cena presente_surpresa).
export const PRESENTE_SURPRESA: Opcao = { codigo: "surpresa", rotulo: "É surpresa!", emoji: "🎁" };

export const CONQUISTAS: Opcao[] = [
  { codigo: "ajudou_casa", rotulo: "Ajudou em casa" },
  { codigo: "ler", rotulo: "Aprendeu a ler" },
  { codigo: "melhorou_escola", rotulo: "Melhorou muito na escola" },
  { codigo: "boas_notas", rotulo: "Tirou boas notas" },
  { codigo: "obediente", rotulo: "Foi muito obediente" },
  { codigo: "escrever_nome", rotulo: "Aprendeu a escrever o nome" },
  { codigo: "cuidou_irmao", rotulo: "Cuidou do irmãozinho" },
  { codigo: "cuidou_irma", rotulo: "Cuidou da irmãzinha" },
  { codigo: "dividiu_brinquedos", rotulo: "Dividiu os brinquedos" },
  { codigo: "comeu_direitinho", rotulo: "Comeu direitinho" },
  { codigo: "dormiu_caminha", rotulo: "Dormiu na própria caminha" },
  { codigo: "gentil", rotulo: "Foi gentil com todos" },
  { codigo: "largou_chupeta", rotulo: "Largou a chupeta" },
  { codigo: "largou_fralda", rotulo: "Largou a fralda" },
  { codigo: "pedalar", rotulo: "Aprendeu a andar de bicicleta" },
  { codigo: "nadar", rotulo: "Aprendeu a nadar" },
  { codigo: "coragem_medico", rotulo: "Teve coragem no médico" },
  { codigo: "escovou_dentes", rotulo: "Escovou os dentes direitinho" },
  { codigo: "escola_sem_chorar", rotulo: "Foi para a escola sem chorar" },
  { codigo: "passou_de_ano", rotulo: "Passou de ano" },
  { codigo: "contar", rotulo: "Aprendeu a contar" },
  { codigo: "cores_numeros", rotulo: "Aprendeu as cores e os números" },
  { codigo: "patins", rotulo: "Aprendeu a andar de patins" },
  { codigo: "xixi_cama", rotulo: "Parou de fazer xixi na cama" },
  { codigo: "carinho", rotulo: "Encheu a casa de carinho" },
  { codigo: "se_comportou", rotulo: "Se comportou direitinho" },
  { codigo: "especial", rotulo: "Foi muito especial" },
];
export const CONQUISTAS_VISIVEIS = 12; // as demais aparecem em "Ver mais conquistas"
export const CONQUISTAS_MAX = 1;

export const REMETENTES: Opcao[] = [
  { codigo: "mamae", rotulo: "Mamãe" },
  { codigo: "papai", rotulo: "Papai" },
  { codigo: "mamae_papai", rotulo: "Mamãe e papai" },
  { codigo: "vovo", rotulo: "Vovó" },
  { codigo: "vovo_m", rotulo: "Vovô" },
  { codigo: "avos", rotulo: "Vovó e vovô" },
  { codigo: "familia", rotulo: "A família toda" },
  { codigo: "dinda", rotulo: "Dinda" },
  { codigo: "titia", rotulo: "Titia" },
  { codigo: "tio", rotulo: "Titio" },
  { codigo: "outra", rotulo: "Outra pessoa" },
];

export const COMBINADOS: Opcao[] = [
  { codigo: "chupeta", rotulo: "Tchau para a chupeta" },
  { codigo: "caminha", rotulo: "Dormir na própria caminha" },
  { codigo: "comida", rotulo: "Comer a comidinha toda" },
  { codigo: "dentes", rotulo: "Escovar os dentes" },
  { codigo: "brinquedos", rotulo: "Guardar os brinquedos" },
  { codigo: "celular", rotulo: "Menos celular, mais brincadeira" },
  { codigo: "obedecer", rotulo: "Obedecer direitinho" },
  { codigo: "escola", rotulo: "Capricho na escola" },
];
export const COMBINADOS_MAX = 1;

/** Escolhas do funil como códigos, para o painel montar o vídeo (ex.: presente_cod=boneca). */
export type Selecoes = {
  idade_cod: string;
  presente_cod: string;
  conquista_cod: string[]; // até CONQUISTAS_MAX
  remetente_cod: string;
  combinado_cod: string[]; // até COMBINADOS_MAX
};

/** "Cuidou do irmãozinho" -> "cuidou do irmãozinho" (entra depois de "você" na carta). */
export const minuscula = (t: string) => (t ? t.charAt(0).toLowerCase() + t.slice(1) : t);

/** Junta os rótulos em português: "a, b e c". */
export function listaEmTexto(itens: string[]): string {
  if (itens.length <= 1) return itens[0] ?? "";
  return `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;
}
