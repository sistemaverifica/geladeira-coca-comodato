const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '../../../db.json');

function readDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return { geladeiras: [] }; }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método não permitido' });

  const db = readDb();
  const geladeiras = db.geladeiras
    .filter(g => g.ativo === 1)
    .sort((a, b) => a.id - b.id);

  res.status(200).json(geladeiras);
};
