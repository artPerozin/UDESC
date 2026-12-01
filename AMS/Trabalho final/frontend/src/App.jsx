import { Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import { NaoEncontrada, Protegida, SoVisitante } from './components/Guardas.jsx'
import Login from './pages/Login.jsx'
import Cadastro from './pages/Cadastro.jsx'
import Perfil from './pages/Perfil.jsx'
import Busca from './pages/Busca.jsx'
import Sinal from './pages/Sinal.jsx'
import Requisicoes from './pages/Requisicoes.jsx'
import Notificacoes from './pages/Notificacoes.jsx'
import Validacao from './pages/Validacao.jsx'
import AdminSinais from './pages/admin/Sinais.jsx'
import AdminRequisicoes from './pages/admin/Requisicoes.jsx'
import AdminCadastros from './pages/admin/Cadastros.jsx'

// Rotas e papéis: docs/CONTRATO.md, seção 6.
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/login" element={<SoVisitante><Login /></SoVisitante>} />
        <Route path="/cadastro" element={<SoVisitante><Cadastro /></SoVisitante>} />
        <Route path="/" element={<Protegida><Busca /></Protegida>} />
        <Route path="/sinais/:id" element={<Protegida><Sinal /></Protegida>} />
        <Route path="/requisicoes" element={<Protegida papeis={['AO', 'PS', 'PROF']}><Requisicoes /></Protegida>} />
        <Route path="/notificacoes" element={<Protegida><Notificacoes /></Protegida>} />
        <Route path="/perfil" element={<Protegida><Perfil /></Protegida>} />
        <Route path="/validacao" element={<Protegida papeis={['ADMIN', 'PS', 'PROF']}><Validacao /></Protegida>} />
        <Route path="/admin/sinais" element={<Protegida papeis={['ADMIN']}><AdminSinais /></Protegida>} />
        <Route path="/admin/requisicoes" element={<Protegida papeis={['ADMIN']}><AdminRequisicoes /></Protegida>} />
        <Route path="/admin/cadastros" element={<Protegida papeis={['ADMIN']}><AdminCadastros /></Protegida>} />
        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  )
}
