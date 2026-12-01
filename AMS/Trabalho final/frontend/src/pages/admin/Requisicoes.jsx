import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../../api.js'
import { Aviso, Campo, EstadoLista, ItemLista, Selo, Vazio, useApi, useTitulo } from '../../components/ui.jsx'
import { STATUS_REQUISICAO, formatarData } from '../../rotulos.js'
import '../gestao.css'

const ABAS = [
  ['ABERTA', 'Abertas'],
  ['CONCLUIDA', 'Concluídas'],
  ['REJEITADA', 'Rejeitadas'],
  ['', 'Todas'],
]

function Decisao({ req, acao, aoTerminar, aoCancelar }) {
  const concluir = acao === 'CONCLUIDA'
  const sinais = useApi(concluir ? `/sinais?q=${encodeURIComponent(req.expressao)}&status=APROVADO` : null)
  const [sinalId, setSinalId] = useState('')
  const [resposta, setResposta] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await api(`/requisicoes/${req.id}/decisao`, {
        method: 'POST',
        body: {
          status: acao,
          ...(concluir && sinalId ? { sinalId: Number(sinalId) } : {}),
          ...(resposta.trim() ? { resposta: resposta.trim() } : {}),
        },
      })
      aoTerminar(concluir ? 'Requisição concluída; o solicitante foi notificado.' : 'Requisição rejeitada; o solicitante foi notificado.')
    } catch (err) {
      // 409: outra pessoa já decidiu; fecha o formulário e recarrega a lista (E3)
      if (err.status === 409) return aoTerminar(err.message, 'erro')
      setErro(err.message)
      setEnviando(false)
    }
  }

  return (
    <form className="formulario" onSubmit={enviar}>
      {concluir && (
        <Campo as="select" label="Sinal que atende a esta requisição" value={sinalId} onChange={(e) => setSinalId(e.target.value)}
          dica={sinais.carregando ? 'Carregando sinais…' : sinais.erro ? 'Não foi possível carregar os sinais; você pode concluir sem escolher um.' : undefined}>
          <option value="">Nenhum sinal específico</option>
          {(sinais.dados || []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.palavra}{s.sentido ? ` (${s.sentido})` : ''}
            </option>
          ))}
        </Campo>
      )}
      <Campo as="textarea" label={concluir ? 'Resposta (opcional)' : 'Motivo da rejeição (opcional)'} rows={3} value={resposta}
        dica={concluir ? undefined : 'Recomendado: explique o motivo, pois o solicitante é notificado e lê este texto.'}
        onChange={(e) => setResposta(e.target.value)} />
      <Aviso tom="erro">{erro}</Aviso>
      <div className="acoes">
        <button type="submit" className={`btn ${concluir ? 'btn-primario' : 'btn-perigo'}`} disabled={enviando}>
          {enviando ? 'Enviando…' : concluir ? 'Concluir requisição' : 'Rejeitar requisição'}
        </button>
        <button type="button" className="btn btn-secundario" onClick={aoCancelar}>Cancelar</button>
      </div>
    </form>
  )
}

export default function AdminRequisicoes() {
  useTitulo('Requisições')
  const [params, setParams] = useSearchParams()
  const status = params.has('status') ? params.get('status') : 'ABERTA'
  const lista = useApi(`/requisicoes${status ? `?status=${status}` : ''}`)
  const [aberta, setAberta] = useState(null) // { id, acao }
  const [aviso, setAviso] = useState(null) // { tom, texto }

  useEffect(() => setAberta(null), [status])

  return (
    <>
      <div className="cabecalho-pagina">
        <div>
          <h1>Requisições de sinais</h1>
          <p className="intro">Pedidos de usuários por sinais que ainda não estão no dicionário.</p>
        </div>
      </div>
      <div className="abas" role="group" aria-label="Filtrar por status">
        {ABAS.map(([valor, rotulo]) => (
          <button key={rotulo} type="button" aria-pressed={status === valor} onClick={() => { setAviso(null); setParams(valor === 'ABERTA' ? {} : { status: valor }) }}>
            {rotulo}
          </button>
        ))}
      </div>
      {aviso && <Aviso tom={aviso.tom}>{aviso.texto}</Aviso>}
      <div className="area-lista">
      <EstadoLista req={lista} vazio={<Vazio titulo="Nenhuma requisição neste filtro" />}>
        {(itens) => (
          <ul className="itens">
            {itens.map((r) => (
              <ItemLista key={r.id} nome={`req-${r.id}`} className="cartao item-gestao">
                <h2>{r.expressao}</h2>
                <p><Selo valor={r.status} rotulos={STATUS_REQUISICAO} /></p>
                <p>{r.descricao}</p>
                <p className="texto-suave">Pedido por {r.usuario?.nome} em <time className="numeros">{formatarData(r.dataRequisicao)}</time></p>
                {r.dataConclusao && <p className="texto-suave">Decidida em <time className="numeros">{formatarData(r.dataConclusao)}</time></p>}
                {r.resposta && <p><strong>Resposta:</strong> {r.resposta}</p>}
                {r.sinalId && <p><Link to={`/sinais/${r.sinalId}`}>Ver o sinal relacionado</Link></p>}
                {r.status === 'ABERTA' && aberta?.id !== r.id && (
                  <div className="acoes">
                    <button type="button" className="btn btn-primario btn-pequeno" onClick={() => setAberta({ id: r.id, acao: 'CONCLUIDA' })}>
                      Concluir<span className="visualmente-oculto"> a requisição {r.expressao}</span>
                    </button>
                    <button type="button" className="btn btn-secundario btn-pequeno" onClick={() => setAberta({ id: r.id, acao: 'REJEITADA' })}>
                      Rejeitar<span className="visualmente-oculto"> a requisição {r.expressao}</span>
                    </button>
                  </div>
                )}
                {aberta?.id === r.id && (
                  <Decisao
                    key={aberta.acao}
                    req={r}
                    acao={aberta.acao}
                    aoCancelar={() => setAberta(null)}
                    aoTerminar={(texto, tom = 'ok') => { setAberta(null); setAviso({ tom, texto }); lista.recarregar(true) }}
                  />
                )}
              </ItemLista>
            ))}
          </ul>
        )}
      </EstadoLista>
      </div>
    </>
  )
}
