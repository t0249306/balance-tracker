const EXPENSE_CATEGORIES = [
  'Продукты',
  'Транспорт',
  'Жильё и связь',
  'Кафе',
  'Здоровье',
  'Покупки',
  'Прочее'
];

const INCOME_CATEGORIES = [
  'Зарплата',
  'Подработка',
  'Стипендия',
  'Подарки',
  'Прочее'
];

const CATEGORY_COLORS = [
  '#2563eb',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#64748b'
];

const state = {
  filterType: 'all',
  filterCategory: 'all',
  filterSearch: '',
  formType: 'expense',
  editingId: null
};

const balanceTotalEl = document.getElementById('balance-total');
const incomeTotalEl = document.getElementById('income-total');
const expenseTotalEl = document.getElementById('expense-total');
const breakdownSectionEl = document.getElementById('breakdown-section');
const breakdownBarEl = document.getElementById('breakdown-bar');
const breakdownListEl = document.getElementById('breakdown-list');
const txListEl = document.getElementById('tx-list');
const filterSearchEl = document.getElementById('filter-search');
const filterCategoryEl = document.getElementById('filter-category');
const formTitleEl = document.getElementById('form-title');
const formAlertEl = document.getElementById('form-alert');
const txFormEl = document.getElementById('tx-form');
const txIdEl = document.getElementById('tx-id');
const txAmountEl = document.getElementById('tx-amount');
const txCategoryEl = document.getElementById('tx-category');
const txDateEl = document.getElementById('tx-date');
const txDescEl = document.getElementById('tx-desc');
const errAmountEl = document.getElementById('err-amount');
const errDateEl = document.getElementById('err-date');
const formSubmitBtn = document.getElementById('form-submit-btn');
const formCancelBtn = document.getElementById('form-cancel-btn');
const formPanelEl = document.getElementById('form-panel');

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatMoney(value) {
  const num = Number(value) || 0;
  return num.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' ₽';
}

function formatDateRu(isoDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}

function getTodayRu() {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  return `${d}.${m}.${y}`;
}

function isValidDateInput(str) {
  const val = str.trim();
  let day, month, year;
  if (/^\d{2}\.\d{2}\.\d{4}$/.test(val)) {
    [day, month, year] = val.split('.').map(Number);
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    [year, month, day] = val.split('-').map(Number);
  } else {
    return false;
  }
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(year, month - 1, day);
  return dt.getFullYear() === year && dt.getMonth() === month - 1 && dt.getDate() === day;
}

function showAlert(msg, isError = false) {
  formAlertEl.textContent = msg;
  formAlertEl.className = `alert ${isError ? 'error' : 'success'}`;
  setTimeout(() => formAlertEl.classList.add('hidden'), 3000);
}

function renderCategorySelects(selectedCategory = null) {
  const list = state.formType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  txCategoryEl.innerHTML = list
    .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
    .join('');

  if (selectedCategory && list.includes(selectedCategory)) {
    txCategoryEl.value = selectedCategory;
  }
}

function populateFilterCategories() {
  const all = [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])];
  filterCategoryEl.innerHTML =
    '<option value="all">Все категории</option>' +
    all.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
}

function setFormType(type, selectedCategory = null) {
  state.formType = type;
  document.querySelectorAll('.switch-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.txType === type);
  });
  renderCategorySelects(selectedCategory);
}

function resetForm() {
  state.editingId = null;
  txIdEl.value = '';
  txAmountEl.value = '';
  txDescEl.value = '';
  txDateEl.value = getTodayRu();
  errAmountEl.textContent = '';
  errDateEl.textContent = '';
  txAmountEl.classList.remove('is-invalid');
  txDateEl.classList.remove('is-invalid');
  formTitleEl.textContent = 'Добавить операцию';
  formSubmitBtn.textContent = 'Добавить';
  formCancelBtn.classList.add('hidden');
  setFormType('expense');
}

function renderSummary(summary) {
  balanceTotalEl.textContent = formatMoney(summary.balance);
  balanceTotalEl.classList.toggle('negative', summary.balance < 0);
  incomeTotalEl.textContent = `+${formatMoney(summary.income)}`;
  expenseTotalEl.textContent = `-${formatMoney(summary.expense)}`;
}

function renderBreakdown(breakdown) {
  if (!breakdown || breakdown.length === 0) {
    breakdownSectionEl.classList.add('hidden');
    return;
  }
  breakdownSectionEl.classList.remove('hidden');

  breakdownBarEl.innerHTML = breakdown
    .map((item, idx) => {
      const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
      return `<div class="breakdown-seg" style="width: ${item.percent}%; background-color: ${color};" title="${escapeHtml(item.category)}: ${formatMoney(item.amount)}"></div>`;
    })
    .join('');

  breakdownListEl.innerHTML = breakdown
    .map((item, idx) => {
      const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
      return `
        <div class="legend-item">
          <span class="legend-swatch" style="background-color: ${color};"></span>
          <span>${escapeHtml(item.category)}</span>
          <span class="legend-sum">${formatMoney(item.amount)}</span>
        </div>
      `;
    })
    .join('');
}

function renderTransactions(transactions) {
  if (!transactions || transactions.length === 0) {
    txListEl.innerHTML = '<div class="empty-state">Операций пока нет</div>';
    return;
  }

  txListEl.innerHTML = transactions
    .map((tx) => {
      const sign = tx.type === 'income' ? '+' : '-';
      const title = tx.description ? `${tx.category} (${tx.description})` : tx.category;
      return `
        <div class="tx-row">
          <div class="tx-info">
            <div class="tx-title">${escapeHtml(title)}</div>
            <div class="tx-sub">${escapeHtml(formatDateRu(tx.date))}</div>
          </div>
          <div class="tx-right">
            <span class="tx-amount ${tx.type}">${sign}${formatMoney(tx.amount)}</span>
            <div class="tx-actions">
              <button
                type="button"
                class="link-btn edit-tx-btn"
                data-id="${tx.id}"
                data-type="${tx.type}"
                data-amount="${tx.amount}"
                data-category="${escapeHtml(tx.category)}"
                data-date="${escapeHtml(tx.date)}"
                data-desc="${escapeHtml(tx.description || '')}"
              >Изменить</button>
              <button type="button" class="link-btn danger del-tx-btn" data-id="${tx.id}">Удалить</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  txListEl.querySelectorAll('.edit-tx-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.editingId = Number(btn.dataset.id);
      txIdEl.value = btn.dataset.id;
      setFormType(btn.dataset.type, btn.dataset.category);
      txAmountEl.value = btn.dataset.amount;
      txDateEl.value = formatDateRu(btn.dataset.date);
      txDescEl.value = btn.dataset.desc;
      formTitleEl.textContent = 'Редактирование операции';
      formSubmitBtn.textContent = 'Обновить';
      formCancelBtn.classList.remove('hidden');
      formPanelEl.scrollIntoView({ behavior: 'smooth' });
    });
  });

  txListEl.querySelectorAll('.del-tx-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const res = await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
      if (res.ok) {
        if (state.editingId === id) {
          resetForm();
        }
        loadData();
      }
    });
  });
}

async function loadData() {
  const params = new URLSearchParams({
    type: state.filterType,
    category: state.filterCategory,
    search: state.filterSearch
  });

  try {
    const res = await fetch(`/api/transactions?${params.toString()}`);
    const data = await res.json();
    if (!res.ok) {
      txListEl.innerHTML = '<div class="empty-state">Не удалось загрузить операции. Обновите страницу.</div>';
      return;
    }
    renderSummary(data.summary);
    renderBreakdown(data.breakdown);
    renderTransactions(data.transactions);
  } catch {
    txListEl.innerHTML = '<div class="empty-state">Нет связи с сервером. Обновите страницу.</div>';
  }
}

document.querySelectorAll('.switch-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    setFormType(btn.dataset.txType);
  });
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.filterType = btn.dataset.type;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    loadData();
  });
});

filterCategoryEl.addEventListener('change', (e) => {
  state.filterCategory = e.target.value;
  loadData();
});

filterSearchEl.addEventListener('input', (e) => {
  state.filterSearch = e.target.value;
  loadData();
});

txDateEl.addEventListener('input', (e) => {
  if (e.inputType === 'deleteContentBackward') {
    if (txDateEl.value.endsWith('.')) {
      txDateEl.value = txDateEl.value.slice(0, -1);
    }
  } else if (!txDateEl.value.includes('-')) {
    const digits = txDateEl.value.replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 2) txDateEl.value = digits;
    else if (digits.length <= 4) txDateEl.value = digits.slice(0, 2) + '.' + digits.slice(2);
    else txDateEl.value = digits.slice(0, 2) + '.' + digits.slice(2, 4) + '.' + digits.slice(4);
  }
  errDateEl.textContent = '';
  txDateEl.classList.remove('is-invalid');
});

txAmountEl.addEventListener('input', () => {
  errAmountEl.textContent = '';
  txAmountEl.classList.remove('is-invalid');
});

formCancelBtn.addEventListener('click', resetForm);

txFormEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  errAmountEl.textContent = '';
  errDateEl.textContent = '';

  const amountVal = Number(txAmountEl.value);
  const dateVal = txDateEl.value.trim();
  let valid = true;

  if (!Number.isFinite(amountVal) || amountVal <= 0) {
    errAmountEl.textContent = 'Введите сумму больше 0';
    txAmountEl.classList.add('is-invalid');
    valid = false;
  }

  if (!isValidDateInput(dateVal)) {
    errDateEl.textContent = 'Формат ДД.ММ.ГГГГ';
    txDateEl.classList.add('is-invalid');
    valid = false;
  }

  if (!valid) return;

  const payload = {
    type: state.formType,
    amount: amountVal,
    category: txCategoryEl.value,
    date: dateVal,
    description: txDescEl.value.trim()
  };

  const url = state.editingId ? `/api/transactions/${state.editingId}` : '/api/transactions';
  const method = state.editingId ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      showAlert(data.error || 'Не удалось сохранить операцию', true);
      return;
    }

    const wasEdit = Boolean(state.editingId);
    resetForm();
    showAlert(wasEdit ? 'Операция обновлена' : 'Операция добавлена');
    loadData();
  } catch {
    showAlert('Ошибка соединения с сервером', true);
  }
});

populateFilterCategories();
resetForm();
loadData();

