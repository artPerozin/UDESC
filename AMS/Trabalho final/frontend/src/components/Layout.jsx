import { ViewTransition, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { temPapel, useAuth } from '../auth.jsx'
import { PAPEL_USUARIO } from '../rotulos.js'

// Menu por papel (tabela de permissões, seção 5 do contrato).
function itensMenu(usuario) {
  const itens = [{ para: '/', texto: 'Dicionário' }]
  if (temPapel(usuario, 'AO', 'PS', 'PROF')) itens.push({ para: '/requisicoes', texto: 'Requisições' })
  if (temPapel(usuario, 'ADMIN', 'PS', 'PROF')) itens.push({ para: '/validacao', texto: 'Validação' })
  if (temPapel(usuario, 'ADMIN')) {
    itens.push(
      { para: '/admin/sinais', texto: 'Sinais' },
      { para: '/admin/requisicoes', texto: 'Requisições' },
      { para: '/admin/cadastros', texto: 'Cadastros' },
    )
  }
  itens.push({ para: '/perfil', texto: 'Perfil' })
  return itens
}

function BotaoContraste() {
  const [alto, setAlto] = useState(() => document.documentElement.dataset.contraste === 'alto')
  useEffect(() => {
    document.documentElement.dataset.contraste = alto ? 'alto' : 'normal'
    try {
      localStorage.setItem('libras.contraste', alto ? 'alto' : 'normal')
    } catch {
      // sem armazenamento: a preferência vale só nesta visita
    }
  }, [alto])
  return (
    <button type="button" className="btn-cabecalho" aria-pressed={alto} title="Alto contraste" onClick={() => setAlto(!alto)}>
      <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20">
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M10 2a8 8 0 0 1 0 16z" fill="currentColor" />
      </svg>
      <span className="rotulo-largo">Alto contraste</span>
    </button>
  )
}

function LinkNotificacoes({ naoLidas }) {
  return (
    <Link to="/notificacoes" className="btn-cabecalho" title="Notificações">
      <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M5 8a5 5 0 0 1 10 0v3.5l1.5 2.5h-13L5 11.5z" />
        <path d="M8 16.5a2 2 0 0 0 4 0" />
      </svg>
      <span className="rotulo-largo">Notificações</span>
      {naoLidas > 0 ? (
        // key: o contador reage (pulso) quando o número muda
        <span key={naoLidas} className="contador">
          {naoLidas}
          <span className="visualmente-oculto"> não lidas</span>
        </span>
      ) : (
        <span className="visualmente-oculto">, nenhuma não lida</span>
      )}
    </Link>
  )
}

function AvisoVerificacao({ usuario }) {
  const pedido = PAPEL_USUARIO[usuario.papelSolicitado]
  if (usuario.statusVerificacao === 'PENDENTE') {
    return (
      <div className="faixa" role="status">
        <p>
          <span>
            Seu pedido de cadastro como <strong>{pedido}</strong> está em análise. Até um administrador
            aprovar o comprovante, sua conta funciona como <strong>Aluno Ouvinte</strong>.{' '}
            <Link to="/perfil">Ver situação</Link>
          </span>
        </p>
      </div>
    )
  }
  if (usuario.statusVerificacao === 'REJEITADO' && usuario.papel === 'AO') {
    return (
      <div className="faixa faixa-erro" role="status">
        <p>
          <span>
            O comprovante enviado para o perfil <strong>{pedido}</strong> foi rejeitado. Você pode enviar
            outro no seu perfil. <Link to="/perfil#comprovante">Reenviar comprovante</Link>
          </span>
        </p>
      </div>
    )
  }
  return null
}

export default function Layout() {
  const { usuario, sair, naoLidas, sincronizar } = useAuth()
  const { pathname } = useLocation()
  const [menuAberto, setMenuAberto] = useState(false)
  const primeiraVez = useRef(true)
  const menuRef = useRef(null)
  const botaoMenuRef = useRef(null)
  const logado = Boolean(usuario)

  // A cada troca de página: fecha o menu, sincroniza usuário/contador e leva o foco ao título.
  useEffect(() => {
    setMenuAberto(false)
    if (logado) sincronizar()
    if (primeiraVez.current) {
      primeiraVez.current = false
      return
    }
    const h1 = document.querySelector('main h1')
    if (h1) {
      h1.setAttribute('tabindex', '-1')
      h1.focus({ preventScroll: true })
    }
  }, [pathname, logado, sincronizar])

  // Menu do celular: o foco entra no primeiro link ao abrir; Esc fecha e devolve o foco.
  useEffect(() => {
    if (menuAberto) menuRef.current?.querySelector('a')?.focus()
  }, [menuAberto])

  return (
    <>
      <a href="#conteudo" className="pular">
        Pular para o conteúdo
      </a>
      <header className="cabecalho">
        <div className="container cabecalho-faixa">
          <Link to="/" className="marca">
            Dicionário de Libras
          </Link>
          {usuario && (
            <nav
              id="menu-principal"
              ref={menuRef}
              aria-label="Principal"
              className={`menu ${menuAberto ? 'aberto' : ''}`}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && menuAberto) {
                  setMenuAberto(false)
                  botaoMenuRef.current?.focus()
                }
              }}
            >
              <ul>
                {itensMenu(usuario).map((i) => (
                  <li key={i.para}>
                    <NavLink to={i.para} end={i.para === '/'}>
                      {i.texto}
                    </NavLink>
                  </li>
                ))}
              </ul>
              <div className="menu-sair">
                <button type="button" className="btn-cabecalho" onClick={sair}>
                  Sair<span className="visualmente-oculto"> ({usuario.nome}, {PAPEL_USUARIO[usuario.papel]})</span>
                </button>
              </div>
            </nav>
          )}
          <div className="cabecalho-acoes">
            <BotaoContraste />
            {usuario && (
              <>
                <LinkNotificacoes naoLidas={naoLidas} />
                <button
                  ref={botaoMenuRef}
                  type="button"
                  className="btn-cabecalho so-celular"
                  aria-expanded={menuAberto}
                  aria-controls="menu-principal"
                  onClick={() => setMenuAberto(!menuAberto)}
                >
                  Menu
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      {usuario && <AvisoVerificacao usuario={usuario} />}
      <main id="conteudo" className="container conteudo" tabIndex={-1}>
        {/* Cross-fade entre rotas (React ViewTransition; sem suporte, navega sem animar) */}
        <ViewTransition>
          <div>
            <Outlet />
          </div>
        </ViewTransition>
      </main>
      <footer className="rodape">
        <div className="container">
          <p>Protótipo acadêmico — Análise e Modelagem de Sistemas, UDESC.</p>
          <p>
            Vídeos: MINDS-Libras (UFMG),{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/deed.pt_BR">CC BY 4.0</a> —{' '}
            <a href="https://doi.org/10.5281/zenodo.2667329">doi.org/10.5281/zenodo.2667329</a>
          </p>
        </div>
      </footer>
    </>
  )
}
