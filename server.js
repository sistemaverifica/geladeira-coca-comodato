const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'geladeira-coca-secret-2026';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Arquivo JSON como banco
const DB_FILE = path.join(__dirname, 'db.json');
function readDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return { admin: [], geladeiras: [] }; }
}
function writeDb(d) { fs.writeFileSync(DB_FILE, JSON.stringify(d, null, 2)); }

// Admin padrão
let db = readDb();
if (!db.admin.find(a => a.usuario === 'admin')) {
  db.admin.push({ id: 1, usuario: 'admin', senha: bcrypt.hashSync('admin123', 10) });
  writeDb(db);
}

// Seed inicial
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

// Middleware auth
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token necessário' });
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Token inválido' });
    req.user = user;
    next();
  });
}

// Públicas
app.get('/api/geladeiras', (req, res) => {
  res.json(db.geladeiras.filter(g => g.ativo === 1).sort((a, b) => a.id - b.id));
});

app.post('/api/auth/login', (req, res) => {
  const { usuario, senha } = req.body;
  const row = db.admin.find(a => a.usuario === usuario);
  if (!row) return res.status(401).json({ error: 'Usuário não encontrado' });
  if (!bcrypt.compareSync(senha, row.senha)) return res.status(401).json({ error: 'Senha incorreta' });
  const token = jwt.sign({ id: row.id, usuario: row.usuario }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, usuario: row.usuario });
});

// Admin
app.get('/api/admin/geladeiras', authenticateToken, (req, res) => {
  res.json(db.geladeiras.sort((a, b) => b.id - a.id));
});

app.post('/api/admin/geladeiras', authenticateToken, (req, res) => {
  const { nome, descricao, preco, whatsapp, imagem, ativo } = req.body;
  if (!nome) return res.status(400).json({ error: 'Nome é obrigatório' });
  const nova = { id: Date.now(), nome, descricao: descricao || '', preco: preco || '', whatsapp: whatsapp || '', imagem: imagem || '', ativo: ativo !== undefined ? ativo : 1, criado_em: new Date().toISOString() };
  db.geladeiras.push(nova);
  writeDb(db);
  res.json(nova);
});

app.put('/api/admin/geladeiras/:id', authenticateToken, (req, res) => {
  const id = Number(req.params.id);
  const { nome, descricao, preco, whatsapp, imagem, ativo } = req.body;
  const idx = db.geladeiras.findIndex(g => g.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Não encontrada' });
  db.geladeiras[idx] = { ...db.geladeiras[idx], nome, descricao, preco, whatsapp, imagem, ativo: ativo !== undefined ? ativo : 1 };
  writeDb(db);
  res.json(db.geladeiras[idx]);
});

app.delete('/api/admin/geladeiras/:id', authenticateToken, (req, res) => {
  const id = Number(req.params.id);
  const idx = db.geladeiras.findIndex(g => g.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Não encontrada' });
  db.geladeiras.splice(idx, 1);
  writeDb(db);
  res.json({ mensagem: 'Excluída' });
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

// Upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, 'public/uploads')),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });
app.post('/api/admin/upload', authenticateToken, upload.single('imagem'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nenhuma imagem' });
  res.json({ url: '/uploads/' + req.file.filename });
});

if (!fs.existsSync(path.join(__dirname, 'public/uploads'))) {
  fs.mkdirSync(path.join(__dirname, 'public/uploads'), { recursive: true });
}

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor rodando na porta ${PORT}`);
  });
}

module.exports = app;

