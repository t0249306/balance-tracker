export const EXPENSE_CATEGORIES = [
  'Продукты',
  'Транспорт',
  'Жильё и связь',
  'Кафе',
  'Здоровье',
  'Покупки',
  'Прочее'
];

export const INCOME_CATEGORIES = [
  'Зарплата',
  'Подработка',
  'Стипендия',
  'Подарки',
  'Прочее'
];

export function isValidDate(str) {
  if (typeof str !== 'string') return false;
  const val = str.trim();
  let year, month, day;

  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    [year, month, day] = val.split('-').map(Number);
  } else if (/^\d{2}\.\d{2}\.\d{4}$/.test(val)) {
    [day, month, year] = val.split('.').map(Number);
  } else {
    return false;
  }

  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const dt = new Date(year, month - 1, day);
  return dt.getFullYear() === year && dt.getMonth() === month - 1 && dt.getDate() === day;
}

export function normalizeDate(str) {
  const val = String(str || '').trim();
  if (/^\d{2}\.\d{2}\.\d{4}$/.test(val)) {
    const [d, m, y] = val.split('.');
    return `${y}-${m}-${d}`;
  }
  return val;
}

export function validateTransaction(input) {
  const type = String(input?.type || '').trim();
  const amount = Number(input?.amount);
  const category = String(input?.category || '').trim();
  const date = String(input?.date || '').trim();
  const description = String(input?.description || '').trim();

  if (type !== 'income' && type !== 'expense') {
    return { ok: false, error: 'Неверный тип операции' };
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Сумма должна быть больше нуля' };
  }

  if (amount > 100000000) {
    return { ok: false, error: 'Слишком большая сумма' };
  }

  if (category.length < 2) {
    return { ok: false, error: 'Выберите категорию' };
  }

  if (!isValidDate(date)) {
    return { ok: false, error: 'Укажите корректную дату' };
  }

  if (description.length > 140) {
    return { ok: false, error: 'Комментарий не должен превышать 140 символов' };
  }

  return {
    ok: true,
    error: '',
    data: {
      type,
      amount: Math.round(amount * 100) / 100,
      category,
      date: normalizeDate(date),
      description
    }
  };
}

export function calculateSummary(transactions) {
  let income = 0;
  let expense = 0;

  for (const item of transactions) {
    const val = Number(item.amount) || 0;
    if (item.type === 'income') {
      income += val;
    } else if (item.type === 'expense') {
      expense += val;
    }
  }

  income = Math.round(income * 100) / 100;
  expense = Math.round(expense * 100) / 100;
  const balance = Math.round((income - expense) * 100) / 100;

  return { balance, income, expense };
}

export function filterTransactions(transactions, filters = {}) {
  const type = filters.type || 'all';
  const category = filters.category || 'all';
  const query = String(filters.search || '').trim().toLowerCase();

  return transactions.filter((item) => {
    const okType = type === 'all' || item.type === type;
    const okCategory = category === 'all' || item.category === category;
    const okSearch =
      !query ||
      String(item.description || '').toLowerCase().includes(query) ||
      String(item.category || '').toLowerCase().includes(query);
    return okType && okCategory && okSearch;
  });
}

export function getExpenseBreakdown(transactions) {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const total = expenses.reduce((sum, t) => sum + Number(t.amount || 0), 0);

  if (total <= 0) {
    return [];
  }

  const map = new Map();
  for (const item of expenses) {
    const prev = map.get(item.category) || 0;
    map.set(item.category, prev + Number(item.amount || 0));
  }

  return Array.from(map.entries())
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount * 100) / 100,
      percent: Math.round((amount / total) * 100)
    }))
    .sort((a, b) => b.amount - a.amount);
}

