const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'geladeira-coca-secret-2026';
const DB_FILE = path.join(__dirname, '../../../db.json');

function readDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return { admin: [], geladeiras: [] }; }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });

  let body = '';
  for await (const chunk of req.body) body += chunk;
  const data = JSON.parse(body || '{}');

  const { usuario, senha } = data;
  const db = readDb();
  const row = db.admin.find(a => a.usuario === usuario);

  if (!row) return res.status(401).json({ error: 'Usuário não encontrado' });
  if (!bcrypt.compareSync(senha, row.senha)) return res.status(401).json({ error: 'Senha incorreta' });

  const token = jwt.sign({ id: row.id, usuario: row.usuario }, JWT_SECRET, { expiresIn: '7d' });
  res.status(200).json({ token, usuario: row.usuario });
};
