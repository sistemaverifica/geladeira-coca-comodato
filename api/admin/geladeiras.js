const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'geladeira-coca-secret-2026';
const DB_FILE = path.join(__dirname, '../../../db.json');

function readDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return { geladeiras: [] }; }
}
function writeDb(d) { fs.writeFileSync(DB_FILE, JSON.stringify(d, null, 2)); }

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token necessário' });

  try {
    jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(403).json({ error: 'Token inválido' });
  }

  const db = readDb();

  if (req.method === 'GET') {
    return res.status(200).json(db.geladeiras.sort((a, b) => b.id - a.id));
  }

  if (req.method === 'POST') {
    let body = '';
    for await (const chunk of req.body) body += chunk;
    const data = JSON.parse(body || '{}');

    if (!data.nome) return res.status(400).json({ error: 'Nome é obrigatório' });

    const nova = {
      id: Date.now(),
      nome: data.nome,
      descricao: data.descricao || '',
      preco: data.preco || '',
      whatsapp: data.whatsapp || '',
      imagem: data.imagem || '',
      ativo: data.ativo !== undefined ? data.ativo : 1,
      criado_em: new Date().toISOString()
    };
    db.geladeiras.push(nova);
    writeDb(db);
    return res.status(200).json(nova);
  }

  if (req.method === 'PUT') {
    let body = '';
    for await (const chunk of req.body) body += chunk;
    const data = JSON.parse(body || '{}');

    const id = Number(req.query.id);
    const idx = db.geladeiras.findIndex(g => g.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Não encontrada' });

    db.geladeiras[idx] = { ...db.geladeiras[idx], ...data };
    writeDb(db);
    return res.status(200).json(db.geladeiras[idx]);
  }

  if (req.method === 'DELETE') {
    const id = Number(req.query.id);
    const idx = db.geladeiras.findIndex(g => g.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Não encontrada' });

    db.geladeiras.splice(idx, 1);
    writeDb(db);
    return res.status(200).json({ mensagem: 'Excluída' });
  }
};
