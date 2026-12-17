import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, 'balance.db');

if (!fs.existsSync(__dirname)) {
  fs.mkdirSync(__dirname, { recursive: true });
}

export const db = new DatabaseSync(dbPath);

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      description TEXT DEFAULT '',
      date TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const { cnt } = db.prepare('SELECT COUNT(*) AS cnt FROM transactions').get();
  if (cnt === 0) {
    const insert = db.prepare(`
      INSERT INTO transactions (type, amount, category, description, date)
      VALUES (?, ?, ?, ?, ?)
    `);

    const seed = [
      ['income', 32000, 'Подработка', 'Верстка лендинга', '2026-12-05'],
      ['income', 4800, 'Стипендия', 'За декабрь', '2026-12-10'],
      ['expense', 2450, 'Продукты', 'Пятёрочка', '2026-12-11'],
      ['expense', 1200, 'Транспорт', 'Проездной на месяц', '2026-12-12'],
      ['expense', 750, 'Жильё и связь', 'Домашний интернет', '2026-12-14'],
      ['expense', 480, 'Кафе', 'Обед возле колледжа', '2026-12-16']
    ];

    for (const row of seed) {
      insert.run(...row);
    }
  }
}

