export async function getCountryInfo(code) {
  const res = await fetch(`https://restcountries.com/v3.1/alpha/${code}`);
  const data = await res.json();
  const country = data[0];

  let languages = "Ukjent sprak";

  if (country.languages) {
    languages = Object.values(country.languages).join(", ");
  }

  if (country.cca2 === "PK") {
    languages = "Urdu";
  }

  return {
    name: country.name?.common || "Ukjent land",
    capital: country.capital ? country.capital[0] : country.name?.common || "Ukjent",
    population: country.population || 0,
    currency: country.currencies
      ? Object.values(country.currencies)[0].name
      : "Ukjent valuta",
    language: languages,
    region: country.region || "Ukjent verdensdel",
    flag: country.flags?.png || "",
  };
}
