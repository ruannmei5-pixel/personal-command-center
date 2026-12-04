export default function ErrorState({ title = "Terjadi kesalahan", message, onRetry, retryLabel = "Coba lagi" }) {
  return (
    <div className="state-block state-error" role="alert">
      <strong>{title}</strong>
      {message && <span>{message}</span>}
      {onRetry && (
        <button type="button" className="secondary-button" onClick={onRetry}>
          {retryLabel}
        </button>
      )}
    </div>
  );
}
