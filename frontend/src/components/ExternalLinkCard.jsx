import { EXTERNAL_ANALYSIS_URL } from "../services/api.js";

// Set VITE_EXTERNAL_ANALYSIS_URL to turn the placeholder into a working link.
export default function ExternalLinkCard() {
  const hasLink = EXTERNAL_ANALYSIS_URL.length > 0;
  return (
    <div className="card external">
      <div>
        <h3>Extended Analysis Dashboard</h3>
        {hasLink ? (
          <p className="muted">An interactive dashboard with extra analysis is available in a separate app.</p>
        ) : (
          <p className="muted">Link coming soon</p>
        )}
      </div>
      {hasLink && (
        <a className="btn" href={EXTERNAL_ANALYSIS_URL} target="_blank" rel="noopener noreferrer">
          Open Extended Analysis
        </a>
      )}
    </div>
  );
}
