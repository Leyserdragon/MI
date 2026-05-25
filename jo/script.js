// ============================
// Configuración inicial
// ============================
const APP_NAME = 'AhorraMás Pro';
const STORAGE_KEY = 'ahorramas_pro_state_v1';
const APP_VERSION = '1.0.0';

// Credenciales de login
const VALID_USERNAME = 'Jonathan Castillo';
const VALID_PASSWORD = 'AlfaDRagon3';
const SESSION_KEY = 'ahorramas_session_auth';

const CURRENCY_OPTIONS = {
    USD: { locale: 'en-US', currency: 'USD', label: 'USD - Dólar estadounidense' },
    EUR: { locale: 'es-ES', currency: 'EUR', label: 'EUR - Euro' },
    MXN: { locale: 'es-MX', currency: 'MXN', label: 'MXN - Peso mexicano' },
    COP: { locale: 'es-CO', currency: 'COP', label: 'COP - Peso colombiano' },
    ARS: { locale: 'es-AR', currency: 'ARS', label: 'ARS - Peso argentino' },
    NIO: { locale: 'es-NI', currency: 'NIO', label: 'NIO - Córdoba nicaragüense' }
};

const DEFAULT_ACCOUNTS = [
    { id: 'acc_cash', name: 'Efectivo', type: 'cash', initialBalance: 0, locked: true },
    { id: 'acc_bank', name: 'Banco', type: 'bank', initialBalance: 0, locked: true },
    { id: 'acc_card', name: 'Tarjeta', type: 'card', initialBalance: 0, locked: true },
    { id: 'acc_save', name: 'Ahorro', type: 'savings', initialBalance: 0, locked: true }
];

const DEFAULT_CATEGORIES = [
    { id: 'cat_hogar', name: 'Hogar', type: 'expense', locked: true },
    { id: 'cat_alimentacion', name: 'Alimentación', type: 'expense', locked: true },
    { id: 'cat_transporte', name: 'Transporte', type: 'expense', locked: true },
    { id: 'cat_salud', name: 'Salud', type: 'expense', locked: true },
    { id: 'cat_educacion', name: 'Educación', type: 'expense', locked: true },
    { id: 'cat_ocio', name: 'Ocio', type: 'expense', locked: true },
    { id: 'cat_suscripciones', name: 'Suscripciones', type: 'expense', locked: true },
    { id: 'cat_servicios', name: 'Servicios', type: 'expense', locked: true },
    { id: 'cat_ahorro', name: 'Ahorro', type: 'expense', locked: true },
    { id: 'cat_salario', name: 'Salario', type: 'income', locked: true },
    { id: 'cat_extra', name: 'Ingresos extra', type: 'income', locked: true }
];

// ============================
// Estado global
// ============================
let state = createDefaultState();
let confirmAction = null;

// ============================
// Utilidades generales
// ============================
function uid(prefix = 'id') {
    return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

function todayISO() {
    return new Date().toISOString().slice(0, 10);
}

function currentMonthISO() {
    return new Date().toISOString().slice(0, 7);
}

function toDate(dateStr) {
    if (!dateStr) return new Date();
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

function monthLabel(month) {
    if (!month) return 'Sin mes';
    const [y, m] = month.split('-').map(Number);
    return new Intl.DateTimeFormat('es-NI', { month: 'long', year: 'numeric' }).format(new Date(y, (m || 1) - 1, 1));
}

function monthFromDate(dateStr) {
    return String(dateStr || '').slice(0, 7);
}

function formatDate(dateStr) {
    if (!dateStr) return '—';
    return new Intl.DateTimeFormat('es-NI', { dateStyle: 'medium' }).format(toDate(dateStr));
}

function formatMoney(value) {
    const code = state.settings.currency in CURRENCY_OPTIONS ? state.settings.currency : 'NIO';
    const cfg = CURRENCY_OPTIONS[code];
    return new Intl.NumberFormat(cfg.locale, {
        style: 'currency',
        currency: cfg.currency,
        maximumFractionDigits: 2
    }).format(Number(value || 0));
}

function number(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
}

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function sum(list, getter) {
    return list.reduce((acc, item) => acc + number(getter(item)), 0);
}

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function csvEscape(value) {
    const str = String(value ?? '');
    return `"${str.replace(/"/g, '""')}"`;
}

function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showToast(message, type = 'success') {
    const stack = document.getElementById('toastStack');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    stack.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        setTimeout(() => toast.remove(), 220);
    }, 2800);
}

function openConfirm({ title, message, confirmText = 'Confirmar', onConfirm }) {
    confirmAction = onConfirm;
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmMessage').textContent = message;
    document.getElementById('confirmAccept').textContent = confirmText;
    document.getElementById('confirmModal').classList.add('show');
}

function closeConfirm() {
    confirmAction = null;
    document.getElementById('confirmModal').classList.remove('show');
}

// ============================
// Persistencia
// ============================
function createDefaultState() {
    return {
        version: APP_VERSION,
        settings: { currency: 'NIO' },
        accounts: JSON.parse(JSON.stringify(DEFAULT_ACCOUNTS)),
        categories: JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
        movements: [],
        budgets: [],
        goals: [],
        ui: { loadedDemo: false }
    };
}

function normalizeState(raw) {
    const safe = createDefaultState();
    if (!raw || typeof raw !== 'object') return safe;

    safe.settings.currency = raw.settings && CURRENCY_OPTIONS[raw.settings.currency] ? raw.settings.currency : 'NIO';
    safe.accounts = Array.isArray(raw.accounts) ? raw.accounts.map(a => ({
        id: String(a.id || uid('acc')),
        name: String(a.name || 'Cuenta'),
        type: ['cash', 'bank', 'card', 'savings', 'other'].includes(a.type) ? a.type : 'other',
        initialBalance: number(a.initialBalance),
        locked: Boolean(a.locked)
    })) : safe.accounts;

    safe.categories = Array.isArray(raw.categories) ? raw.categories.map(c => ({
        id: String(c.id || uid('cat')),
        name: String(c.name || 'Categoría'),
        type: c.type === 'income' ? 'income' : 'expense',
        locked: Boolean(c.locked)
    })) : safe.categories;

    safe.movements = Array.isArray(raw.movements) ? raw.movements.map(m => ({
        id: String(m.id || uid('mov')),
        type: m.type === 'income' ? 'income' : 'expense',
        description: String(m.description || ''),
        amount: Math.abs(number(m.amount)),
        categoryId: String(m.categoryId || ''),
        subcategory: String(m.subcategory || ''),
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(m.date || '')) ? String(m.date) : todayISO(),
        accountId: String(m.accountId || ''),
        tag: String(m.tag || ''),
        note: String(m.note || ''),
        recurring: Boolean(m.recurring)
    })).filter(m => m.description && m.amount > 0) : [];

    safe.budgets = Array.isArray(raw.budgets) ? raw.budgets.map(b => ({
        id: String(b.id || uid('bud')),
        categoryId: String(b.categoryId || ''),
        month: /^\d{4}-\d{2}$/.test(String(b.month || '')) ? String(b.month) : currentMonthISO(),
        limit: Math.abs(number(b.limit))
    })).filter(b => b.limit > 0) : [];

    safe.goals = Array.isArray(raw.goals) ? raw.goals.map(g => ({
        id: String(g.id || uid('goal')),
        name: String(g.name || 'Meta'),
        targetAmount: Math.abs(number(g.targetAmount)),
        savedAmount: Math.max(0, number(g.savedAmount)),
        targetDate: g.targetDate && /^\d{4}-\d{2}-\d{2}$/.test(String(g.targetDate)) ? String(g.targetDate) : '',
    })).filter(g => g.name && g.targetAmount > 0) : [];

    safe.ui.loadedDemo = Boolean(raw.ui && raw.ui.loadedDemo);

    if (!safe.accounts.length) safe.accounts = JSON.parse(JSON.stringify(DEFAULT_ACCOUNTS));
    if (!safe.categories.length) safe.categories = JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
    safe.version = APP_VERSION;
    return ensureReferences(safe);
}

function ensureReferences(nextState) {
    const accountIds = new Set(nextState.accounts.map(a => a.id));
    const categoryIds = new Set(nextState.categories.map(c => c.id));

    nextState.movements = nextState.movements.map(m => ({
        ...m,
        accountId: accountIds.has(m.accountId) ? m.accountId : nextState.accounts[0]?.id || '',
        categoryId: categoryIds.has(m.categoryId)
            ? m.categoryId
            : (nextState.categories.find(c => c.type === m.type)?.id || nextState.categories[0]?.id || '')
    }));

    nextState.budgets = nextState.budgets.filter(b => categoryIds.has(b.categoryId));
    return nextState;
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    document.getElementById('storageStatus').textContent = `Persistencia local activa · ${state.movements.length} movimientos`;
}

function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        state = raw ? normalizeState(JSON.parse(raw)) : createDefaultState();
    } catch (error) {
        console.error(error);
        state = createDefaultState();
        showToast('Se detectó un problema con los datos guardados y se restauró la base segura.', 'error');
    }
}

function validateImportPayload(payload) {
    if (!payload || typeof payload !== 'object') return false;
    if (!Array.isArray(payload.accounts) || !Array.isArray(payload.categories) || !Array.isArray(payload.movements)) return false;
    return true;
}

// ============================
// Selectores y búsquedas
// ============================
function getCategoryById(id) {
    return state.categories.find(c => c.id === id);
}

function getAccountById(id) {
    return state.accounts.find(a => a.id === id);
}

function getSelectedMonth() {
    return document.getElementById('globalMonth').value || currentMonthISO();
}

function getReportMonth() {
    return document.getElementById('reportMonth').value || getSelectedMonth();
}

function getExpenseCategories() {
    return state.categories.filter(c => c.type === 'expense');
}

function getIncomeCategories() {
    return state.categories.filter(c => c.type === 'income');
}

// ============================
// Cálculo de métricas
// ============================
function getMovementsForMonth(month) {
    return state.movements.filter(m => monthFromDate(m.date) === month);
}

function getAccountBalances() {
    const balances = new Map();
    state.accounts.forEach(account => balances.set(account.id, number(account.initialBalance)));
    state.movements.forEach(m => {
        const current = balances.get(m.accountId) || 0;
        const delta = m.type === 'income' ? m.amount : -m.amount;
        balances.set(m.accountId, current + delta);
    });
    return state.accounts.map(account => ({
        ...account,
        balance: balances.get(account.id) || 0,
        movementCount: state.movements.filter(m => m.accountId === account.id).length
    }));
}

function getBudgetStatus(month) {
    const budgets = state.budgets.filter(b => b.month === month);
    const monthMovements = getMovementsForMonth(month).filter(m => m.type === 'expense');
    const spentMap = new Map();
    monthMovements.forEach(m => spentMap.set(m.categoryId, (spentMap.get(m.categoryId) || 0) + m.amount));
    return budgets.map(b => {
        const spent = spentMap.get(b.categoryId) || 0;
        const usage = b.limit > 0 ? (spent / b.limit) * 100 : 0;
        return {
            ...b,
            category: getCategoryById(b.categoryId),
            spent,
            remaining: b.limit - spent,
            usage
        };
    }).sort((a, b) => b.usage - a.usage);
}

function getGoalMonthlyNeed(goal, referenceMonth = getSelectedMonth()) {
    const remaining = Math.max(0, number(goal.targetAmount) - number(goal.savedAmount));
    if (!remaining) return 0;
    if (!goal.targetDate) return remaining / 6;
    const [refY, refM] = referenceMonth.split('-').map(Number);
    const refDate = new Date(refY, refM - 1, 1);
    const goalDate = toDate(goal.targetDate);
    const months = Math.max(1, (goalDate.getFullYear() - refDate.getFullYear()) * 12 + (goalDate.getMonth() - refDate.getMonth()) + 1);
    return remaining / months;
}

function groupByMonthNet() {
    const map = new Map();
    state.movements.forEach(m => {
        const month = monthFromDate(m.date);
        const current = map.get(month) || { income: 0, expense: 0 };
        if (m.type === 'income') current.income += m.amount;
        else current.expense += m.amount;
        map.set(month, current);
    });
    return [...map.entries()]
        .map(([month, totals]) => ({ month, income: totals.income, expense: totals.expense, savings: totals.income - totals.expense }))
        .sort((a, b) => a.month.localeCompare(b.month));
}

function detectRecurringExpenses() {
    const groups = new Map();
    const recentExpenses = state.movements
        .filter(m => m.type === 'expense')
        .sort((a, b) => a.date.localeCompare(b.date));

    recentExpenses.forEach(m => {
        const normalizedDesc = m.description.trim().toLowerCase().replace(/\s+/g, ' ');
        const key = `${normalizedDesc}|${m.amount.toFixed(2)}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(m);
    });

    const recurring = [];
    groups.forEach(items => {
        const uniqueMonths = new Set(items.map(i => monthFromDate(i.date)));
        const explicit = items.some(i => i.recurring);
        const isSubscriptionCategory = items.some(i => getCategoryById(i.categoryId)?.name.toLowerCase() === 'suscripciones');
        if (explicit || isSubscriptionCategory || uniqueMonths.size >= 2) {
            const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date));
            const avg = sum(items, x => x.amount) / items.length;
            recurring.push({
                key: `${sorted[0].description}-${avg}`,
                description: sorted[0].description,
                amount: avg,
                count: items.length,
                lastDate: sorted[sorted.length - 1].date,
                categoryName: getCategoryById(sorted[0].categoryId)?.name || 'Sin categoría',
                monthlyEstimate: avg
            });
        }
    });

    return recurring
        .sort((a, b) => b.monthlyEstimate - a.monthlyEstimate)
        .slice(0, 8);
}

function getMetrics(month = getSelectedMonth()) {
    const monthMovements = getMovementsForMonth(month);
    const incomes = sum(monthMovements.filter(m => m.type === 'income'), m => m.amount);
    const expenses = sum(monthMovements.filter(m => m.type === 'expense'), m => m.amount);
    const balance = incomes - expenses;
    const savingsMonth = Math.max(0, balance);
    const savingsPct = incomes > 0 ? (savingsMonth / incomes) * 100 : 0;
    const historical = groupByMonthNet();
    const savingsAccumulated = historical.reduce((acc, item) => acc + Math.max(0, item.savings), 0);
    const budgets = getBudgetStatus(month);
    const recurring = detectRecurringExpenses();
    const accounts = getAccountBalances();
    const goalNeed = sum(state.goals.filter(g => g.savedAmount < g.targetAmount), g => getGoalMonthlyNeed(g, month));
    const freeToSpend = balance - goalNeed;

    const expenseByCategoryMap = new Map();
    monthMovements.filter(m => m.type === 'expense').forEach(m => {
        const name = getCategoryById(m.categoryId)?.name || 'Sin categoría';
        expenseByCategoryMap.set(name, (expenseByCategoryMap.get(name) || 0) + m.amount);
    });

    const topCategories = [...expenseByCategoryMap.entries()]
        .map(([name, value]) => ({ label: name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 6);

    const previousMonthDate = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 2, 1);
    const previousMonth = `${previousMonthDate.getFullYear()}-${String(previousMonthDate.getMonth() + 1).padStart(2, '0')}`;
    const previousExpenseMap = new Map();
    getMovementsForMonth(previousMonth).filter(m => m.type === 'expense').forEach(m => {
        const name = getCategoryById(m.categoryId)?.name || 'Sin categoría';
        previousExpenseMap.set(name, (previousExpenseMap.get(name) || 0) + m.amount);
    });

    const risingCategories = [...expenseByCategoryMap.entries()]
        .map(([name, value]) => ({
            label: name,
            current: value,
            previous: previousExpenseMap.get(name) || 0,
            change: value - (previousExpenseMap.get(name) || 0)
        }))
        .filter(item => item.change > 0)
        .sort((a, b) => b.change - a.change)
        .slice(0, 3);

    return {
        month,
        incomes,
        expenses,
        balance,
        savingsMonth,
        savingsAccumulated,
        savingsPct,
        freeToSpend,
        goalNeed,
        budgets,
        recurring,
        accounts,
        totalBalance: sum(accounts, a => a.balance),
        topCategories,
        historical,
        risingCategories
    };
}

function buildInsights(metrics) {
    const insights = [];
    const topCat = metrics.topCategories[0];
    if (topCat) {
        insights.push({
            title: 'Mayor fuga de dinero',
            text: `${topCat.label} concentra ${formatMoney(topCat.value)} este mes. Revisarla primero suele generar el mayor impacto.`
        });
    }

    if (metrics.recurring.length) {
        const recurringTotal = sum(metrics.recurring, item => item.monthlyEstimate);
        insights.push({
            title: 'Suscripciones y pagos recurrentes',
            text: `Tus gastos repetitivos detectados suman aproximadamente ${formatMoney(recurringTotal)} al mes.`
        });
    }

    if (metrics.risingCategories.length) {
        const item = metrics.risingCategories[0];
        insights.push({
            title: 'Comparación con el mes anterior',
            text: `${item.label} subió ${formatMoney(item.change)} frente a ${monthLabel(getPreviousMonth(metrics.month))}.`
        });
    }

    const incompleteGoal = state.goals.find(g => g.savedAmount < g.targetAmount);
    if (incompleteGoal) {
        const monthlyNeed = getGoalMonthlyNeed(incompleteGoal, metrics.month);
        if (metrics.freeToSpend < monthlyNeed) {
            const reduction = monthlyNeed - Math.max(0, metrics.freeToSpend);
            const fallbackCategory = topCat?.label || 'la categoría de mayor gasto';
            insights.push({
                title: 'Ajuste sugerido para acelerar una meta',
                text: `Reducir ${formatMoney(reduction)} en ${fallbackCategory} te acercaría al ritmo necesario para la meta “${incompleteGoal.name}”.`
            });
        } else {
            insights.push({
                title: 'Meta en buen rumbo',
                text: `Tu dinero libre estimado cubre el ahorro mensual sugerido para “${incompleteGoal.name}”.`
            });
        }
    }

    if (metrics.balance < 0) {
        insights.push({
            title: 'Alerta de balance',
            text: `Este mes tus gastos superan tus ingresos por ${formatMoney(Math.abs(metrics.balance))}. Antes de ahorrar más, protege el flujo.`
        });
    }

    if (!insights.length) {
        insights.push({
            title: 'Sin señales críticas',
            text: 'Aún no hay suficientes movimientos para generar recomendaciones. Carga datos demo o registra tu actividad.'
        });
    }
    return insights;
}

function buildAlerts(metrics) {
    const alerts = [];
    metrics.budgets.forEach(b => {
        if (b.usage >= 100) {
            alerts.push({ text: `Presupuesto excedido en ${b.category?.name || 'categoría'} por ${formatMoney(Math.abs(b.remaining))}.`, tone: 'danger' });
        } else if (b.usage >= 80) {
            alerts.push({ text: `Presupuesto al ${Math.round(b.usage)}% en ${b.category?.name || 'categoría'}.`, tone: 'warning' });
        }
    });

    metrics.recurring.slice(0, 3).forEach(item => {
        alerts.push({ text: `${item.description} se repite y representa alrededor de ${formatMoney(item.monthlyEstimate)} al mes.`, tone: 'info' });
    });

    if (!alerts.length) {
        alerts.push({ text: 'Todo bajo control por ahora. Aún no hay alertas críticas para este mes.', tone: 'success' });
    }
    return alerts;
}

function getPreviousMonth(month) {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// ============================
// Render de gráficos SVG
// ============================
function renderBarChart(containerId, data, options = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;
    if (!Array.isArray(data) || !data.length) {
        container.innerHTML = '<div class="empty">Sin datos suficientes para este gráfico.</div>';
        return;
    }

    const width = 860;
    const height = 260;
    const padX = 42;
    const padBottom = 54;
    const chartWidth = width - padX * 2;
    const chartHeight = height - 34 - padBottom;
    const maxValue = Math.max(...data.map(d => Math.abs(d.value)), 1);
    const barGap = 12;
    const barWidth = Math.max(20, (chartWidth - barGap * (data.length - 1)) / data.length);
    const colors = ['#2563eb', '#16a34a', '#8b5cf6', '#f59e0b', '#dc2626', '#0f766e', '#7c3aed', '#0891b2'];

    const bars = data.map((item, index) => {
        const heightValue = (Math.abs(item.value) / maxValue) * chartHeight;
        const x = padX + index * (barWidth + barGap);
        const y = 20 + (chartHeight - heightValue);
        const color = colors[index % colors.length];
        const label = escapeHtml(String(item.label).slice(0, 16));
        const valueLabel = escapeHtml(options.valueFormatter ? options.valueFormatter(item.value) : String(item.value));
        return `
          <g>
            <rect x="${x}" y="${y}" width="${barWidth}" height="${heightValue}" rx="10" fill="${color}" opacity="0.92"></rect>
            <text x="${x + barWidth / 2}" y="${y - 8}" font-size="12" text-anchor="middle" fill="#334155">${valueLabel}</text>
            <text x="${x + barWidth / 2}" y="${height - 18}" font-size="12" text-anchor="middle" fill="#64748b">${label}</text>
          </g>`;
    }).join('');

    container.innerHTML = `
        <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Gráfico de barras">
          <line x1="${padX}" y1="${height - padBottom}" x2="${width - padX}" y2="${height - padBottom}" stroke="#cbd5e1" stroke-width="1" />
          ${bars}
        </svg>`;
}

function renderHorizontalChart(containerId, data, options = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;
    if (!Array.isArray(data) || !data.length) {
        container.innerHTML = '<div class="empty">Sin datos suficientes para este gráfico.</div>';
        return;
    }
    const width = 860;
    const rowHeight = 36;
    const height = 40 + data.length * rowHeight;
    const labelWidth = 220;
    const maxValue = Math.max(...data.map(d => Math.abs(d.value)), 1);
    const colors = ['#2563eb', '#16a34a', '#8b5cf6', '#f59e0b', '#dc2626', '#0f766e'];
    const rows = data.map((item, index) => {
        const y = 22 + index * rowHeight;
        const barWidth = ((width - labelWidth - 120) * Math.abs(item.value)) / maxValue;
        const color = colors[index % colors.length];
        const label = escapeHtml(String(item.label).slice(0, 26));
        const valueLabel = escapeHtml(options.valueFormatter ? options.valueFormatter(item.value) : String(item.value));
        return `
          <g>
            <text x="12" y="${y + 16}" font-size="13" fill="#334155">${label}</text>
            <rect x="${labelWidth}" y="${y}" width="${barWidth}" height="16" rx="8" fill="${color}" opacity="0.9"></rect>
            <text x="${labelWidth + barWidth + 10}" y="${y + 13}" font-size="12" fill="#64748b">${valueLabel}</text>
          </g>`;
    }).join('');
    container.innerHTML = `<svg viewBox="0 0 ${width} ${Math.max(height, 260)}">${rows}</svg>`;
}

// ============================
// Render general
// ============================
function populateCurrencySelect() {
    const select = document.getElementById('currencySelect');
    select.innerHTML = Object.entries(CURRENCY_OPTIONS)
        .map(([code, cfg]) => `<option value="${code}">${escapeHtml(cfg.label)}</option>`)
        .join('');
    select.value = state.settings.currency;
}

function populateCoreSelects() {
    const movementType = document.getElementById('movementType').value || 'expense';
    const movementCategory = document.getElementById('movementCategory');
    const filterCategory = document.getElementById('filterCategory');
    const budgetCategory = document.getElementById('budgetCategory');
    const movementAccount = document.getElementById('movementAccount');
    const filterAccount = document.getElementById('filterAccount');

    const prevMovementCat = movementCategory.value;
    const prevFilterCategory = filterCategory.value || 'all';
    const prevBudgetCategory = budgetCategory.value;
    const prevAccount = movementAccount.value;
    const prevFilterAccount = filterAccount.value || 'all';

    const movementCategories = state.categories.filter(c => c.type === movementType);
    movementCategory.innerHTML = movementCategories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    if (movementCategories.some(c => c.id === prevMovementCat)) movementCategory.value = prevMovementCat;
    else if (movementCategories[0]) movementCategory.value = movementCategories[0].id;

    filterCategory.innerHTML = `<option value="all">Todas</option>` + state.categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    if ([...state.categories.map(c => c.id), 'all'].includes(prevFilterCategory)) filterCategory.value = prevFilterCategory;

    const expenseCategories = getExpenseCategories();
    budgetCategory.innerHTML = expenseCategories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    if (expenseCategories.some(c => c.id === prevBudgetCategory)) budgetCategory.value = prevBudgetCategory;
    else if (expenseCategories[0]) budgetCategory.value = expenseCategories[0].id;

    const accountOptions = state.accounts.map(a => `<option value="${a.id}">${escapeHtml(a.name)}</option>`).join('');
    movementAccount.innerHTML = accountOptions;
    if (state.accounts.some(a => a.id === prevAccount)) movementAccount.value = prevAccount;
    else if (state.accounts[0]) movementAccount.value = state.accounts[0].id;

    filterAccount.innerHTML = `<option value="all">Todas</option>` + accountOptions;
    if ([...state.accounts.map(a => a.id), 'all'].includes(prevFilterAccount)) filterAccount.value = prevFilterAccount;
}

function renderDashboard() {
    const metrics = getMetrics();
    const stats = [
        { cls: 'income', label: 'Ingresos del mes', value: formatMoney(metrics.incomes), hint: 'Entradas registradas' },
        { cls: 'expense', label: 'Gastos del mes', value: formatMoney(metrics.expenses), hint: 'Salidas registradas' },
        { cls: 'balance', label: 'Balance del mes', value: formatMoney(metrics.balance), hint: metrics.balance >= 0 ? 'Saldo neto positivo' : 'Saldo neto negativo' },
        { cls: 'savings', label: 'Ahorro del mes', value: formatMoney(metrics.savingsMonth), hint: `${metrics.savingsPct.toFixed(1)}% de ahorro` },
        { cls: 'savings', label: 'Ahorro acumulado', value: formatMoney(metrics.savingsAccumulated), hint: 'Suma histórica positiva' },
        { cls: 'balance', label: 'Dinero libre para gastar', value: formatMoney(metrics.freeToSpend), hint: 'Después del ahorro sugerido' },
        { cls: 'income', label: 'Saldo total', value: formatMoney(metrics.totalBalance), hint: 'Consolidado por cuenta' },
        { cls: 'expense', label: 'Gasto recurrente estimado', value: formatMoney(sum(metrics.recurring, r => r.monthlyEstimate)), hint: 'Pagos repetitivos detectados' }
    ];

    document.getElementById('dashboardStats').innerHTML = stats.map(item => `
        <div class="stat-card ${item.cls}">
          <small>${escapeHtml(item.label)}</small>
          <strong>${escapeHtml(item.value)}</strong>
          <div class="hint">${escapeHtml(item.hint)}</div>
        </div>
      `).join('');

    const insights = buildInsights(metrics);
    document.getElementById('smartInsights').innerHTML = insights.map(item => `
        <div class="item-card">
          <h4>${escapeHtml(item.title)}</h4>
          <p class="muted">${escapeHtml(item.text)}</p>
        </div>
      `).join('');

    const alerts = buildAlerts(metrics);
    document.getElementById('dashboardAlerts').innerHTML = alerts.map(item => `
        <div class="pill ${item.tone}">${escapeHtml(item.text)}</div>
      `).join('');

    renderHorizontalChart('dashboardTopCategoriesChart', metrics.topCategories, { valueFormatter: formatMoney });

    const goals = state.goals.length ? state.goals : [];
    document.getElementById('dashboardGoals').innerHTML = goals.length ? goals.map(goal => {
        const progress = goal.targetAmount > 0 ? clamp((goal.savedAmount / goal.targetAmount) * 100, 0, 100) : 0;
        const monthlyNeed = getGoalMonthlyNeed(goal, metrics.month);
        return `
          <div class="item-card">
            <h4>${escapeHtml(goal.name)}</h4>
            <div class="kpi-line">
              <span class="pill info">Meta: ${escapeHtml(formatMoney(goal.targetAmount))}</span>
              <span class="pill success">Acumulado: ${escapeHtml(formatMoney(goal.savedAmount))}</span>
              <span class="pill">Ahorro sugerido: ${escapeHtml(formatMoney(monthlyNeed))}/mes</span>
            </div>
            <div class="progress ${progress >= 100 ? 'success' : progress >= 70 ? 'warning' : ''}"><span style="width:${progress}%"></span></div>
          </div>`;
    }).join('') : '<div class="empty">Crea una meta para que la app te sugiera cuánto ahorrar al mes.</div>';

    document.getElementById('dashboardRecurring').innerHTML = metrics.recurring.length ? metrics.recurring.map(item => `
        <div class="item-card">
          <h4>${escapeHtml(item.description)}</h4>
          <div class="kpi-line">
            <span class="pill danger">${escapeHtml(formatMoney(item.monthlyEstimate))}/mes</span>
            <span class="pill">${escapeHtml(item.categoryName)}</span>
            <span class="pill">${item.count} registro(s)</span>
          </div>
          <p class="muted">Última fecha detectada: ${escapeHtml(formatDate(item.lastDate))}</p>
        </div>
      `).join('') : '<div class="empty">No se detectaron pagos recurrentes todavía.</div>';

    const accountBars = metrics.accounts.map(a => ({ label: a.name, value: a.balance })).sort((a, b) => b.value - a.value);
    renderBarChart('dashboardAccountsChart', accountBars, { valueFormatter: formatMoney });
}

function renderMovements() {
    populateCoreSelects();
    const search = document.getElementById('filterSearch').value.trim().toLowerCase();
    const type = document.getElementById('filterType').value;
    const accountId = document.getElementById('filterAccount').value;
    const categoryId = document.getElementById('filterCategory').value;
    const recurring = document.getElementById('filterRecurring').value;
    const month = document.getElementById('filterMonth').value;
    const sort = document.getElementById('sortMovements').value;

    let list = [...state.movements];
    if (search) {
        list = list.filter(m => [m.description, m.tag, m.note, m.subcategory].join(' ').toLowerCase().includes(search));
    }
    if (type !== 'all') list = list.filter(m => m.type === type);
    if (accountId !== 'all') list = list.filter(m => m.accountId === accountId);
    if (categoryId !== 'all') list = list.filter(m => m.categoryId === categoryId);
    if (recurring !== 'all') list = list.filter(m => recurring === 'yes' ? m.recurring : !m.recurring);
    if (month) list = list.filter(m => monthFromDate(m.date) === month);

    const sorters = {
        date_desc: (a, b) => b.date.localeCompare(a.date),
        date_asc: (a, b) => a.date.localeCompare(b.date),
        amount_desc: (a, b) => b.amount - a.amount,
        amount_asc: (a, b) => a.amount - b.amount
    };
    list.sort(sorters[sort] || sorters.date_desc);

    const tbody = document.getElementById('movementsTableBody');
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="8"><div class="empty">No hay movimientos para los filtros actuales.</div></td></tr>';
    } else {
        tbody.innerHTML = list.map(m => {
            const category = getCategoryById(m.categoryId)?.name || 'Sin categoría';
            const account = getAccountById(m.accountId)?.name || 'Sin cuenta';
            return `
            <tr>
              <td>${escapeHtml(formatDate(m.date))}</td>
              <td><span class="pill ${m.type === 'income' ? 'success' : 'danger'}">${m.type === 'income' ? 'Ingreso' : 'Gasto'}</span></td>
              <td>
                <strong>${escapeHtml(m.description)}</strong>
                <div class="muted">${escapeHtml([m.subcategory, m.note].filter(Boolean).join(' · ') || 'Sin detalle adicional')}</div>
              </td>
              <td>${escapeHtml(category)}</td>
              <td>${escapeHtml(account)}</td>
              <td>${escapeHtml(m.tag || '—')}</td>
              <td class="${m.type === 'income' ? 'amount-income' : 'amount-expense'}">${escapeHtml(formatMoney(m.amount))}</td>
              <td>
                <div class="actions">
                  <button class="btn btn-sm" type="button" onclick="editMovement('${m.id}')">Editar</button>
                  <button class="btn btn-sm" type="button" onclick="duplicateMovement('${m.id}')">Duplicar</button>
                  <button class="btn btn-sm btn-danger" type="button" onclick="askDeleteMovement('${m.id}')">Eliminar</button>
                </div>
              </td>
            </tr>`;
        }).join('');
    }
    document.getElementById('movementSummary').textContent = `${list.length} movimiento(s) visibles · Total ingresos: ${formatMoney(sum(list.filter(m => m.type === 'income'), m => m.amount))} · Total gastos: ${formatMoney(sum(list.filter(m => m.type === 'expense'), m => m.amount))}`;
}

function renderAccounts() {
    const balances = getAccountBalances();
    renderBarChart('accountsChart', balances.map(a => ({ label: a.name, value: a.balance })), { valueFormatter: formatMoney });
    document.getElementById('accountsTotal').textContent = `Saldo total consolidado: ${formatMoney(sum(balances, b => b.balance))}`;

    const tbody = document.getElementById('accountsTableBody');
    tbody.innerHTML = balances.map(account => `
        <tr>
          <td><strong>${escapeHtml(account.name)}</strong></td>
          <td>${escapeHtml(accountTypeLabel(account.type))}</td>
          <td>${escapeHtml(formatMoney(account.initialBalance))}</td>
          <td><strong>${escapeHtml(formatMoney(account.balance))}</strong></td>
          <td>${account.movementCount}</td>
          <td>
            <div class="actions">
              <button class="btn btn-sm" type="button" onclick="editAccount('${account.id}')">Editar</button>
              <button class="btn btn-sm btn-danger" type="button" onclick="askDeleteAccount('${account.id}')">Eliminar</button>
            </div>
          </td>
        </tr>`).join('');
}

function renderCategories() {
    const tbody = document.getElementById('categoriesTableBody');
    tbody.innerHTML = state.categories.map(category => {
        const usage = state.movements.filter(m => m.categoryId === category.id).length + state.budgets.filter(b => b.categoryId === category.id).length;
        return `
          <tr>
            <td><strong>${escapeHtml(category.name)}</strong></td>
            <td>${category.type === 'income' ? 'Ingreso' : 'Gasto'}</td>
            <td>${category.locked ? 'Sí' : 'No'}</td>
            <td>${usage} referencia(s)</td>
            <td>
              <div class="actions">
                <button class="btn btn-sm" type="button" onclick="editCategory('${category.id}')">Editar</button>
                <button class="btn btn-sm btn-danger" type="button" onclick="askDeleteCategory('${category.id}')">Eliminar</button>
              </div>
            </td>
          </tr>`;
    }).join('');
}

function renderBudgets() {
    const month = getSelectedMonth();
    const budgets = getBudgetStatus(month);
    const list = document.getElementById('budgetsList');
    if (!budgets.length) {
        list.innerHTML = '<div class="empty">No has creado presupuestos para este mes.</div>';
    } else {
        list.innerHTML = budgets.map(item => {
            const tone = item.usage >= 100 ? 'danger' : item.usage >= 80 ? 'warning' : 'success';
            return `
            <div class="item-card">
              <div class="panel-title" style="margin-bottom:10px;">
                <div>
                  <h3>${escapeHtml(item.category?.name || 'Categoría')}</h3>
                  <p>${escapeHtml(monthLabel(item.month))}</p>
                </div>
                <div class="actions">
                  <button class="btn btn-sm" type="button" onclick="editBudget('${item.id}')">Editar</button>
                  <button class="btn btn-sm btn-danger" type="button" onclick="askDeleteBudget('${item.id}')">Eliminar</button>
                </div>
              </div>
              <div class="kpi-line">
                <span class="pill info">Límite: ${escapeHtml(formatMoney(item.limit))}</span>
                <span class="pill ${tone}">Consumido: ${escapeHtml(formatMoney(item.spent))}</span>
                <span class="pill">Restante: ${escapeHtml(formatMoney(item.remaining))}</span>
              </div>
              <div class="progress ${tone}"><span style="width:${Math.min(item.usage, 100)}%"></span></div>
            </div>`;
        }).join('');
    }

    const metrics = getMetrics(month);
    document.getElementById('freeToSpendBox').innerHTML = `
        <div class="item-card">
          <h4>${escapeHtml(monthLabel(month))}</h4>
          <div class="account-balance">${escapeHtml(formatMoney(metrics.freeToSpend))}</div>
          <div class="kpi-line">
            <span class="pill success">Balance del mes: ${escapeHtml(formatMoney(metrics.balance))}</span>
            <span class="pill warning">Ahorro sugerido metas: ${escapeHtml(formatMoney(metrics.goalNeed))}</span>
          </div>
          <p class="muted">Si este valor es bajo o negativo, revisa tus categorías con mayor gasto o ajusta presupuestos.</p>
        </div>`;
}

function renderGoals() {
    const list = document.getElementById('goalsList');
    if (!state.goals.length) {
        list.innerHTML = '<div class="empty">Aún no hay metas. Crea una y la app calculará cuánto ahorrar al mes.</div>';
        return;
    }
    list.innerHTML = state.goals.map(goal => {
        const progress = goal.targetAmount > 0 ? clamp((goal.savedAmount / goal.targetAmount) * 100, 0, 100) : 0;
        const monthlyNeed = getGoalMonthlyNeed(goal);
        const done = progress >= 100;
        return `
          <div class="item-card">
            <div class="panel-title" style="margin-bottom:10px;">
              <div>
                <h3>${escapeHtml(goal.name)}</h3>
                <p>${goal.targetDate ? 'Fecha objetivo: ' + escapeHtml(formatDate(goal.targetDate)) : 'Sin fecha objetivo'}</p>
              </div>
              <div class="actions">
                <button class="btn btn-sm" type="button" onclick="editGoal('${goal.id}')">Editar</button>
                <button class="btn btn-sm btn-danger" type="button" onclick="askDeleteGoal('${goal.id}')">Eliminar</button>
              </div>
            </div>
            <div class="kpi-line">
              <span class="pill info">Meta: ${escapeHtml(formatMoney(goal.targetAmount))}</span>
              <span class="pill success">Acumulado: ${escapeHtml(formatMoney(goal.savedAmount))}</span>
              <span class="pill ${done ? 'success' : 'warning'}">Sugerido: ${escapeHtml(formatMoney(monthlyNeed))}/mes</span>
            </div>
            <div class="progress ${done ? 'success' : progress >= 70 ? 'warning' : ''}"><span style="width:${progress}%"></span></div>
            <p class="muted">Progreso ${progress.toFixed(1)}% · Faltan ${escapeHtml(formatMoney(Math.max(0, goal.targetAmount - goal.savedAmount)))}</p>
          </div>`;
    }).join('');
}

function renderReports() {
    const month = getReportMonth();
    const metrics = getMetrics(month);
    const summaryBox = document.getElementById('reportSummaryBox');
    summaryBox.innerHTML = `
        <div class="item-card">
          <h4>${escapeHtml(monthLabel(month))}</h4>
          <div class="kpi-line">
            <span class="pill success">Ingresos: ${escapeHtml(formatMoney(metrics.incomes))}</span>
            <span class="pill danger">Gastos: ${escapeHtml(formatMoney(metrics.expenses))}</span>
            <span class="pill info">Balance: ${escapeHtml(formatMoney(metrics.balance))}</span>
            <span class="pill">Ahorro: ${escapeHtml(formatMoney(metrics.savingsMonth))}</span>
          </div>
        </div>`;

    renderHorizontalChart('reportCategoryChart', metrics.topCategories, { valueFormatter: formatMoney });
    renderBarChart('reportIncomeExpenseChart', [
        { label: 'Ingresos', value: metrics.incomes },
        { label: 'Gastos', value: metrics.expenses },
        { label: 'Balance', value: metrics.balance }
    ], { valueFormatter: formatMoney });

    renderBarChart('reportSavingsTrendChart', metrics.historical.map(item => ({ label: item.month.slice(2), value: item.savings })), { valueFormatter: formatMoney });
    renderBarChart('reportBudgetVsActualChart', metrics.budgets.flatMap(item => ([
        { label: `${item.category?.name || 'Cat.'} L`, value: item.limit },
        { label: `${item.category?.name || 'Cat.'} R`, value: item.spent }
    ])), { valueFormatter: formatMoney });
    renderHorizontalChart('reportRecurringChart', metrics.recurring.map(item => ({ label: item.description, value: item.monthlyEstimate })), { valueFormatter: formatMoney });
    renderBarChart('reportAccountsChart', metrics.accounts.map(item => ({ label: item.name, value: item.balance })), { valueFormatter: formatMoney });
}

function renderAll() {
    saveState();
    populateCurrencySelect();
    populateCoreSelects();
    renderDashboard();
    renderMovements();
    renderAccounts();
    renderCategories();
    renderBudgets();
    renderGoals();
    renderReports();
    renderSavingFocus();
}

function renderSavingFocus() {
    const metrics = getMetrics();
    const focus = document.getElementById('savingFocusBox');
    const target = metrics.topCategories[0]?.label || 'las categorías clave';
    focus.innerHTML = `
        <h3>Prioridad recomendada</h3>
        <p>Hoy conviene vigilar <strong>${escapeHtml(target)}</strong>. Tu dinero libre estimado es <strong>${escapeHtml(formatMoney(metrics.freeToSpend))}</strong>.</p>
      `;
}

// ============================
// Render selectores y ayudas
// ============================
function accountTypeLabel(type) {
    return ({
        cash: 'Efectivo',
        bank: 'Banco',
        card: 'Tarjeta',
        savings: 'Ahorro',
        other: 'Otras'
    })[type] || 'Otras';
}

function resetMovementForm() {
    document.getElementById('movementForm').reset();
    document.getElementById('movementId').value = '';
    document.getElementById('movementDate').value = todayISO();
    document.getElementById('movementType').value = 'expense';
    populateCoreSelects();
    document.getElementById('movementSubmit').textContent = 'Guardar movimiento';
    document.getElementById('movementCancelEdit').style.display = 'none';
}

function resetAccountForm() {
    document.getElementById('accountForm').reset();
    document.getElementById('accountId').value = '';
    document.getElementById('accountInitialBalance').value = 0;
    document.getElementById('accountSubmit').textContent = 'Guardar cuenta';
    document.getElementById('accountCancelEdit').style.display = 'none';
}

function resetCategoryForm() {
    document.getElementById('categoryForm').reset();
    document.getElementById('categoryId').value = '';
    document.getElementById('categorySubmit').textContent = 'Guardar categoría';
    document.getElementById('categoryCancelEdit').style.display = 'none';
}

function resetBudgetForm() {
    document.getElementById('budgetForm').reset();
    document.getElementById('budgetId').value = '';
    document.getElementById('budgetMonth').value = getSelectedMonth();
    document.getElementById('budgetSubmit').textContent = 'Guardar presupuesto';
    document.getElementById('budgetCancelEdit').style.display = 'none';
}

function resetGoalForm() {
    document.getElementById('goalForm').reset();
    document.getElementById('goalId').value = '';
    document.getElementById('goalSavedAmount').value = 0;
    document.getElementById('goalSubmit').textContent = 'Guardar meta';
    document.getElementById('goalCancelEdit').style.display = 'none';
}

// ============================
// Gestión de movimientos
// ============================
function upsertMovement(data) {
    if (!data.description || number(data.amount) <= 0 || !data.date || !data.categoryId || !data.accountId) {
        throw new Error('Completa tipo, descripción, monto, fecha, categoría y cuenta.');
    }
    if (data.id) {
        const idx = state.movements.findIndex(m => m.id === data.id);
        if (idx >= 0) state.movements[idx] = data;
    } else {
        state.movements.unshift({ ...data, id: uid('mov') });
    }
}

window.editMovement = function (id) {
    const m = state.movements.find(item => item.id === id);
    if (!m) return;
    document.getElementById('movementId').value = m.id;
    document.getElementById('movementType').value = m.type;
    populateCoreSelects();
    document.getElementById('movementDescription').value = m.description;
    document.getElementById('movementAmount').value = m.amount;
    document.getElementById('movementDate').value = m.date;
    document.getElementById('movementCategory').value = m.categoryId;
    document.getElementById('movementSubcategory').value = m.subcategory;
    document.getElementById('movementAccount').value = m.accountId;
    document.getElementById('movementTag').value = m.tag;
    document.getElementById('movementNote').value = m.note;
    document.getElementById('movementRecurring').checked = m.recurring;
    document.getElementById('movementSubmit').textContent = 'Actualizar movimiento';
    document.getElementById('movementCancelEdit').style.display = 'inline-flex';
    setActiveView('movements');
};

window.duplicateMovement = function (id) {
    const m = state.movements.find(item => item.id === id);
    if (!m) return;
    state.movements.unshift({ ...m, id: uid('mov'), date: todayISO() });
    renderAll();
    showToast('Movimiento duplicado.');
};

window.askDeleteMovement = function (id) {
    openConfirm({
        title: 'Eliminar movimiento',
        message: 'Esta acción quitará el movimiento de tu base local y afectará saldos, presupuestos y reportes.',
        confirmText: 'Eliminar',
        onConfirm: () => {
            state.movements = state.movements.filter(m => m.id !== id);
            renderAll();
            showToast('Movimiento eliminado.', 'success');
        }
    });
};

// ============================
// Gestión de cuentas
// ============================
function upsertAccount(data) {
    if (!data.name) throw new Error('El nombre de la cuenta es obligatorio.');
    const duplicate = state.accounts.find(a => a.name.trim().toLowerCase() === data.name.trim().toLowerCase() && a.id !== data.id);
    if (duplicate) throw new Error('Ya existe una cuenta con ese nombre.');
    if (data.id) {
        const idx = state.accounts.findIndex(a => a.id === data.id);
        if (idx >= 0) state.accounts[idx] = data;
    } else {
        state.accounts.push({ ...data, id: uid('acc') });
    }
}

window.editAccount = function (id) {
    const a = state.accounts.find(item => item.id === id);
    if (!a) return;
    document.getElementById('accountId').value = a.id;
    document.getElementById('accountName').value = a.name;
    document.getElementById('accountType').value = a.type;
    document.getElementById('accountInitialBalance').value = a.initialBalance;
    document.getElementById('accountSubmit').textContent = 'Actualizar cuenta';
    document.getElementById('accountCancelEdit').style.display = 'inline-flex';
    setActiveView('accounts');
};

window.askDeleteAccount = function (id) {
    const account = getAccountById(id);
    if (!account) return;
    if (account.locked) {
        showToast('Las cuentas base están protegidas para mantener una estructura mínima estable.', 'error');
        return;
    }
    const used = state.movements.some(m => m.accountId === id);
    if (used) {
        showToast('No puedes eliminar una cuenta con movimientos asociados.', 'error');
        return;
    }
    openConfirm({
        title: 'Eliminar cuenta',
        message: `Se eliminará la cuenta “${account.name}”. Esta acción no se puede deshacer.`,
        confirmText: 'Eliminar',
        onConfirm: () => {
            state.accounts = state.accounts.filter(a => a.id !== id);
            renderAll();
            showToast('Cuenta eliminada.');
        }
    });
};

// ============================
// Gestión de categorías
// ============================
function upsertCategory(data) {
    if (!data.name) throw new Error('El nombre de la categoría es obligatorio.');
    const duplicate = state.categories.find(c => c.name.trim().toLowerCase() === data.name.trim().toLowerCase() && c.type === data.type && c.id !== data.id);
    if (duplicate) throw new Error('Ya existe una categoría con ese nombre y tipo.');
    if (data.id) {
        const idx = state.categories.findIndex(c => c.id === data.id);
        if (idx >= 0) state.categories[idx] = data;
    } else {
        state.categories.push({ ...data, id: uid('cat') });
    }
}

window.editCategory = function (id) {
    const c = state.categories.find(item => item.id === id);
    if (!c) return;
    document.getElementById('categoryId').value = c.id;
    document.getElementById('categoryName').value = c.name;
    document.getElementById('categoryType').value = c.type;
    document.getElementById('categoryLocked').checked = c.locked;
    document.getElementById('categorySubmit').textContent = 'Actualizar categoría';
    document.getElementById('categoryCancelEdit').style.display = 'inline-flex';
    setActiveView('categories');
};

window.askDeleteCategory = function (id) {
    const category = getCategoryById(id);
    if (!category) return;
    if (category.locked) {
        showToast('Las categorías base están protegidas para no romper el análisis principal.', 'error');
        return;
    }
    const used = state.movements.some(m => m.categoryId === id) || state.budgets.some(b => b.categoryId === id);
    if (used) {
        showToast('No puedes eliminar una categoría en uso por movimientos o presupuestos.', 'error');
        return;
    }
    openConfirm({
        title: 'Eliminar categoría',
        message: `Se eliminará la categoría “${category.name}”.`,
        confirmText: 'Eliminar',
        onConfirm: () => {
            state.categories = state.categories.filter(c => c.id !== id);
            renderAll();
            showToast('Categoría eliminada.');
        }
    });
};

// ============================
// Gestión de presupuestos
// ============================
function upsertBudget(data) {
    if (!data.categoryId || !data.month || number(data.limit) <= 0) throw new Error('Completa categoría, mes y límite válido.');
    const duplicate = state.budgets.find(b => b.categoryId === data.categoryId && b.month === data.month && b.id !== data.id);
    if (duplicate) throw new Error('Ya existe un presupuesto para esa categoría en ese mes.');
    if (data.id) {
        const idx = state.budgets.findIndex(b => b.id === data.id);
        if (idx >= 0) state.budgets[idx] = data;
    } else {
        state.budgets.push({ ...data, id: uid('bud') });
    }
}

window.editBudget = function (id) {
    const b = state.budgets.find(item => item.id === id);
    if (!b) return;
    document.getElementById('budgetId').value = b.id;
    document.getElementById('budgetCategory').value = b.categoryId;
    document.getElementById('budgetMonth').value = b.month;
    document.getElementById('budgetLimit').value = b.limit;
    document.getElementById('budgetSubmit').textContent = 'Actualizar presupuesto';
    document.getElementById('budgetCancelEdit').style.display = 'inline-flex';
    setActiveView('budgets');
};

window.askDeleteBudget = function (id) {
    openConfirm({
        title: 'Eliminar presupuesto',
        message: 'Se eliminará el control mensual de esta categoría.',
        confirmText: 'Eliminar',
        onConfirm: () => {
            state.budgets = state.budgets.filter(b => b.id !== id);
            renderAll();
            showToast('Presupuesto eliminado.');
        }
    });
};

// ============================
// Gestión de metas
// ============================
function upsertGoal(data) {
    if (!data.name || number(data.targetAmount) <= 0 || number(data.savedAmount) < 0) {
        throw new Error('Completa nombre, monto objetivo y monto acumulado válidos.');
    }
    if (data.id) {
        const idx = state.goals.findIndex(g => g.id === data.id);
        if (idx >= 0) state.goals[idx] = data;
    } else {
        state.goals.push({ ...data, id: uid('goal') });
    }
}

window.editGoal = function (id) {
    const g = state.goals.find(item => item.id === id);
    if (!g) return;
    document.getElementById('goalId').value = g.id;
    document.getElementById('goalName').value = g.name;
    document.getElementById('goalTargetAmount').value = g.targetAmount;
    document.getElementById('goalSavedAmount').value = g.savedAmount;
    document.getElementById('goalTargetDate').value = g.targetDate;
    document.getElementById('goalSubmit').textContent = 'Actualizar meta';
    document.getElementById('goalCancelEdit').style.display = 'inline-flex';
    setActiveView('goals');
};

window.askDeleteGoal = function (id) {
    openConfirm({
        title: 'Eliminar meta',
        message: 'Se eliminará esta meta y su seguimiento visual.',
        confirmText: 'Eliminar',
        onConfirm: () => {
            state.goals = state.goals.filter(g => g.id !== id);
            renderAll();
            showToast('Meta eliminada.');
        }
    });
};

// ============================
// Exportación / importación
// ============================
function exportJsonBackup() {
    const payload = JSON.stringify(state, null, 2);
    downloadFile(`${APP_NAME.toLowerCase().replace(/\s+/g, '-')}-respaldo.json`, payload, 'application/json;charset=utf-8');
    showToast('Respaldo JSON descargado.');
}

function exportCsv(kind) {
    let filename = 'export.csv';
    let headers = [];
    let rows = [];

    if (kind === 'movements') {
        filename = 'movimientos.csv';
        headers = ['tipo', 'descripcion', 'monto', 'categoria', 'subcategoria', 'fecha', 'cuenta', 'etiqueta', 'nota', 'recurrente'];
        rows = state.movements.map(m => [
            m.type === 'income' ? 'Ingreso' : 'Gasto',
            m.description,
            m.amount.toFixed(2),
            getCategoryById(m.categoryId)?.name || '',
            m.subcategory,
            m.date,
            getAccountById(m.accountId)?.name || '',
            m.tag,
            m.note,
            m.recurring ? 'Sí' : 'No'
        ]);
    }

    if (kind === 'budgets') {
        filename = 'presupuestos.csv';
        headers = ['categoria', 'mes', 'limite', 'gastado', 'restante', 'porcentaje'];
        rows = state.budgets
            .slice()
            .sort((a, b) => a.month.localeCompare(b.month))
            .map(b => {
                const spent = state.movements
                    .filter(m => m.type === 'expense' && m.categoryId === b.categoryId && monthFromDate(m.date) === b.month)
                    .reduce((acc, m) => acc + m.amount, 0);
                const remaining = b.limit - spent;
                const usage = b.limit > 0 ? (spent / b.limit) * 100 : 0;
                return [
                    getCategoryById(b.categoryId)?.name || '',
                    b.month,
                    b.limit.toFixed(2),
                    spent.toFixed(2),
                    remaining.toFixed(2),
                    usage.toFixed(2) + '%'
                ];
            });
    }

    if (kind === 'goals') {
        filename = 'metas.csv';
        headers = ['nombre', 'monto_objetivo', 'monto_acumulado', 'fecha_objetivo', 'porcentaje', 'ahorro_mensual_sugerido'];
        rows = state.goals.map(g => [
            g.name,
            g.targetAmount.toFixed(2),
            g.savedAmount.toFixed(2),
            g.targetDate || '',
            ((g.savedAmount / g.targetAmount) * 100).toFixed(2) + '%',
            getGoalMonthlyNeed(g).toFixed(2)
        ]);
    }

    const lines = ['sep=;', headers.map(csvEscape).join(';'), ...rows.map(row => row.map(csvEscape).join(';'))];
    downloadFile(filename, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
    showToast(`Archivo ${filename} descargado.`);
}

function importJsonFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const data = JSON.parse(reader.result);
            if (!validateImportPayload(data)) throw new Error('El archivo no cumple la estructura esperada.');
            state = normalizeState(data);
            renderAll();
            resetMovementForm();
            resetAccountForm();
            resetCategoryForm();
            resetBudgetForm();
            resetGoalForm();
            showToast('Respaldo importado correctamente.');
        } catch (error) {
            console.error(error);
            showToast('El archivo JSON es inválido o incompatible.', 'error');
        }
    };
    reader.readAsText(file, 'utf-8');
}

function buildReportHtml(month) {
    const metrics = getMetrics(month);
    const monthMovements = getMovementsForMonth(month);
    const budgets = getBudgetStatus(month);
    const dateText = new Intl.DateTimeFormat('es-NI', { dateStyle: 'full', timeStyle: 'short' }).format(new Date());
    const currencyLabel = CURRENCY_OPTIONS[state.settings.currency]?.label || state.settings.currency;
    const topRows = metrics.topCategories.map(item => `<tr><td>${escapeHtml(item.label)}</td><td>${escapeHtml(formatMoney(item.value))}</td></tr>`).join('') || '<tr><td colspan="2">Sin datos</td></tr>';
    const movementRows = monthMovements.map(m => `<tr><td>${escapeHtml(formatDate(m.date))}</td><td>${m.type === 'income' ? 'Ingreso' : 'Gasto'}</td><td>${escapeHtml(m.description)}</td><td>${escapeHtml(getCategoryById(m.categoryId)?.name || '')}</td><td>${escapeHtml(getAccountById(m.accountId)?.name || '')}</td><td>${escapeHtml(formatMoney(m.amount))}</td></tr>`).join('') || '<tr><td colspan="6">Sin movimientos</td></tr>';
    const budgetRows = budgets.map(b => `<tr><td>${escapeHtml(b.category?.name || '')}</td><td>${escapeHtml(formatMoney(b.limit))}</td><td>${escapeHtml(formatMoney(b.spent))}</td><td>${escapeHtml(formatMoney(b.remaining))}</td><td>${b.usage.toFixed(1)}%</td></tr>`).join('') || '<tr><td colspan="5">Sin presupuestos</td></tr>';
    const goalRows = state.goals.map(g => `<tr><td>${escapeHtml(g.name)}</td><td>${escapeHtml(formatMoney(g.targetAmount))}</td><td>${escapeHtml(formatMoney(g.savedAmount))}</td><td>${escapeHtml(g.targetDate ? formatDate(g.targetDate) : '—')}</td><td>${((g.savedAmount / g.targetAmount) * 100).toFixed(1)}%</td></tr>`).join('') || '<tr><td colspan="5">Sin metas</td></tr>';

    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Reporte mensual - ${escapeHtml(monthLabel(month))}</title>
<style>
  body{font-family:Arial,Helvetica,sans-serif;color:#0f172a;padding:28px;line-height:1.45}
  h1,h2,h3{margin:0 0 10px} h1{font-size:28px} h2{margin-top:24px;font-size:20px}
  .meta{color:#475569;margin-bottom:22px} .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:18px 0 22px}
  .card{border:1px solid #dbeafe;border-radius:14px;padding:14px;background:#f8fbff}
  .card strong{display:block;font-size:22px;margin-top:8px}
  table{width:100%;border-collapse:collapse;margin-top:10px} th,td{border:1px solid #e2e8f0;padding:8px 10px;text-align:left;font-size:14px}
  th{background:#eff6ff} .small{font-size:13px;color:#475569}
  .toolbar{margin-bottom:22px} .toolbar button{padding:10px 14px;border:0;border-radius:10px;background:#2563eb;color:#fff;cursor:pointer}
  @media print{.toolbar{display:none} body{padding:0}}
</style>
</head>
<body>
<div class="toolbar"><button onclick="window.print()">Imprimir / Guardar PDF</button></div>
<h1>${escapeHtml(APP_NAME)} · Reporte mensual</h1>
<p class="meta">Mes: <strong>${escapeHtml(monthLabel(month))}</strong> · Moneda visible: <strong>${escapeHtml(currencyLabel)}</strong> · Generado: ${escapeHtml(dateText)}</p>
<div class="grid">
  <div class="card"><div class="small">Ingresos del mes</div><strong>${escapeHtml(formatMoney(metrics.incomes))}</strong></div>
  <div class="card"><div class="small">Gastos del mes</div><strong>${escapeHtml(formatMoney(metrics.expenses))}</strong></div>
  <div class="card"><div class="small">Balance</div><strong>${escapeHtml(formatMoney(metrics.balance))}</strong></div>
  <div class="card"><div class="small">Dinero libre estimado</div><strong>${escapeHtml(formatMoney(metrics.freeToSpend))}</strong></div>
</div>
<h2>Resumen ejecutivo</h2>
<table><tbody>
<tr><th>Ahorro del mes</th><td>${escapeHtml(formatMoney(metrics.savingsMonth))}</td></tr>
<tr><th>Ahorro acumulado</th><td>${escapeHtml(formatMoney(metrics.savingsAccumulated))}</td></tr>
<tr><th>Porcentaje de ahorro</th><td>${metrics.savingsPct.toFixed(1)}%</td></tr>
<tr><th>Saldo total por cuentas</th><td>${escapeHtml(formatMoney(metrics.totalBalance))}</td></tr>
<tr><th>Gasto recurrente detectado</th><td>${escapeHtml(formatMoney(sum(metrics.recurring, r => r.monthlyEstimate)))}</td></tr>
</tbody></table>
<h2>Top categorías con mayor gasto</h2>
<table><thead><tr><th>Categoría</th><th>Monto</th></tr></thead><tbody>${topRows}</tbody></table>
<h2>Movimientos del mes</h2>
<table><thead><tr><th>Fecha</th><th>Tipo</th><th>Descripción</th><th>Categoría</th><th>Cuenta</th><th>Monto</th></tr></thead><tbody>${movementRows}</tbody></table>
<h2>Presupuestos</h2>
<table><thead><tr><th>Categoría</th><th>Límite</th><th>Gastado</th><th>Restante</th><th>Uso</th></tr></thead><tbody>${budgetRows}</tbody></table>
<h2>Metas de ahorro</h2>
<table><thead><tr><th>Meta</th><th>Objetivo</th><th>Acumulado</th><th>Fecha objetivo</th><th>Progreso</th></tr></thead><tbody>${goalRows}</tbody></table>
</body></html>`;
}

function openPrintableReport() {
    const html = buildReportHtml(getReportMonth());
    const win = window.open('', '_blank');
    if (!win) {
        showToast('Tu navegador bloqueó la ventana del reporte. Permite ventanas emergentes para usar esta función.', 'error');
        return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
}

// ============================
// Datos demo
// ============================
function createDemoData() {
    const month = currentMonthISO();
    const previous = getPreviousMonth(month);
    const demo = createDefaultState();
    demo.settings.currency = state.settings.currency || 'NIO';
    demo.ui.loadedDemo = true;
    demo.accounts = JSON.parse(JSON.stringify(DEFAULT_ACCOUNTS)).map(acc => ({
        ...acc,
        initialBalance: acc.id === 'acc_save' ? 4500 : acc.id === 'acc_bank' ? 2200 : 0
    }));
    demo.categories = JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
    demo.movements = [
        { id: uid('mov'), type: 'income', description: 'Salario principal', amount: 32000, categoryId: 'cat_salario', subcategory: 'Mensual', date: `${month}-02`, accountId: 'acc_bank', tag: 'Trabajo', note: '', recurring: true },
        { id: uid('mov'), type: 'income', description: 'Freelance', amount: 4500, categoryId: 'cat_extra', subcategory: 'Proyecto', date: `${month}-09`, accountId: 'acc_bank', tag: 'Extra', note: 'Proyecto corto', recurring: false },
        { id: uid('mov'), type: 'expense', description: 'Supermercado semanal', amount: 2750, categoryId: 'cat_alimentacion', subcategory: 'Despensa', date: `${month}-03`, accountId: 'acc_bank', tag: 'Familia', note: '', recurring: true },
        { id: uid('mov'), type: 'expense', description: 'Supermercado semanal', amount: 2890, categoryId: 'cat_alimentacion', subcategory: 'Despensa', date: `${month}-10`, accountId: 'acc_bank', tag: 'Familia', note: '', recurring: true },
        { id: uid('mov'), type: 'expense', description: 'Netflix', amount: 450, categoryId: 'cat_suscripciones', subcategory: 'Streaming', date: `${month}-05`, accountId: 'acc_card', tag: 'Ocio', note: '', recurring: true },
        { id: uid('mov'), type: 'expense', description: 'Spotify', amount: 219, categoryId: 'cat_suscripciones', subcategory: 'Música', date: `${month}-07`, accountId: 'acc_card', tag: 'Ocio', note: '', recurring: true },
        { id: uid('mov'), type: 'expense', description: 'Electricidad', amount: 1900, categoryId: 'cat_servicios', subcategory: 'Luz', date: `${month}-08`, accountId: 'acc_bank', tag: 'Casa', note: '', recurring: true },
        { id: uid('mov'), type: 'expense', description: 'Combustible', amount: 1850, categoryId: 'cat_transporte', subcategory: 'Gasolina', date: `${month}-11`, accountId: 'acc_cash', tag: 'Movilidad', note: '', recurring: false },
        { id: uid('mov'), type: 'expense', description: 'Aporte fondo emergencia', amount: 3000, categoryId: 'cat_ahorro', subcategory: 'Meta', date: `${month}-12`, accountId: 'acc_bank', tag: 'Ahorro', note: 'Separación mensual', recurring: true },
        { id: uid('mov'), type: 'expense', description: 'Cena fuera', amount: 980, categoryId: 'cat_ocio', subcategory: 'Restaurante', date: `${month}-13`, accountId: 'acc_card', tag: 'Salida', note: '', recurring: false },
        { id: uid('mov'), type: 'expense', description: 'Consulta médica', amount: 850, categoryId: 'cat_salud', subcategory: 'Chequeo', date: `${month}-14`, accountId: 'acc_bank', tag: 'Salud', note: '', recurring: false },
        { id: uid('mov'), type: 'income', description: 'Salario principal', amount: 32000, categoryId: 'cat_salario', subcategory: 'Mensual', date: `${previous}-02`, accountId: 'acc_bank', tag: 'Trabajo', note: '', recurring: true },
        { id: uid('mov'), type: 'expense', description: 'Netflix', amount: 450, categoryId: 'cat_suscripciones', subcategory: 'Streaming', date: `${previous}-05`, accountId: 'acc_card', tag: 'Ocio', note: '', recurring: true },
        { id: uid('mov'), type: 'expense', description: 'Spotify', amount: 219, categoryId: 'cat_suscripciones', subcategory: 'Música', date: `${previous}-07`, accountId: 'acc_card', tag: 'Ocio', note: '', recurring: true },
        { id: uid('mov'), type: 'expense', description: 'Electricidad', amount: 1650, categoryId: 'cat_servicios', subcategory: 'Luz', date: `${previous}-08`, accountId: 'acc_bank', tag: 'Casa', note: '', recurring: true },
        { id: uid('mov'), type: 'expense', description: 'Supermercado semanal', amount: 2510, categoryId: 'cat_alimentacion', subcategory: 'Despensa', date: `${previous}-10`, accountId: 'acc_bank', tag: 'Familia', note: '', recurring: true },
        { id: uid('mov'), type: 'expense', description: 'Aporte fondo emergencia', amount: 2500, categoryId: 'cat_ahorro', subcategory: 'Meta', date: `${previous}-12`, accountId: 'acc_bank', tag: 'Ahorro', note: '', recurring: true }
    ];
    demo.budgets = [
        { id: uid('bud'), categoryId: 'cat_alimentacion', month, limit: 6000 },
        { id: uid('bud'), categoryId: 'cat_transporte', month, limit: 2500 },
        { id: uid('bud'), categoryId: 'cat_ocio', month, limit: 1500 },
        { id: uid('bud'), categoryId: 'cat_suscripciones', month, limit: 800 },
        { id: uid('bud'), categoryId: 'cat_servicios', month, limit: 2200 }
    ];
    demo.goals = [
        { id: uid('goal'), name: 'Fondo de emergencia', targetAmount: 25000, savedAmount: 9200, targetDate: `${new Date().getFullYear()}-12-31` }
    ];
    return demo;
}

// ============================
// Navegación y eventos
// ============================
function setActiveView(view) {
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.view === view));
    document.querySelectorAll('.section').forEach(section => section.classList.remove('active'));
    const target = document.getElementById(`view-${view}`);
    if (target) target.classList.add('active');
}

function bindEvents() {
    document.getElementById('navTabs').addEventListener('click', (event) => {
        const button = event.target.closest('.nav-btn');
        if (!button) return;
        setActiveView(button.dataset.view);
    });

    document.getElementById('movementType').addEventListener('change', populateCoreSelects);
    document.getElementById('currencySelect').addEventListener('change', (e) => {
        state.settings.currency = e.target.value;
        renderAll();
        showToast('Formato de moneda actualizado.');
    });

    document.getElementById('globalMonth').addEventListener('change', () => {
        document.getElementById('budgetMonth').value = getSelectedMonth();
        renderAll();
    });
    document.getElementById('reportMonth').addEventListener('change', renderReports);

    ['filterSearch', 'filterType', 'filterAccount', 'filterCategory', 'filterRecurring', 'filterMonth', 'sortMovements'].forEach(id => {
        document.getElementById(id).addEventListener('input', renderMovements);
        document.getElementById(id).addEventListener('change', renderMovements);
    });

    document.getElementById('clearMovementFilters').addEventListener('click', () => {
        document.getElementById('filterSearch').value = '';
        document.getElementById('filterType').value = 'all';
        document.getElementById('filterAccount').value = 'all';
        document.getElementById('filterCategory').value = 'all';
        document.getElementById('filterRecurring').value = 'all';
        document.getElementById('filterMonth').value = '';
        document.getElementById('sortMovements').value = 'date_desc';
        renderMovements();
    });

    document.getElementById('movementForm').addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            upsertMovement({
                id: document.getElementById('movementId').value,
                type: document.getElementById('movementType').value,
                description: document.getElementById('movementDescription').value.trim(),
                amount: Math.abs(number(document.getElementById('movementAmount').value)),
                categoryId: document.getElementById('movementCategory').value,
                subcategory: document.getElementById('movementSubcategory').value.trim(),
                date: document.getElementById('movementDate').value,
                accountId: document.getElementById('movementAccount').value,
                tag: document.getElementById('movementTag').value.trim(),
                note: document.getElementById('movementNote').value.trim(),
                recurring: document.getElementById('movementRecurring').checked
            });
            resetMovementForm();
            renderAll();
            showToast('Movimiento guardado correctamente.');
        } catch (error) {
            showToast(error.message, 'error');
        }
    });

    document.getElementById('accountForm').addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            upsertAccount({
                id: document.getElementById('accountId').value,
                name: document.getElementById('accountName').value.trim(),
                type: document.getElementById('accountType').value,
                initialBalance: number(document.getElementById('accountInitialBalance').value),
                locked: false
            });
            resetAccountForm();
            renderAll();
            showToast('Cuenta guardada correctamente.');
        } catch (error) {
            showToast(error.message, 'error');
        }
    });

    document.getElementById('categoryForm').addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            upsertCategory({
                id: document.getElementById('categoryId').value,
                name: document.getElementById('categoryName').value.trim(),
                type: document.getElementById('categoryType').value,
                locked: document.getElementById('categoryLocked').checked
            });
            resetCategoryForm();
            renderAll();
            showToast('Categoría guardada correctamente.');
        } catch (error) {
            showToast(error.message, 'error');
        }
    });

    document.getElementById('budgetForm').addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            upsertBudget({
                id: document.getElementById('budgetId').value,
                categoryId: document.getElementById('budgetCategory').value,
                month: document.getElementById('budgetMonth').value,
                limit: Math.abs(number(document.getElementById('budgetLimit').value))
            });
            resetBudgetForm();
            renderAll();
            showToast('Presupuesto guardado correctamente.');
        } catch (error) {
            showToast(error.message, 'error');
        }
    });

    document.getElementById('goalForm').addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            upsertGoal({
                id: document.getElementById('goalId').value,
                name: document.getElementById('goalName').value.trim(),
                targetAmount: Math.abs(number(document.getElementById('goalTargetAmount').value)),
                savedAmount: Math.max(0, number(document.getElementById('goalSavedAmount').value)),
                targetDate: document.getElementById('goalTargetDate').value
            });
            resetGoalForm();
            renderAll();
            showToast('Meta guardada correctamente.');
        } catch (error) {
            showToast(error.message, 'error');
        }
    });

    document.getElementById('movementCancelEdit').addEventListener('click', resetMovementForm);
    document.getElementById('accountCancelEdit').addEventListener('click', resetAccountForm);
    document.getElementById('categoryCancelEdit').addEventListener('click', resetCategoryForm);
    document.getElementById('budgetCancelEdit').addEventListener('click', resetBudgetForm);
    document.getElementById('goalCancelEdit').addEventListener('click', resetGoalForm);

    document.getElementById('btnLoadDemo').addEventListener('click', () => {
        openConfirm({
            title: 'Cargar datos demo',
            message: 'Se reemplazarán los datos actuales por una base de ejemplo lista para probar dashboard, presupuestos, metas y reportes.',
            confirmText: 'Cargar demo',
            onConfirm: () => {
                state = createDemoData();
                document.getElementById('globalMonth').value = currentMonthISO();
                document.getElementById('reportMonth').value = currentMonthISO();
                resetMovementForm();
                resetAccountForm();
                resetCategoryForm();
                resetBudgetForm();
                resetGoalForm();
                renderAll();
                showToast('Datos demo cargados.');
            }
        });
    });

    document.getElementById('btnResetAll').addEventListener('click', () => {
        openConfirm({
            title: 'Reinicio total',
            message: 'Esto borrará movimientos, cuentas personalizadas, presupuestos, metas y configuración almacenada localmente.',
            confirmText: 'Reiniciar',
            onConfirm: () => {
                state = createDefaultState();
                document.getElementById('globalMonth').value = currentMonthISO();
                document.getElementById('reportMonth').value = currentMonthISO();
                resetMovementForm();
                resetAccountForm();
                resetCategoryForm();
                resetBudgetForm();
                resetGoalForm();
                renderAll();
                showToast('Base local reiniciada.');
            }
        });
    });

    document.getElementById('btnExportJson').addEventListener('click', exportJsonBackup);
    document.getElementById('btnExportJson2').addEventListener('click', exportJsonBackup);
    document.getElementById('btnExportMovementsCsv').addEventListener('click', () => exportCsv('movements'));
    document.getElementById('btnExportMovementsCsv2').addEventListener('click', () => exportCsv('movements'));
    document.getElementById('btnExportBudgetsCsv').addEventListener('click', () => exportCsv('budgets'));
    document.getElementById('btnExportBudgetsCsv2').addEventListener('click', () => exportCsv('budgets'));
    document.getElementById('btnExportGoalsCsv').addEventListener('click', () => exportCsv('goals'));
    document.getElementById('btnExportGoalsCsv2').addEventListener('click', () => exportCsv('goals'));
    document.getElementById('btnPrintReport').addEventListener('click', openPrintableReport);
    document.getElementById('btnPrintReport2').addEventListener('click', openPrintableReport);

    document.getElementById('btnImportTrigger').addEventListener('click', () => document.getElementById('importFileInput').click());
    document.getElementById('importFileInput').addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        importJsonFile(file);
        e.target.value = '';
    });

    document.getElementById('confirmCancel').addEventListener('click', closeConfirm);
    document.getElementById('confirmAccept').addEventListener('click', () => {
        const action = confirmAction;
        closeConfirm();
        if (typeof action === 'function') action();
    });
}

// ============================
// Inicialización
// ============================
function init() {
    initLoginSystem();
}

function initMainApp() {
    loadState();
    document.getElementById('globalMonth').value = currentMonthISO();
    document.getElementById('reportMonth').value = currentMonthISO();
    bindEvents();
    populateCurrencySelect();
    resetMovementForm();
    resetAccountForm();
    resetCategoryForm();
    resetBudgetForm();
    resetGoalForm();
    renderAll();
    initDarkMode();
}

// ============================
// Login y Modo Oscuro
// ============================

function initLoginSystem() {
    const loginOverlay = document.getElementById('loginOverlay');
    const mainApp = document.getElementById('mainApp');
    const loginForm = document.getElementById('loginForm');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const loginError = document.getElementById('loginError');

    // Verificar si ya está autenticado
    const isAuthenticated = sessionStorage.getItem(SESSION_KEY);
    if (isAuthenticated) {
        loginOverlay.style.display = 'none';
        mainApp.style.display = 'grid';
        initMainApp();
        return;
    }

    // Manejar envío del formulario de login
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const username = usernameInput.value.trim();
        const password = passwordInput.value.trim();

        // Debug
        console.log('Intentando login:', username);

        try {
            // Intentar conectar al servidor
            const response = await fetch('http://localhost:3000/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (data.success) {
                // Login exitoso
                sessionStorage.setItem(SESSION_KEY, 'true');
                sessionStorage.setItem('user_info', JSON.stringify(data.user));
                loginError.textContent = '';

                // Ocultar overlay y mostrar app
                loginOverlay.style.display = 'none';
                mainApp.style.display = 'grid';

                initMainApp();
            } else {
                loginError.textContent = data.message || 'Usuario o contraseña incorrectos';
                passwordInput.value = '';
                usernameInput.focus();
            }
        } catch (error) {
            // Fallback: validación local si no hay servidor
            console.log('Servidor no disponible, usando validación local');

            if (username === VALID_USERNAME && password === VALID_PASSWORD) {
                sessionStorage.setItem(SESSION_KEY, 'true');
                loginError.textContent = '';
                loginOverlay.style.display = 'none';
                mainApp.style.display = 'grid';
                initMainApp();
            } else {
                loginError.textContent = 'Usuario o contraseña incorrectos';
                passwordInput.value = '';
                usernameInput.focus();
            }
        }
    });

    // Limpiar error al escribir
    usernameInput.addEventListener('input', () => {
        if (loginError.textContent) loginError.textContent = '';
    });
    passwordInput.addEventListener('input', () => {
        if (loginError.textContent) loginError.textContent = '';
    });
}

function initDarkMode() {
    const btnDarkMode = document.getElementById('btnDarkMode');

    if (!btnDarkMode) return;

    // Cargar dark mode guardado en localStorage
    const savedDarkMode = localStorage.getItem('ahorramas_dark_mode');
    if (savedDarkMode === 'true') {
        document.body.classList.add('dark-mode');
        btnDarkMode.textContent = '☀️';
    } else {
        btnDarkMode.textContent = '🌙';
    }

    // Listener para el botón dark mode
    btnDarkMode.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const isDarkMode = document.body.classList.contains('dark-mode');
        localStorage.setItem('ahorramas_dark_mode', isDarkMode ? 'true' : 'false');

        // Cambiar el emoji del botón
        btnDarkMode.textContent = isDarkMode ? '☀️' : '🌙';
    });
}

init();