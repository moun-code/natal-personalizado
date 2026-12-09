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
              <ChevronLeft className="size-5 stroke-[2.5]" />
            </button>
          ) : (
            <span className="escolha-voltar-vazio" aria-hidden="true" />
          )}
          <div
            className="escolha-barra"
            role="progressbar"
            aria-label="Progresso das perguntas"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={passo}
          >
            <span style={{ width: `${Math.round((passo / total) * 100)}%` }} />
          </div>
          <span className="escolha-passo">
            {passo} / {total}
          </span>
        </div>

        {resumo.length ? (
          <div className="escolha-resumo-card">
            <img
              src="/videos/chamada/pt/poster/C01.webp"
              alt=""
              aria-hidden="true"
              width={56}
              height={70}
              className="escolha-resumo-foto"
            />
            <ul className="escolha-resumo" aria-label="Suas escolhas até agora">
              <li className="escolha-resumo-titulo">O vídeo do Papai Noel</li>
              {resumo.map((r) => (
                <li key={r}>
                  <span className="escolha-resumo-check" aria-hidden="true">
                    <Check className="size-3 stroke-[3.2]" />
                  </span>
                  <span data-clarity-mask="true">{r}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="escolha-cabecalho">
          <h2 className="escolha-titulo">{titulo}</h2>
          {subtitulo ? <p className="escolha-subtitulo">{subtitulo}</p> : null}
        </div>

        {children}

        <div className="escolha-rodape">
          {onPular ? (
            <button type="button" className="escolha-pular" onClick={onPular}>
              Pular esta pergunta
            </button>
          ) : null}
          <button type="button" className="escolha-cta" disabled={continuarDesligado} onClick={onContinuar}>
            {continuarRotulo}
          </button>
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
  className = "",
}: {
  opcoes: Opcao[];
  selecionados: string[];
  onEscolher: (codigo: string) => void;
  variante?: "cartao" | "linha" | "pilula";
  colunas?: 2 | 3 | 4;
  className?: string;
}) {
  return (
    <div className={`escolha-grade escolha-${variante} escolha-col-${colunas} ${className}`.trim()}>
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
