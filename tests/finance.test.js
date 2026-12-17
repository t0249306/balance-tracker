import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidDate,
  normalizeDate,
  validateTransaction,
  calculateSummary,
  filterTransactions,
  getExpenseBreakdown
} from '../lib/finance.js';

const sample = [
  { id: 1, type: 'income', amount: 30000, category: 'Подработка', description: 'Сайт', date: '2026-12-01' },
  { id: 2, type: 'expense', amount: 2500, category: 'Продукты', description: 'Магазин', date: '2026-12-02' },
  { id: 3, type: 'expense', amount: 1500, category: 'Транспорт', description: 'Метро', date: '2026-12-03' },
  { id: 4, type: 'expense', amount: 1000, category: 'Продукты', description: 'Хлеб и молоко', date: '2026-12-04' }
];

describe('Расчет баланса и итогов', () => {
  it('корректно считает баланс, доходы и расходы', () => {
    const res = calculateSummary(sample);
    assert.equal(res.income, 30000);
    assert.equal(res.expense, 5000);
    assert.equal(res.balance, 25000);
  });

  it('возвращает отрицательный баланс при превышении расходов', () => {
    const res = calculateSummary([
      { type: 'income', amount: 1000 },
      { type: 'expense', amount: 2350.5 }
    ]);
    assert.equal(res.balance, -1350.5);
  });

  it('возвращает нули для пустого списка операций', () => {
    const res = calculateSummary([]);
    assert.deepEqual(res, { balance: 0, income: 0, expense: 0 });
  });
});

describe('Валидация операций и дат', () => {
  it('пропускает корректный расход и нормализует дату ДД.ММ.ГГГГ', () => {
    const res = validateTransaction({
      type: 'expense',
      amount: 450.5,
      category: 'Кафе',
      date: '15.12.2026',
      description: 'Кофе'
    });
    assert.equal(res.ok, true);
    assert.equal(res.data.date, '2026-12-15');
    assert.equal(res.data.amount, 450.5);
  });

  it('отклоняет нулевую, отрицательную и нечисловую сумму', () => {
    assert.equal(validateTransaction({ type: 'expense', amount: 0, category: 'Кафе', date: '2026-12-10' }).ok, false);
    assert.equal(validateTransaction({ type: 'expense', amount: -100, category: 'Кафе', date: '2026-12-10' }).ok, false);
    assert.equal(validateTransaction({ type: 'expense', amount: 'abc', category: 'Кафе', date: '2026-12-10' }).ok, false);
  });

  it('отклоняет неверный тип операции и пустую категорию', () => {
    assert.equal(validateTransaction({ type: 'transfer', amount: 500, category: 'Кафе', date: '2026-12-10' }).ok, false);
    assert.equal(validateTransaction({ type: 'expense', amount: 500, category: '', date: '2026-12-10' }).ok, false);
  });

  it('проверяет реальность календарной даты', () => {
    assert.equal(isValidDate('2026-12-17'), true);
    assert.equal(isValidDate('17.12.2026'), true);
    assert.equal(isValidDate('30.02.2026'), false);
    assert.equal(isValidDate('99.99.2026'), false);
    assert.equal(normalizeDate('05.01.2026'), '2026-01-05');
  });
});

describe('Фильтрация и структура расходов', () => {
  it('фильтрует операции по типу', () => {
    const expenses = filterTransactions(sample, { type: 'expense' });
    const incomes = filterTransactions(sample, { type: 'income' });
    assert.equal(expenses.length, 3);
    assert.equal(incomes.length, 1);
  });

  it('фильтрует по категории и ищет по тексту без учета регистра', () => {
    const byCat = filterTransactions(sample, { category: 'Продукты' });
    assert.equal(byCat.length, 2);

    const bySearch = filterTransactions(sample, { search: 'метро' });
    assert.equal(bySearch.length, 1);
    assert.equal(bySearch[0].id, 3);
  });

  it('считает доли расходов по категориям в порядке убывания', () => {
    const breakdown = getExpenseBreakdown(sample);
    assert.equal(breakdown.length, 2);
    assert.equal(breakdown[0].category, 'Продукты');
    assert.equal(breakdown[0].amount, 3500);
    assert.equal(breakdown[0].percent, 70);
    assert.equal(breakdown[1].category, 'Транспорт');
    assert.equal(breakdown[1].percent, 30);
  });
});

