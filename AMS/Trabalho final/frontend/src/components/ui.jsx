import { ViewTransition, startTransition, useCallback, useEffect, useId, useRef, useState } from 'react'
import { api, cacheGet } from '../api.js'
import { TOM_STATUS } from '../rotulos.js'

/** Define o título da aba: "Busca · Dicionário de Libras". */
export function useTitulo(titulo) {
  useEffect(() => {
    document.title = titulo ? `${titulo} · Dicionário de Libras` : 'Dicionário de Libras'
  }, [titulo])
}

/**
 * Carrega um GET da API. Passe null para não carregar ainda.
 * const { dados, erro, carregando, recarregar } = useApi('/notificacoes')
 */
export function useApi(caminho) {
  // A última resposta de cada GET aparece na hora ao voltar a uma página (e permite a
  // transição de volta da miniatura); a busca nova chega logo depois.
  const [estado, setEstado] = useState(() => ({
    dados: cacheGet.get(caminho) ?? null,
    erro: null,
    carregando: Boolean(caminho),
  }))
  const [versao, setVersao] = useState(0)
  const animar = useRef(false)

  useEffect(() => {
    if (!caminho) return
    let ativo = true
    setEstado((e) => ({ dados: cacheGet.get(caminho) ?? e.dados, erro: null, carregando: true }))
    api(caminho)
      .then((dados) => {
        cacheGet.set(caminho, dados)
        if (!ativo) return
        const aplicar = () => setEstado({ dados, erro: null, carregando: false })
        // Só a recarga pedida com animar=true roda em transição (itens saem/mudam de lugar
        // animados). Nunca enquanto alguém digita: o React restauraria o campo ao valor antigo.
        if (animar.current) startTransition(aplicar)
        else aplicar()
        animar.current = false
      })
      .catch((erro) => ativo && setEstado({ dados: null, erro, carregando: false }))
    return () => {
      ativo = false
    }
  }, [caminho, versao])

  /** recarregar(true) depois de uma ação de clique anima a saída dos itens (ItemLista). */
  const recarregar = useCallback((comAnimacao = false) => {
    animar.current = comAnimacao === true
    setVersao((v) => v + 1)
  }, [])
  return { ...estado, recarregar }
}

/**
 * Item de lista que entra e sai com animação (some de forma que se veja o que mudou).
 * nome: identificador CSS único na página, ex.: `req-${r.id}`.
 * <ItemLista nome={`req-${r.id}`} className="...">…</ItemLista>
 */
export function ItemLista({ nome, as: Tag = 'li', children, ...props }) {
  return (
    <ViewTransition name={nome} exit="sair-item" enter="entrar-item">
      <Tag {...props}>{children}</Tag>
    </ViewTransition>
  )
}

/**
 * Seletor de arquivo em português. O input real fica por baixo (teclado e leitor de tela).
 * nome: texto do arquivo atual (ou null); onEscolher(File); onRemover() opcional.
 * <Arquivo label="Comprovante" aceita="application/pdf" nome={arquivo && `${arquivo.name} · 1 MB`}
 *   onEscolher={setArquivo} onRemover={() => setArquivo(null)} erro={...} dica="..." />
 */
export function Arquivo({ label, dica, erro, aceita, nome, onEscolher, onRemover, opcional, required, desabilitado, id, children }) {
  const autoId = useId()
  const campoId = id || autoId
  const rotuloId = `${campoId}-rotulo`
  const dicaId = dica ? `${campoId}-dica` : undefined
  const erroId = erro ? `${campoId}-erro` : undefined
  return (
    <div className="campo">
      <span className="campo-rotulo" id={rotuloId}>
        {label}
        {opcional && <span className="campo-opcional"> (opcional)</span>}
      </span>
      {dica && <p id={dicaId} className="campo-dica">{dica}</p>}
      <div className="arquivo">
        <input
          id={campoId}
          type="file"
          className="arquivo-input"
          accept={aceita}
          required={required}
          disabled={desabilitado}
          aria-labelledby={rotuloId}
          aria-describedby={[dicaId, erroId, `${campoId}-nome`].filter(Boolean).join(' ')}
          aria-invalid={erro ? true : undefined}
          onChange={(e) => {
            const f = e.target.files[0]
            e.target.value = '' // permite escolher o mesmo arquivo de novo
            if (f) onEscolher(f)
          }}
        />
        <label htmlFor={campoId} className="btn btn-secundario btn-pequeno arquivo-botao" aria-hidden="true">
          {nome ? 'Trocar arquivo' : 'Escolher arquivo'}
        </label>
        <span id={`${campoId}-nome`} className={`arquivo-nome ${nome ? 'escolhido' : ''}`}>
          {nome || 'Nenhum arquivo escolhido'}
        </span>
        {nome && onRemover && (
          <button type="button" className="btn btn-link" onClick={onRemover} disabled={desabilitado}>
            Remover<span className="visualmente-oculto"> {label}</span>
          </button>
        )}
      </div>
      {erro && <p id={erroId} className="campo-erro" role="alert">{erro}</p>}
      {children}
    </div>
  )
}

/**
 * Campo de formulário com rótulo visível, dica, erro e contador opcional.
 * Obrigatoriedade: diga uma vez no topo do formulário (<p className="nota-obrigatorios">)
 * e marque só os opcionais com `opcional`. Continue pondo `required` nos obrigatórios.
 * <Campo label="E-mail" type="email" value={v} onChange={...} required />
 * <Campo label="Nova senha" opcional ... />
 * <Campo as="select" label="Tipo" ...><option>...</option></Campo>
 * <Campo as="textarea" label="Descrição" maxLength={256} contador ... />
 * <Campo type="checkbox" label="Possui movimentação" checked={...} onChange={...} />
 */
export function Campo({ as: Tag = 'input', label, dica, erro, contador, opcional, id, className = '', children, ...props }) {
  const autoId = useId()
  const campoId = id || autoId
  const dicaId = dica ? `${campoId}-dica` : undefined
  const erroId = erro ? `${campoId}-erro` : undefined
  const contadorId = contador ? `${campoId}-contador` : undefined
  const descritoPor = [dicaId, erroId, contadorId].filter(Boolean).join(' ') || undefined
  const controle = (
    <Tag
      id={campoId}
      aria-describedby={descritoPor}
      aria-invalid={erro ? true : undefined}
      {...props}
    >
      {children}
    </Tag>
  )

  if (props.type === 'checkbox' || props.type === 'radio') {
    return (
      <div className={`campo campo-check ${className}`}>
        {controle}
        <label htmlFor={campoId}>{label}</label>
        {dica && <p id={dicaId} className="campo-dica">{dica}</p>}
        {erro && <p id={erroId} className="campo-erro">{erro}</p>}
      </div>
    )
  }

  const tamanho = String(props.value ?? '').length
  return (
    <div className={`campo ${className}`}>
      <label htmlFor={campoId}>
        {label}
        {opcional && <span className="campo-opcional"> (opcional)</span>}
      </label>
      {dica && <p id={dicaId} className="campo-dica">{dica}</p>}
      {controle}
      {contador && props.maxLength && (
        <p
          id={contadorId}
          className={`campo-contador ${tamanho > props.maxLength ? 'excedido' : ''}`}
          aria-live={tamanho >= props.maxLength - 10 ? 'polite' : 'off'}
        >
          {tamanho} de {props.maxLength} caracteres
        </p>
      )}
      {erro && <p id={erroId} className="campo-erro">{erro}</p>}
    </div>
  )
}

/** Mensagem de retorno. tom: erro | ok | aviso | info. Erro é anunciado na hora. */
export function Aviso({ tom = 'info', titulo, children }) {
  // children pode vir como ['', false] quando a página passa só condicionais
  if (!titulo && [children].flat().every((c) => !c)) return null
  return (
    <div className={`aviso aviso-${tom}`} role={tom === 'erro' ? 'alert' : 'status'}>
      {titulo && <p className="aviso-titulo">{titulo}</p>}
      {children && <div>{children}</div>}
    </div>
  )
}

export function Carregando({ texto = 'Carregando…' }) {
  return (
    <p className="estado estado-carregando" role="status">
      <span className="spinner" aria-hidden="true" />
      {texto}
    </p>
  )
}

/** Lista vazia: diga o que não há e, se fizer sentido, o que fazer (children). */
export function Vazio({ titulo, children }) {
  return (
    <div className="estado estado-vazio">
      <p className="estado-titulo">{titulo}</p>
      {children}
    </div>
  )
}

/** Falha ao carregar, com botão para tentar de novo. */
export function ErroCarga({ erro, onTentar }) {
  return (
    <div className="estado estado-erro" role="alert">
      <p className="estado-titulo">Não foi possível carregar.</p>
      <p>{erro?.message || String(erro)}</p>
      {onTentar && (
        <button type="button" className="btn btn-secundario" onClick={onTentar}>
          Tentar de novo
        </button>
      )}
    </div>
  )
}

/** Atalho para os três estados de uma lista carregada com useApi. */
export function EstadoLista({ req, vazio, children }) {
  if (req.carregando && !req.dados) return <Carregando />
  if (req.erro) return <ErroCarga erro={req.erro} onTentar={req.recarregar} />
  if (Array.isArray(req.dados) && req.dados.length === 0) return vazio
  return req.dados ? children(req.dados) : null
}

/** Selo de status com texto (a cor só reforça). rotulos: mapa de enum -> texto. */
export function Selo({ valor, rotulos, tom }) {
  return <span className={`selo selo-${tom || TOM_STATUS[valor] || 'neutro'}`}>{rotulos?.[valor] ?? valor}</span>
}

/**
 * Confirmação com <dialog> nativo (foco preso, Esc fecha).
 * <ConfirmarDialogo aberto={a} titulo="Excluir sinal?" confirmarTexto="Excluir sinal"
 *   perigo onConfirmar={...} onCancelar={...}>Texto explicando a consequência.</ConfirmarDialogo>
 */
export function ConfirmarDialogo({ aberto, titulo, children, confirmarTexto, perigo, ocupado, onConfirmar, onCancelar }) {
  const ref = useRef(null)
  const tituloId = useId()
  useEffect(() => {
    const d = ref.current
    if (aberto && !d.open) d.showModal()
    if (!aberto && d.open) d.close()
  }, [aberto])

  return (
    <dialog
      ref={ref}
      className="dialogo"
      aria-labelledby={tituloId}
      onCancel={(e) => {
        e.preventDefault()
        onCancelar()
      }}
    >
      <h2 id={tituloId}>{titulo}</h2>
      <div className="dialogo-corpo">{children}</div>
      <div className="acoes">
        <button type="button" className="btn btn-secundario" onClick={onCancelar} autoFocus>
          Cancelar
        </button>
        <button
          type="button"
          className={`btn ${perigo ? 'btn-perigo' : 'btn-primario'}`}
          onClick={onConfirmar}
          disabled={ocupado}
        >
          {ocupado ? 'Aguarde…' : confirmarTexto}
        </button>
      </div>
    </dialog>
  )
}
