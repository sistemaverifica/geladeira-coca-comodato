const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_FILE = path.join(__dirname, '../../../db.json');

function readDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return { admin: [], geladeiras: [] }; }
}
function writeDb(d) { fs.writeFileSync(DB_FILE, JSON.stringify(d, null, 2)); }

let db = readDb();
if (!db.admin.find(a => a.usuario === 'admin')) {
  const hash = crypto.createHash('sha256').update('admin123').digest('hex');
  db.admin.push({ id: 1, usuario: 'admin', senha: hash });
  writeDb(db);
}

if (db.geladeiras.length === 0) {
  const seed = [
    ['Vertical 1 Porta', 'Compacta no espaço, alta na exposição.', 'R$ 300/mês', '5555933008395', '/assets/vertical-1-porta.jpg'],
    ['Vertical 2 Portas', 'Mais capacidade e variedade à vista.', 'R$ 300/mês', '5555933008395', '/assets/vertical-2-portas.jpg'],
    ['Vertical 3 Portas', 'Máxima exposição para grandes comércios.', 'R$ 300/mês', '5555933008395', '/assets/vertical-3-portas.jpg'],
    ['Compacta', 'Ideal para espaços pequenos.', 'R$ 300/mês', '5555933008395', '/assets/compacta.jpg'],
    ['Compacta Balcão', 'Modelo de balcão para atendimento.', 'R$ 300/mês', '5555933008395', '/assets/compacta-balcao.jpg'],
    ['Balcão Aberto', 'Exposição aberta para self-service.', 'R$ 300/mês', '5555933008395', '/assets/balcao-aberto.jpg'],
    ['Interior', 'Visão interna da exposição.', 'R$ 300/mês', '5555933008395', '/assets/interior.jpg']
  ];
  db.geladeiras = seed.map(([nome, descricao, preco, whatsapp, imagem], i) => ({
    id: i + 1, nome, descricao, preco, whatsapp, imagem, ativo: 1, criado_em: new Date().toISOString()
  }));
  writeDb(db);
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const url = req.url;
  const method = req.method;

  // Login
  if (url === '/api/auth/login' && method === 'POST') {
    let body = '';
    for await (const chunk of req.body) body += chunk;
    const data = JSON.parse(body || '{}');
    const { usuario, senha } = data;
    const d = readDb();
    const hash = crypto.createHash('sha256').update(senha).digest('hex');
    const row = d.admin.find(a => a.usuario === usuario && a.senha === hash);
    if (!row) return res.status(401).json({ error: 'Usuário ou senha inválidos' });
    return res.status(200).json({ token: 'admin-' + row.id, usuario: row.usuario });
  }

  // Geladeiras públicas
  if (url === '/api/geladeiras' && method === 'GET') {
    const d = readDb();
    const geladeiras = d.geladeiras.filter(g => g.ativo === 1).sort((a, b) => a.id - b.id);
    return res.status(200).json(geladeiras);
  }

  // Admin geladeiras
  if (url.startsWith('/api/admin/geladeiras')) {
    const d = readDb();

    if (method === 'GET') {
      return res.status(200).json(d.geladeiras.sort((a, b) => b.id - a.id));
    }

    if (method === 'POST') {
      let body = '';
      for await (const chunk of req.body) body += chunk;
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
    }

    if (method === 'PUT') {
      let body = '';
      for await (const chunk of req.body) body += chunk;
      const data = JSON.parse(body || '{}');
      const id = Number(data.id || req.query.id);
      const idx = d.geladeiras.findIndex(g => g.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Não encontrada' });
      d.geladeiras[idx] = { ...d.geladeiras[idx], ...data };
      writeDb(d);
      return res.status(200).json(d.geladeiras[idx]);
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

  res.status(404).json({ error: 'Not found' });
};
