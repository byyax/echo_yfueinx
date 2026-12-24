// ===== 选择：写几个选项发过去，让他选一个或几个 =====
const CHOICE_MIN = 2;
const CHOICE_MAX = 10;
const scheduledChoiceReplies = new Set();

const choiceModal = document.getElementById('choiceModal');
const choiceOptionsEl = document.getElementById('choiceOptions');
const choiceTitleEl = document.getElementById('choiceTitle');
const choicePickEl = document.getElementById('choicePickCount');
const choiceAddBtn = document.getElementById('choiceAddOption');
const choiceSendBtn = document.getElementById('choiceSend');
const choiceCancelBtn = document.getElementById('choiceCancel');
const toolChoice = document.getElementById('toolChoice');

function addChoiceRow(value) {
  if (!choiceOptionsEl) return;
  const row = document.createElement('div');
  row.className = 'choice-option-row';
  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = '选项内容';
  input.value = value || '';
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'choice-del';
  del.textContent = '×';
  del.title = '删除这个选项';
  del.onclick = () => {
    if (choiceOptionsEl.querySelectorAll('.choice-option-row').length <= CHOICE_MIN) {
      showToast('至少留两个选项');
      return;
    }
    row.remove();
    syncChoicePickLimit();
    input.focus();
  };
  row.appendChild(input);
  row.appendChild(del);
  choiceOptionsEl.appendChild(row);
  syncChoicePickLimit();
  return input;
}

function syncChoicePickLimit() {
  if (!choiceOptionsEl || !choicePickEl) return;
  const count = choiceOptionsEl.querySelectorAll('.choice-option-row').length;
  choicePickEl.max = String(count);
  if (parseInt(choicePickEl.value, 10) > count) choicePickEl.value = String(count);
  if (parseInt(choicePickEl.value, 10) < 1) choicePickEl.value = '1';
  if (choiceAddBtn) choiceAddBtn.disabled = count >= CHOICE_MAX;
}

function openChoicePanel() {
  if (!choiceModal) return;
  choiceOptionsEl.innerHTML = '';
  choiceTitleEl.value = '';
  choicePickEl.value = '1';
  addChoiceRow('');
  addChoiceRow('');
  choiceModal.classList.add('show');
  setTimeout(() => {
    const first = choiceOptionsEl.querySelector('input');
    if (first) first.focus();
  }, 80);
}

if (toolChoice) toolChoice.onclick = () => {
  closePanels();
  openChoicePanel();
};

if (choiceAddBtn) choiceAddBtn.onclick = () => {
  const input = addChoiceRow('');
  if (input) input.focus();
};

if (choiceCancelBtn) choiceCancelBtn.onclick = () => choiceModal.classList.remove('show');
if (choiceModal) choiceModal.onclick = (e) => { if (e.target === choiceModal) choiceModal.classList.remove('show'); };

if (choiceSendBtn) choiceSendBtn.onclick = () => {
  const options = Array.from(choiceOptionsEl.querySelectorAll('input'))
    .map(inp => inp.value.trim())
    .filter(Boolean);
  if (options.length < CHOICE_MIN) return showToast('至少写两个选项');
  const seen = new Set();
  const unique = [];
  options.forEach(text => {
    if (seen.has(text)) return;
    seen.add(text);
    unique.push({ text: text });
  });
  const pick = Math.min(Math.max(1, parseInt(choicePickEl.value, 10) || 1), unique.length);
  const title = (choiceTitleEl.value || '').trim() || '帮我选一下';
  choiceModal.classList.remove('show');
  sendChoiceCard(title, unique, pick);
};

function sendChoiceCard(title, options, pickCount) {
  sendMessage({
    title: title,
    options: options,
    pickCount: pickCount,
    chosen: [],
    val: title
  }, 'choice', true);
  const sent = chatHistory[chatHistory.length - 1];
  if (!sent || !sent.time) return;
  // 等一小会儿，让他“想一想”
  scheduleChoiceReply(sent.time, 1200 + Math.random() * 1400);
}

function choiceReplyText(chosen) {
  return '我选' + chosen.map(o => o.text).join('，');
}

function applyChoiceChosen(msg, chosen) {
  if (!msg || !msg.content) return;
  msg.content.chosen = chosen.map(o => o.text);
  saveAllData();
  const bubble = document.querySelector(`.bubble[data-msg-time="${msg.time}"]`);
  if (!bubble) return;
  const bottom = bubble.querySelector('.card-bottom');
  if (bottom) {
    bottom.textContent = '已选择 · ' + (bubble.classList.contains('expanded') ? '点击收起' : '点击展开');
  }
  const chosenTexts = msg.content.chosen;
  bubble.querySelectorAll('.choice-opt').forEach((row, i) => {
    const txtEl = row.querySelector('span:last-child');
    const txt = txtEl ? txtEl.textContent : '';
    row.classList.toggle('picked', chosenTexts.indexOf(txt) >= 0);
  });
}

function scheduleChoiceReply(time, delay, force) {
  if (scheduledChoiceReplies.has(time) && !force) return;
  scheduledChoiceReplies.add(time);
  const wait = Math.max(700, delay || 1500);
  setTimeout(() => {
    scheduledChoiceReplies.delete(time);
    const msg = chatHistory.find(m => m.time === time && m.role === 'me' && m.type === 'choice');
    if (!msg || !msg.content || (msg.content.chosen && msg.content.chosen.length)) return;
    const choiceText = String(msg.content.title || '') +
      (Array.isArray(msg.content.options) ? msg.content.options.map(o => o && o.text || '').join('') : '');
    const choiceChars = Array.from(choiceText.replace(/\s+/g, '')).length;
    const extra = Math.min(12000, Math.floor(choiceChars * 30));
    const thinkWait = 1350 + Math.min(extra, Math.max(0, 15000 - wait - 1350));
    let started = false;
    window.__choiceInFlight = window.__choiceInFlight || new Set();
    const think = () => {
      if (started) return;
      if (!msg || !msg.content || (msg.content.chosen && msg.content.chosen.length)) return;
      if (window.__choiceInFlight.has(time)) return;
      window.__choiceInFlight.add(time);
      // 这个标记会被存进聊天记录；如果上次处理到一半关掉了页面，它会把卡片永久锁死。
      if (msg.content && msg.content.__choiceReplying && !force) {
        msg.content.__choiceReplying = false;
      }
      started = true;
      if (msg.content) msg.content.__choiceReplying = true;
      showTypingIndicator('思考中…');
      setTimeout(() => {
        if (typeof pendingReplyCount === 'undefined' || pendingReplyCount <= 0) hideTypingIndicator();
        if (!msg.content || (msg.content.chosen && msg.content.chosen.length)) {
          window.__choiceInFlight.delete(time);
          if (msg.content) msg.content.__choiceReplying = false;
          return;
        }
        const opts = (msg.content.options || []).slice();
        if (!opts.length) { window.__choiceInFlight.delete(time); return; }
        const want = Math.min(Math.max(1, msg.content.pickCount || 1), opts.length);
        // 洗牌后取前 want 个，再按原顺序排好
        const idx = opts.map((_, i) => i);
        for (let i = idx.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const t = idx[i]; idx[i] = idx[j]; idx[j] = t;
        }
        const chosen = idx.slice(0, want).sort((a, b) => a - b).map(i => opts[i]);
        applyChoiceChosen(msg, chosen);
        sendMessage(choiceReplyText(chosen), 'text', false);
        window.__choiceInFlight.delete(time);
        if (msg.content) msg.content.__choiceReplying = false;
        saveAllData();
      }, thinkWait);
    };
    if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') {
      if (typeof noteOfflineNudge === 'function') noteOfflineNudge(1);
      if (typeof scheduleOfflineReturn === 'function') scheduleOfflineReturn();
    }
    const waitOnline = (typeof whenOtherOnline === 'function') ? whenOtherOnline : (cb => cb());
    waitOnline(() => {
      if (typeof enqueueOnlineReply === 'function') enqueueOnlineReply(think); else think();
    });
    // 队列/在线判断卡住时，在线状态直接兜底，不让选择卡永远悬着。
    setTimeout(() => {
      if (started) return;
      if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') return;
      think();
    }, wait + thinkWait + 20000);
  }, wait);
}

// 页面重开后，如果上一条选择卡还没被选，补上回复，别让它一直悬着。
// 不设 30 秒门槛：刚发完就刷新也必须在本次打开时继续处理。
function recoverPendingChoiceReply() {
  const targets = [];
  let scanned = 0;
  for (let i = chatHistory.length - 1; i >= 0 && scanned < 200; i--) {
    const m = chatHistory[i];
    if (!m || !m.role) continue;
    scanned++;
    if (m.role !== 'me' || m.type !== 'choice') continue;
    if (!m.content || !Array.isArray(m.content.chosen) || m.content.chosen.length === 0) {
      // 清掉上次中断留下的锁；否则这条选择卡永远等不到回复。
      if (m.content) m.content.__choiceReplying = false;
      targets.push(m);
      if (targets.length >= 5) break;
    }
  }
  targets.forEach((target, i) => {
    const age = Date.now() - (target.time || 0);
    const delay = (age > 30000 ? 1500 : Math.max(1200, 3000 - Math.max(0, age))) + i * 3500;
    scheduleChoiceReply(target.time, delay, true);
  });
  if (targets.length) saveAllData();
}

// 互动卡/一起听如果因为刷新或队列卡住没有回应，本次打开时补一次，避免永远悬着。
function recoverPendingInteractReply() {
  if (typeof finishMyInteraction !== 'function') return;
  const targets = [];
  let scanned = 0;
  for (let i = chatHistory.length - 1; i >= 0 && scanned < 200; i--) {
    const m = chatHistory[i];
    if (!m || !m.role) continue;
    scanned++;
    if (m.role !== 'me' || m.type !== 'interact' || !m.content) continue;
    // 只补发“还没接受且还没回应”的卡；已接受/已回应的卡不重复触发，避免每20秒又抽一堆字卡
    const age = Date.now() - (m.time || 0);
    const stale = !m.content.isOpened && !m.content.__interactReplied && age > 6000 && age < 3 * 86400000;
    if (stale) targets.push(m);
    if (targets.length >= 4) break;
  }
  targets.reverse().forEach((target, i) => {
    const it = (typeof interactLibrary !== 'undefined' ? interactLibrary : [])
      .find(x => x && x.name === target.content.name)
      || { name: target.content.name || '互动', icon: '💬', replies: [] };
    setTimeout(() => {
      if (target.content.__interactReplied || target.content.isOpened) return;
      const run = () => finishMyInteraction(target, it, true);
      if (typeof enqueueOnlineReply === 'function') enqueueOnlineReply(run);
      else run();
    }, 1600 + i * 3000 + Math.random() * 900);
  });
}

function recoverPendingMusicInvite() {
  if (typeof acceptMyMusicInvite !== 'function') return;
  let target = null;
  let scanned = 0;
  for (let i = chatHistory.length - 1; i >= 0 && scanned < 40; i--) {
    const m = chatHistory[i];
    if (!m || !m.role) continue;
    scanned++;
    if (m.role !== 'me' || m.type !== 'musicinvite') continue;
    if (m.content && !m.content.isOpened) { target = m; break; }
  }
  if (!target || !target.content) return;
  setTimeout(() => {
    if (target.content.isOpened) return;
    const run = () => acceptMyMusicInvite(target.content.name || '');
    if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线' &&
        typeof whenOtherOnline === 'function') {
      whenOtherOnline(run);
      return;
    }
    if (typeof enqueueOnlineReply === 'function') enqueueOnlineReply(run);
    else run();
  }, 1800 + Math.random() * 900);
}

// 不能在 IndexedDB 还没读完时检查，否则会误以为没有待处理选择。
function scheduleChoiceRecovery() {
  const recover = () => setTimeout(() => {
    recoverPendingChoiceReply();
    recoverPendingInteractReply();
    recoverPendingMusicInvite();
  }, 1200);
  if (window.__chatDataReady) recover();
  else window.addEventListener('chat-data-ready', recover, { once: true });
}
scheduleChoiceRecovery();

// 在线时定期补一次：某次队列异常时，不刷新也不会让互动卡一直没人接。
setInterval(() => {
  if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') return;
  if (window.__offlineReturnGate) return;
  const callBox = document.getElementById('callWidget');
  if (callBox && callBox.style.display === 'flex') return;
  recoverPendingChoiceReply();
  recoverPendingInteractReply();
  recoverPendingMusicInvite();
}, 20000);
