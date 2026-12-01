import { ViewTransition, useRef } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { useAuth, temPapel } from '../auth.jsx'
import { Campo, EstadoLista, Selo, Vazio, useApi, useTitulo } from '../components/ui.jsx'
import { STATUS_SINAL, TIPO_SINAL } from '../rotulos.js'
import './dicionario.css'

const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Palavras iguais (sem diferenciar maiúsculas) ficam juntas e numeradas.
function agrupar(sinais) {
  const grupos = new Map()
  for (const s of sinais) {
    const k = s.palavra.toLowerCase()
    grupos.set(k, [...(grupos.get(k) || []), s])
  }
  return [...grupos.values()].flatMap((g) => g.map((s, i) => ({ s, n: i + 1, total: g.length })))
}

/** Miniatura: o próprio vídeo do sinal (mudo); sem vídeo, a imagem; sem nenhum, nada. */
function Miniatura({ s, videoRef }) {
  // O mesmo nome no player do detalhe: a miniatura vira o player ao abrir o sinal.
  const nome = `sinal-${s.id}`
  if (s.videoUrl)
    return (
      <ViewTransition name={nome}>
        <video
          ref={videoRef}
          className="verbete-miniatura"
          src={`${s.videoUrl}#t=0.1`}
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
        />
      </ViewTransition>
    )
  if (s.imagemUrl)
    return (
      <ViewTransition name={nome}>
        <img className="verbete-miniatura" src={s.imagemUrl} alt="" loading="lazy" />
      </ViewTransition>
    )
  return null
}

function Verbete({ s, n, total, busca }) {
  const video = useRef(null)
  const tocar = () => {
    if (video.current && !semMovimento()) video.current.play().catch(() => {})
  }
  const parar = () => {
    if (!video.current) return
    video.current.pause()
    video.current.currentTime = 0.1
  }
  return (
    <article className="verbete" onMouseEnter={tocar} onMouseLeave={parar} onFocus={tocar} onBlur={parar}>
      <Miniatura s={s} videoRef={video} />
      <div className="verbete-corpo">
        <h2 className="verbete-palavra">
          <Link to={`/sinais/${s.id}`} state={{ resumo: s, busca }}>
            {s.palavra}
            {total > 1 && (
              <>
                <sup aria-hidden="true">{n}</sup>
                <span className="visualmente-oculto">, sentido {n} de {total}</span>
              </>
            )}
          </Link>
        </h2>
        {s.sentido && <p className="verbete-sentido">{s.sentido}</p>}
        <p className="verbete-linha">
          <span className="etiqueta">{TIPO_SINAL[s.tipo] ?? s.tipo}</span>
          {s.traducaoIngles && <span lang="en">{s.traducaoIngles}</span>}
          {s.regioes?.length > 0 && <span>Variante: {s.regioes.join(', ')}</span>}
          {s.status !== 'APROVADO' && <Selo valor={s.status} rotulos={STATUS_SINAL} />}
        </p>
        <p className="verbete-descricao">{s.descricao}</p>
      </div>
    </article>
  )
}

export default function Busca() {
  useTitulo('Busca')
  const { usuario } = useAuth()
  const { search } = useLocation()
  const [params, setParams] = useSearchParams()
  const filtros = { q: params.get('q') || '', tipo: params.get('tipo') || '', regiao: params.get('regiao') || '' }
  const consulta = new URLSearchParams(Object.entries(filtros).filter(([, v]) => v)).toString()
  const req = useApi(`/sinais${consulta ? `?${consulta}` : ''}`)

  function buscar(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const novo = {}
    for (const k of ['q', 'tipo', 'regiao']) {
      const v = String(f.get(k) || '').trim()
      if (v) novo[k] = v
    }
    setParams(novo)
  }

  const itens = req.dados ? agrupar(req.dados) : []
  const n = itens.length

  return (
    <>
      <div className="cabecalho-pagina">
        <h1>Buscar sinais</h1>
        <p className="intro">Procure por palavra ou descrição e filtre por tipo ou região</p>
      </div>

      <form role="search" className="filtros busca-filtros" onSubmit={buscar} key={consulta}>
        <Campo label="Palavra ou descrição" name="q" defaultValue={filtros.q} type="search" />
        <Campo as="select" label="Tipo" name="tipo" defaultValue={filtros.tipo}>
          <option value="">Todos os tipos</option>
          {Object.entries(TIPO_SINAL).map(([v, t]) => (
            <option key={v} value={v}>{t}</option>
          ))}
        </Campo>
        <Campo label="Região" name="regiao" defaultValue={filtros.regiao} placeholder="Ex.: Sul, Nordeste" />
        <button type="submit" className="btn btn-primario">Buscar</button>
      </form>

      <p aria-live="polite" className="texto-suave busca-contagem numeros">
        {req.dados && `${n} ${n === 1 ? 'sinal encontrado' : 'sinais encontrados'}`}
      </p>

      <EstadoLista
        req={req}
        vazio={
          <Vazio titulo={`Nenhum sinal encontrado${filtros.q ? ` para "${filtros.q}"` : ''}`}>
            <p>Tente remover algum filtro ou usar outra palavra.</p>
            {temPapel(usuario, 'AO', 'PS', 'PROF') && (
              <p>
                <Link className="btn btn-secundario" to={`/requisicoes${filtros.q ? `?expressao=${encodeURIComponent(filtros.q)}` : ''}`}>
                  Pedir este sinal
                </Link>
              </p>
            )}
          </Vazio>
        }
      >
        {() => (
          <ul className="lista-verbetes">
            {itens.map(({ s, n, total }) => (
              <li key={s.id}>
                <Verbete s={s} n={n} total={total} busca={search} />
              </li>
            ))}
          </ul>
        )}
      </EstadoLista>
    </>
  )
}
