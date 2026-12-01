import { Link, Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth.jsx'
import { Carregando, useTitulo } from './ui.jsx'

/** Só para logados; com papeis, só para esses papéis. O servidor é quem garante a segurança. */
export function Protegida({ papeis, children }) {
  const { usuario, carregando } = useAuth()
  const location = useLocation()
  if (carregando) return <Carregando texto="Verificando sua sessão…" />
  if (!usuario) return <Navigate to="/login" replace state={{ de: location }} />
  if (papeis && !papeis.includes(usuario.papel)) return <SemAcesso />
  return children
}

/** Login e cadastro: quem já entrou vai para onde queria ir (ou para a busca). */
export function SoVisitante({ children }) {
  const { usuario, carregando } = useAuth()
  const location = useLocation()
  if (carregando) return <Carregando texto="Verificando sua sessão…" />
  if (usuario) return <Navigate to={location.state?.de?.pathname || '/'} replace />
  return children
}

function SemAcesso() {
  useTitulo('Sem acesso')
  return (
    <section className="pagina-estreita">
      <h1>Esta página não está disponível para o seu perfil</h1>
      <p>Seu tipo de conta não dá acesso a esta área.</p>
      <p>
        <Link to="/">Voltar ao dicionário</Link>
      </p>
    </section>
  )
}

export function NaoEncontrada() {
  useTitulo('Página não encontrada')
  return (
    <section className="pagina-estreita">
      <h1>Página não encontrada</h1>
      <p>O endereço pode estar errado ou a página foi removida.</p>
      <p>
        <Link to="/">Ir para o dicionário</Link>
      </p>
    </section>
  )
}
