// frontend/src/components/Loading.jsx
export default function Loading({ text = "A carregar..." }) {
  return (
    <div className="state state-loading" role="status" aria-live="polite">
      {text}
    </div>
  );
}