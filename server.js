const express = require('express');
const Database = require('better-sqlite3');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ACCESS_CODE = process.env.ACCESS_CODE || '20042904';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database setup
const db = new Database('/data/locations.db');
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS locations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    note TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const insertStmt = db.prepare('INSERT INTO locations (lat, lng, note) VALUES (?, ?, ?)');
const selectAllStmt = db.prepare('SELECT * FROM locations ORDER BY created_at ASC');
const selectLastStmt = db.prepare('SELECT * FROM locations ORDER BY created_at DESC LIMIT 1');

// Get all locations
app.get('/api/locations', (req, res) => {
  const locations = selectAllStmt.all();
  res.json(locations);
});

// Add a new location (requires code)
app.post('/api/locations', (req, res) => {
  const { lat, lng, note, code } = req.body;

  if (code !== ACCESS_CODE) {
    return res.status(403).json({ error: 'Código incorrecto' });
  }

  if (lat == null || lng == null) {
    return res.status(400).json({ error: 'Faltan coordenadas' });
  }

  const result = insertStmt.run(lat, lng, note || '');
  const location = db.prepare('SELECT * FROM locations WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(location);
});

// Delete a location (requires code)
app.delete('/api/locations/:id', (req, res) => {
  const { code } = req.body;
  if (code !== ACCESS_CODE) {
    return res.status(403).json({ error: 'Código incorrecto' });
  }
  db.prepare('DELETE FROM locations WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
