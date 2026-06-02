const navItems = [
  { id: "home", label: "Hjem" },
  { id: "favoritter", label: "Favoritter" },
  { id: "historikk", label: "Historikk" },
  { id: "om", label: "Om" },
];

export default function Header({ setPage, page, favoritesCount, historyCount }) {
  return (
    <header className="app-header">
      <div className="header-left">
        <h2>Vær & land</h2>
      </div>

      <nav className="header-nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={page === item.id ? "active" : ""}
            onClick={() => setPage(item.id)}
          >
            {item.label}
            {item.id === "favoritter" && favoritesCount > 0 && (
              <span className="nav-count">{favoritesCount}</span>
            )}
            {item.id === "historikk" && historyCount > 0 && (
              <span className="nav-count">{historyCount}</span>
            )}
          </button>
        ))}
      </nav>
    </header>
  );
}
