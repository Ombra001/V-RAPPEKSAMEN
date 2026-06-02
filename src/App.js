import { useEffect, useMemo, useState } from "react";
import WeatherSearch from "./WeatherSearch";
import WeatherBox from "./WeatherBox";
import CountryInfo from "./CountryInfo";
import Header from "./Header";
import Footer from "./Footer";
import SavedLocationCard from "./SavedLocationCard";

const QUICK_SEARCHES = ["Oslo", "Norge", "Tokyo", "Kenya", "Stockholm", "Sverige"];
const LOCAL_KEYS = {
  favorites: "vaer-og-land-favoritter",
  history: "vaer-og-land-historikk",
};

async function requestJson(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.error || "Request failed");
  }

  return payload;
}

function normalizeEntries(value) {
  return Array.isArray(value) ? value.filter(Boolean) : [];
}

function readLocalEntries(key) {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    return normalizeEntries(JSON.parse(window.localStorage.getItem(key) || "[]"));
  } catch {
    return [];
  }
}

function writeLocalEntries(key, value) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(key, JSON.stringify(normalizeEntries(value)));
}

function buildEntryId(weatherData, countryData) {
  return `${weatherData?.name || "sted"}-${countryData?.name || weatherData?.sys?.country || "land"}`
    .trim()
    .toLowerCase();
}

function buildSavedEntry(weatherData, countryData) {
  return {
    id: buildEntryId(weatherData, countryData),
    label: `${weatherData.name}, ${countryData.name}`,
    savedAt: new Date().toISOString(),
    weather: {
      name: weatherData.name,
      main: {
        temp: weatherData.main.temp,
        feels_like: weatherData.main.feels_like,
        humidity: weatherData.main.humidity,
      },
      weather: [
        {
          main: weatherData.weather?.[0]?.main || "",
          description: weatherData.weather?.[0]?.description || "",
          icon: weatherData.weather?.[0]?.icon || "",
        },
      ],
      wind: {
        speed: weatherData.wind?.speed || 0,
      },
      sys: {
        country: weatherData.sys?.country || "",
      },
    },
    countryInfo: {
      ...countryData,
    },
  };
}

function addLatestEntry(items, entry) {
  return [entry, ...normalizeEntries(items).filter((item) => item.id !== entry.id)].slice(
    0,
    8
  );
}

function removeEntry(items, id) {
  return normalizeEntries(items).filter((item) => item.id !== id);
}

export default function App() {
  const [weather, setWeather] = useState(null);
  const [countryInfo, setCountryInfo] = useState(null);
  const [page, setPage] = useState("home");
  const [favorites, setFavorites] = useState([]);
  const [history, setHistory] = useState([]);
  const [storageMode, setStorageMode] = useState("api");
  const favoriteItems = normalizeEntries(favorites);
  const historyItems = normalizeEntries(history);

  useEffect(() => {
    let isActive = true;

    async function loadSavedData() {
      try {
        const [favoriteRows, historyRows] = await Promise.all([
          requestJson("/api/favorites"),
          requestJson("/api/history"),
        ]);

        if (!isActive) {
          return;
        }

        setFavorites(normalizeEntries(favoriteRows));
        setHistory(normalizeEntries(historyRows));
        setStorageMode("api");
      } catch {
        if (!isActive) {
          return;
        }

        setFavorites(readLocalEntries(LOCAL_KEYS.favorites));
        setHistory(readLocalEntries(LOCAL_KEYS.history));
        setStorageMode("local");
      }
    }

    loadSavedData();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    writeLocalEntries(LOCAL_KEYS.favorites, favoriteItems);
  }, [favoriteItems]);

  useEffect(() => {
    writeLocalEntries(LOCAL_KEYS.history, historyItems);
  }, [historyItems]);

  const currentEntry = useMemo(() => {
    if (!weather || !countryInfo) {
      return null;
    }

    return buildSavedEntry(weather, countryInfo);
  }, [weather, countryInfo]);

  const isCurrentFavorite = currentEntry
    ? favoriteItems.some((item) => item.id === currentEntry.id)
    : false;

  function getBackground() {
    if (page !== "home") {
      return "app-default";
    }

    if (!weather || !weather.weather) {
      return "app-start";
    }

    const currentWeather = weather.weather[0];
    const main = currentWeather.main.toLowerCase();
    const description = currentWeather.description?.toLowerCase() || "";

    if (main.includes("clear")) return "app-sun";
    if (main.includes("thunder")) return "app-storm";
    if (main.includes("rain") || main.includes("drizzle")) return "app-rain";
    if (main.includes("snow")) return "app-snow";
    if (main.includes("cloud")) return "app-cloud";
    if (
      main.includes("mist") ||
      main.includes("fog") ||
      main.includes("haze") ||
      main.includes("smoke") ||
      description.includes("mist") ||
      description.includes("fog")
    ) {
      return "app-mist";
    }

    return "app-default";
  }

  async function saveHistoryEntry(nextEntry) {
    if (storageMode === "local") {
      setHistory(addLatestEntry(historyItems, nextEntry));
      return;
    }

    try {
      const nextHistory = await requestJson("/api/history", {
        method: "POST",
        body: JSON.stringify(nextEntry),
      });

      setHistory(normalizeEntries(nextHistory));
    } catch {
      setStorageMode("local");
      setHistory(addLatestEntry(historyItems, nextEntry));
    }
  }

  async function handleSearchResult(result) {
    if (!result?.weather || !result?.countryInfo) {
      return;
    }

    setWeather(result.weather);
    setCountryInfo(result.countryInfo);
    setPage("home");

    await saveHistoryEntry(buildSavedEntry(result.weather, result.countryInfo));
  }

  function openSavedEntry(entry) {
    setWeather(entry.weather);
    setCountryInfo(entry.countryInfo);
    setPage("home");
  }

  async function toggleFavorite() {
    if (!currentEntry) {
      return;
    }

    if (storageMode === "local") {
      setFavorites(
        isCurrentFavorite
          ? removeEntry(favoriteItems, currentEntry.id)
          : addLatestEntry(favoriteItems, currentEntry)
      );
      return;
    }

    try {
      const nextFavorites = isCurrentFavorite
        ? await requestJson(`/api/favorites/${encodeURIComponent(currentEntry.id)}`, {
            method: "DELETE",
          })
        : await requestJson("/api/favorites", {
            method: "POST",
            body: JSON.stringify(currentEntry),
          });

      setFavorites(normalizeEntries(nextFavorites));
    } catch {
      setStorageMode("local");
      setFavorites(
        isCurrentFavorite
          ? removeEntry(favoriteItems, currentEntry.id)
          : addLatestEntry(favoriteItems, currentEntry)
      );
    }
  }

  async function removeFavorite(id) {
    if (storageMode === "local") {
      setFavorites(removeEntry(favoriteItems, id));
      return;
    }

    try {
      const nextFavorites = await requestJson(
        `/api/favorites/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );

      setFavorites(normalizeEntries(nextFavorites));
    } catch {
      setStorageMode("local");
      setFavorites(removeEntry(favoriteItems, id));
    }
  }

  async function removeHistoryItem(id) {
    if (storageMode === "local") {
      setHistory(removeEntry(historyItems, id));
      return;
    }

    try {
      const nextHistory = await requestJson(`/api/history/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });

      setHistory(normalizeEntries(nextHistory));
    } catch {
      setStorageMode("local");
      setHistory(removeEntry(historyItems, id));
    }
  }

  async function clearHistory() {
    if (storageMode === "local") {
      setHistory([]);
      return;
    }

    try {
      const nextHistory = await requestJson("/api/history", {
        method: "DELETE",
      });

      setHistory(normalizeEntries(nextHistory));
    } catch {
      setStorageMode("local");
      setHistory([]);
    }
  }

  const backgroundClass = getBackground();

  return (
    <div className={`app-shell ${backgroundClass}`}>
      <Header
        setPage={setPage}
        page={page}
        favoritesCount={favoriteItems.length}
        historyCount={historyItems.length}
      />

      <main className="app-container">
        {page === "home" && (
          <section className="home-view">
            <WeatherSearch
              onSearchResult={handleSearchResult}
              quickSearches={QUICK_SEARCHES}
            />

            {currentEntry ? (
              <>
                <div className="result-summary">
                  <div>
                    <p className="eyebrow">Du ser på</p>
                    <h2>{currentEntry.label}</h2>
                    <p className="summary-text">Vær og land samlet på ett sted.</p>
                  </div>

                  <button className="secondary-button" onClick={toggleFavorite}>
                    {isCurrentFavorite
                      ? "Fjern fra favoritter"
                      : "Lagre i favoritter"}
                  </button>
                </div>

                <div className="results-grid">
                  <WeatherBox
                    data={weather}
                    isFavorite={isCurrentFavorite}
                    onToggleFavorite={toggleFavorite}
                  />
                  <CountryInfo info={countryInfo} />
                </div>
              </>
            ) : (
              <div className="empty-state">
                <h3>Søk for å komme i gang</h3>
                <p>
                  Prøv en by som <strong>Oslo</strong> eller et land som{" "}
                  <strong>Sverige</strong>.
                </p>
              </div>
            )}
          </section>
        )}

        {page === "favoritter" && (
          <section className="page-view">
            <div className="page-panel">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">Favoritter</p>
                  <h2>Lagrede steder</h2>
                  <p className="summary-text">Steder du vil tilbake til.</p>
                </div>

                <button className="ghost-button" onClick={() => setPage("home")}>
                  Til søk
                </button>
              </div>

              {favoriteItems.length > 0 ? (
                <div className="saved-grid">
                  {favoriteItems.map((entry) => (
                    <SavedLocationCard
                      key={entry.id}
                      entry={entry}
                      label="Favoritt"
                      openLabel="Åpne"
                      removeLabel="Fjern"
                      onOpen={openSavedEntry}
                      onRemove={removeFavorite}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <h3>Ingen favoritter ennå</h3>
                  <p>Lagre et sted fra forsiden, så dukker det opp her.</p>
                </div>
              )}
            </div>
          </section>
        )}

        {page === "historikk" && (
          <section className="page-view">
            <div className="page-panel">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">Historikk</p>
                  <h2>Dine siste søk</h2>
                  <p className="summary-text">Her finner du det du nylig har sett på.</p>
                </div>

                {historyItems.length > 0 && (
                  <button className="ghost-button" onClick={clearHistory}>
                    Tøm historikk
                  </button>
                )}
              </div>

              {historyItems.length > 0 ? (
                <div className="saved-grid">
                  {historyItems.map((entry) => (
                    <SavedLocationCard
                      key={entry.id}
                      entry={entry}
                      label="Sist søkt"
                      openLabel="Se igjen"
                      removeLabel="Fjern"
                      onOpen={openSavedEntry}
                      onRemove={removeHistoryItem}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <h3>Historikken er tom</h3>
                  <p>Start med et søk, så kommer det opp her.</p>
                </div>
              )}
            </div>
          </section>
        )}

        {page === "om" && (
          <section className="page-view">
            <div className="page-panel about-panel">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">Om</p>
                  <h2>En enkel side for vær og land</h2>
                </div>
              </div>

              <div className="about-grid">
                <div className="about-card">
                  <h3>Hva du kan gjøre</h3>
                  <p>Du kan sjekke vær, se litt landinfo og lagre steder du liker.</p>
                </div>
                <div className="about-card">
                  <h3>Enkelt å bruke</h3>
                  <p>Lite rot, korte tekster og tydelige kort gjør det lettere å finne fram.</p>
                </div>
                <div className="about-card">
                  <h3>For skolebruk</h3>
                  <p> en enkel og ryddig løsning i et studentprosjekt.</p>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
