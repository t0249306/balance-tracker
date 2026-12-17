import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, initDatabase } from './db/database.js';
import {
  validateTransaction,
  calculateSummary,
  filterTransactions,
  getExpenseBreakdown
} from './lib/finance.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const app = express();
const PORT = process.env.PORT || 3001;

app.set('trust proxy', 1);
initDatabase();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/transactions', (req, res) => {
  try {
    const allRows = db
      .prepare('SELECT * FROM transactions ORDER BY date DESC, id DESC')
      .all();

    const filtered = filterTransactions(allRows, {
      type: req.query.type || 'all',
      category: req.query.category || 'all',
      search: req.query.search || ''
    });

    const summary = calculateSummary(allRows);
    const breakdown = getExpenseBreakdown(allRows);

    res.json({
      transactions: filtered,
      summary,
      breakdown
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Не удалось загрузить операции' });
  }
});

app.post('/api/transactions', (req, res) => {
  try {
    const check = validateTransaction(req.body);
    if (!check.ok) {
      return res.status(400).json({ error: check.error });
    }

    const { type, amount, category, date, description } = check.data;
    const result = db
      .prepare(
        'INSERT INTO transactions (type, amount, category, description, date) VALUES (?, ?, ?, ?, ?)'
      )
      .run(type, amount, category, description, date);

    const created = db
      .prepare('SELECT * FROM transactions WHERE id = ?')
      .get(result.lastInsertRowid);

    res.status(201).json({ transaction: created });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при сохранении операции' });
  }
});

app.put('/api/transactions/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Операция не найдена' });
    }

    const check = validateTransaction(req.body);
    if (!check.ok) {
      return res.status(400).json({ error: check.error });
    }

    const { type, amount, category, date, description } = check.data;
    db.prepare(
      'UPDATE transactions SET type = ?, amount = ?, category = ?, description = ?, date = ? WHERE id = ?'
    ).run(type, amount, category, description, date, id);

    const updated = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id);
    res.json({ transaction: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при обновлении операции' });
  }
});

app.delete('/api/transactions/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Операция не найдена' });
    }

    db.prepare('DELETE FROM transactions WHERE id = ?').run(id);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при удалении операции' });
  }
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});

