export default function CountryInfo({ info }) {
  return (
    <article className="country-card">
      <div className="card-top-row">
        <div>
          <p className="card-kicker">Landinfo</p>
          <h2>{info.name}</h2>
        </div>

        <img className="country-flag" src={info.flag} alt={`Flagget til ${info.name}`} />
      </div>

      <div className="country-details">
        <div className="detail-row">
          <span>Hovedstad</span>
          <strong>{info.capital}</strong>
        </div>
        <div className="detail-row">
          <span>Verdensdel</span>
          <strong>{info.region}</strong>
        </div>
        <div className="detail-row">
          <span>Valuta</span>
          <strong>{info.currency}</strong>
        </div>
        <div className="detail-row">
          <span>Befolkning</span>
          <strong>{Number(info.population).toLocaleString("nb-NO")}</strong>
        </div>
        <div className="detail-row">
          <span>Språk</span>
          <strong>{info.language}</strong>
        </div>
      </div>
    </article>
  );
}
