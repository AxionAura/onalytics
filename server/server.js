const express = require('express');
const cors = require('cors');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 4000;
const DB_PATH = path.join(__dirname, 'analytics.db');

const db = new Database(DB_PATH);

// Init tables
db.exec(`
  CREATE TABLE IF NOT EXISTS sites (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS pageviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    site_id TEXT NOT NULL,
    path TEXT NOT NULL,
    referrer TEXT DEFAULT '',
    country TEXT DEFAULT '',
    device TEXT DEFAULT '',
    browser TEXT DEFAULT '',
    os TEXT DEFAULT '',
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (site_id) REFERENCES sites(id)
  );

  CREATE INDEX IF NOT EXISTS idx_pv_site ON pageviews(site_id);
  CREATE INDEX IF NOT EXISTS idx_pv_ts ON pageviews(timestamp);
`);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, '..', 'tracker')));

// Register a site (auto-creates on first hit)
function ensureSite(siteId) {
  const existing = db.prepare('SELECT id FROM sites WHERE id = ?').get(siteId);
  if (!existing) {
    db.prepare('INSERT INTO sites (id, name) VALUES (?, ?)').run(siteId, siteId);
  }
}

// POST /collect
app.post('/collect', (req, res) => {
  const { site_id, path: pagePath, referrer = '', country = '', device = '', browser = '', os = '' } = req.body;
  if (!site_id || !pagePath) return res.status(400).json({ error: 'site_id and path required' });

  ensureSite(site_id);

  db.prepare(`
    INSERT INTO pageviews (site_id, path, referrer, country, device, browser, os)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(site_id, pagePath, referrer, country, device, browser, os);

  res.json({ ok: true });
});

// GET /api/dashboard
app.get('/api/dashboard', (req, res) => {
  const { site_id, range = '24h' } = req.query;
  if (!site_id) return res.status(400).json({ error: 'site_id required' });

  ensureSite(site_id);

  let since;
  const now = new Date();
  switch (range) {
    case '7d': since = new Date(now - 7 * 86400000); break;
    case '30d': since = new Date(now - 30 * 86400000); break;
    default: since = new Date(now - 24 * 3600000); break;
  }

  const totalViews = db.prepare(
    'SELECT COUNT(*) as count FROM pageviews WHERE site_id = ? AND timestamp >= ?',
  ).get(site_id, since.toISOString()).count;

  const uniqueVisitors = db.prepare(
    `SELECT COUNT(DISTINCT strftime('%Y-%m-%d%H', timestamp) || device || os) as count
     FROM pageviews WHERE site_id = ? AND timestamp >= ?`,
  ).get(site_id, since.toISOString()).count;

  const topPages = db.prepare(
    'SELECT path, COUNT(*) as views FROM pageviews WHERE site_id = ? AND timestamp >= ? GROUP BY path ORDER BY views DESC LIMIT 10',
  ).all(site_id, since.toISOString());

  const topReferrers = db.prepare(
    "SELECT referrer, COUNT(*) as views FROM pageviews WHERE site_id = ? AND timestamp >= ? AND referrer != '' GROUP BY referrer ORDER BY views DESC LIMIT 10",
  ).all(site_id, since.toISOString());

  const byDevice = db.prepare(
    "SELECT device, COUNT(*) as views FROM pageviews WHERE site_id = ? AND timestamp >= ? GROUP BY device ORDER BY views DESC",
  ).all(site_id, since.toISOString());

  const byBrowser = db.prepare(
    "SELECT browser, COUNT(*) as views FROM pageviews WHERE site_id = ? AND timestamp >= ? GROUP BY browser ORDER BY views DESC",
  ).all(site_id, since.toISOString());

  const byOS = db.prepare(
    "SELECT os, COUNT(*) as views FROM pageviews WHERE site_id = ? AND timestamp >= ? GROUP BY os ORDER BY views DESC",
  ).all(site_id, since.toISOString());

  const viewsOverTime = db.prepare(`
    SELECT
      CASE
        WHEN ? = '30d' THEN strftime('%Y-%m-%d', timestamp)
        WHEN ? = '7d' THEN strftime('%Y-%m-%d', timestamp)
        ELSE strftime('%Y-%m-%d %H:00', timestamp)
      END as period,
      COUNT(*) as views
    FROM pageviews
    WHERE site_id = ? AND timestamp >= ?
    GROUP BY period
    ORDER BY period
  `).all(range, range, site_id, since.toISOString());

  res.json({
    totalViews,
    uniqueVisitors,
    topPages,
    topReferrers,
    byDevice,
    byBrowser,
    byOS,
    viewsOverTime,
  });
});

// GET /api/sites
app.get('/api/sites', (req, res) => {
  const sites = db.prepare('SELECT id, name, created_at FROM sites ORDER BY created_at ASC').all();
  res.json(sites);
});

// Serve tracker script at /onalytics.js
app.get('/onalytics.js', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'tracker', 'onalytics.js'));
});

app.listen(PORT, () => {
  console.log(`Onalytics dashboard running at http://localhost:${PORT}`);
});
