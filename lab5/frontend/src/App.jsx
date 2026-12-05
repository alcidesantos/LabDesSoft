import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

import LoginPage from './pages/LoginPage';

import TarefasPage from './pages/TarefasPage';
import TarefaDetailPage from './pages/TarefaDetailPage';
import TarefaFormPage from './pages/TarefaFormPage';

import ProjectosPage from './pages/ProjectosPage';
import ProjectoDetailPage from './pages/ProjectoDetailPage';
import ProjectoFormPage from './pages/ProjectoFormPage';

import UtilizadoresPage from './pages/UtilizadoresPage';
import UtilizadorDetailPage from './pages/UtilizadorDetailPage';
import UtilizadorFormPage from './pages/UtilizadorFormPage';

import NotFoundPage from './pages/NotFoundPage';

import AcessoNegadoPage from './pages/AcessoNegadoPage';

export default function App() {
  return (
    <Routes>
      {/* Rota pública */}
      <Route path="/login" element={<LoginPage />} />

      {/* Rotas autenticadas (com Layout) */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/tarefas" replace />} />

        <Route path="tarefas" element={<TarefasPage />} />
        <Route path="tarefas/nova" element={<TarefaFormPage />} />
        <Route path="tarefas/:id" element={<TarefaDetailPage />} />
        <Route path="tarefas/:id/editar" element={<TarefaFormPage />} />

        <Route path="projectos" element={<ProjectosPage />} />
        <Route path="projectos/novo" element={<ProjectoFormPage />} />
        <Route path="projectos/:id" element={<ProjectoDetailPage />} />
        <Route path="projectos/:id/editar" element={<ProjectoFormPage />} />

        <Route path="utilizadores" element={<ProtectedRoute roles={['admin']}><UtilizadoresPage /></ProtectedRoute>} />
        <Route path="utilizadores/novo" element={<ProtectedRoute roles={['admin']}><UtilizadorFormPage /></ProtectedRoute>} />
        <Route path="utilizadores/:id" element={<ProtectedRoute roles={['admin']}><UtilizadorDetailPage /></ProtectedRoute>} />
        <Route path="utilizadores/:id/editar" element={<ProtectedRoute roles={['admin']}><UtilizadorFormPage /></ProtectedRoute>} />
        
        <Route path="acesso-negado" element={<AcessoNegadoPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}