// frontend/src/pages/ProfilePage.jsx
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ROLE_LABEL = {
  CITIZEN: "Cidadão",
  OPERATOR: "Operador",
  COORDINATOR: "Coordenador",
  ADMIN: "Administrador",
};

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  if (!user) return null;

  return (
    <section>
      <div className="page-header">
        <h2>Perfil</h2>
      </div>

      <div className="panel">
        <dl className="detail-list">
          <dt>Nome</dt>
          <dd>{user.name}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
          <dt>Papel</dt>
          <dd>{ROLE_LABEL[user.role] || user.role}</dd>
          <dt>Região</dt>
          <dd>{user.region || "—"}</dd>
        </dl>

        <div className="form-actions" style={{ marginTop: "1rem" }}>
          <button type="button" className="btn btn-secondary" onClick={handleLogout}>
            Terminar sessão
          </button>
        </div>
      </div>
    </section>
  );
}