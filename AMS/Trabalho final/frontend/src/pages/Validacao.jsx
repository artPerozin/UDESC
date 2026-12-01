import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../api.js'
import { Aviso, Campo, EstadoLista, ItemLista, Vazio, useApi, useTitulo } from '../components/ui.jsx'
import { Midia, filtrarMidias } from '../components/Midia.jsx'
import { TIPO_SINAL } from '../rotulos.js'
import './gestao.css'

function Formulario({ id, aoConcluir, aoFalhar, aoCancelar }) {
  const sinalReq = useApi(`/sinais/${id}`)
  const [criterios, setCriterios] = useState({ formatoVideoOk: false, configMaoOk: false, clarezaOk: false })
  const [comentario, setComentario] = useState('')
  const [erroComentario, setErroComentario] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  const aprovar = Object.values(criterios).every(Boolean)
  const marcar = (campo) => (e) => {
    setCriterios({ ...criterios, [campo]: e.target.checked })
    setErroComentario('')
  }

  async function enviar(e) {
    e.preventDefault()
    if (!aprovar && !comentario.trim()) {
      setErroComentario('Explique no comentário o que está errado, pois algum critério está desmarcado.')
      return
    }
    setErro('')
    setEnviando(true)
    try {
      await api(`/sinais/${id}/validacoes`, {
        method: 'POST',
        body: { ...criterios, comentario: comentario.trim() || undefined },
      })
      aoConcluir(aprovar)
    } catch (err) {
      if (err.status === 403 || err.status === 409) aoFalhar(err.message)
      else setErro(err.message)
      setEnviando(false)
    }
  }

  return (
    <section className="cartao item-gestao form-validacao" aria-label="Validação do sinal">
      <EstadoLista req={sinalReq} vazio={null}>
        {(s) => {
          const video = filtrarMidias(s.midias, 'VIDEO', 'SINAL')[0]
          const audio = filtrarMidias(s.midias, 'AUDIO', 'SINAL')[0]
          const maos = filtrarMidias(s.midias, 'IMAGEM', 'CONFIGURACAO_MAO')
          const outras = filtrarMidias(s.midias, 'IMAGEM').filter((m) => m.papel !== 'CONFIGURACAO_MAO')
          return (
            <>
              <h2>
                {s.palavra}
                {s.sentido && <span className="texto-suave"> ({s.sentido})</span>}
              </h2>
              {video ? (
                <Midia midia={video} titulo="Vídeo do sinal" destaque descricao={`Vídeo do sinal ${s.palavra}`} />
              ) : (
                <Aviso tom="aviso">Este sinal não tem vídeo. Reprove-o e explique no comentário.</Aviso>
              )}
              {audio && <Midia midia={audio} titulo="Narração em áudio" />}
              {maos.length + outras.length > 0 && (
                <div className="galeria">
                  {maos.map((m) => (
                    <Midia key={m.id} midia={m} titulo="Configuração de mão" descricao={`Configuração de mão do sinal ${s.palavra}`} />
                  ))}
                  {outras.map((m) => (
                    <Midia key={m.id} midia={m} />
                  ))}
                </div>
              )}
              <dl className="dados">
                <dt>Tipo</dt>
                <dd>{TIPO_SINAL[s.tipo] ?? s.tipo}</dd>
                <dt>Descrição</dt>
                <dd style={{ whiteSpace: 'pre-line' }}>{s.descricao}</dd>
                <dt>Localização corporal</dt>
                <dd>{s.localizacaoCorporal || 'Não informada'}</dd>
                <dt>Movimentação</dt>
                <dd>{s.possuiMovimentacao ? 'Possui movimentação' : 'Sem movimentação'}</dd>
              </dl>
              <p>
                <Link to={`/sinais/${s.id}`}>Abrir ficha completa</Link>
              </p>
              <form className="formulario" onSubmit={enviar} noValidate>
                <fieldset className="grupo">
                  <legend>Critérios de validação</legend>
                  <p className="texto-suave">O sinal só é aprovado se os três critérios estiverem marcados.</p>
                  <Campo type="checkbox" label="O formato do vídeo é adequado" checked={criterios.formatoVideoOk} onChange={marcar('formatoVideoOk')} />
                  <Campo type="checkbox" label="A configuração de mão está correta" checked={criterios.configMaoOk} onChange={marcar('configMaoOk')} />
                  <Campo type="checkbox" label="A comunicação está clara" checked={criterios.clarezaOk} onChange={marcar('clarezaOk')} />
                </fieldset>
                <Campo
                  as="textarea"
                  label="Comentário"
                  dica={aprovar ? 'Opcional.' : 'Obrigatório: os administradores recebem este texto.'}
                  required={!aprovar}
                  rows={4}
                  value={comentario}
                  onChange={(e) => {
                    setComentario(e.target.value)
                    setErroComentario('')
                  }}
                  erro={erroComentario}
                />
                <p className="resultado-validacao numeros" role="status">
                  Resultado: {aprovar ? 'aprovar' : 'reprovar'}
                </p>
                <Aviso tom="erro">{erro}</Aviso>
                <div className="acoes">
                  <button type="submit" className={`btn ${aprovar ? 'btn-primario' : 'btn-perigo'}`} disabled={enviando}>
                    {enviando ? 'Enviando…' : aprovar ? 'Aprovar sinal' : 'Reprovar sinal'}
                  </button>
                  <button type="button" className="btn btn-secundario" onClick={aoCancelar}>
                    Cancelar
                  </button>
                </div>
              </form>
            </>
          )
        }}
      </EstadoLista>
    </section>
  )
}

export default function Validacao() {
  useTitulo('Validar sinais')
  const [params, setParams] = useSearchParams()
  const id = params.get('sinal')
  const lista = useApi('/validacoes/pendentes')
  const [aviso, setAviso] = useState(null)

  const abrir = (sinalId) => {
    setAviso(null)
    setParams({ sinal: sinalId })
  }
  const fechar = () => setParams({})
  const terminar = (tom, texto) => {
    setAviso({ tom, texto })
    fechar()
    lista.recarregar(true)
  }

  return (
    <>
      <div className="cabecalho-pagina">
        <div>
          <h1>Validar sinais</h1>
          <p className="intro">Sinais novos só entram no dicionário depois de validados por outra pessoa. Você não vê os que criou.</p>
        </div>
      </div>
      {aviso && <Aviso tom={aviso.tom}>{aviso.texto}</Aviso>}
      <div className="grade-2 lateral">
        <div>
          {id ? (
            <Formulario
              key={id}
              id={id}
              aoCancelar={fechar}
              aoConcluir={(ok) =>
                terminar('ok', ok ? 'Sinal aprovado e publicado no dicionário.' : 'Sinal reprovado; os administradores foram avisados com o seu comentário.')
              }
              aoFalhar={(msg) => terminar('erro', msg)}
            />
          ) : (
            <Vazio titulo="Nenhum sinal escolhido">
              <p>Escolha um sinal em “Esperando validação” para ver o vídeo e validar.</p>
            </Vazio>
          )}
        </div>
        <section aria-labelledby="pendentes-titulo">
          <h2 id="pendentes-titulo">Esperando validação</h2>
          <EstadoLista req={lista} vazio={<Vazio titulo="Não há sinais esperando validação" />}>
            {(sinais) => (
              <ul className="linhas">
                {sinais.map((s) => (
                  <ItemLista key={s.id} nome={`pend-${s.id}`} className={`item-gestao ${String(s.id) === id ? 'sinal-pendente-ativo' : ''}`}>
                    <h3>
                      {s.palavra}
                      {s.sentido && <span className="texto-suave"> ({s.sentido})</span>}
                    </h3>
                    <p className="texto-suave">{TIPO_SINAL[s.tipo] ?? s.tipo}</p>
                    <div className="acoes">
                      <button type="button" className="btn btn-secundario btn-pequeno" aria-current={String(s.id) === id ? 'true' : undefined} onClick={() => abrir(s.id)}>
                        Validar<span className="visualmente-oculto"> o sinal {s.palavra}</span>
                      </button>
                    </div>
                  </ItemLista>
                ))}
              </ul>
            )}
          </EstadoLista>
        </section>
      </div>
    </>
  )
}
