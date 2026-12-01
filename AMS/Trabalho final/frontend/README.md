# Frontend — Dicionário de Libras

React + Vite + react-router, CSS puro. Contrato da API: `../docs/CONTRATO.md`.

## Requisitos

Node 22 e npm. O backend precisa estar rodando em `http://localhost:3001`
(o Vite repassa `/api` e `/uploads` para lá; para outra porta use `API_ALVO=http://localhost:3101`).

## Instalar e rodar

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Contas de exemplo (depois do `npm run seed` do backend): `admin@libras.dev`,
`prof@libras.dev`, `surda@libras.dev`, `aluno@libras.dev`, todas com senha `senha123`.

## Build de produção

```bash
npm run build      # gera dist/
npm run preview    # serve o dist/ em http://localhost:4173, com o mesmo proxy
```

Para publicar o `dist/` em outro servidor, ele precisa repassar `/api` e `/uploads`
ao backend e devolver `index.html` para as rotas do app (ex.: `/sinais/3`).

## Teste de ponta a ponta

```bash
npm run test:e2e                              # contra http://localhost:5173
E2E_URL=http://localhost:4173 npm run test:e2e
```

Percorre os fluxos principais pela interface com Chromium (Playwright): cadastro, busca,
requisição, criação de sinal com upload, validação (aprovar e reprovar), edição, variante,
exemplo, exclusão, decisão de requisição e de cadastro, notificações, 2FA, alto contraste,
exclusão de conta e a transição da miniatura para o player. Precisa do backend com as contas
do seed (`admin@`, `prof@`, `surda@`). Cada execução cria seus próprios dados (palavras e
usuários únicos), então **rode contra um banco de teste**. Capturas ficam em `e2e/saida/`.

O Chromium vem do cache do Playwright; se faltar: `npx playwright-core install chromium`
(ou aponte `CHROMIUM_PATH` para um Chromium/Chrome instalado).

## Interface

- Tema único escuro ("lousa"): fundo verde-ardósia, texto de giz, giz amarelo como acento.
- Modo de alto contraste (RF-18): botão no cabeçalho, preferência salva; na primeira visita
  segue `prefers-contrast: more`. Preto, branco, acento amarelo, bordas de 2 px.
- Fontes auto-hospedadas (`@fontsource-variable`): Atkinson Hyperlegible Next no corpo
  (desenhada para baixa visão) e Literata nos verbetes e títulos.
- Movimento: uma curva e três durações (tokens em `src/styles.css`); transição entre páginas
  e da miniatura da busca para o player com `<ViewTransition>` do React. Com
  `prefers-reduced-motion`, sem deslocamento e sem vídeo tocando sozinho.

Contraste medido (WCAG 2.x, texto sobre a superfície em que aparece):

| Tema | Par | Razão |
|---|---|---|
| Escuro | texto `#f2efe6` / fundo, superfície, superfície 2 | 14,93 / 13,34 / 11,56 |
| Escuro | texto secundário `#b9c0b6` | 9,22 / 8,24 / 7,14 |
| Escuro | texto apagado `#a3aba0` (metadado) | 7,27 / 6,49 / 5,63 |
| Escuro | acento `#f0c75e` | 10,66 / 9,52 / 8,25 |
| Escuro | texto escuro sobre o acento | 10,66 |
| Escuro | ok / aviso / erro (sobre o fundo) | 9,92 / 8,57 / 8,11 |
| Escuro | contorno de campo `#7c8984` | 4,71 / 4,21 / 3,65 |
| Escuro | anel de foco `#8cc8ff` | 9,66 / 8,63 / 7,48 |
| Alto contraste | texto, bordas `#fff` sobre `#000` | 21,00 |
| Alto contraste | acento `#ffe600` / ok / aviso / erro / foco | 16,57 / 16,64 / 11,91 / 9,25 / 13,65 |

## Organização

- `src/api.js` — cliente da API (token, erros `{ erro }`, limites de arquivo, cache de GET).
- `src/auth.jsx` — sessão (login, cadastro, usuário logado, contador de notificações).
- `src/components/` — layout com menu por papel, guardas de rota, campos, seletor de arquivo, mídia.
- `src/pages/` — uma página por rota da seção 6 do contrato; `src/pages/admin/` para o ADMIN.
- `src/styles.css` — tokens (cor, tipo, espaço, raio, movimento) e os dois temas.
- `e2e/` — teste de ponta a ponta e arquivos de exemplo para upload.

## Créditos

Vídeos dos sinais: MINDS-Libras (UFMG), licença CC BY 4.0 —
[doi.org/10.5281/zenodo.2667329](https://doi.org/10.5281/zenodo.2667329).
