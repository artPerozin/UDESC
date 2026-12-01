// Teste de ponta a ponta pela interface (Playwright + Chromium).
// Pré-requisitos: backend com o seed do contrato (admin@, prof@, surda@ com senha123) e o app servido em E2E_URL.
// Cada execução cria os próprios dados (palavras e usuários únicos), então pode ser repetida sem refazer o seed.
// Uso: npm run test:e2e          (E2E_URL=http://localhost:5173 por padrão)
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const BASE = process.env.E2E_URL || 'http://localhost:5173'
const AQUI = path.dirname(fileURLToPath(import.meta.url))
const FIX = path.join(AQUI, 'fixtures')
const SAIDA = process.env.E2E_SAIDA || path.join(AQUI, 'saida')
fs.mkdirSync(SAIDA, { recursive: true })
const grande = path.join(os.tmpdir(), 'libras-e2e-11mb.mp4')
fs.writeFileSync(grande, Buffer.alloc(11 * 1024 * 1024))

const T = Date.now().toString(36).slice(-5)
const PALAVRA = `Palavra${T}`
const OUTRA = `Outra${T}`
const REPROVAR = `Reprovar${T}`
const ALUNO = { nome: `Aluno ${T}`, email: `aluno.${T}@teste.dev`, senha: 'segredo1' }
const CANDIDATO = { nome: `Candidata ${T}`, email: `prof.${T}@teste.dev`, senha: 'segredo1' }

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
const log = []
let falhas = 0

async function contexto(largura) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: 900 }, locale: 'pt-BR' })
  await ctx.addInitScript(() => localStorage.getItem('libras.contraste') || localStorage.setItem('libras.contraste', 'normal'))
  const page = await ctx.newPage()
  page.erros = []
  page.on('pageerror', (e) => page.erros.push(e.message))
  page.on('console', (m) => m.type() === 'error' && page.erros.push(m.text()))
  page.on('response', (r) => r.url().includes('/api/') && r.status() >= 500 && page.erros.push(`${r.status()} ${r.url()}`))
  return page
}

async function passo(page, nome, fn) {
  try {
    await fn()
    await page.waitForTimeout(200)
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    const extra = (sobra > 0 ? ` ROLAGEM-H=${sobra}px` : '') + (page.erros.length ? ` ERROS: ${page.erros.join(' | ')}` : '')
    if (extra) falhas++
    log.push(`ok    ${nome}${extra}`)
  } catch (e) {
    falhas++
    log.push(`FALHA ${nome}: ${e.message.split('\n')[0]}`)
  }
  page.erros.length = 0
  const arq = `${String(log.length).padStart(2, '0')}-${nome.replace(/[^a-z0-9]+/gi, '-').slice(0, 50)}.png`
  await page.screenshot({ path: path.join(SAIDA, arq), fullPage: true }).catch(() => {})
}

const h1 = (page, texto) => page.getByRole('heading', { level: 1, name: texto }).waitFor({ timeout: 8000 })
const ver = (page, texto) => page.locator('main').getByText(texto).first().waitFor({ timeout: 8000 })

async function entrar(page, email, senha = 'senha123') {
  await page.goto(`${BASE}/login`)
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill(senha)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await h1(page, 'Buscar sinais')
}

async function cadastrar(page, u, papel) {
  await page.goto(`${BASE}/cadastro`)
  await page.getByLabel('Nome').fill(u.nome)
  await page.getByLabel('E-mail').fill(u.email)
  await page.getByLabel('Senha').fill(u.senha)
  await page.getByLabel('Data de nascimento').fill('2000-05-10')
  await page.getByLabel(papel).check()
  if (papel !== 'Aluno Ouvinte') await page.getByLabel(/Comprovante/).setInputFiles(path.join(FIX, 'comprovante.pdf'))
  await page.getByRole('button', { name: 'Criar conta' }).click()
  await h1(page, 'Buscar sinais')
}

async function criarSinal(page, palavra, sentido) {
  await page.goto(`${BASE}/admin/sinais?novo=1`)
  await h1(page, 'Novo sinal')
  await page.getByLabel('Palavra', { exact: true }).fill(palavra)
  await page.getByLabel(/^Sentido/).fill(sentido)
  await page.getByLabel('Tradução em inglês').fill('Test')
  await page.getByLabel('Tipo', { exact: true }).selectOption('SUBSTANTIVO')
  await page.getByLabel('Descrição em português').fill(`Sinal de teste, sentido ${sentido}.`)
  await page.getByLabel('Sim', { exact: true }).check()
  await page.getByLabel('Vídeo do sinal').setInputFiles(path.join(FIX, 'sinal.mp4'))
  await page.getByRole('button', { name: 'Remover Vídeo do sinal' }).waitFor()
  await page.getByRole('button', { name: 'Criar sinal' }).click()
  await ver(page, 'criado')
}

async function validar(page, palavra, aprovar, comentario) {
  await page.goto(`${BASE}/validacao`)
  await h1(page, 'Validar sinais')
  await page.getByRole('button', { name: `Validar o sinal ${palavra}` }).first().click()
  if (aprovar) {
    await page.getByLabel('O formato do vídeo é adequado').check()
    await page.getByLabel('A configuração de mão está correta').check()
    await page.getByLabel('A comunicação está clara').check()
    await page.getByRole('button', { name: 'Aprovar sinal' }).click()
    await ver(page, 'Sinal aprovado')
  } else {
    await page.getByRole('button', { name: 'Reprovar sinal' }).click()
    await ver(page, 'Explique no comentário')
    await page.getByLabel(/^Comentário/).fill(comentario)
    await page.getByRole('button', { name: 'Reprovar sinal' }).click()
    await ver(page, 'Sinal reprovado')
  }
}

// ---------- Aluno novo (celular) pede dois sinais ----------
let p = await contexto(375)
await passo(p, 'aluno se cadastra', () => cadastrar(p, ALUNO, 'Aluno Ouvinte'))
await passo(p, 'aluno ve menu do seu papel', async () => {
  await p.getByRole('button', { name: 'Menu' }).click()
  const nav = p.getByRole('navigation', { name: 'Principal' })
  await nav.getByRole('link', { name: 'Requisições' }).waitFor()
  for (const proibido of ['Validação', 'Sinais', 'Cadastros'])
    if (await nav.getByRole('link', { name: proibido, exact: true }).count()) throw new Error(`aluno vê ${proibido}`)
  await p.keyboard.press('Escape')
})
await passo(p, 'busca vazia leva a requisicao', async () => {
  await p.getByLabel('Palavra ou descrição').fill(PALAVRA)
  await p.getByRole('button', { name: 'Buscar' }).click()
  await ver(p, 'Nenhum sinal encontrado')
  await p.getByRole('link', { name: 'Pedir este sinal' }).click()
  await h1(p, 'Requisições de sinais')
  if ((await p.getByLabel('Expressão').inputValue()) !== PALAVRA) throw new Error('expressão não veio preenchida')
})
await passo(p, 'requisicao valida e envia', async () => {
  await p.getByRole('button', { name: 'Enviar requisição' }).click()
  await ver(p, '1 a 256 caracteres')
  await p.getByLabel('Descrição').fill('Sinal pedido pelo teste de ponta a ponta.')
  await p.getByRole('button', { name: 'Enviar requisição' }).click()
  await ver(p, 'Requisição enviada')
  await p.getByLabel('Expressão').fill(OUTRA)
  await p.getByLabel('Descrição').fill('Pedido que o administrador vai rejeitar.')
  await p.getByRole('button', { name: 'Enviar requisição' }).click()
  await p.getByRole('heading', { name: new RegExp(OUTRA) }).waitFor()
})
await passo(p, 'aluno sem acesso a admin', async () => {
  await p.goto(`${BASE}/admin/sinais`)
  await h1(p, 'Esta página não está disponível para o seu perfil')
})
await p.context().close()

// ---------- Candidata a professora (comprovante pendente) ----------
p = await contexto(375)
await passo(p, 'candidata se cadastra como professor', async () => {
  await cadastrar(p, CANDIDATO, 'Professor')
  await p.getByText('está em análise').waitFor()
})
await p.context().close()

// ---------- Admin cria sinais ----------
p = await contexto(1280)
await passo(p, 'admin recusa video grande no cliente', async () => {
  await entrar(p, 'admin@libras.dev')
  await p.goto(`${BASE}/admin/sinais?novo=1`)
  await p.getByLabel('Vídeo do sinal').setInputFiles(grande)
  await ver(p, 'passa do limite')
})
await passo(p, 'admin cria dois sentidos e um sinal a reprovar', async () => {
  await criarSinal(p, PALAVRA, 'primeiro')
  await criarSinal(p, PALAVRA, 'segundo')
  await criarSinal(p, REPROVAR, 'unico')
})
await p.context().close()

// ---------- Validadores ----------
p = await contexto(1280)
await passo(p, 'professor aprova os dois sentidos', async () => {
  await entrar(p, 'prof@libras.dev')
  await validar(p, PALAVRA, true)
  await validar(p, PALAVRA, true)
})
await p.context().close()
p = await contexto(375)
await passo(p, 'pessoa surda reprova com comentario obrigatorio', async () => {
  await entrar(p, 'surda@libras.dev')
  await validar(p, REPROVAR, false, 'A configuração de mão não aparece com clareza no vídeo.')
})
await p.context().close()

// ---------- Admin: editar, variante, exemplo, excluir, requisição, cadastro ----------
p = await contexto(1280)
await passo(p, 'admin edita sinal reprovado', async () => {
  await entrar(p, 'admin@libras.dev')
  await p.goto(`${BASE}/admin/sinais`)
  await p.getByRole('link', { name: `Editar ${REPROVAR} (unico)` }).click()
  await ver(p, 'volta para validação')
  await p.getByLabel('Descrição em português').fill('Descrição corrigida pelo teste.')
  await p.getByRole('button', { name: 'Salvar alterações' }).click()
  await ver(p, 'atualizado')
})
await passo(p, 'admin adiciona variante', async () => {
  await p.getByRole('link', { name: `Adicionar variante a ${PALAVRA} (primeiro)` }).click()
  await p.getByLabel('Região de origem').fill('Sul')
  await p.getByRole('textbox', { name: /^Descrição/ }).first().fill('Variante usada no Sul.')
  await p.getByLabel('Não', { exact: true }).check()
  await p.getByLabel('Vídeo da variante').setInputFiles(path.join(FIX, 'sinal.mp4'))
  await p.getByRole('button', { name: 'Remover Vídeo da variante' }).waitFor()
  await p.getByRole('button', { name: 'Adicionar variante' }).click()
  await ver(p, `Variante de ${PALAVRA}`)
})
await passo(p, 'admin adiciona exemplo', async () => {
  await p.getByRole('link', { name: `Adicionar exemplo a ${PALAVRA} (primeiro)` }).click()
  await p.getByLabel('Frase em português').fill('Uma frase de exemplo do teste.')
  await p.getByLabel('Vídeo do exemplo').setInputFiles(path.join(FIX, 'sinal.mp4'))
  await p.getByRole('button', { name: 'Remover Vídeo do exemplo' }).waitFor()
  await p.getByRole('button', { name: 'Adicionar exemplo' }).click()
  await ver(p, `Exemplo de ${PALAVRA}`)
})
await passo(p, 'admin exclui sinal', async () => {
  await p.getByRole('button', { name: `Excluir ${REPROVAR} (unico)` }).click()
  await p.getByRole('dialog').getByRole('button', { name: 'Excluir sinal' }).click()
  await ver(p, 'excluído')
  await p.waitForTimeout(400)
  if (await p.getByRole('button', { name: `Excluir ${REPROVAR} (unico)` }).count()) throw new Error('ainda na lista')
})
await passo(p, 'admin rejeita requisicao', async () => {
  await p.goto(`${BASE}/admin/requisicoes`)
  await p.getByRole('button', { name: `Rejeitar a requisição ${OUTRA}` }).click()
  await p.getByLabel(/^Motivo da rejeição/).fill('Já existe um sinal equivalente.')
  await p.getByRole('button', { name: 'Rejeitar requisição' }).click()
  await ver(p, 'Requisição rejeitada')
})
await passo(p, 'admin aprova cadastro da candidata', async () => {
  await p.goto(`${BASE}/admin/cadastros`)
  await p.getByRole('button', { name: `Aprovar cadastro de ${CANDIDATO.nome}` }).click()
  await p.getByRole('dialog').getByRole('button', { name: 'Aprovar cadastro' }).click()
  await ver(p, 'aprovado; o usuário foi notificado')
})
await p.context().close()

// ---------- Aluno: resultado, notificações, busca com transição, perfil ----------
p = await contexto(1280)
await passo(p, 'aluno ve requisicao concluida', async () => {
  await entrar(p, ALUNO.email, ALUNO.senha)
  await p.locator('.contador').waitFor()
  await p.goto(`${BASE}/requisicoes`)
  await ver(p, 'Concluída')
})
await passo(p, 'aluno marca notificacoes como lidas', async () => {
  await p.goto(`${BASE}/notificacoes`)
  await ver(p, 'Nova')
  await p.getByRole('button', { name: 'Marcar todas como lidas' }).click()
  await p.waitForTimeout(600)
  if (await p.locator('.contador').count()) throw new Error('contador do cabeçalho não zerou')
})
await passo(p, 'busca mostra os dois sentidos numerados', async () => {
  await p.goto(`${BASE}/?q=${PALAVRA}`)
  await p.getByRole('link', { name: new RegExp(`${PALAVRA}.*sentido 1 de 2`) }).waitFor()
  await p.getByRole('link', { name: new RegExp(`${PALAVRA}.*sentido 2 de 2`) }).waitFor()
})
await passo(p, 'transicao miniatura vira player', async () => {
  // Registra os view-transition-name presentes antes e depois de cada troca.
  await p.evaluate(() => {
    window.__vt = []
    const nomes = () => [...document.querySelectorAll('*')].map((e) => getComputedStyle(e).viewTransitionName).filter((n) => n && n !== 'none')
    const original = document.startViewTransition.bind(document)
    document.startViewTransition = (arg) => {
      const reg = { antes: nomes() }
      window.__vt.push(reg)
      const update = typeof arg === 'function' ? arg : arg.update
      const embrulhado = async () => {
        await update()
        reg.depois = nomes()
      }
      return original(typeof arg === 'function' ? embrulhado : { ...arg, update: embrulhado })
    }
  })
  const link = p.getByRole('link', { name: new RegExp(`${PALAVRA}.*sentido 1 de 2`) })
  const id = (await link.getAttribute('href')).split('/').pop()
  await link.click()
  await p.waitForTimeout(120)
  await p.screenshot({ path: path.join(SAIDA, 'transicao-meio.png') })
  await h1(p, PALAVRA)
  await p.waitForTimeout(500)
  const vt = await p.evaluate(() => window.__vt)
  const alvo = `sinal-${id}`
  const ok = vt.some((r) => r.antes.includes(alvo) && r.depois?.includes(alvo))
  if (!ok) throw new Error(`sem transição compartilhada ${alvo}: ${JSON.stringify(vt).slice(0, 300)}`)
  await p.getByRole('heading', { name: 'Sul' }).waitFor()
  await p.getByRole('link', { name: /Voltar para a busca/ }).click()
  await p.getByRole('link', { name: new RegExp(`${PALAVRA}.*sentido 1 de 2`) }).waitFor()
  const volta = await p.evaluate(() => window.__vt)
  if (!volta.slice(vt.length).some((r) => r.antes.includes(alvo) && r.depois?.includes(alvo))) throw new Error('sem transição na volta')
})
await passo(p, 'aluno altera nome com 2FA', async () => {
  await p.goto(`${BASE}/perfil`)
  await p.getByLabel('Nome', { exact: true }).fill(`${ALUNO.nome} Renomeado`)
  await p.getByRole('button', { name: 'Pedir código de confirmação' }).click()
  const titulo = await p.getByText(/Código de confirmação: \d{6}/).textContent()
  await p.getByLabel(/^Código de confirmação/).fill(titulo.match(/\d{6}/)[0])
  await p.getByRole('button', { name: 'Salvar alterações' }).click()
  await ver(p, 'Dados atualizados')
})
await passo(p, 'alto contraste persiste', async () => {
  await p.getByRole('button', { name: 'Alto contraste' }).click()
  await p.reload()
  if ((await p.evaluate(() => document.documentElement.dataset.contraste)) !== 'alto') throw new Error('não persistiu')
  await p.screenshot({ path: path.join(SAIDA, 'perfil-alto-contraste.png'), fullPage: true })
  await p.getByRole('button', { name: 'Alto contraste' }).click()
})
await passo(p, 'aluno exclui a conta', async () => {
  await p.getByRole('button', { name: 'Excluir minha conta' }).click()
  await p.getByRole('dialog').getByRole('button', { name: 'Excluir minha conta' }).click()
  await h1(p, 'Entrar')
})
await p.context().close()

// ---------- Candidata aprovada vira professora sem novo cadastro ----------
p = await contexto(1280)
await passo(p, 'candidata aprovada ve validacao', async () => {
  await entrar(p, CANDIDATO.email, CANDIDATO.senha)
  await p.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Validação' }).waitFor()
})
await p.context().close()

await browser.close()
console.log(log.join('\n'))
console.log(`\n${log.length - falhas}/${log.length} passos ok. Capturas em ${SAIDA}`)
process.exit(falhas ? 1 : 0)
