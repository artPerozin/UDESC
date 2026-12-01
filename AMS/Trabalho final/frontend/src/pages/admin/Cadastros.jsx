import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../../api.js'
import { Aviso, ConfirmarDialogo, EstadoLista, ItemLista, Selo, Vazio, useApi, useTitulo } from '../../components/ui.jsx'
import { PAPEL_USUARIO, STATUS_VERIFICACAO, TIPO_COMPROVANTE, formatarData } from '../../rotulos.js'
import '../gestao.css'

const ABAS = [
  ['PENDENTE', 'Pendentes'],
  ['APROVADO', 'Aprovados'],
  ['REJEITADO', 'Rejeitados'],
]

export default function AdminCadastros() {
  useTitulo('Cadastros')
  const [params, setParams] = useSearchParams()
  const status = ABAS.some(([v]) => v === params.get('status')) ? params.get('status') : 'PENDENTE'
  const lista = useApi(`/admin/cadastros?status=${status}`)
  const [alvo, setAlvo] = useState(null) // { cadastro, aprovado }
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState(null)

  async function decidir() {
    setOcupado(true)
    try {
      await api(`/admin/cadastros/${alvo.cadastro.comprovanteId}/decisao`, { method: 'POST', body: { aprovado: alvo.aprovado } })
      setAviso({ tom: 'ok', texto: `Cadastro de ${alvo.cadastro.usuario.nome} ${alvo.aprovado ? 'aprovado' : 'rejeitado'}; o usuário foi notificado.` })
    } catch (err) {
      setAviso({ tom: 'erro', texto: err.message })
    }
    lista.recarregar(true) // também no 409 (já decidido por outro admin, E3)
    setOcupado(false)
    setAlvo(null)
  }

  const papel = alvo && (PAPEL_USUARIO[alvo.cadastro.usuario.papelSolicitado] ?? alvo.cadastro.usuario.papelSolicitado)

  return (
    <>
      <div className="cabecalho-pagina">
        <div>
          <h1>Cadastros de Pessoa Surda e Professor</h1>
          <p className="intro">Confira o comprovante enviado antes de liberar o papel solicitado.</p>
        </div>
      </div>
      <div className="abas" role="group" aria-label="Filtrar por status">
        {ABAS.map(([valor, rotulo]) => (
          <button key={valor} type="button" aria-pressed={status === valor} onClick={() => { setAviso(null); setParams(valor === 'PENDENTE' ? {} : { status: valor }) }}>
            {rotulo}
          </button>
        ))}
      </div>
      {aviso && <Aviso tom={aviso.tom}>{aviso.texto}</Aviso>}
      <div className="area-lista">
      <EstadoLista req={lista} vazio={<Vazio titulo="Nenhum cadastro neste filtro" />}>
        {(itens) => (
          <ul className="itens">
            {itens.map((c) => (
              <ItemLista key={c.comprovanteId} nome={`cad-${c.comprovanteId}`} className="cartao item-gestao">
                <h2>{c.usuario.nome}</h2>
                <p><Selo valor={c.status} rotulos={STATUS_VERIFICACAO} /></p>
                <p>{c.usuario.email}</p>
                <p className="texto-suave">
                  Papel solicitado: {PAPEL_USUARIO[c.usuario.papelSolicitado] ?? c.usuario.papelSolicitado}. Comprovante:{' '}
                  {TIPO_COMPROVANTE[c.tipo] ?? c.tipo}, enviado em <time className="numeros">{formatarData(c.dataEnvio)}</time>.
                </p>
                <p>
                  <a href={c.url} target="_blank" rel="noopener">Abrir comprovante (abre em nova aba)</a>
                </p>
                {/\.(png|jpe?g)$/i.test(c.url) && (
                  <img className="previa" src={c.url} alt={`Prévia do comprovante de ${c.usuario.nome}`} loading="lazy" />
                )}
                {c.status === 'PENDENTE' && (
                  <div className="acoes">
                    <button type="button" className="btn btn-primario btn-pequeno" onClick={() => setAlvo({ cadastro: c, aprovado: true })}>
                      Aprovar cadastro<span className="visualmente-oculto"> de {c.usuario.nome}</span>
                    </button>
                    <button type="button" className="btn btn-secundario btn-pequeno" onClick={() => setAlvo({ cadastro: c, aprovado: false })}>
                      Rejeitar cadastro<span className="visualmente-oculto"> de {c.usuario.nome}</span>
                    </button>
                  </div>
                )}
              </ItemLista>
            ))}
          </ul>
        )}
      </EstadoLista>
      </div>
      <ConfirmarDialogo
        aberto={Boolean(alvo)}
        titulo={alvo?.aprovado ? 'Aprovar cadastro?' : 'Rejeitar cadastro?'}
        confirmarTexto={alvo?.aprovado ? 'Aprovar cadastro' : 'Rejeitar cadastro'}
        perigo={alvo && !alvo.aprovado}
        ocupado={ocupado}
        onConfirmar={decidir}
        onCancelar={() => setAlvo(null)}
      >
        {alvo?.aprovado ? (
          <p>A conta de {alvo.cadastro.usuario.nome} passa a ser {papel}. O usuário será notificado.</p>
        ) : (
          <p>{alvo?.cadastro.usuario.nome} continua como Aluno Ouvinte e pode reenviar o comprovante. O usuário será notificado.</p>
        )}
      </ConfirmarDialogo>
    </>
  )
}
