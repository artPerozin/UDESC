import { PAPEL_MIDIA } from '../rotulos.js'

/**
 * Mostra uma Midia do contrato ({ tipo, papel, url }).
 * titulo: texto visível acima da mídia (padrão: nome do papel).
 * descricao: texto alternativo da imagem / descrição do vídeo.
 * destaque: vídeo grande (o vídeo do sinal é o conteúdo principal).
 */
export function Midia({ midia, titulo, descricao, destaque = false }) {
  const rotulo = titulo ?? PAPEL_MIDIA[midia.papel] ?? midia.papel
  return (
    <figure className={`midia midia-${midia.tipo.toLowerCase()} ${destaque ? 'midia-destaque' : ''}`}>
      {midia.tipo === 'VIDEO' && (
        <video
          src={`${midia.url}#t=0.1`} /* mostra o primeiro quadro em vez de uma caixa preta */
          controls
          playsInline
          preload="metadata"
          aria-label={descricao || `Vídeo: ${rotulo}`}
        >
          Seu navegador não reproduz este vídeo. <a href={midia.url}>Baixar o vídeo</a>.
        </video>
      )}
      {midia.tipo === 'AUDIO' && (
        <audio src={midia.url} controls preload="metadata" aria-label={descricao || `Áudio: ${rotulo}`}>
          <a href={midia.url}>Baixar o áudio</a>
        </audio>
      )}
      {midia.tipo === 'IMAGEM' && (
        <img src={midia.url} alt={descricao || rotulo} loading="lazy" />
      )}
      {rotulo && <figcaption>{rotulo}</figcaption>}
    </figure>
  )
}

/** Filtra mídias por tipo e/ou papel: filtrarMidias(sinal.midias, "VIDEO", "SINAL"). */
export const filtrarMidias = (midias = [], tipo, papel) =>
  midias.filter((m) => (!tipo || m.tipo === tipo) && (!papel || m.papel === papel))
