function formatSavedAt(savedAt) {
  return new Date(savedAt).toLocaleString("nb-NO", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SavedLocationCard({
  entry,
  label,
  openLabel,
  removeLabel,
  onOpen,
  onRemove,
}) {
  return (
    <article className="saved-card">
      <div className="saved-card-header">
        <div>
          <p className="card-kicker">{label}</p>
          <h3>{entry.label}</h3>
        </div>

        {entry.countryInfo.flag && (
          <img
            className="saved-flag"
            src={entry.countryInfo.flag}
            alt={`Flagget til ${entry.countryInfo.name}`}
          />
        )}
      </div>

      <p className="saved-description">{entry.weather.weather[0].description}</p>

      <div className="saved-card-meta">
        <div className="stat-item">
          <span>Temperatur</span>
          <strong>{Math.round(entry.weather.main.temp)}°C</strong>
        </div>
        <div className="stat-item">
          <span>Hovedstad</span>
          <strong>{entry.countryInfo.capital}</strong>
        </div>
        <div className="stat-item">
          <span>Fuktighet</span>
          <strong>{entry.weather.main.humidity}%</strong>
        </div>
        <div className="stat-item">
          <span>Lagret</span>
          <strong>{formatSavedAt(entry.savedAt)}</strong>
        </div>
      </div>

      <div className="saved-card-actions">
        <button className="primary-button small" onClick={() => onOpen(entry)}>
          {openLabel}
        </button>
        <button className="ghost-button small" onClick={() => onRemove(entry.id)}>
          {removeLabel}
        </button>
      </div>
    </article>
  );
}
