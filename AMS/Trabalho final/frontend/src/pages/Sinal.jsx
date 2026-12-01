import { ViewTransition, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { retirarVotoSinal, votarSinal } from '../api.js'
import { useAuth, temPapel } from '../auth.jsx'
import { Midia, filtrarMidias } from '../components/Midia.jsx'
import { Aviso, Carregando, ErroCarga, Selo, Vazio, useApi, useTitulo } from '../components/ui.jsx'
import { PAPEL_USUARIO, STATUS_SINAL, TIPO_SINAL, formatarData, formatarDataHora } from '../rotulos.js'
import './dicionario.css'

const SN = (v) => (v ? 'Sim' : 'Não')
const PAPEIS_IMAGEM = ['OBJETO', 'CONFIGURACAO_MAO', 'LOCALIZACAO_CORPORAL', 'ESCRITA_SINAIS']

function MidiasDescricao({ midias }) {
  return midias
    .filter((m) => m.papel === 'DESCRICAO' && m.tipo !== 'IMAGEM')
    .map((m) => <Midia key={m.id} midia={m} titulo={`${m.tipo === 'VIDEO' ? 'Vídeo' : 'Áudio'} da descrição`} />)
}

function Galeria({ midias }) {
  const lista = midias.filter((m) => m.tipo === 'IMAGEM' && PAPEIS_IMAGEM.includes(m.papel))
  return lista.length > 0 && <div className="galeria">{lista.map((m) => <Midia key={m.id} midia={m} />)}</div>
}

/** Vídeo principal. Tem o mesmo nome da miniatura da busca: ela se transforma neste player. */
function PlayerPrincipal({ id, url, palavra }) {
  return (
    <ViewTransition name={`sinal-${id}`}>
      <div className="sinal-player">
        {url ? (
          <Midia midia={{ tipo: 'VIDEO', papel: 'SINAL', url }} titulo="Vídeo do sinal" descricao={`Vídeo do sinal ${palavra}`} destaque />
        ) : (
          <div className="sinal-player-vazio" />
        )}
      </div>
    </ViewTransition>
  )
}

const ICONE = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24', 'aria-hidden': true }

/** Aprovar/desaprovar o sinal. Um voto por pessoa; clicar no botão ativo retira o voto. */
function Avaliacao({ id, inicial }) {
  const [av, setAv] = useState(inicial ?? { aprovacoes: 0, desaprovacoes: 0, meuVoto: null })
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const { aprovacoes, desaprovacoes, meuVoto } = av
  const total = aprovacoes + desaprovacoes

  async function votar(voto) {
    setOcupado(true)
    setErro('')
    try {
      setAv(await (meuVoto === voto ? retirarVotoSinal(id) : votarSinal(id, voto)))
    } catch (e) {
      setErro(`Não conseguimos registrar seu voto. ${e.message}`)
    } finally {
      setOcupado(false)
    }
  }

  const botao = (voto, rotulo, n, caminho) => (
    <button type="button" className="btn btn-secundario" aria-pressed={meuVoto === voto} disabled={ocupado} onClick={() => votar(voto)}>
      <svg {...ICONE}>{caminho}</svg>
      {rotulo} <span className="numeros">({n})</span>
    </button>
  )

  return (
    <section className="secao pilha" aria-labelledby="ava">
      <h2 id="ava">Avaliação da comunidade</h2>
      <div className="avaliacao-botoes">
        {botao('APROVO', 'Aprovo', aprovacoes, <path d="M5 12l5 5L20 7" />)}
        {botao('DESAPROVO', 'Desaprovo', desaprovacoes, <path d="M6 6l12 12M18 6L6 18" />)}
      </div>
      {total === 0 ? (
        <p className="texto-suave">Ainda sem avaliações</p>
      ) : (
        <div className="avaliacao-barra" role="img" aria-label={`${aprovacoes} aprovam e ${desaprovacoes} desaprovam`}>
          <span style={{ width: `${(aprovacoes / total) * 100}%` }} />
          <span style={{ width: `${(desaprovacoes / total) * 100}%` }} />
        </div>
      )}
      <Aviso tom="erro">{erro}</Aviso>
    </section>
  )
}

export default function Sinal() {
  const { id } = useParams()
  const { state } = useLocation()
  const { usuario } = useAuth()
  const req = useApi(`/sinais/${id}`)
  const s = req.dados
  // Vindo da busca, o resumo desenha o topo na hora (e a transição tem onde pousar).
  const resumo = state?.resumo?.id === Number(id) ? state.resumo : null
  const base = s ?? resumo
  const voltar = `/${state?.busca ?? ''}`
  useTitulo(base ? base.palavra : 'Sinal')

  if (!base && req.carregando) return <Carregando />
  if (req.erro?.status === 404)
    return (
      <Vazio titulo="Sinal não encontrado">
        <p>Este sinal não existe ou ainda não foi aprovado.</p>
        <Link className="btn btn-secundario" to="/">Voltar para a busca</Link>
      </Vazio>
    )
  if (req.erro) return <ErroCarga erro={req.erro} onTentar={req.recarregar} />

  const admin = temPapel(usuario, 'ADMIN')
  const videoUrl = s ? filtrarMidias(s.midias, 'VIDEO', 'SINAL')[0]?.url : resumo.videoUrl
  const audio = s ? filtrarMidias(s.midias, 'AUDIO', 'SINAL') : []

  return (
    <>
      <p className="sinal-voltar">
        <Link to={voltar}>← Voltar para a busca</Link>
      </p>
      <div className="sinal-topo">
      <div className="cabecalho-pagina sinal-cabeca">
        <h1>{base.palavra}</h1>
        {base.sentido && <p className="verbete-sentido sinal-sentido">{base.sentido}</p>}
        <p className="verbete-linha">
          <span className="etiqueta">{TIPO_SINAL[base.tipo] ?? base.tipo}</span>
          {base.traducaoIngles && <span>Inglês: <span lang="en">{base.traducaoIngles}</span></span>}
          {base.status !== 'APROVADO' && <Selo valor={base.status} rotulos={STATUS_SINAL} />}
        </p>
        {s && (admin || (s.status === 'EM_VALIDACAO' && temPapel(usuario, 'PS', 'PROF'))) && (
          <div className="acoes">
            {s.status === 'EM_VALIDACAO' && temPapel(usuario, 'ADMIN', 'PS', 'PROF') && (
              <Link className="btn btn-primario" to={`/validacao?sinal=${s.id}`}>Validar este sinal</Link>
            )}
            {admin && <Link className="btn btn-secundario" to={`/admin/sinais?editar=${s.id}`}>Editar sinal</Link>}
          </div>
        )}
      </div>

        <div className="pilha sinal-video">
          {s && !videoUrl ? (
            <Vazio titulo="Este sinal não tem vídeo cadastrado" />
          ) : (
            <PlayerPrincipal id={base.id} url={videoUrl} palavra={base.palavra} />
          )}
          {audio.map((m) => <Midia key={m.id} midia={m} titulo="Áudio de narração" />)}
        </div>
        {s ? (
          <div className="pilha sinal-info">
            <section aria-labelledby="desc">
              <h2 id="desc" className="sinal-subtitulo">Descrição</h2>
              {/* pre-line: a descrição pode ter parágrafos (significado e articulação) */}
              <p style={{ whiteSpace: 'pre-line' }}>{s.descricao}</p>
              <div className="pilha">
                <MidiasDescricao midias={s.midias} />
              </div>
            </section>
            <dl className="dados">
              <dt>Localização corporal</dt>
              <dd>{s.localizacaoCorporal || 'Não informada'}</dd>
              <dt>Possui movimentação</dt>
              <dd>{SN(s.possuiMovimentacao)}</dd>
            </dl>
            <Galeria midias={s.midias} />
          </div>
        ) : (
          <div className="sinal-info">
            <Carregando texto="Carregando a ficha…" />
          </div>
        )}
      </div>

      {s && (
        <>
          <section className="secao" aria-labelledby="var">
            <h2 id="var">Variantes regionais</h2>
            {s.variantes.length === 0 ? (
              <p className="texto-suave">Nenhuma variante regional cadastrada</p>
            ) : (
              <ul className="linhas">
                {s.variantes.map((v) => (
                  <li key={v.id} className="sinal-linha">
                    <div className="sinal-linha-midia">
                      {filtrarMidias(v.midias, 'VIDEO', 'SINAL').map((m) => (
                        <Midia key={m.id} midia={m} titulo={`Vídeo da variante (${v.regiaoOrigem})`} />
                      ))}
                    </div>
                    <div className="pilha">
                      <h3>{v.regiaoOrigem}</h3>
                      <p>{v.descricao}</p>
                      <dl className="dados">
                        <dt>Localização corporal</dt>
                        <dd>{v.localizacaoCorporal || 'Não informada'}</dd>
                        <dt>Possui movimentação</dt>
                        <dd>{SN(v.possuiMovimentacao)}</dd>
                      </dl>
                      {filtrarMidias(v.midias, 'AUDIO', 'SINAL').map((m) => <Midia key={m.id} midia={m} titulo="Áudio de narração" />)}
                      <MidiasDescricao midias={v.midias} />
                      <Galeria midias={v.midias} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="secao" aria-labelledby="exe">
            <h2 id="exe">Exemplos</h2>
            {s.exemplos.length === 0 ? (
              <p className="texto-suave">Nenhum exemplo cadastrado</p>
            ) : (
              <ul className="linhas">
                {s.exemplos.map((e) => {
                  const midias = e.midias.filter((m) => m.tipo !== 'IMAGEM')
                  return (
                    <li key={e.id} className={midias.length ? 'sinal-linha' : undefined}>
                      {midias.length > 0 && (
                        <div className="sinal-linha-midia pilha">
                          {midias.map((m) => (
                            <Midia key={m.id} midia={m} titulo={`${m.tipo === 'VIDEO' ? 'Vídeo' : 'Áudio'} do exemplo`} />
                          ))}
                        </div>
                      )}
                      <p className="sinal-frase">{e.frase}</p>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {s.status === 'APROVADO' && <Avaliacao key={`${s.id}-${s.avaliacao?.meuVoto}`} id={s.id} inicial={s.avaliacao} />}

          {admin && (
            <section className="secao" aria-labelledby="val">
              <h2 id="val">Validações</h2>
              {(s.validacoes || []).length === 0 ? (
                <p className="texto-suave">Este sinal ainda não foi validado</p>
              ) : (
                <ul className="linhas">
                  {s.validacoes.map((v) => (
                    <li key={v.id}>
                      <p>
                        <strong>{v.validador.nome}</strong>{' '}
                        <span className="texto-suave">
                          {PAPEL_USUARIO[v.validador.papel] ?? v.validador.papel} · <time className="numeros">{formatarDataHora(v.data)}</time>
                        </span>
                      </p>
                      <dl className="dados">
                        <dt>Formato do vídeo</dt><dd>{SN(v.formatoVideoOk)}</dd>
                        <dt>Configuração de mão</dt><dd>{SN(v.configMaoOk)}</dd>
                        <dt>Clareza</dt><dd>{SN(v.clarezaOk)}</dd>
                        <dt>Resultado</dt><dd><Selo valor={v.aprovado ? 'APROVADO' : 'REJEITADO'} rotulos={{ APROVADO: 'Aprovado', REJEITADO: 'Reprovado' }} /></dd>
                        {v.comentario && (<><dt>Comentário</dt><dd>{v.comentario}</dd></>)}
                      </dl>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <p className="sinal-rodape texto-suave">
            Criado por {s.criadoPor?.nome ?? '—'} em <time className="numeros">{formatarData(s.criadoEm)}</time> · atualizado em{' '}
            <time className="numeros">{formatarData(s.atualizadoEm)}</time>
          </p>
        </>
      )}
    </>
  )
}
