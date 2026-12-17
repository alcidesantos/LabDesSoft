// frontend/src/components/ErrorMessage.jsx
export default function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  const msg = typeof error === "string" ? error : error.message || "Ocorreu um erro.";
  return (
    <div className="state state-error" role="alert">
      <p>{msg}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-secondary">
          Tentar novamente
        </button>
      )}
    </div>
  );
}