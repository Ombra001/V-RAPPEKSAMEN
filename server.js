const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const PORT = 3001;
const MAX_ITEMS = 8;
const dataDirectory = path.join(__dirname, "data");
const databasePath = path.join(dataDirectory, "vaerapp.db");

fs.mkdirSync(dataDirectory, { recursive: true });

const database = new DatabaseSync(databasePath);

database.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS favorites (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    saved_at TEXT NOT NULL,
    payload TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS history (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    saved_at TEXT NOT NULL,
    payload TEXT NOT NULL
  );
`);

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  });
  res.end(JSON.stringify(payload));
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
    });

    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Ugyldig JSON-data."));
      }
    });

    req.on("error", () => {
      reject(new Error("Klarte ikke a lese request body."));
    });
  });
}

function validateEntry(entry) {
  if (
    !entry ||
    typeof entry.id !== "string" ||
    typeof entry.label !== "string" ||
    !entry.weather ||
    !entry.countryInfo
  ) {
    throw new Error("Ugyldig lagringsdata.");
  }
}

function readCollection(tableName) {
  const rows = database
    .prepare(`SELECT payload FROM ${tableName} ORDER BY saved_at DESC`)
    .all();

  return rows.map((row) => JSON.parse(row.payload));
}

function upsertEntry(tableName, entry) {
  const savedAt = entry.savedAt || new Date().toISOString();
  const cleanEntry = {
    ...entry,
    savedAt,
  };

  database
    .prepare(
      `INSERT INTO ${tableName} (id, label, saved_at, payload)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         label = excluded.label,
         saved_at = excluded.saved_at,
         payload = excluded.payload`
    )
    .run(cleanEntry.id, cleanEntry.label, cleanEntry.savedAt, JSON.stringify(cleanEntry));

  database
    .prepare(
      `DELETE FROM ${tableName}
       WHERE id NOT IN (
         SELECT id FROM ${tableName}
         ORDER BY saved_at DESC
         LIMIT ?
       )`
    )
    .run(MAX_ITEMS);

  return readCollection(tableName);
}

function deleteEntry(tableName, id) {
  database.prepare(`DELETE FROM ${tableName} WHERE id = ?`).run(id);
  return readCollection(tableName);
}

function clearCollection(tableName) {
  database.prepare(`DELETE FROM ${tableName}`).run();
  return [];
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === "OPTIONS") {
    sendJson(res, 200, { ok: true });
    return;
  }

  try {
    if (url.pathname === "/api/health" && req.method === "GET") {
      sendJson(res, 200, { ok: true, databasePath });
      return;
    }

    if (url.pathname === "/api/favorites" && req.method === "GET") {
      sendJson(res, 200, readCollection("favorites"));
      return;
    }

    if (url.pathname === "/api/favorites" && req.method === "POST") {
      const entry = await parseJsonBody(req);
      validateEntry(entry);
      sendJson(res, 200, upsertEntry("favorites", entry));
      return;
    }

    if (url.pathname.startsWith("/api/favorites/") && req.method === "DELETE") {
      const id = decodeURIComponent(url.pathname.replace("/api/favorites/", ""));
      sendJson(res, 200, deleteEntry("favorites", id));
      return;
    }

    if (url.pathname === "/api/history" && req.method === "GET") {
      sendJson(res, 200, readCollection("history"));
      return;
    }

    if (url.pathname === "/api/history" && req.method === "POST") {
      const entry = await parseJsonBody(req);
      validateEntry(entry);
      sendJson(res, 200, upsertEntry("history", entry));
      return;
    }

    if (url.pathname === "/api/history" && req.method === "DELETE") {
      sendJson(res, 200, clearCollection("history"));
      return;
    }

    if (url.pathname.startsWith("/api/history/") && req.method === "DELETE") {
      const id = decodeURIComponent(url.pathname.replace("/api/history/", ""));
      sendJson(res, 200, deleteEntry("history", id));
      return;
    }

    sendJson(res, 404, { error: "Fant ikke endpoint." });
  } catch (error) {
    sendJson(res, 500, { error: error.message || "Ukjent serverfeil." });
  }
});

server.listen(PORT, () => {
  console.log(`SQLite API kjorer pa http://localhost:${PORT}`);
  console.log(`Databasefil: ${databasePath}`);
});
