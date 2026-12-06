// ===== 钱包账单：直接从聊天记录里汇总，不额外存一份流水 =====
let walletFilter = 'all';

function walletNumber(value) {
  const n = Number(String(value == null ? '' : value).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function walletDerivedEntries() {
  const rows = [];
  (Array.isArray(chatHistory) ? chatHistory : []).forEach((m, index) => {
    if (!m || (m.type !== 'gift' && m.type !== 'redpacket' && m.type !== 'transfer')) return;
    const c = m.content || {};
    const income = m.role !== 'me';
    const pending = income && c.isOpened === false;
    const amount = (pending && m.type === 'gift') ? 0 : (m.type === 'gift' ? walletNumber(c.price) : walletNumber(c.amount));
    const icon = m.type === 'gift' ? '🎁' : (m.type === 'redpacket' ? '🧧' : '💸');
    const typeLabel = m.type === 'gift' ? '礼物' : (m.type === 'redpacket' ? '红包' : '转账');
    const name = (pending && m.type === 'gift') ? '神秘礼物' : (m.type === 'gift' ? (c.name || '礼物') : (c.note || typeLabel));
    rows.push({
      key: String(m.id || (m.time + '_' + index)),
      time: m.time || 0,
      type: m.type,
      typeLabel,
      icon,
      name,
      amount,
      income,
      pending
    });
  });
  rows.sort((a, b) => b.time - a.time);
  return rows;
}

const WALLET_IMPORTED_KEY = 'echo_wallet_imported';
const WALLET_CLEAR_KEY = 'echo_wallet_clear_before';

function walletImportedEntries() {
  try {
    const list = JSON.parse(localStorage.getItem(WALLET_IMPORTED_KEY) || '[]');
    if (!Array.isArray(list)) return [];
    return list.map((item, index) => {
      const type = ['gift', 'redpacket', 'transfer'].includes(item.type) ? item.type : 'gift';
      const income = item.income !== false;
      const amount = walletNumber(item.amount);
      return {
        key: String(item.key || ('imported_' + index)),
        time: Number(item.time) || 0,
        type,
        typeLabel: type === 'gift' ? '礼物' : (type === 'redpacket' ? '红包' : '转账'),
        icon: type === 'gift' ? '🎁' : (type === 'redpacket' ? '🧧' : '💸'),
        name: String(item.name || (type === 'gift' ? '礼物' : (type === 'redpacket' ? '红包' : '转账'))),
        amount,
        income,
        pending: !!item.pending && income
      };
    });
  } catch (e) { return []; }
}

function walletClearBefore() {
  try { return Number(localStorage.getItem(WALLET_CLEAR_KEY)) || 0; } catch (e) { return 0; }
}

function walletMoneyEntries() {
  const cutoff = walletClearBefore();
  const merged = new Map();
  walletDerivedEntries().forEach(item => {
    if (item.time > cutoff) merged.set(item.key, item);
  });
  walletImportedEntries().forEach(item => {
    if (!merged.has(item.key)) merged.set(item.key, item);
  });
  return [...merged.values()].sort((a, b) => b.time - a.time);
}

function walletExportData() {
  return walletMoneyEntries().map(item => ({
    key: item.key, time: item.time, type: item.type, name: item.name,
    amount: item.amount, income: item.income, pending: item.pending
  }));
}

function walletImportData(list) {
  if (!Array.isArray(list)) return;
  try { localStorage.setItem(WALLET_IMPORTED_KEY, JSON.stringify(list)); } catch (e) {}
  walletRender();
}

function walletClearLedger() {
  try {
    localStorage.setItem(WALLET_CLEAR_KEY, String(Date.now()));
    localStorage.removeItem(WALLET_IMPORTED_KEY);
  } catch (e) {}
  walletRender();
}

function walletMoneyText(amount, dashZero) {
  if (!amount && dashZero) return '—';
  const fixed = Number(amount || 0).toFixed(2);
  const [int, dec] = fixed.split('.');
  return '¥ ' + int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + dec;
}

function walletDateLabel(time) {
  const d = new Date(time || Date.now());
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  if (day === today) return '今天';
  if (day === today - 86400000) return '昨天';
  return (d.getMonth() + 1) + '月' + d.getDate() + '日';
}

function walletTimeLabel(time) {
  const d = new Date(time || Date.now());
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function walletRender() {
  const list = document.getElementById('walletList');
  if (!list) return;
  const all = walletMoneyEntries();
  const income = all.filter(x => x.income && !x.pending).reduce((s, x) => s + x.amount, 0);
  const expense = all.filter(x => !x.income).reduce((s, x) => s + x.amount, 0);
  const pendingTotal = all.filter(x => x.pending).reduce((s, x) => s + x.amount, 0);
  const balanceEl = document.getElementById('walletBalance');
  const incomeEl = document.getElementById('walletIncome');
  const expenseEl = document.getElementById('walletExpense');
  const pendingEl = document.getElementById('walletPending');
  if (balanceEl) balanceEl.textContent = walletMoneyText(income - expense);
  if (incomeEl) incomeEl.textContent = walletMoneyText(income);
  if (expenseEl) expenseEl.textContent = walletMoneyText(expense);
  if (pendingEl) pendingEl.textContent = walletMoneyText(pendingTotal);

  const rows = all.filter(x => {
    if (walletFilter === 'pending') return x.pending;
    if (walletFilter === 'in') return x.income && !x.pending;
    if (walletFilter === 'out') return !x.income;
    return true;
  });
  if (!rows.length) {
    list.innerHTML = '<div class="wallet-empty">还没有账单。<br>收发的礼物、红包和转账会自动记在这里。</div>';
    return;
  }
  let lastDate = '';
  list.innerHTML = rows.map(item => {
    const date = walletDateLabel(item.time);
    const head = date !== lastDate ? `<div class="wallet-date-head">${date}</div>` : '';
    lastDate = date;
    return head + `<div class="wallet-row" data-wallet-time="${item.time}">
      <span class="wallet-row-icon">${item.icon}</span>
      <span class="wallet-row-copy">
        <b>${escapeWallet(item.name)}</b>
        <small>${item.typeLabel} · ${walletTimeLabel(item.time)}${item.pending ? ' · 待领取' : ''}</small>
      </span>
      <span class="wallet-row-amount${item.pending ? ' pending' : (item.income ? '' : ' out')}">${item.income ? '+' : '-'}${walletMoneyText(item.amount, true)}</span>
    </div>`;
  }).join('');
  list.querySelectorAll('[data-wallet-time]').forEach(row => {
    row.onclick = () => {
      const time = Number(row.dataset.walletTime);
      if (typeof scrollToMessage === 'function') {
        switchPage('pageChat');
        setTimeout(() => scrollToMessage(time), 90);
      }
    };
  });
}

function escapeWallet(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function openWalletPage() {
  switchPage('pageWallet');
  walletRender();
  const page = document.getElementById('pageWallet');
  if (page) page.scrollTop = 0;
}

const walletTabs = document.getElementById('walletTabs');
if (walletTabs) {
  walletTabs.querySelectorAll('[data-wallet-filter]').forEach(btn => {
    btn.onclick = () => {
      walletFilter = btn.dataset.walletFilter || 'all';
      walletTabs.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === btn));
      walletRender();
    };
  });
}
const backFromWallet = document.getElementById('backFromWallet');
if (backFromWallet) backFromWallet.onclick = () => switchPage('pageManager');
const managerWalletCard = document.getElementById('managerWalletCard');
if (managerWalletCard) managerWalletCard.onclick = openWalletPage;

window.openWalletPage = openWalletPage;
window.walletRender = walletRender;
