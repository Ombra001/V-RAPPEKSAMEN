function getWeatherSymbol(weatherData) {
  const weather = weatherData.weather?.[0];

  if (!weather) {
    return "☁";
  }

  if (weather.icon === "01d") return "☀";
  if (weather.icon.includes("n")) return "🌙";
  if (weather.main === "Rain") return "🌧";
  if (weather.main === "Snow") return "❄";
  if (weather.main === "Thunderstorm") return "⛈";

  return "☁";
}

export default function WeatherBox({ data, isFavorite, onToggleFavorite }) {
  const weather = data.weather[0];

  return (
    <article className="weather-box">
      <div className="card-top-row">
        <div>
          <p className="card-kicker">Været nå</p>
          <h2>{data.name}</h2>
        </div>

        <button
          type="button"
          className={`icon-button ${isFavorite ? "active" : ""}`}
          onClick={onToggleFavorite}
          aria-label={isFavorite ? "Fjern fra favoritter" : "Lagre i favoritter"}
        >
          {isFavorite ? "★" : "☆"}
        </button>
      </div>

      <div className="weather-main-row">
        <div className="weather-icon">{getWeatherSymbol(data)}</div>

        <div>
          <h3>{Math.round(data.main.temp)}°C</h3>
          <p className="weather-description">{weather.description}</p>
        </div>
      </div>

      <div className="weather-stats">
        <div className="stat-item">
          <span>Føles som</span>
          <strong>{Math.round(data.main.feels_like)}°C</strong>
        </div>
        <div className="stat-item">
          <span>Fuktighet</span>
          <strong>{data.main.humidity}%</strong>
        </div>
        <div className="stat-item">
          <span>Vind</span>
          <strong>{Math.round(data.wind?.speed || 0)} m/s</strong>
        </div>
      </div>
    </article>
  );
}
