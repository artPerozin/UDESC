import { ViewTransition, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../../api.js'
import { Aviso, Campo, ConfirmarDialogo, EstadoLista, Selo, Vazio, useApi, useTitulo } from '../../components/ui.jsx'
import { STATUS_SINAL, TIPO_SINAL } from '../../rotulos.js'
import SinalFormulario from './SinalFormulario.jsx'
import './sinais.css'

const ABAS = [
  ['', 'Todos'],
  ['EM_VALIDACAO', 'Em validação'],
  ['APROVADO', 'Aprovados'],
  ['REJEITADO', 'Rejeitados'],
]
const nomeSinal = (s) => (s.sentido ? `${s.palavra} (${s.sentido})` : s.palavra)

function Lista({ aviso, setAviso }) {
  const [status, setStatus] = useState('')
  const [rascunho, setRascunho] = useState('')
  const [q, setQ] = useState('')
  const [alvo, setAlvo] = useState(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExcluir, setErroExcluir] = useState('')
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (status) params.set('status', status)
  const req = useApi(`/sinais?${params}`)

  async function excluir() {
    setExcluindo(true)
    try {
      await api(`/sinais/${alvo.id}`, { method: 'DELETE' })
      setAviso(`Sinal ${nomeSinal(alvo)} excluído.`)
      setErroExcluir('')
      req.recarregar(true)
    } catch (e) {
      setAviso('')
      setErroExcluir(e.message)
    }
    setExcluindo(false)
    setAlvo(null)
  }

  return (
    <>
      <div className="cabecalho-pagina">
        <h1>Sinais</h1>
        <Link to="?novo=1" className="btn btn-primario">Novo sinal</Link>
      </div>
      {aviso && <Aviso tom="ok">{aviso}</Aviso>}
      {erroExcluir && <Aviso tom="erro" titulo="Não foi possível excluir">{erroExcluir}</Aviso>}
      <form
        className="sinal-busca"
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          setQ(rascunho.trim())
        }}
      >
        <Campo label="Buscar por palavra" type="search" value={rascunho} onChange={(e) => setRascunho(e.target.value)} />
        <button type="submit" className="btn btn-secundario">Buscar</button>
      </form>
      <div className="abas" role="group" aria-label="Filtrar por status">
        {ABAS.map(([valor, rotulo]) => (
          <button key={rotulo} type="button" aria-pressed={status === valor} onClick={() => setStatus(valor)}>
            {rotulo}
          </button>
        ))}
      </div>
      <EstadoLista
        req={req}
        vazio={
          <Vazio titulo="Nenhum sinal encontrado.">
            <p>Mude o filtro ou a busca, ou crie um sinal com &quot;Novo sinal&quot;.</p>
          </Vazio>
        }
      >
        {(sinais) => (
          <table className="tabela">
            <thead>
              <tr>
                <th scope="col">Sinal</th>
                <th scope="col">Tipo</th>
                <th scope="col">Status</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {sinais.map((s) => {
                const nome = nomeSinal(s)
                return (
                  <ViewTransition key={s.id} name={`linha-${s.id}`} exit="sair-item">
                  <tr>
                    <td data-rotulo="Sinal"><strong>{nome}</strong></td>
                    <td data-rotulo="Tipo">{TIPO_SINAL[s.tipo] ?? s.tipo}</td>
                    <td data-rotulo="Status"><Selo valor={s.status} rotulos={STATUS_SINAL} /></td>
                    <td data-rotulo="Ações">
                      <div className="sinal-acoes">
                        <Link className="btn btn-link" to={`/sinais/${s.id}`} aria-label={`Ver ${nome}`}>Ver</Link>
                        <Link className="btn btn-secundario btn-pequeno" to={`?editar=${s.id}`} aria-label={`Editar ${nome}`}>Editar</Link>
                        <Link className="btn btn-secundario btn-pequeno" to={`?variante=${s.id}`} aria-label={`Adicionar variante a ${nome}`}>Adicionar variante</Link>
                        <Link className="btn btn-secundario btn-pequeno" to={`?exemplo=${s.id}`} aria-label={`Adicionar exemplo a ${nome}`}>Adicionar exemplo</Link>
                        <button type="button" className="btn btn-link btn-excluir" aria-label={`Excluir ${nome}`} onClick={() => setAlvo(s)}>Excluir</button>
                      </div>
                    </td>
                  </tr>
                  </ViewTransition>
                )
              })}
            </tbody>
          </table>
        )}
      </EstadoLista>
      <ConfirmarDialogo
        aberto={Boolean(alvo)}
        titulo={`Excluir o sinal ${alvo ? nomeSinal(alvo) : ''}?`}
        confirmarTexto="Excluir sinal"
        perigo
        ocupado={excluindo}
        onConfirmar={excluir}
        onCancelar={() => setAlvo(null)}
      >
        <p>
          O sinal sai do dicionário. Se estava aprovado, os usuários são notificados. O registro é guardado
          (exclusão lógica), mas não aparece mais na lista.
        </p>
      </ConfirmarDialogo>
    </>
  )
}

export default function AdminSinais() {
  useTitulo('Sinais')
  const [params, setParams] = useSearchParams()
  const [aviso, setAviso] = useState('')
  const modos = [['novo', 'novo'], ['editar', 'editar'], ['variante', 'variante'], ['exemplo', 'exemplo']]
  const achado = modos.find(([p]) => params.get(p))
  if (!achado) return <Lista aviso={aviso} setAviso={setAviso} />
  const [chave, modo] = achado
  return (
    <SinalFormulario
      key={`${modo}-${params.get(chave)}`}
      modo={modo}
      id={params.get(chave)}
      aoConcluir={(msg) => {
        setAviso(msg)
        setParams({})
      }}
    />
  )
}
