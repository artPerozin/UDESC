import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth.jsx'
import { LIMITES, validarArquivo } from '../api.js'
import { formatarTamanho } from '../rotulos.js'
import { Arquivo, Aviso, Campo, useTitulo } from '../components/ui.jsx'
import './conta.css'

const PAPEIS = [
  ['AO', 'Aluno Ouvinte', 'Quer aprender e consultar sinais.'],
  ['PS', 'Pessoa Surda', 'Precisa enviar um laudo médico como comprovante.'],
  ['PROF', 'Professor', 'Precisa enviar diploma ou certificado de Libras.'],
]
const COMPROVANTE = {
  PS: ['Laudo médico', 'Laudo médico que comprove a perda auditiva.'],
  PROF: ['Diploma ou certificado', 'Diploma de curso superior ou certificado de proficiência em Libras.'],
}

export default function Cadastro() {
  useTitulo('Criar conta')
  const { cadastrar } = useAuth()
  const [v, setV] = useState({ nome: '', email: '', senha: '', dataNascimento: '', papel: 'AO' })
  const [arquivo, setArquivo] = useState(null)
  const [erros, setErros] = useState({})
  const [erro, setErro] = useState('')
  const [conflito, setConflito] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const muda = (campo) => (e) => setV({ ...v, [campo]: e.target.value })
  const precisa = v.papel !== 'AO'

  async function enviar(e) {
    e.preventDefault()
    const n = {}
    if (!v.nome.trim()) n.nome = 'Informe seu nome.'
    if (!v.email.trim()) n.email = 'Informe o e-mail.'
    if (v.senha.length < 6) n.senha = 'A senha precisa ter pelo menos 6 caracteres.'
    if (!v.dataNascimento) n.dataNascimento = 'Informe a data de nascimento.'
    if (precisa) {
      const m = validarArquivo(arquivo, 'COMPROVANTE')
      if (m) n.comprovante = m
    }
    setErros(n)
    setErro('')
    setConflito(false)
    if (Object.keys(n).length) return
    const form = new FormData()
    form.append('nome', v.nome.trim())
    form.append('email', v.email.trim())
    form.append('senha', v.senha)
    form.append('dataNascimento', v.dataNascimento)
    form.append('papel', v.papel)
    if (precisa) form.append('comprovante', arquivo)
    setEnviando(true)
    try {
      await cadastrar(form) // a guarda SoVisitante redireciona
    } catch (e2) {
      setErro(e2.message)
      setConflito(e2.status === 409)
      setEnviando(false)
    }
  }

  return (
    <div className="pagina-conta pilha">
      <header className="cabecalho-pagina">
        <h1>Criar conta</h1>
        <p className="intro">Peça sinais novos e acompanhe suas requisições.</p>
      </header>
      <form className="formulario" onSubmit={enviar} noValidate>
        <p className="nota-obrigatorios">Todos os campos são obrigatórios.</p>
<Aviso tom="erro">
          {erro}
          {conflito && <> Se essa conta é sua, <Link to="/login">entre com seu e-mail e senha</Link>.</>}
        </Aviso>
        <Campo label="Nome" autoComplete="name" value={v.nome} erro={erros.nome} onChange={muda('nome')} required />
        <Campo label="E-mail" type="email" autoComplete="email" value={v.email} erro={erros.email} onChange={muda('email')} required />
        <Campo label="Senha" type="password" autoComplete="new-password" dica="Mínimo de 6 caracteres"
          value={v.senha} erro={erros.senha} onChange={muda('senha')} required />
        <Campo label="Data de nascimento" type="date" autoComplete="bday" value={v.dataNascimento}
          erro={erros.dataNascimento} onChange={muda('dataNascimento')} required />
        <fieldset className="grupo">
          <legend>Tipo de usuário</legend>
          <div className="escolhas">
            {PAPEIS.map(([cod, nome, linha]) => (
              <label className="escolha" key={cod}>
                <input type="radio" name="papel" value={cod} checked={v.papel === cod} onChange={muda('papel')} />
                <span><strong>{nome}</strong><small>{linha}</small></span>
              </label>
            ))}
          </div>
        </fieldset>
        {precisa && (
          <>
            <Aviso tom="info" titulo="Sua conta começa como Aluno Ouvinte">
              Ela só passa a {v.papel === 'PS' ? 'Pessoa Surda' : 'Professor'} depois que um administrador aprovar o
              comprovante. Você receberá uma notificação com a decisão.
            </Aviso>
            <Arquivo label={`Comprovante: ${COMPROVANTE[v.papel][0]}`}
              dica={`${COMPROVANTE[v.papel][1]} ${LIMITES.COMPROVANTE.texto}.`}
              aceita={LIMITES.COMPROVANTE.aceita} erro={erros.comprovante} required
              nome={arquivo ? `${arquivo.name} · ${formatarTamanho(arquivo.size)}` : null}
              onEscolher={setArquivo} onRemover={() => setArquivo(null)} />
          </>
        )}
        <div className="acoes">
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? 'Criando conta…' : 'Criar conta'}
          </button>
        </div>
      </form>
      <p>Já tem conta? <Link to="/login">Entrar</Link></p>
    </div>
  )
}
