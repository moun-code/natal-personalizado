import type { ReactNode } from "react";
import { Check, ChevronLeft } from "lucide-react";
import type { Opcao } from "@/config/opcoes";

/**
 * Tela de escolha do funil (/chamada): aparece por cima do último quadro congelado do vídeo do Papai Noel,
 * depois que ele termina de perguntar. Só opções, sem campo de texto.
 */
export function EscolhaTela({
  passo,
  total,
  resumo,
  titulo,
  subtitulo,
  children,
  continuarRotulo = "Continuar",
  continuarDesligado,
  onContinuar,
  onPular,
  onVoltar,
}: {
  passo: number;
  total: number;
  resumo: string[];
  titulo: string;
  subtitulo?: string;
  children: ReactNode;
  continuarRotulo?: string;
  continuarDesligado?: boolean;
  onContinuar: () => void;
  onPular?: () => void;
  onVoltar?: () => void;
}) {
  return (
    <div className="escolha-tela" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="escolha-miolo">
        <div className="escolha-topo">
          {onVoltar ? (
            <button type="button" className="escolha-voltar" onClick={onVoltar} aria-label="Voltar">
              <ChevronLeft className="size-5" />
            </button>
          ) : (
            <span className="escolha-voltar" aria-hidden="true" />
          )}
          <div className="escolha-barra" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={passo}>
            <span style={{ width: `${Math.round((passo / total) * 100)}%` }} />
          </div>
          <span className="escolha-passo">
            {passo} / {total}
          </span>
        </div>

        {resumo.length ? (
          <ul className="escolha-resumo" aria-label="Suas escolhas até agora">
            <li className="escolha-resumo-titulo">🎅 O vídeo do Papai Noel</li>
            {resumo.map((r) => (
              <li key={r}>
                <Check className="size-3.5 stroke-[3]" aria-hidden="true" />
                <span data-clarity-mask="true">{r}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <h2 className="escolha-titulo">{titulo}</h2>
        {subtitulo ? <p className="escolha-subtitulo">{subtitulo}</p> : null}

        {children}

        <div className="escolha-rodape">
          <button type="button" className="chamada-response chamada-primary" disabled={continuarDesligado} onClick={onContinuar}>
            {continuarRotulo}
          </button>
          {onPular ? (
            <button type="button" className="escolha-pular" onClick={onPular}>
              Pular esta pergunta
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Grade de botões. `cartao` mostra o emoji em cima; `linha` é uma lista de largura inteira; `pilula` é compacta. */
export function GradeOpcoes({
  opcoes,
  selecionados,
  onEscolher,
  variante = "pilula",
  colunas = 2,
}: {
  opcoes: Opcao[];
  selecionados: string[];
  onEscolher: (codigo: string) => void;
  variante?: "cartao" | "linha" | "pilula";
  colunas?: 2 | 3 | 4;
}) {
  return (
    <div className={`escolha-grade escolha-${variante} escolha-col-${colunas}`}>
      {opcoes.map((o) => {
        const ativo = selecionados.includes(o.codigo);
        return (
          <button
            key={o.codigo}
            type="button"
            aria-pressed={ativo}
            className={`escolha-opcao ${ativo ? "is-selected" : ""}`}
            onClick={() => onEscolher(o.codigo)}
          >
            {variante === "cartao" && o.emoji ? (
              <span className="escolha-emoji" aria-hidden="true">
                {o.emoji}
              </span>
            ) : null}
            <span className="escolha-rotulo">{o.rotulo}</span>
          </button>
        );
      })}
    </div>
  );
}
