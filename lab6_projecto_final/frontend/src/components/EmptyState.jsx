// frontend/src/components/EmptyState.jsx
export default function EmptyState({ title = "Sem resultados", description }) {
  return (
    <div className="state state-empty">
      <h3>{title}</h3>
      {description && <p>{description}</p>}
    </div>
  );
}