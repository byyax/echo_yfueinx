// ===== 他主动发来的选择卡 =====
// 题库在 choice_pool.js；这里负责发卡、我点完以后怎么接。
// 触发入口在 chat_core.js 的 randomReply()：和拍一拍/音乐/礼物/互动/图片共用特殊卡片概率。

const PROACTIVE_CHOICE_DATE_KEY = 'echo_proactive_choice_date';
const PROACTIVE_CHOICE_LAST_KEY = 'echo_proactive_choice_last_at';
const PROACTIVE_CHOICE_RECENT_KEY = 'echo_proactive_choice_recent';
const PROACTIVE_CHOICE_GAP_MS = 18 * 60 * 60 * 1000;

function proactiveChoiceToday() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function proactiveChoiceRecent() {
  try {
    const list = JSON.parse(localStorage.getItem(PROACTIVE_CHOICE_RECENT_KEY));
    return Array.isArray(list) ? list : [];
  } catch (e) {}
  return [];
}

function proactiveChoiceRemember(id) {
  const list = proactiveChoiceRecent().filter(x => x !== id);
  list.unshift(id);
  try { localStorage.setItem(PROACTIVE_CHOICE_RECENT_KEY, JSON.stringify(list.slice(0, 6))); } catch (e) {}
}

function proactiveChoiceHasPending() {
  const cutoff = Date.now() - 3 * 24 * 60 * 60 * 1000;
  for (let i = chatHistory.length - 1; i >= 0; i--) {
    const msg = chatHistory[i];
    if (!msg || msg.role !== 'other' || msg.type !== 'choice') continue;
    if (msg.time && msg.time < cutoff) continue;
    if (msg.content && Array.isArray(msg.content.chosen) && msg.content.chosen.length) continue;
    return true;
  }
  return false;
}

function proactiveChoiceCanSend() {
  if (document.hidden) return false;
  if (!Array.isArray(PROACTIVE_CHOICE_POOL) || !PROACTIVE_CHOICE_POOL.length) return false;
  if (proactiveChoiceHasPending()) return false;
  try {
    if (localStorage.getItem(PROACTIVE_CHOICE_DATE_KEY) === proactiveChoiceToday()) return false;
    const lastAt = parseInt(localStorage.getItem(PROACTIVE_CHOICE_LAST_KEY) || '0', 10) || 0;
    if (lastAt && Date.now() - lastAt < PROACTIVE_CHOICE_GAP_MS) return false;
  } catch (e) {}
  if (typeof getOtherStatusMain === 'function') {
    const status = getOtherStatusMain();
    if (status === '离线' || /睡觉|睡眠/.test(status)) return false;
  }
  return true;
}

function proactiveChoiceScore(item) {
  const now = new Date();
  const hour = now.getHours();
  const phase = typeof solarPeriodAt === 'function' ? solarPeriodAt(now, 'him') : '';
  const month = now.getMonth() + 1;
  const day = now.getDay();
  const weekday = day > 0 && day < 6;
  let weight = Math.max(0.1, Number(item.weight) || 1);
  if (item.time === 'morning' && (phase ? (phase === 'dawn' || phase === 'morning') : hour < 11)) weight *= 1.8;
  if (item.time === 'afternoon' && (phase ? (phase === 'noon' || phase === 'afternoon') : (hour >= 11 && hour < 18))) weight *= 1.6;
  if (item.time === 'evening' && (phase ? (phase === 'evening' || phase === 'night') : hour >= 17)) weight *= 1.9;
  if (item.time === 'weekday' && weekday) weight *= 1.3;
  if (item.time === 'weekend' && !weekday) weight *= 2;
  if (item.time === 'winter' && (month === 12 || month <= 1)) weight *= 2;
  if (item.time === 'summer' && month >= 6 && month <= 8) weight *= 2;
  if (proactiveChoiceRecent().includes(item.id)) weight *= 0.15;
  return weight;
}

function proactiveChoicePick() {
  if (!Array.isArray(PROACTIVE_CHOICE_POOL) || !PROACTIVE_CHOICE_POOL.length) return null;
  const specialPool = typeof SPECIAL_CHOICE_POOL !== 'undefined' && Array.isArray(SPECIAL_CHOICE_POOL) ? SPECIAL_CHOICE_POOL : [];
  if (specialPool.length && Math.random() < 0.12) {
    return specialPool[Math.floor(Math.random() * specialPool.length)];
  }
  const total = PROACTIVE_CHOICE_POOL.reduce((sum, item) => sum + proactiveChoiceScore(item), 0);
  let roll = Math.random() * total;
  for (const item of PROACTIVE_CHOICE_POOL) {
    roll -= proactiveChoiceScore(item);
    if (roll <= 0) return item;
  }
  return PROACTIVE_CHOICE_POOL[PROACTIVE_CHOICE_POOL.length - 1];
}

function buildProactiveOptions(item) {
  let list = [];
  if (Array.isArray(item.options)) list = list.concat(item.options);
  const poolName = item.optionsFrom;
  if (poolName && typeof CHOICE_OPTION_POOLS !== 'undefined' && Array.isArray(CHOICE_OPTION_POOLS[poolName])) {
    const pool = CHOICE_OPTION_POOLS[poolName];
    const min = Math.max(1, Number(item.minOptions) || 2);
    const max = Math.max(min, Number(item.maxOptions) || 4);
    const count = Math.min(pool.length, min + Math.floor(Math.random() * (max - min + 1)));
    list = list.concat(choicePoolPickMany(pool, count));
  }
  const seen = new Set();
  const unique = [];
  list.forEach(opt => {
    const text = String((opt && opt.text) || '').trim();
    if (!text || seen.has(text)) return;
    seen.add(text);
    unique.push({
      text,
      reply: opt.reply || '好，听你的。',
      action: opt.action || '',
      myText: opt.myText || '',
      scheduleAction: opt.scheduleAction || ''
    });
  });
  for (let i = unique.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [unique[i], unique[j]] = [unique[j], unique[i]];
  }
  return unique;
}

function sendProactiveChoice(force, choiceId) {
  if (typeof sendMessage !== 'function' || !Array.isArray(PROACTIVE_CHOICE_POOL)) return null;
  if (!force && !proactiveChoiceCanSend()) return null;
  const specialPool = typeof SPECIAL_CHOICE_POOL !== 'undefined' && Array.isArray(SPECIAL_CHOICE_POOL) ? SPECIAL_CHOICE_POOL : [];
  const item = choiceId
    ? (PROACTIVE_CHOICE_POOL.concat(specialPool)).find(x => x.id === choiceId)
    : proactiveChoicePick();
  if (!item) return null;
  if (item.scheduleInvite) {
    if (typeof sendSharedScheduleInvite !== 'function' || !sendSharedScheduleInvite()) return null;
    try {
      localStorage.setItem(PROACTIVE_CHOICE_DATE_KEY, proactiveChoiceToday());
      localStorage.setItem(PROACTIVE_CHOICE_LAST_KEY, String(Date.now()));
    } catch (e) {}
    proactiveChoiceRemember(item.id);
    return item;
  }
  const options = buildProactiveOptions(item);
  if (!options.length) return null;
  try {
    localStorage.setItem(PROACTIVE_CHOICE_DATE_KEY, proactiveChoiceToday());
    localStorage.setItem(PROACTIVE_CHOICE_LAST_KEY, String(Date.now()));
  } catch (e) {}
  proactiveChoiceRemember(item.id);
  const content = {
    title: item.title,
    options,
    pickCount: Math.max(1, Number(item.pickCount) || 1),
    chosen: [],
    val: item.title,
    proactive: true,
    special: !!item.special,
    choiceId: item.id
  };
  sendMessage(content, 'choice', false);
  return item;
}

function maybeSendProactiveChoice(force, chance) {
  if (!force) {
    if (Math.random() > (chance == null ? 0.04 : chance)) return null;
    if (!proactiveChoiceCanSend()) return null;
  }
  return sendProactiveChoice(!!force);
}

function handleIncomingChoicePick(content, opt, msgTime) {
  if (!content || !opt) return;
  if (content.__choiceAnswered) return;
  const opts = (Array.isArray(opt) ? opt : [opt]).filter(Boolean);
  if (!opts.length) return;
  content.__choiceAnswered = true;
  content.picked = true;
  if (typeof saveAllData === 'function') saveAllData();
  const chosen = opts.map(item => ({ text: item.text }));
  const myText = opts.length === 1 && opts[0].myText
    ? opts[0].myText
    : (typeof choiceReplyText === 'function' ? choiceReplyText(chosen) : ('我选' + chosen.map(item => item.text).join('，')));
  sendMessage({ val: myText }, 'text', true);
  const reply = opts.map(item => item.reply).filter(Boolean).join('\n') || '好，听你的。';
  const think = () => {
    if (typeof showTypingIndicator === 'function') showTypingIndicator('回应中…');
    setTimeout(() => {
      if (typeof hideTypingIndicator === 'function') hideTypingIndicator();
      sendMessage({ val: reply }, 'text', false);
      if (content.scheduleInvite && typeof handleSharedScheduleInviteChoice === 'function') {
        handleSharedScheduleInviteChoice(content.scheduleInvite, opts[0]);
      }
      opts.forEach(item => {
        if (item.action === 'letter' && typeof scheduleSpecialLetter === 'function') {
          scheduleSpecialLetter(60, 150);
        } else if (item.action === 'schedule' && typeof sendSharedScheduleInvite === 'function') {
          setTimeout(() => sendSharedScheduleInvite(), 900 + Math.random() * 700);
        }
      });
    }, 700 + Math.random() * 700);
  };
  if (typeof whenOtherOnline === 'function') whenOtherOnline(think);
  else think();
}

// 不再单独定时：由 chat_core.js 的 randomReply() 把它和其它特殊卡片放在同一个概率池里抽。
window.sendProactiveChoice = sendProactiveChoice;
window.maybeSendProactiveChoice = maybeSendProactiveChoice;
window.handleIncomingChoicePick = handleIncomingChoicePick;
