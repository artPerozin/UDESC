import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth.jsx'
import { Aviso, Campo, useTitulo } from '../components/ui.jsx'
import './conta.css'

export default function Login() {
  useTitulo('Entrar')
  const { entrar } = useAuth()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erros, setErros] = useState({})
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    const novos = {}
    if (!email.trim()) novos.email = 'Informe o e-mail.'
    if (!senha) novos.senha = 'Informe a senha.'
    setErros(novos)
    setErro('')
    if (Object.keys(novos).length) return
    setEnviando(true)
    try {
      await entrar(email.trim(), senha) // a guarda SoVisitante redireciona
    } catch (e2) {
      setErro(e2.message)
      setEnviando(false)
    }
  }

  return (
    <div className="pagina-conta pilha">
      <header className="cabecalho-pagina">
        <h1>Entrar</h1>
        <p className="intro">Consulte sinais e peça os que ainda não existem.</p>
      </header>
      <form className="formulario" onSubmit={enviar} noValidate>
        <p className="nota-obrigatorios">Todos os campos são obrigatórios.</p>
        <Aviso tom="erro">{erro}</Aviso>
        <Campo label="E-mail" type="email" autoComplete="email" value={email} erro={erros.email}
          onChange={(e) => setEmail(e.target.value)} required />
        <Campo label="Senha" type="password" autoComplete="current-password" value={senha} erro={erros.senha}
          onChange={(e) => setSenha(e.target.value)} required />
        <div className="acoes">
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </div>
      </form>
      <p>Ainda não tem conta? <Link to="/cadastro">Criar uma conta</Link></p>
    </div>
  )
}
