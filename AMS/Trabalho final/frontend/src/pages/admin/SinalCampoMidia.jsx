import { useState } from 'react'
import { api, LIMITES, validarArquivo } from '../../api.js'
import { Midia } from '../../components/Midia.jsx'
import { Arquivo } from '../../components/ui.jsx'
import { formatarTamanho } from '../../rotulos.js'

/** Procura a mídia de um tipo/papel numa lista (para preencher a edição). */
export const acharMidia = (midias = [], tipo, papel) => {
  const m = midias.find((x) => x.tipo === tipo && x.papel === papel)
  return m ? { tipo, papel, url: m.url, tamanhoBytes: m.tamanhoBytes } : null
}

/** Mapa { 'TIPO/PAPEL': midia } -> lista para o corpo da requisição. */
export const listarMidias = (mapa) => Object.values(mapa).filter(Boolean)

/**
 * Campo de mídia: o arquivo sobe assim que é escolhido (POST /midias) e o
 * formulário guarda só { tipo, papel, url, tamanhoBytes }.
 * onOcupado(true|false) avisa o formulário para travar o envio durante o upload.
 */
const nomeDaUrl = (url) => {
  try {
    return decodeURIComponent(url.split('?')[0].split('/').pop())
  } catch {
    return url.split('/').pop()
  }
}

export default function SinalCampoMidia({ id, rotulo, tipo, papel, valor, onChange, obrigatorio, erro, onOcupado }) {
  const [enviando, setEnviando] = useState(false)
  const [erroUpload, setErroUpload] = useState('')
  const limite = LIMITES[tipo]

  async function escolher(arquivo) {
    const problema = validarArquivo(arquivo, tipo)
    if (problema) {
      setErroUpload(problema)
      return
    }
    setErroUpload('')
    setEnviando(true)
    onOcupado(true)
    try {
      const form = new FormData()
      form.append('arquivo', arquivo)
      const r = await api('/midias', { method: 'POST', form })
      if (r.tipo !== tipo) {
        setErroUpload(`O servidor entendeu este arquivo como ${r.tipo.toLowerCase()}. Escolha um arquivo de ${tipo.toLowerCase()}.`)
      } else {
        onChange({ tipo, papel, url: r.url, tamanhoBytes: r.tamanhoBytes })
      }
    } catch (err) {
      setErroUpload(`Não foi possível enviar o arquivo. ${err.message}`)
    } finally {
      setEnviando(false)
      onOcupado(false)
    }
  }

  return (
    <Arquivo
      id={id}
      label={rotulo}
      opcional={!obrigatorio}
      dica={limite.texto}
      aceita={limite.aceita}
      nome={valor ? `${nomeDaUrl(valor.url)} · ${formatarTamanho(valor.tamanhoBytes)}` : null}
      onEscolher={escolher}
      onRemover={() => onChange(null)}
      erro={erroUpload || erro}
      desabilitado={enviando}
    >
      {enviando && <p role="status" className="texto-suave">Enviando…</p>}
      {valor && (
        <div className={`sinal-midia-atual sinal-midia-${tipo.toLowerCase()}`}>
          <Midia midia={valor} titulo={rotulo} />
        </div>
      )}
    </Arquivo>
  )
}
