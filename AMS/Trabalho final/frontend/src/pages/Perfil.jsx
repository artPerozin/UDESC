import { useState } from 'react'
import { api, LIMITES, validarArquivo } from '../api.js'
import { useAuth } from '../auth.jsx'
import { Arquivo, Aviso, Campo, ConfirmarDialogo, Selo, useTitulo } from '../components/ui.jsx'
import { PAPEL_USUARIO, STATUS_VERIFICACAO, formatarData, formatarTamanho } from '../rotulos.js'
import './conta.css'

const DICA = {
  PS: 'Laudo médico que comprove a perda auditiva.',
  PROF: 'Diploma de curso superior ou certificado de proficiência em Libras.',
}

function Dados({ u }) {
  return (
    <section className="cartao">
      <h2>Seus dados</h2>
      <dl className="dados">
        <div><dt>Nome</dt><dd>{u.nome}</dd></div>
        <div><dt>E-mail</dt><dd>{u.email}</dd></div>
        <div><dt>Data de nascimento</dt><dd>{formatarData(u.dataNascimento)}</dd></div>
        <div><dt>Tipo de conta</dt><dd>{PAPEL_USUARIO[u.papel]}</dd></div>
      </dl>
    </section>
  )
}

function Atualizar({ u }) {
  const { atualizarUsuario } = useAuth()
  const [f, setF] = useState({ nome: u.nome, email: u.email, senha: '' })
  const [erros, setErros] = useState({})
  const [codigoDemo, setCodigoDemo] = useState(null)
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const muda = (c) => (e) => setF({ ...f, [c]: e.target.value })

  // só os campos que mudaram
  function alterados() {
    const d = {}
    if (f.nome.trim() !== u.nome) d.nome = f.nome.trim()
    if (f.email.trim() !== u.email) d.email = f.email.trim()
    if (f.senha) d.senha = f.senha
    return d
  }

  function validar() {
    const n = {}
    if (!f.nome.trim()) n.nome = 'Informe seu nome.'
    if (!f.email.trim()) n.email = 'Informe o e-mail.'
    if (f.senha && f.senha.length < 6) n.senha = 'A nova senha precisa ter pelo menos 6 caracteres.'
    setErros(n)
    setErro('')
    setOk('')
    if (Object.keys(n).length) return false
    if (!Object.keys(alterados()).length) {
      setErro('Altere pelo menos um campo.')
      return false
    }
    return true
  }

  async function pedirCodigo() {
    if (!validar()) return
    setOcupado(true)
    try {
      const r = await api('/usuarios/eu/2fa', { method: 'POST' })
      setCodigoDemo(r.codigoDemo)
      setCodigo('')
    } catch (e) {
      setErro(e.message)
    }
    setOcupado(false)
  }

  async function salvar(e) {
    e.preventDefault()
    if (!validar()) return
    if (!/^\d{6}$/.test(codigo)) {
      setErros({ codigo: 'O código tem 6 dígitos.' })
      return
    }
    setOcupado(true)
    try {
      const r = await api('/usuarios/eu', { method: 'PUT', body: { ...alterados(), codigo2fa: codigo } })
      atualizarUsuario(r)
      setF({ nome: r.nome, email: r.email, senha: '' })
      setCodigoDemo(null)
      setCodigo('')
      setOk('Dados atualizados.')
    } catch (e2) {
      setErro(`${e2.message} Peça um novo código e tente de novo.`)
    }
    setOcupado(false)
  }

  return (
    <section className="cartao">
      <h2>Atualizar dados</h2>
      <form className="formulario" onSubmit={salvar} noValidate>
        <Aviso tom="ok">{ok}</Aviso>
        <p className="nota-obrigatorios">Campos obrigatórios, exceto os marcados como opcionais.</p>
        <Aviso tom="erro">{erro}</Aviso>
        <Campo label="Nome" value={f.nome} erro={erros.nome} onChange={muda('nome')} autoComplete="name" disabled={!!codigoDemo} />
        <Campo label="E-mail" type="email" value={f.email} erro={erros.email} onChange={muda('email')} autoComplete="email" disabled={!!codigoDemo} />
        <Campo label="Nova senha" opcional type="password" value={f.senha} erro={erros.senha} onChange={muda('senha')}
          dica="Deixe em branco para manter a atual" autoComplete="new-password" disabled={!!codigoDemo} />
        {!codigoDemo ? (
          <div className="acoes">
            <button type="button" className="btn btn-secundario" onClick={pedirCodigo} disabled={ocupado}>
              {ocupado ? 'Pedindo…' : 'Pedir código de confirmação'}
            </button>
          </div>
        ) : (
          <>
            <Aviso tom="aviso" titulo={`Código de confirmação: ${codigoDemo}`}>
              Isto é uma simulação de protótipo. Num sistema real o código chegaria por e-mail ou SMS. Ele vale 5 minutos.
            </Aviso>
            <Campo label="Código de confirmação" value={codigo} erro={erros.codigo} inputMode="numeric"
              autoComplete="one-time-code" maxLength={6} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} required />
            <div className="acoes">
              <button type="submit" className="btn btn-primario" disabled={ocupado}>
                {ocupado ? 'Salvando…' : 'Salvar alterações'}
              </button>
              <button type="button" className="btn btn-secundario" onClick={pedirCodigo} disabled={ocupado}>
                Pedir outro código
              </button>
            </div>
          </>
        )}
      </form>
    </section>
  )
}

function Comprovante({ u }) {
  const { atualizarUsuario } = useAuth()
  const [papel, setPapel] = useState('PS')
  const [arquivo, setArquivo] = useState(null)
  const [chave, setChave] = useState(0)
  const [erroArq, setErroArq] = useState('')
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const reenvio = u.statusVerificacao === 'REJEITADO'

  async function enviar(e) {
    e.preventDefault()
    setErro('')
    setOk('')
    const m = validarArquivo(arquivo, 'COMPROVANTE')
    setErroArq(m || '')
    if (m) return
    const form = new FormData()
    form.append('papel', papel)
    form.append('comprovante', arquivo)
    setOcupado(true)
    try {
      atualizarUsuario(await api('/usuarios/eu/comprovante', { method: 'POST', form }))
      setOk('Comprovante enviado. Um administrador vai analisar e você receberá uma notificação.')
      setArquivo(null)
      setChave(chave + 1)
    } catch (e2) {
      setErro(e2.message)
    }
    setOcupado(false)
  }

  let corpo
  if (u.papel === 'ADMIN') corpo = <p>Administradores não precisam de comprovante.</p>
  else if (u.papel !== 'AO') corpo = <p>Seu perfil está verificado. Não é preciso enviar outro comprovante.</p>
  else if (u.statusVerificacao === 'PENDENTE')
    corpo = <p>Seu comprovante está em análise. Até a decisão, sua conta funciona como Aluno Ouvinte.</p>
  else
    corpo = (
      <form className="formulario" onSubmit={enviar} noValidate>
        <p className="nota-obrigatorios">Todos os campos são obrigatórios.</p>
        {reenvio && <Aviso tom="aviso">Seu último comprovante foi rejeitado. Envie outro para uma nova análise.</Aviso>}
        <fieldset className="grupo">
          <legend>Tipo de conta pretendido</legend>
          <div className="escolhas">
            {['PS', 'PROF'].map((cod) => (
              <label className="escolha" key={cod}>
                <input type="radio" name="papelPretendido" value={cod} checked={papel === cod} onChange={() => setPapel(cod)} />
                <span><strong>{PAPEL_USUARIO[cod]}</strong><small>{DICA[cod]}</small></span>
              </label>
            ))}
          </div>
        </fieldset>
        <Aviso tom="info">A conta continua como Aluno Ouvinte até um administrador aprovar o comprovante.</Aviso>
        <Arquivo key={chave} label="Comprovante" dica={`${DICA[papel]} ${LIMITES.COMPROVANTE.texto}.`}
          aceita={LIMITES.COMPROVANTE.aceita} erro={erroArq} required
          nome={arquivo ? `${arquivo.name} · ${formatarTamanho(arquivo.size)}` : null}
          onEscolher={setArquivo} onRemover={() => setArquivo(null)} />
        <div className="acoes">
          <button type="submit" className="btn btn-primario" disabled={ocupado}>
            {ocupado ? 'Enviando…' : reenvio ? 'Reenviar comprovante' : 'Pedir mudança para Pessoa Surda ou Professor'}
          </button>
        </div>
      </form>
    )

  return (
    <section className="cartao" id="comprovante">
      <h2>Comprovante</h2>
      <dl className="dados">
        <div><dt>Situação</dt><dd><Selo valor={u.statusVerificacao} rotulos={STATUS_VERIFICACAO} /></dd></div>
        {u.papelSolicitado && <div><dt>Tipo solicitado</dt><dd>{PAPEL_USUARIO[u.papelSolicitado]}</dd></div>}
      </dl>
      <Aviso tom="ok">{ok}</Aviso>
      <Aviso tom="erro">{erro}</Aviso>
      {corpo}
    </section>
  )
}

function Excluir() {
  const { sair } = useAuth()
  const [aberto, setAberto] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  async function excluir() {
    setOcupado(true)
    try {
      await api('/usuarios/eu', { method: 'DELETE' })
      sair()
    } catch (e) {
      setErro(e.message)
      setAberto(false)
      setOcupado(false)
    }
  }

  return (
    <section className="excluir-conta">
      <h2>Excluir conta</h2>
      <p>
        A conta será desativada e você não conseguirá mais entrar. Seus dados ficam guardados por rastreabilidade
        (exclusão lógica).
      </p>
      <Aviso tom="erro">{erro}</Aviso>
      <div className="acoes">
        <button type="button" className="btn btn-perigo" onClick={() => setAberto(true)}>Excluir minha conta</button>
      </div>
      <ConfirmarDialogo aberto={aberto} titulo="Excluir sua conta?" confirmarTexto="Excluir minha conta" perigo
        ocupado={ocupado} onConfirmar={excluir} onCancelar={() => setAberto(false)}>
        Você será desconectado e não poderá mais entrar com esta conta.
      </ConfirmarDialogo>
    </section>
  )
}

export default function Perfil() {
  useTitulo('Seu perfil')
  const { usuario } = useAuth()
  if (!usuario) return null
  return (
    <div className="pagina-perfil">
      <header className="cabecalho-pagina"><h1>Seu perfil</h1></header>
      <div className="grade-2">
        <div className="pilha">
          <Dados u={usuario} />
          <Comprovante u={usuario} />
        </div>
        <Atualizar u={usuario} />
      </div>
      <Excluir />
    </div>
  )
}
