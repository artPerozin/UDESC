// Cliente da API (docs/CONTRATO.md, seção 5). Toda chamada passa por aqui.
const CHAVE_TOKEN = 'libras.token'

// Última resposta de cada GET (usada por useApi). Esvazia ao trocar de usuário.
export const cacheGet = new Map()

export const token = {
  ler: () => localStorage.getItem(CHAVE_TOKEN),
  salvar: (t) => {
    cacheGet.clear()
    localStorage.setItem(CHAVE_TOKEN, t)
  },
  apagar: () => {
    cacheGet.clear()
    localStorage.removeItem(CHAVE_TOKEN)
  },
}

export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem)
    this.status = status
  }
}

const PADRAO = {
  400: 'Os dados enviados não foram aceitos. Revise os campos e tente de novo.',
  401: 'Sua sessão terminou. Entre de novo para continuar.',
  403: 'Seu perfil não tem permissão para esta ação.',
  404: 'Não encontramos o que você procurou. Ele pode ter sido removido.',
  409: 'Esta ação entra em conflito com o estado atual. Atualize a página e tente de novo.',
}

let aoExpirar = () => {}
// O AuthProvider registra aqui o que fazer quando o token deixa de valer.
export function definirAoExpirar(fn) {
  aoExpirar = fn
}

/**
 * api('/sinais?q=casa')                         -> GET
 * api('/requisicoes', { method: 'POST', body }) -> JSON
 * api('/midias', { method: 'POST', form })      -> multipart (FormData)
 * Devolve o JSON da resposta (ou null em 204). Em erro lança ErroApi com
 * a mensagem do backend ({ erro }) ou uma mensagem padrão em português.
 */
export async function api(caminho, { method = 'GET', body, form } = {}) {
  const headers = {}
  const t = token.ler()
  if (t) headers.Authorization = `Bearer ${t}`
  let corpo = form
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    corpo = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch('/api' + caminho, { method, headers, body: corpo })
  } catch {
    throw new ErroApi(
      'Não foi possível falar com o servidor. Verifique sua conexão e tente de novo.',
      0,
    )
  }

  if (res.status === 204) return null
  const dados = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && t) aoExpirar()
    throw new ErroApi(
      dados?.erro ||
        PADRAO[res.status] ||
        'O servidor teve um problema ao responder. Tente de novo em alguns instantes.',
      res.status,
    )
  }
  return dados
}

// Limites do contrato (POST /midias e comprovante), checados antes do envio.
export const LIMITES = {
  VIDEO: { bytes: 10 * 1024 * 1024, aceita: 'video/mp4,video/webm', texto: 'MP4 ou WebM, até 10 MB' },
  AUDIO: { bytes: 5 * 1024 * 1024, aceita: 'audio/mpeg,audio/wav,audio/ogg,.mp3,.wav,.ogg', texto: 'MP3, WAV ou OGG, até 5 MB' },
  IMAGEM: { bytes: 5 * 1024 * 1024, aceita: 'image/png,image/jpeg,image/webp,image/svg+xml', texto: 'PNG, JPG, WebP ou SVG, até 5 MB' },
  COMPROVANTE: { bytes: 5 * 1024 * 1024, aceita: 'application/pdf,image/png,image/jpeg', texto: 'PDF, PNG ou JPG, até 5 MB' },
}

/** Devolve uma mensagem de erro em português, ou null se o arquivo serve. */
export function validarArquivo(arquivo, tipo) {
  const lim = LIMITES[tipo]
  if (!arquivo) return 'Escolha um arquivo.'
  const nome = arquivo.name.toLowerCase()
  const extOk = lim.aceita.split(',').some((a) =>
    a.startsWith('.') ? nome.endsWith(a) : arquivo.type === a,
  )
  if (!extOk) return `Formato não aceito. Envie ${lim.texto}.`
  if (arquivo.size > lim.bytes) {
    const mb = (arquivo.size / 1024 / 1024).toFixed(1).replace('.', ',')
    return `O arquivo tem ${mb} MB e passa do limite. Envie ${lim.texto}.`
  }
  return null
}

/** Avaliação da comunidade: voto 'APROVO' | 'DESAPROVO'. Devolve { aprovacoes, desaprovacoes, meuVoto }. */
export const votarSinal = (id, voto) => api(`/sinais/${id}/avaliacao`, { method: 'PUT', body: { voto } })
export const retirarVotoSinal = (id) => api(`/sinais/${id}/avaliacao`, { method: 'DELETE' })
