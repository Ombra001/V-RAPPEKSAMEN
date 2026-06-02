import { useMemo, useState } from "react";
import americaCountries from "./americaCountries";
import { europeCountries } from "./europeCountries";
import { asiaCountries } from "./asiaCountries";
import { africaCountries } from "./africaCountries";
import { getCountryInfo } from "./getCountryInfo";

function convertArray(arr) {
  const obj = {};

  arr.forEach((country) => {
    obj[country.name.toLowerCase()] = country;
  });

  return obj;
}

function convertObject(obj) {
  const out = {};

  Object.values(obj).forEach((country) => {
    out[country.name.toLowerCase()] = {
      name: country.name,
      code: country.code,
      flag: country.flag,
    };
  });

  return out;
}

export default function WeatherSearch({ onSearchResult, quickSearches = [] }) {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState({
    type: "",
    text: "",
  });

  const allCountries = useMemo(
    () => ({
      ...convertArray(americaCountries),
      ...convertObject(europeCountries),
      ...convertObject(asiaCountries),
      ...convertObject(africaCountries),
    }),
    []
  );

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();

    if (!trimmed) {
      return quickSearches;
    }

    return quickSearches
      .filter((item) => item.toLowerCase().includes(trimmed))
      .slice(0, 6);
  }, [query, quickSearches]);

  async function fetchWeatherByQuery(searchTerm) {
    const apiKey = "29d1dfbbbdcb65bc3aef105608ce8a14";
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${searchTerm}&units=metric&appid=${apiKey}`;
    const res = await fetch(url);
    return res.json();
  }

  async function runSearch(rawQuery = query) {
    const trimmedQuery = rawQuery.trim();

    if (!trimmedQuery) {
      setFeedback({
        type: "error",
        text: "Skriv inn en by eller et land.",
      });
      return;
    }

    setIsLoading(true);
    setFeedback({ type: "", text: "" });

    try {
      const lower = trimmedQuery.toLowerCase();

      if (allCountries[lower]) {
        const country = allCountries[lower];
        const info = await getCountryInfo(country.code);
        const capital = info.capital || info.name;
        const weatherData = await fetchWeatherByQuery(capital);

        if (weatherData.cod !== 200) {
          throw new Error(`Fant landet, men fikk ikke hentet vær for ${capital}.`);
        }

        onSearchResult({
          weather: weatherData,
          countryInfo: info,
        });

        setQuery(trimmedQuery);
        setFeedback({ type: "", text: "" });

        return;
      }

      const data = await fetchWeatherByQuery(trimmedQuery);

      if (data.cod !== 200) {
        throw new Error("Fant ikke noe treff. Prøv et annet navn.");
      }

      const info = await getCountryInfo(data.sys.country);

      onSearchResult({
        weather: data,
        countryInfo: info,
      });

      setQuery(trimmedQuery);
      setFeedback({ type: "", text: "" });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error.message || "Noe gikk galt. Prøv igjen.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    runSearch();
  }

  return (
    <section className="search-panel">
      <div className="search-panel-copy">
        <h2>Finn vær og litt info om stedet.</h2>
      </div>

      <form className="search-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="By eller land"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Søk etter by eller land"
        />
        <button className="primary-button" type="submit" disabled={isLoading}>
          {isLoading ? "Laster..." : "Søk"}
        </button>
      </form>

      {feedback.text && (
        <p className={`search-feedback ${feedback.type}`}>{feedback.text}</p>
      )}

      <div className="quick-searches">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            className="quick-search-chip"
            onClick={() => runSearch(suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>
    </section>
  );
}
