import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { Aviso, EstadoLista, ItemLista, Selo, Vazio, useApi, useTitulo } from '../components/ui.jsx'
import { TIPO_NOTIFICACAO, formatarDataHora } from '../rotulos.js'
import './listas.css'

export default function Notificacoes() {
  useTitulo('Notificações')
  const { recarregarNaoLidas } = useAuth()
  const req = useApi('/notificacoes')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function marcar(caminho) {
    setErro('')
    setOcupado(true)
    try {
      await api(caminho, { method: 'POST' })
      req.recarregar(true)
      recarregarNaoLidas()
    } catch (e) {
      setErro(e.message)
    } finally {
      setOcupado(false)
    }
  }

  const haNaoLidas = req.dados?.some((n) => !n.lida)

  return (
    <>
      <div className="cabecalho-pagina">
        <h1>Notificações</h1>
        <div className="acoes">
          <button type="button" className="btn btn-secundario" disabled={!haNaoLidas || ocupado}
            onClick={() => marcar('/notificacoes/lidas')}>
            Marcar todas como lidas
          </button>
        </div>
      </div>
      <Aviso tom="erro">{erro}</Aviso>
      <EstadoLista req={req} vazio={<Vazio titulo="Você não tem notificações" />}>
        {(itens) => {
          const item = (n) => (
            <ItemLista key={n.id} nome={`notif-${n.id}`}>
              <div className="linha-titulo">
                <h3>{TIPO_NOTIFICACAO[n.tipo] ?? n.tipo}</h3>
                {!n.lida && <Selo valor="NOVA" rotulos={{ NOVA: 'Nova' }} tom="aviso" />}
              </div>
              <p>{n.mensagem}</p>
              <p className="texto-suave"><time className="numeros">{formatarDataHora(n.data)}</time></p>
              <div className="acoes">
                {n.sinalId && n.tipo !== 'SINAL_EXCLUIDO' && <Link to={`/sinais/${n.sinalId}`}>Ver sinal</Link>}
                {n.requisicaoId && <Link to="/requisicoes">Ver requisições</Link>}
                {n.tipo.startsWith('CADASTRO_') && <Link to="/perfil">Ver perfil</Link>}
                {!n.lida && (
                  <button type="button" className="btn btn-secundario btn-pequeno" disabled={ocupado}
                    onClick={() => marcar(`/notificacoes/${n.id}/lida`)}>
                    Marcar como lida
                  </button>
                )}
              </div>
            </ItemLista>
          )
          const novas = itens.filter((n) => !n.lida)
          const lidas = itens.filter((n) => n.lida)
          return (
            <>
              <section className="secao" aria-labelledby="nao-lidas">
                <h2 id="nao-lidas">Não lidas</h2>
                {novas.length ? <ul className="linhas">{novas.map(item)}</ul> : <Vazio titulo="Nenhuma notificação nova" />}
              </section>
              <section className="secao secao-lidas" aria-labelledby="lidas">
                <h2 id="lidas">Lidas</h2>
                {lidas.length ? <ul className="linhas">{lidas.map(item)}</ul> : <Vazio titulo="Nenhuma notificação lida" />}
              </section>
            </>
          )
        }}
      </EstadoLista>
    </>
  )
}
