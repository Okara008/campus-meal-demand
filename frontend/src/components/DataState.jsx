// Shows loading / error states, then the page content once data is ready.
export default function DataState({ loading, error, onRetry, children }) {
  if (loading) {
    return (
      <div className="state" role="status">
        <div className="spinner" />
        <p>Loading results from the analysis server…</p>
        <p className="muted small">The free server can take up to a minute to wake up.</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="state error" role="alert">
        <p><strong>Could not load the data.</strong></p>
        <p>{error}</p>
        {onRetry && <button className="btn" onClick={onRetry}>Try again</button>}
      </div>
    );
  }
  return children;
}
