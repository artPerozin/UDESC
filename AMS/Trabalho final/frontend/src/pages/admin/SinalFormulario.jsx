import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../../api.js'
import { Aviso, Campo, Carregando, ErroCarga, useApi } from '../../components/ui.jsx'
import { STATUS_SINAL, TIPO_SINAL } from '../../rotulos.js'
import SinalCampoMidia, { acharMidia, listarMidias } from './SinalCampoMidia.jsx'

// [tipo, papel, rótulo, obrigatório]
const D = [
  ['AUDIO', 'SINAL', 'Áudio de narração do vídeo'],
]
const GRUPOS_DESCRICAO = ['Descrição em mídia', [
  ['VIDEO', 'DESCRICAO', 'Descrição em vídeo'],
  ['AUDIO', 'DESCRICAO', 'Descrição em áudio'],
]]
const IMAGENS = [
  ['IMAGEM', 'CONFIGURACAO_MAO', 'Configuração de mão'],
  ['IMAGEM', 'LOCALIZACAO_CORPORAL', 'Localização corporal'],
  ['IMAGEM', 'ESCRITA_SINAIS', 'Escrita de sinais'],
]
const GRUPOS_SINAL = [
  ['Sinal', [['VIDEO', 'SINAL', 'Vídeo do sinal', true], ...D]],
  GRUPOS_DESCRICAO,
  ['Imagens', [['IMAGEM', 'OBJETO', 'Imagem do objeto'], ...IMAGENS], true],
]
const GRUPOS_VARIANTE = [
  ['Sinal', [['VIDEO', 'SINAL', 'Vídeo da variante', true], ...D]],
  GRUPOS_DESCRICAO,
  ['Imagens', IMAGENS, true],
]
const GRUPOS_EXEMPLO = [
  ['Mídias', [['VIDEO', 'EXEMPLO', 'Vídeo do exemplo'], ['AUDIO', 'EXEMPLO', 'Áudio de narração do exemplo']]],
]
const todas = (grupos) => grupos.flatMap(([, l]) => l)

const chave = (tipo, papel) => `${tipo}/${papel}`
const nomeSinal = (s) => (s.sentido ? `${s.palavra} (${s.sentido})` : s.palavra)

/** Voltar à lista + carrega o sinal quando há id. Estados de carregando/erro/404 ficam aqui. */
function Moldura({ titulo, id, children }) {
  const req = useApi(id ? `/sinais/${id}` : null)
  return (
    <>
      <div className="cabecalho-pagina">
        <h1>{titulo}</h1>
        <Link to="/admin/sinais" className="btn btn-secundario">Voltar à lista</Link>
      </div>
      <div className="pilha">
        {!id ? children(null) : req.carregando && !req.dados ? <Carregando /> : req.erro ? (
          req.erro.status === 404
            ? <Aviso tom="erro" titulo="Sinal não encontrado">Ele pode ter sido excluído. Volte à lista e escolha outro.</Aviso>
            : <ErroCarga erro={req.erro} onTentar={req.recarregar} />
        ) : req.dados ? children(req.dados) : null}
      </div>
    </>
  )
}

/** Estado e envio comuns: mídias por tipo/papel, upload em andamento, erros, foco no 1º inválido. */
function useFormulario(inicial, midiasInicial, aoSalvar) {
  const [v, setV] = useState(inicial)
  const [midias, setMidias] = useState(midiasInicial)
  const [ocupados, setOcupados] = useState(0)
  const [erros, setErros] = useState({})
  const [erroServidor, setErroServidor] = useState('')
  const [salvando, setSalvando] = useState(false)

  const campo = (nome) => ({
    id: `f-${nome}`,
    value: v[nome],
    erro: erros[nome],
    onChange: (e) => {
      setV({ ...v, [nome]: e.target.value })
      if (erros[nome]) setErros({ ...erros, [nome]: undefined })
    },
  })
  const movimentacao = (
    <fieldset className="grupo" aria-describedby={erros.possuiMovimentacao ? 'f-mov-erro' : undefined}>
      <legend>Possui movimentação das mãos</legend>
      {[['sim', 'Sim'], ['nao', 'Não']].map(([val, rot], i) => (
        <Campo
          key={val}
          type="radio"
          name="possuiMovimentacao"
          id={i === 0 ? 'f-possuiMovimentacao' : undefined}
          label={rot}
          value={val}
          checked={v.possuiMovimentacao === val}
          onChange={() => {
            setV({ ...v, possuiMovimentacao: val })
            setErros({ ...erros, possuiMovimentacao: undefined })
          }}
        />
      ))}
      {erros.possuiMovimentacao && <p id="f-mov-erro" className="campo-erro">{erros.possuiMovimentacao}</p>}
    </fieldset>
  )
  const camposMidia = (lista) =>
    lista.map(([tipo, papel, rotulo, obrigatorio]) => {
      const k = chave(tipo, papel)
      return (
        <SinalCampoMidia
          key={k}
          id={`f-midia-${k.replace('/', '-')}`}
          rotulo={rotulo}
          tipo={tipo}
          papel={papel}
          obrigatorio={obrigatorio}
          valor={midias[k]}
          erro={erros[k]}
          onOcupado={(on) => setOcupados((n) => n + (on ? 1 : -1))}
          onChange={(m) => {
            setMidias((atual) => ({ ...atual, [k]: m }))
            setErros((atual) => ({ ...atual, [k]: undefined }))
          }}
        />
      )
    })

  // grupos: [[legenda, lista de mídias, em grade?]]
  const gruposMidia = (grupos) =>
    grupos.map(([legenda, lista, grade]) => (
      <fieldset className="grupo" key={legenda}>
        <legend>{legenda}</legend>
        <div className={grade ? 'sinal-grade-imagens' : 'sinal-grupo-midias'}>{camposMidia(lista)}</div>
      </fieldset>
    ))

  async function enviar(e, obrigatorios) {
    e.preventDefault()
    // obrigatorios: [[nome do erro, falhou?, mensagem, id do campo]]
    const novos = {}
    const ordem = []
    for (const [nome, falhou, msg, id] of obrigatorios) {
      if (falhou) {
        novos[nome] = msg
        ordem.push(id)
      }
    }
    setErros(novos)
    if (ordem.length) {
      document.getElementById(ordem[0])?.focus()
      return
    }
    setErroServidor('')
    setSalvando(true)
    try {
      await aoSalvar({ ...v, midias: listarMidias(midias) })
    } catch (err) {
      setErroServidor(err.message)
      setSalvando(false)
    }
  }

  return { v, midias, campo, movimentacao, gruposMidia, erros, erroServidor, salvando, ocupados, enviar, bloqueado: salvando || ocupados > 0 }
}

function Rodape({ f, texto }) {
  return (
    <>
      {f.erroServidor && <Aviso tom="erro" titulo="Não foi possível salvar">{f.erroServidor}</Aviso>}
      <div className="acoes">
        <button type="submit" className="btn btn-primario" disabled={f.bloqueado}>
          {f.salvando ? 'Salvando…' : f.ocupados > 0 ? 'Aguarde o envio do arquivo…' : texto}
        </button>
      </div>
    </>
  )
}

function FormSinalCorpo({ sinal, aoSalvar }) {
  const ini = sinal
    ? {
        palavra: sinal.palavra, sentido: sinal.sentido || '', traducaoIngles: sinal.traducaoIngles,
        tipo: sinal.tipo, descricao: sinal.descricao, localizacaoCorporal: sinal.localizacaoCorporal || '',
        possuiMovimentacao: sinal.possuiMovimentacao ? 'sim' : 'nao',
      }
    : { palavra: '', sentido: '', traducaoIngles: '', tipo: '', descricao: '', localizacaoCorporal: '', possuiMovimentacao: '' }
  const midiasIni = preencherMidias(todas(GRUPOS_SINAL), sinal?.midias)
  const f = useFormulario(ini, midiasIni, ({ midias, ...v }) =>
    aoSalvar({
      palavra: v.palavra.trim(), sentido: v.sentido.trim(), traducaoIngles: v.traducaoIngles.trim(),
      tipo: v.tipo, descricao: v.descricao.trim(), localizacaoCorporal: v.localizacaoCorporal.trim(),
      possuiMovimentacao: v.possuiMovimentacao === 'sim', midias,
    }),
  )
  const { v } = f
  return (
    <form
      className="formulario"
      noValidate
      onSubmit={(e) =>
        f.enviar(e, [
          ['palavra', !v.palavra.trim(), 'Informe a palavra.', 'f-palavra'],
          ['traducaoIngles', !v.traducaoIngles.trim(), 'Informe a tradução em inglês.', 'f-traducaoIngles'],
          ['tipo', !v.tipo, 'Escolha o tipo do sinal.', 'f-tipo'],
          ['descricao', !v.descricao.trim(), 'Escreva a descrição em português.', 'f-descricao'],
          ['possuiMovimentacao', !v.possuiMovimentacao, 'Escolha Sim ou Não.', 'f-possuiMovimentacao'],
          ['VIDEO/SINAL', !f.midias['VIDEO/SINAL'], 'Envie o vídeo do sinal.', 'f-midia-VIDEO-SINAL'],
        ])
      }
    >
      <p className="nota-obrigatorios">Campos obrigatórios, exceto os marcados como opcionais.</p>
      <div className="grade-2">
      <div className="sinal-coluna">
      <Campo label="Palavra" required maxLength={128} {...f.campo('palavra')} />
      <Campo
        label="Sentido"
        opcional
        dica='Use quando a mesma palavra tem mais de um significado, por exemplo "moradia". Cada sentido é um sinal próprio.'
        {...f.campo('sentido')}
      />
      <Campo label="Tradução em inglês" required {...f.campo('traducaoIngles')} />
      <Campo as="select" label="Tipo" required {...f.campo('tipo')}>
        <option value="">Escolha o tipo</option>
        {Object.entries(TIPO_SINAL).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
      </Campo>
      <Campo as="textarea" rows={4} label="Descrição em português" required {...f.campo('descricao')} />
      <Campo label="Localização corporal" opcional dica="Onde o sinal é feito, por exemplo: em frente ao peito." {...f.campo('localizacaoCorporal')} />
      {f.movimentacao}
      </div>
      <div className="sinal-coluna">{f.gruposMidia(GRUPOS_SINAL)}</div>
      </div>
      <Rodape f={f} texto={sinal ? 'Salvar alterações' : 'Criar sinal'} />
    </form>
  )
}

function preencherMidias(defs, lista) {
  const m = {}
  for (const [tipo, papel] of defs) {
    const x = acharMidia(lista, tipo, papel)
    if (x) m[chave(tipo, papel)] = x
  }
  return m
}

function FormVariante({ sinal, aoSalvar }) {
  const f = useFormulario(
    { regiaoOrigem: '', descricao: '', localizacaoCorporal: '', possuiMovimentacao: '' }, {},
    ({ midias, ...v }) => aoSalvar({
      descricao: v.descricao.trim(), regiaoOrigem: v.regiaoOrigem.trim(),
      ...(v.localizacaoCorporal.trim() && { localizacaoCorporal: v.localizacaoCorporal.trim() }),
      possuiMovimentacao: v.possuiMovimentacao === 'sim', midias,
    }),
  )
  const { v } = f
  return (
    <>
      <section className="secao">
        <h2>Variantes já cadastradas</h2>
        {sinal.variantes?.length ? (
          <ul className="lista-simples">
            {sinal.variantes.map((x) => <li key={x.id}><strong>{x.regiaoOrigem}</strong>: {x.descricao}</li>)}
          </ul>
        ) : <p className="texto-suave">Este sinal ainda não tem variantes.</p>}
      </section>
      <form
        className="formulario"
        noValidate
        onSubmit={(e) =>
          f.enviar(e, [
            ['regiaoOrigem', !v.regiaoOrigem.trim(), 'Informe a região de origem.', 'f-regiaoOrigem'],
            ['descricao', !v.descricao.trim(), 'Escreva a descrição da variante.', 'f-descricao'],
            ['possuiMovimentacao', !v.possuiMovimentacao, 'Escolha Sim ou Não.', 'f-possuiMovimentacao'],
            ['VIDEO/SINAL', !f.midias['VIDEO/SINAL'], 'Envie o vídeo da variante.', 'f-midia-VIDEO-SINAL'],
          ])
        }
      >
        <p className="nota-obrigatorios">Campos obrigatórios, exceto os marcados como opcionais.</p>
        <div className="grade-2">
        <div className="sinal-coluna">
        <Campo label="Região de origem" required {...f.campo('regiaoOrigem')} />
        <Campo as="textarea" rows={4} label="Descrição" required {...f.campo('descricao')} />
        <Campo label="Localização corporal" opcional {...f.campo('localizacaoCorporal')} />
        {f.movimentacao}
        </div>
        <div className="sinal-coluna">{f.gruposMidia(GRUPOS_VARIANTE)}</div>
        </div>
        <Rodape f={f} texto="Adicionar variante" />
      </form>
    </>
  )
}

function FormExemplo({ sinal, aoSalvar }) {
  const f = useFormulario({ frase: '' }, {}, ({ midias, frase }) => aoSalvar({ frase: frase.trim(), midias }))
  return (
    <>
      <section className="secao">
        <h2>Exemplos já cadastrados</h2>
        {sinal.exemplos?.length ? (
          <ul className="lista-simples">{sinal.exemplos.map((x) => <li key={x.id}>{x.frase}</li>)}</ul>
        ) : <p className="texto-suave">Este sinal ainda não tem exemplos.</p>}
      </section>
      <form
        className="formulario"
        noValidate
        onSubmit={(e) => f.enviar(e, [['frase', !f.v.frase.trim(), 'Escreva a frase de exemplo.', 'f-frase']])}
      >
        <p className="nota-obrigatorios">Campos obrigatórios, exceto os marcados como opcionais.</p>
        <div className="grade-2">
        <div className="sinal-coluna">
        <Campo label="Frase em português" required {...f.campo('frase')} />
        </div>
        <div className="sinal-coluna">{f.gruposMidia(GRUPOS_EXEMPLO)}</div>
        </div>
        <Rodape f={f} texto="Adicionar exemplo" />
      </form>
    </>
  )
}

/**
 * modo: 'novo' | 'editar' | 'variante' | 'exemplo'. aoConcluir(mensagem) volta à lista.
 */
export default function SinalFormulario({ modo, id, aoConcluir }) {
  const titulos = { novo: 'Novo sinal', editar: 'Editar sinal', variante: 'Adicionar variante', exemplo: 'Adicionar exemplo' }
  return (
    <Moldura titulo={titulos[modo]} id={modo === 'novo' ? null : id}>
      {(sinal) => {
        const cabeca = sinal && modo !== 'editar' && (
          <p className="intro">Sinal: <strong>{nomeSinal(sinal)}</strong></p>
        )
        if (modo === 'novo')
          return (
            <>
              <Aviso tom="info">O sinal novo fica &quot;Em validação&quot; até um validador aprovar. Só depois disso ele aparece no dicionário.</Aviso>
              <FormSinalCorpo
                aoSalvar={async (corpo) => {
                  const r = await api('/sinais', { method: 'POST', body: corpo })
                  aoConcluir(`Sinal ${nomeSinal(r)} criado. Ele está em validação.`)
                }}
              />
            </>
          )
        if (modo === 'editar') {
          const ultimaReprovacao = [...(sinal.validacoes || [])].filter((x) => !x.aprovado).pop()
          return (
            <>
              <p className="intro">Editando <strong>{nomeSinal(sinal)}</strong>.</p>
              {sinal.status === 'REJEITADO' && (
                <Aviso tom="aviso" titulo={`Status atual: ${STATUS_SINAL.REJEITADO}`}>
                  Ao salvar, o sinal volta para validação.
                  {ultimaReprovacao?.comentario && <> Comentário da última validação reprovada: &quot;{ultimaReprovacao.comentario}&quot;</>}
                </Aviso>
              )}
              {sinal.status === 'APROVADO' && (
                <Aviso tom="info">Este sinal está aprovado. Ao salvar, os usuários serão notificados da atualização.</Aviso>
              )}
              <FormSinalCorpo
                sinal={sinal}
                key={sinal.id}
                aoSalvar={async (corpo) => {
                  await api(`/sinais/${sinal.id}`, { method: 'PUT', body: corpo })
                  aoConcluir(`Sinal ${nomeSinal(sinal)} atualizado.`)
                }}
              />
            </>
          )
        }
        if (modo === 'variante')
          return (
            <>
              {cabeca}
              <FormVariante
                sinal={sinal}
                aoSalvar={async (corpo) => {
                  await api(`/sinais/${sinal.id}/variantes`, { method: 'POST', body: corpo })
                  aoConcluir(`Variante de ${nomeSinal(sinal)} adicionada.`)
                }}
              />
            </>
          )
        return (
          <>
            {cabeca}
            <FormExemplo
              sinal={sinal}
              aoSalvar={async (corpo) => {
                await api(`/sinais/${sinal.id}/exemplos`, { method: 'POST', body: corpo })
                aoConcluir(`Exemplo de ${nomeSinal(sinal)} adicionado.`)
              }}
            />
          </>
        )
      }}
    </Moldura>
  )
}
