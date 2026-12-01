import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, definirAoExpirar, token } from './api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [carregando, setCarregando] = useState(() => Boolean(token.ler()))
  const [naoLidas, setNaoLidas] = useState(0)

  const sair = useCallback(() => {
    token.apagar()
    setUsuario(null)
    setNaoLidas(0)
  }, [])

  useEffect(() => {
    definirAoExpirar(sair)
    if (!token.ler()) return
    api('/auth/eu')
      .then(setUsuario)
      .catch(sair)
      .finally(() => setCarregando(false))
  }, [sair])

  const recarregarNaoLidas = useCallback(() => {
    if (!token.ler()) return
    api('/notificacoes')
      .then((lista) => setNaoLidas(lista.filter((n) => !n.lida).length))
      .catch(() => {}) // o contador é secundário; a tela de notificações mostra o erro
  }, [])

  // Atualiza papel/status (ex.: cadastro aprovado pelo ADMIN) e o contador de não lidas.
  const sincronizar = useCallback(() => {
    if (!token.ler()) return
    api('/auth/eu').then(setUsuario).catch(() => {})
    recarregarNaoLidas()
  }, [recarregarNaoLidas])

  async function entrar(email, senha) {
    const r = await api('/auth/login', { method: 'POST', body: { email, senha } })
    token.salvar(r.token)
    setUsuario(r.usuario)
    return r.usuario
  }

  /** form: FormData com nome, email, senha, dataNascimento, papel e comprovante. */
  async function cadastrar(form) {
    const r = await api('/auth/cadastro', { method: 'POST', form })
    token.salvar(r.token)
    setUsuario(r.usuario)
    return r.usuario
  }

  const valor = {
    usuario,
    carregando,
    entrar,
    cadastrar,
    sair,
    atualizarUsuario: setUsuario, // use com o Usuario devolvido pela API
    naoLidas,
    recarregarNaoLidas,
    sincronizar,
  }
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

/** true se o usuário logado tem um dos papéis. */
export function temPapel(usuario, ...papeis) {
  return Boolean(usuario && papeis.includes(usuario.papel))
}
