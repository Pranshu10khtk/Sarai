export default function Loader({ label = "Loading..." }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5" role="status" aria-live="polite">
      <div className="spinner-border" style={{ color: "var(--sarai-teal)" }} aria-hidden="true" />
      <p className="mt-3 mb-0 text-muted" style={{ fontSize: "0.92rem" }}>{label}</p>
    </div>
  );
}
