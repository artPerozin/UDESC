import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../api.js'
import { Aviso, Campo, EstadoLista, ItemLista, Selo, Vazio, useApi, useTitulo } from '../components/ui.jsx'
import { STATUS_REQUISICAO, formatarData } from '../rotulos.js'
import './listas.css'

export default function Requisicoes() {
  useTitulo('Requisições')
  const [params] = useSearchParams()
  const [expressao, setExpressao] = useState(params.get('expressao') || '')
  const [descricao, setDescricao] = useState('')
  const [erros, setErros] = useState({})
  const [erroServidor, setErroServidor] = useState('')
  const [ok, setOk] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const lista = useApi('/requisicoes/minhas')

  async function enviar(e) {
    e.preventDefault()
    const ex = expressao.trim()
    const de = descricao.trim()
    const novos = {}
    if (!ex || ex.length > 128) novos.expressao = 'Informe a expressão com 1 a 128 caracteres.'
    if (!de || de.length > 256) novos.descricao = 'Descreva o que você procura com 1 a 256 caracteres.'
    setErros(novos)
    setOk(false)
    setErroServidor('')
    if (Object.keys(novos).length) return
    setEnviando(true)
    try {
      await api('/requisicoes', { method: 'POST', body: { expressao: ex, descricao: de } })
      setExpressao('')
      setDescricao('')
      setOk(true)
      lista.recarregar()
    } catch (err) {
      setErroServidor(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <div className="cabecalho-pagina">
        <h1>Requisições de sinais</h1>
        <p className="intro">Não achou um sinal? Peça para a equipe cadastrá-lo</p>
      </div>

      <div className="grade-2">
      <section aria-labelledby="pedir">
        <h2 id="pedir">Pedir um sinal</h2>
        <form className="formulario" onSubmit={enviar} noValidate>
          <p className="nota-obrigatorios">Todos os campos são obrigatórios.</p>
          <Aviso tom="erro">{erroServidor}</Aviso>
          {ok && <Aviso tom="ok">Requisição enviada. Você será avisado quando houver resposta.</Aviso>}
          <Campo label="Expressão" value={expressao} onChange={(e) => setExpressao(e.target.value)}
            maxLength={128} contador required erro={erros.expressao} />
          <Campo as="textarea" rows={4} label="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)}
            maxLength={256} contador required erro={erros.descricao}
            dica="Em que contexto você quer usar o sinal?" />
          <div className="acoes">
            <button type="submit" className="btn btn-primario" disabled={enviando}>
              {enviando ? 'Enviando…' : 'Enviar requisição'}
            </button>
          </div>
        </form>
      </section>

      <section aria-labelledby="minhas">
        <h2 id="minhas">Minhas requisições</h2>
        <EstadoLista req={lista} vazio={<Vazio titulo="Você ainda não fez requisições"><p>Use o formulário para pedir um sinal.</p></Vazio>}>
          {(itens) => (
            <ul className="linhas">
              {itens.map((r) => (
                <ItemLista key={r.id} nome={`minha-req-${r.id}`}>
                  <div className="linha-titulo">
                    <h3>{r.expressao}</h3>
                    <Selo valor={r.status} rotulos={STATUS_REQUISICAO} />
                  </div>
                  <p>{r.descricao}</p>
                  <p className="texto-suave">
                    Pedido em <time className="numeros">{formatarData(r.dataRequisicao)}</time>
                    {r.dataConclusao && <> · {r.status === 'REJEITADA' ? 'rejeitado' : 'concluído'} em <time className="numeros">{formatarData(r.dataConclusao)}</time></>}
                  </p>
                  {r.resposta && <p><strong>Resposta do administrador:</strong> {r.resposta}</p>}
                  {r.sinalId && <p><Link to={`/sinais/${r.sinalId}`}>Ver sinal</Link></p>}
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
