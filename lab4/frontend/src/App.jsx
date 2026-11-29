import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';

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

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/tarefas" replace />} />
        
        <Route path="tarefas" element={<TarefasPage />} />
        <Route path="tarefas/nova" element={<TarefaFormPage />} />
        <Route path="tarefas/:id" element={<TarefaDetailPage />} />
        <Route path="tarefas/:id/editar" element={<TarefaFormPage />} />
        
        <Route path="projectos" element={<ProjectosPage />} />
        <Route path="projectos/novo" element={<ProjectoFormPage />} />
        <Route path="projectos/:id" element={<ProjectoDetailPage />} />
        <Route path="projectos/:id/editar" element={<ProjectoFormPage />} />
        
        <Route path="utilizadores" element={<UtilizadoresPage />} />
        <Route path="utilizadores/novo" element={<UtilizadorFormPage />} />
        <Route path="utilizadores/:id" element={<UtilizadorDetailPage />} />
        <Route path="utilizadores/:id/editar" element={<UtilizadorFormPage />} />
        
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}