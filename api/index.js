const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'geladeira-coca-secret-2026';
const DB_FILE = path.join(__dirname, '../../../db.json');

function readDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return { admin: [], geladeiras: [] }; }
}
function writeDb(d) { fs.writeFileSync(DB_FILE, JSON.stringify(d, null, 2)); }

let db = readDb();
if (!db.admin.find(a => a.usuario === 'admin')) {
  db.admin.push({ id: 1, usuario: 'admin', senha: bcrypt.hashSync('admin123', 10) });
  writeDb(db);
}

if (db.geladeiras.length === 0) {
  const seed = [
    ['Vertical 1 Porta', 'Compacta no espaço, alta na exposição. Ideal para bares, lanchonetes e mercearias.', 'R$ 300/mês', '5555933008395', '/assets/vertical-1-porta.jpg'],
    ['Vertical 2 Portas', 'Mais capacidade e variedade à vista. Perfeita para mercadinhos e conveniências.', 'R$ 300/mês', '5555933008395', '/assets/vertical-2-portas.jpg'],
    ['Vertical 3 Portas', 'Máxima exposição para grandes comércios e supermercados.', 'R$ 300/mês', '5555933008395', '/assets/vertical-3-portas.jpg'],
    ['Compacta', 'Ideal para espaços pequenos que precisam de bebidas sempre geladas.', 'R$ 300/mês', '5555933008395', '/assets/compacta.jpg'],
    ['Compacta Balcão', 'Modelo de balcão para balcões de atendimento e lanchonetes.', 'R$ 300/mês', '5555933008395', '/assets/compacta-balcao.jpg'],
    ['Balcão Aberto', 'Exposição aberta para self-service e maior rotatividade de produtos.', 'R$ 300/mês', '5555933008395', '/assets/balcao-aberto.jpg'],
    ['Interior', 'Visão interna da exposição com bebidas organizadas e geladas.', 'R$ 300/mês', '5555933008395', '/assets/interior.jpg']
  ];
  db.geladeiras = seed.map(([nome, descricao, preco, whatsapp, imagem], i) => ({
    id: i + 1, nome, descricao, preco, whatsapp, imagem, ativo: 1, criado_em: new Date().toISOString()
  }));
  writeDb(db);
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath);
  const mime = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
  }[ext] || 'text/plain';
  try {
    const content = fs.readFileSync(filePath);
    res.setHeader('Content-Type', mime);
    res.status(200).end(content);
  } catch {
    res.status(404).end('Not found');
  }
}

function getBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

module.exports = async (req, res) => {
  const url = req.url;
  const method = req.method;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (method === 'OPTIONS') return res.status(200).end();

  // API: login
  if (url === '/api/auth/login' && method === 'POST') {
    try {
      const body = await getBody(req);
      const data = JSON.parse(body || '{}');
      const { usuario, senha } = data;
      const d = readDb();
      const row = d.admin.find(a => a.usuario === usuario);
      if (!row) return res.status(401).json({ error: 'Usuário não encontrado' });
      if (!bcrypt.compareSync(senha, row.senha)) return res.status(401).json({ error: 'Senha incorreta' });
      const token = jwt.sign({ id: row.id, usuario: row.usuario }, JWT_SECRET, { expiresIn: '7d' });
      return res.status(200).json({ token, usuario: row.usuario });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  // API: geladeiras públicas
  if (url === '/api/geladeiras' && method === 'GET') {
    const d = readDb();
    const geladeiras = d.geladeiras.filter(g => g.ativo === 1).sort((a, b) => a.id - b.id);
    return res.status(200).json(geladeiras);
  }

  // API: admin geladeiras
  if (url.startsWith('/api/admin/geladeiras') || url === '/api/admin/geladeiras') {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Token necessário' });
    try { jwt.verify(token, JWT_SECRET); } catch { return res.status(403).json({ error: 'Token inválido' }); }
    const d = readDb();

    if (method === 'GET') {
      return res.status(200).json(d.geladeiras.sort((a, b) => b.id - a.id));
    }
    if (method === 'POST') {
      try {
        const body = await getBody(req);
        const data = JSON.parse(body || '{}');
        if (!data.nome) return res.status(400).json({ error: 'Nome é obrigatório' });
        const nova = {
          id: Date.now(), nome: data.nome, descricao: data.descricao || '',
          preco: data.preco || '', whatsapp: data.whatsapp || '',
          imagem: data.imagem || '', ativo: data.ativo !== undefined ? data.ativo : 1,
          criado_em: new Date().toISOString()
        };
        d.geladeiras.push(nova);
        writeDb(d);
        return res.status(200).json(nova);
      } catch (e) {
        return res.status(500).json({ error: e.message });
      }
    }
    if (method === 'PUT') {
      try {
        const body = await getBody(req);
        const data = JSON.parse(body || '{}');
        const id = Number(data.id || req.query.id);
        const idx = d.geladeiras.findIndex(g => g.id === id);
        if (idx === -1) return res.status(404).json({ error: 'Não encontrada' });
        d.geladeiras[idx] = { ...d.geladeiras[idx], ...data };
        writeDb(d);
        return res.status(200).json(d.geladeiras[idx]);
      } catch (e) {
        return res.status(500).json({ error: e.message });
      }
    }
    if (method === 'DELETE') {
      const id = Number(req.query.id);
      const idx = d.geladeiras.findIndex(g => g.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Não encontrada' });
      d.geladeiras.splice(idx, 1);
      writeDb(d);
      return res.status(200).json({ mensagem: 'Excluída' });
    }
  }

  // Arquivos estáticos
  if (method === 'GET') {
    const publicPath = path.join(__dirname, '..');
    let filePath;
    if (url === '/' || url === '') {
      filePath = path.join(publicPath, 'index.html');
    } else if (url === '/admin') {
      filePath = path.join(publicPath, 'admin.html');
    } else {
      filePath = path.join(publicPath, url);
    }
    sendFile(res, filePath);
    return;
  }

  res.status(404).json({ error: 'Not found' });
};
