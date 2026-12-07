export default function LoadingState({ label = "Memuat…" }) {
  return (
    <div className="state-block" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span className="ccfs-skeleton-lines" aria-hidden="true"><i/><i/><i/></span>
      <span>{label}</span>
    </div>
  );
}
