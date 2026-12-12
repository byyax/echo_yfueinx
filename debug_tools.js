// 调试工具：只在控制台使用，不会出现在正常界面里。
// 用法：打开网站 → F12 → 控制台 → 输入 echoDebug.help() 查看命令。
(function () {
  const E = {};
  const say = msg => console.log('[echoDebug]', msg);

  E.help = function () {
    const rows = [
      ['echoDebug.text("内容")', '对方发一条文字'],
      ['echoDebug.gift("礼物名", 价格)', '对方送礼物'],
      ['echoDebug.redpacket("52.00", "备注")', '对方发红包'],
      ['echoDebug.transfer("520.00", "备注")', '对方转账'],
      ['echoDebug.interact("抱抱")', '对方发互动请求'],
      ['echoDebug.interactReply("accept", "抱抱")', '直接发一条接受后续内置文案'],
      ['echoDebug.interactReply("reject", "抱抱")', '直接发一条拒绝后续内置文案'],
      ['echoDebug.location("在你身边(CR)")', '对方发位置'],
      ['echoDebug.locationDefaults()', '把位置库重置为 7 条内置位置'],
      ['echoDebug.musicShare("歌名")', '对方分享歌曲'],
      ['echoDebug.sharePlayable("歌名")', '对方发一张可播放音乐卡'],
      ['echoDebug.shareLyric("歌名")', '对方发一张只分享歌词的音乐卡'],
      ['echoDebug.musicInvite("歌名")', '对方邀请一起听'],
      ['echoDebug.choice("标题", ["A", "B"], 1)', '对方发选择卡'],
      ['echoDebug.pat()', '对方拍一拍你'],
      ['echoDebug.network("2G")', '切换网络：WiFi / 5G / 2G'],
      ['echoDebug.offline()', '切成离线，可传 sleep / work / phone_off'],
      ['echoDebug.status("offline", "sleep")', '直接切换对方主状态'],
      ['echoDebug.version()', '查看当前版本和上次更新日期'],
      ['echoDebug.letterReply()', '立即生成一封等待中的回信'],
      ['echoDebug.letterAuto()', '立即让他主动寄一封信'],
      ['echoDebug.letterToMe()', '同 letterAuto，让他给你写信'],
      ['echoDebug.letterOffline(14)', '模拟离开 14 天，补上错过的主动来信'],
      ['echoDebug.letterList()', '查看信件状态'],
      ['echoDebug.gameInvite()', '让他发一张小游戏邀请'],
      ['echoDebug.game("guess")', '直接打开小游戏（guess / rps）'],
      ['echoDebug.gameReply("accept", "guess")', '直接发一条游戏接受/拒绝后续'],
      ['echoDebug.favorites()', '查看收藏列表'],
      ['echoDebug.calendar()', '打开心情日历页'],
      ['echoDebug.calendarDay("2026-11-29")', '打开某一天的详情'],
      ['echoDebug.calendarPopup()', '强制显示今日心情弹窗'],
      ['echoDebug.firstCard()', '预览每天首次进入的卡片（含他的日程）'],
      ['echoDebug.schedule()', '打开日历下方的日程区'],
      ['echoDebug.hisSchedule("2026-12-01")', '查看某天他的日程；不填就是今天'],
      ['echoDebug.scheduleReroll()', '重新生成今天的他的日程，方便测试'],
      ['echoDebug.calendarReminder()', '预览日程提前提醒'],
      ['echoDebug.myScheduleReminder()', '生成我的测试日程，立即演练弹窗和引用提醒'],
      ['echoDebug.hisScheduleReminder("client_dinner")', '生成他的测试日程并演练引用；可换 meeting / trip / family_home 等'],
      ['echoDebug.proactiveChoice("food_dinner")', '让他立即发一张主动选择卡；不填 id 就随机'],
      ['echoDebug.proactiveChoiceList()', '查看主动选择题库'],
      ['echoDebug.proactiveChoiceReset()', '清除主动选择的当天和 18 小时间隔限制'],
      ['echoDebug.specialChoice("special_letter")', '发一张特殊选择卡；不填 id 随机'],
      ['echoDebug.specialChoiceList()', '查看特殊选择题库'],
      ['echoDebug.specialLetterNow()', '立即检查主动选择带来的信'],
      ['echoDebug.sharedInvite()', '立即发一张共同行程邀请卡'],
      ['echoDebug.sharedDraft()', '打开明天的共同行程预填，方便看跳转效果'],
      ['echoDebug.sharedComplete()', '检查已结束的共同行程并提升正向情绪权重'],
      ['echoDebug.absencePreview(2)', '补 2 天他的心情/日程，并补 2 条离线消息'],
      ['echoDebug.lifePreview(6)', '模拟从现在起离线 6 小时：查看行程、生活片段和归来记录'],
      ['echoDebug.lifePreview(15, 6)', '模拟从 15:00 起离线 6 小时'],
      ['echoDebug.anniversaryPreview("birthday")', '预览纪念日贺卡（birthday / together / custom / countdown）'],
      ['echoDebug.anniversarySpecial("together")', '预览特殊开场贺卡（可传 birthday / together / custom）'],
      ['echoDebug.anniversarySpecialFlip()', '把当前特殊贺卡翻到背面/正面'],
      ['echoDebug.anniversaryReminder()', '预览新的柔和纪念日提醒弹窗'],
      ['echoDebug.anniversaryReminderCheck()', '检查 7/3/1 天纪念日提醒'],
      ['echoDebug.anniversaryShare()', '打开纪念日贺卡预览，测试右下角下载按钮里的保存 / 收藏 / 回忆录'],
      ['echoDebug.anniversaryToday("together")', '模拟今天的纪念日首次进入：弹贺卡/普通提醒，并发送开场引用；可换 birthday_me / birthday_his / custom'],
      ['echoDebug.anniversaryToday("birthday_me", false)', '同上，但传 false 走普通提醒弹窗，不弹贺卡'],
      ['echoDebug.anniversaryChat()', '立即发送今天的纪念日引用聊天（用于测试点引用开贺卡）'],
      ['echoDebug.anniversaryQuote("open")', '发送纪念日开场引用并展示贺卡；传 "late" 发送 23 点后的收尾引用'],
      ['echoDebug.multiSelect(5)', '从最近消息进入多选，默认选最近 5 条'],
      ['echoDebug.memoryBook()', '打开回忆录测试收藏效果'],
      ['echoDebug.memoryPages()', '列出回忆录每一页的日期、标题、图片和文字数量'],
      ['echoDebug.memoryBox()', '立刻让他发一张未拆的回忆盲盒（随机类型）'],
      ['echoDebug.memoryBox("chat")', '只抽聊天记录类型的回忆盲盒'],
      ['echoDebug.memoryBox("favorite")', '只抽收藏夹类型的回忆盲盒'],
      ['echoDebug.memoryBox("memory")', '只抽回忆录类型的回忆盲盒'],
      ['echoDebug.memoryBoxReset()', '清除回忆盲盒冷却和已抽记录'],
      ['echoDebug.moodDaily()', '查看今天各情绪出现次数'],
      ['echoDebug.clearHisMoodToday()', '清空今天他的心情，方便测试“提醒他记录”按钮'],
      ['echoDebug.myMoodReminder()', '清空今天我的心情，并让他立刻发来“记录心情”的引用提醒'],
      ['echoDebug.season("winter")', '预览季节粒子：spring / summer / autumn / winter'],
      ['echoDebug.seasonDecor()', '查看当前季节和粒子数量'],
      ['echoDebug.online()', '切成在线'],
      ['echoDebug.offlineAuto()', '立即发一条离线自动回复'],
      ['echoDebug.offlineReturn()', '立即模拟离线回来'],
      ['echoDebug.networkRecover()', '模拟 2G 恢复并可能补一句'],
      ['echoDebug.typing(true)', '显示“正在输入”，false 收起'],
      ['echoDebug.reply()', '立即随机回一条'],
      ['echoDebug.image(22, 11)', '按 22 点、11 月随机发一张内置图片卡'],
      ['echoDebug.solar()', '查看今天上海 / 广西的日出、日落和当前时段'],
      ['echoDebug.imageFile("bath_06_night.svg")', '强制发指定内置图片卡'],
      ['echoDebug.images()', '查看内置图片、时段和配文数量'],
      ['echoDebug.captions("bath_06_night.svg")', '查看某张图片的全部配文'],
      ['echoDebug.lyricDemo()', '预览双语歌词效果（先暂停音乐）'],
      ['echoDebug.clearLyric("歌名")', '清除这首歌手动导入的歌词，改用内置歌词'],
      ['echoDebug.signature("内容")', '把当前个性签名改成指定内容'],
      ['echoDebug.randomSignature()', '从签名库随机换一条'],
      ['echoDebug.signatureList()', '查看签名库'],
      ['debugMoodSwitch("sad")', '切换情绪（旧命令）'],
      ['debugMoodUpgrade()', '当前情绪升一档（旧命令）'],
      ['debugMoodSample("happy", 20)', '批量查看某档情绪文案'],
      ['debugMoodWeights()', '查看当前情绪权重'],
      ['debugLateNightMood()', '触发熬夜情绪']
    ];
    console.table(rows.map(([命令, 作用]) => ({ 命令, 作用 })));
    say('这些消息会真的写进聊天记录，测完可以长按删除。');
  };

  E.lyricDemo = function () {
    const msg = (typeof window.previewBilingualLyrics === 'function')
      ? window.previewBilingualLyrics()
      : 'chat_music.js 没有加载';
    say(msg);
    return msg;
  };

  E.clearLyric = function (title) {
    const msg = (typeof window.clearSongLyric === 'function')
      ? window.clearSongLyric(title)
      : 'chat_music.js 没有加载';
    say(msg);
    return msg;
  };

  E.version = function () {
    const label = (typeof APP_VERSION_LABEL === 'string' && APP_VERSION_LABEL)
      ? APP_VERSION_LABEL
      : '未加载 version.js';
    say('当前版本：' + label);
    return label;
  };

  E.letterReply = function () {
    const msg = (typeof forceLetterReply === 'function') ? forceLetterReply() : 'letters.js 没有加载';
    say(msg);
    return msg;
  };
  E.letterAuto = function () {
    const msg = (typeof forceAutoLetter === 'function') ? forceAutoLetter() : 'letters.js 没有加载';
    say(msg);
    return msg;
  };
  E.letterToMe = function () { return E.letterAuto(); };
  E.letterOffline = function (days) {
    if (typeof checkLetters !== 'function' || typeof letterMeta === 'undefined') return 'letters.js 没有加载';
    const n = Math.max(1, Math.min(60, Number(days) || 14));
    const beforeIds = new Set(letters.filter(l => l.auto).map(l => l.id));
    letterMeta.nextAutoAt = Date.now() - n * 86400000;
    if (typeof saveLetters === 'function') saveLetters();
    checkLetters();
    if (typeof renderLettersPage === 'function') renderLettersPage();
    const added = letters.filter(l => l.auto && !beforeIds.has(l.id));
    const dates = added.slice(0, 3).map(l => l.dateText);
    return `已模拟离开 ${n} 天，补了 ${added.length} 封主动来信${dates.length ? '：' + dates.join(' / ') : ''}`;
  };

  E.gameInvite = function () {
    try { localStorage.removeItem('echo_last_game_invite_at'); } catch (e) {}
    const ok = (typeof sendRandomGameInvite === 'function') && sendRandomGameInvite();
    const msg = ok ? '已发送小游戏邀请' : '已有待处理邀请，或游戏窗口开着';
    say(msg);
    return msg;
  };
  E.game = function (mode) {
    if (typeof openGameModal === 'function') {
      openGameModal(mode === 'rps' ? 'rps' : 'guess');
      return '已打开小游戏';
    }
    return 'chat_games.js 没有加载';
  };
  E.gameReply = function (kind, game) {
    if (typeof sendGameInviteReplyNow !== 'function') return 'chat_games.js 没有加载';
    const k = String(kind || 'accept').toLowerCase() === 'reject' ? 'reject' : 'accept';
    const g = game === 'rps' ? 'rps' : (game === 'guess' ? 'guess' : 'default');
    const line = sendGameInviteReplyNow(k, g);
    say(line || '没有可用后续');
    return line;
  };
  E.letterList = function () {
    const rows = (typeof listLetters === 'function') ? listLetters() : [];
    console.table(rows);
    return rows;
  };
  E.calendar = function () {
    if (typeof openCalendarPage === 'function') { openCalendarPage(); return '已打开日历'; }
    return 'calendar.js 没有加载';
  };
  E.calendarDay = function (key) {
    if (typeof calendarOpenDay === 'function') {
      const k = key || (typeof calendarTodayKey === 'function' ? calendarTodayKey() : new Date().toISOString().slice(0, 10));
      calendarOpenDay(k);
      return '已打开日期';
    }
    return 'calendar.js 没有加载';
  };
  E.calendarPopup = function () {
    if (typeof maybeShowCalendarPopup === 'function') { maybeShowCalendarPopup(true); return '已强制显示今日心情弹窗'; }
    return 'calendar.js 没有加载';
  };
  E.firstCard = function () {
    if (typeof maybeShowCalendarPopup === 'function') { maybeShowCalendarPopup(true); return '已强制显示首次进入卡片'; }
    return 'calendar.js 没有加载';
  };
  E.schedule = function () {
    if (typeof calendarOpenScheduleTab === 'function') {
      calendarOpenScheduleTab();
      return '已打开日历的日程区';
    }
    return 'calendar.js 没有加载';
  };
  E.hisSchedule = function (key) {
    if (typeof ensureHisSchedule !== 'function') return 'his_schedule.js 没有加载';
    const k = key || (typeof calendarTodayKey === 'function' ? calendarTodayKey() : new Date().toISOString().slice(0, 10));
    const items = ensureHisSchedule(k);
    console.table(items);
    return items;
  };
  E.scheduleReroll = function (key) {
    if (typeof regenerateHisSchedule !== 'function') return 'his_schedule.js 没有加载';
    const k = key || (typeof calendarTodayKey === 'function' ? calendarTodayKey() : new Date().toISOString().slice(0, 10));
    const items = regenerateHisSchedule(k);
    if (typeof renderCalendarGrid === 'function') renderCalendarGrid();
    const dayModal = document.getElementById('calendarDayModal');
    if (dayModal && dayModal.classList.contains('show') && typeof calendarSelectedDate !== 'undefined' && calendarSelectedDate === k && calendarDraft) {
      calendarDraft.hisSchedule = items;
      if (typeof calendarRenderEvents === 'function') calendarRenderEvents();
    }
    console.table(items);
    return items;
  };
  E.calendarReminder = function () {
    if (typeof calendarReminderPreview === 'function') return calendarReminderPreview();
    return 'calendar.js 没有加载';
  };
  E.myScheduleReminder = function () {
    if (typeof calendarEnsureDay !== 'function' || typeof sendMyScheduleChatReminder !== 'function') {
      return '日程提醒脚本没有加载';
    }
    const key = calendarTodayKey();
    const day = calendarEnsureDay(key);
    const d = new Date(Date.now() + 10 * 60000);
    const p = n => String(n).padStart(2, '0');
    const time = `${p(d.getHours())}:${p(d.getMinutes())}`;
    day.events = (day.events || []).filter(ev => !String(ev.text || '').startsWith('测试：我的日程'));
    const ev = { id: 'cal_ev_debug_' + Date.now(), time, text: '测试：我的日程', done: false };
    day.events.push(ev);
    calendarSave();
    if (typeof calendarReminderMark === 'function') calendarReminderMark(calendarReminderKey(key, ev));
    if (typeof scheduleReminderShow === 'function') scheduleReminderShow(ev, 10);
    sendMyScheduleChatReminder(key, ev, true);
    if (typeof renderCalendarSchedule === 'function') renderCalendarSchedule();
    return `已生成 ${time} 的我的测试日程，并立即触发弹窗和引用提醒`;
  };
  E.hisScheduleReminder = function (kind, transport) {
    if (typeof ensureHisSchedule !== 'function' || typeof sendHisScheduleChatReminder !== 'function') {
      return '日程提醒脚本没有加载';
    }
    const k = kind || 'meeting';
    const titles = {
      meeting: '集团周会',
      client_dinner: '客户饭局',
      project: '项目进度汇报',
      site: '去新项目现场看看',
      family_home: '回家吃家宴',
      social: '朋友生日局',
      personal: '体检',
      sport: '和朋友去打球',
      trip: '出差 · 去上海',
      travel: '短途旅行 · 去杭州'
    };
    const key = calendarTodayKey();
    const day = calendarEnsureDay(key);
    const d = new Date(Date.now() + 10 * 60000);
    const p = n => String(n).padStart(2, '0');
    const time = `${p(d.getHours())}:${p(d.getMinutes())}`;
    const items = (ensureHisSchedule(key) || []).filter(ev => !String(ev.title || '').startsWith('测试：'));
    const ev = {
      time,
      title: '测试：' + (titles[k] || '他的日程'),
      type: k === 'trip' ? 'trip' : (k === 'travel' ? 'travel' : 'work'),
      kind: k,
      transport: transport || (k === 'trip' ? 'flight' : (k === 'travel' ? 'train' : '')),
      icon: k === 'trip' ? '✈️' : (k === 'travel' ? '🧳' : '📋'),
      rare: k === 'trip' || k === 'travel'
    };
    items.push(ev);
    items.sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
    day.hisSchedule = items;
    day.hisScheduleGenerated = true;
    day.hisScheduleAt = Date.now();
    calendarSave();
    sendHisScheduleChatReminder(key, ev, true);
    if (typeof renderCalendarSchedule === 'function') renderCalendarSchedule();
    return `已生成 ${time} 的他的测试日程（${k}），并立即触发引用提醒`;
  };
  E.proactiveChoice = function (id) {
    if (typeof sendProactiveChoice !== 'function') return 'choice_pool.js / chat_choice_proactive.js 没有加载';
    const item = sendProactiveChoice(true, id);
    if (!item) return id ? '没有找到这个 id，先用 proactiveChoiceList() 看看' : '选择题库是空的';
    if (typeof switchPage === 'function') switchPage('pageChat');
    return `已发来一张主动选择卡：${item.title}`;
  };
  E.proactiveChoiceList = function () {
    if (typeof PROACTIVE_CHOICE_POOL === 'undefined') return 'choice_pool.js 没有加载';
    const rows = PROACTIVE_CHOICE_POOL.map(item => ({
      id: item.id,
      category: item.category,
      title: item.title,
      options: item.scheduleInvite
        ? '共同行程邀请卡'
        : (item.options
          ? item.options.map(opt => opt.text).join(' / ')
          : `从 ${item.optionsFrom} 随机抽 ${item.minOptions || 2}-${item.maxOptions || 4} 个`)
    }));
    console.table(rows);
    return rows;
  };
  E.proactiveChoiceReset = function () {
    try {
      localStorage.removeItem('echo_proactive_choice_date');
      localStorage.removeItem('echo_proactive_choice_last_at');
    } catch (e) {}
    return '已清除主动选择的日期和间隔限制，下次打开或等待自动触发时会重新判断';
  };

  E.specialChoice = function (id) {
    if (typeof SPECIAL_CHOICE_POOL === 'undefined') return 'choice_pool.js 没有加载';
    const target = id || SPECIAL_CHOICE_POOL[Math.floor(Math.random() * SPECIAL_CHOICE_POOL.length)];
    const item = typeof sendProactiveChoice === 'function'
      ? sendProactiveChoice(true, typeof target === 'string' ? target : target.id)
      : null;
    if (!item) return '没有找到这个特殊选择';
    if (typeof switchPage === 'function') switchPage('pageChat');
    return `已发来特殊选择卡：${item.title}`;
  };

  E.specialChoiceList = function () {
    if (typeof SPECIAL_CHOICE_POOL === 'undefined') return 'choice_pool.js 没有加载';
    const rows = SPECIAL_CHOICE_POOL.map(item => ({
      id: item.id,
      title: item.title,
      options: (item.options || []).map(opt => opt.text).join(' / ')
    }));
    console.table(rows);
    return rows;
  };

  E.specialLetterNow = function () {
    if (typeof checkSpecialLetters !== 'function') return 'letters.js 没有加载';
    const ok = checkSpecialLetters(Date.now() + 365 * 24 * 60 * 60 * 1000);
    return ok ? '特殊信件已生成' : '没有到期的特殊信';
  };
  E.sharedInvite = function () {
    if (typeof sendSharedScheduleInvite !== 'function') return 'shared_schedule.js 没有加载';
    if (!sendSharedScheduleInvite()) return '共同行程邀请没有发出去';
    if (typeof switchPage === 'function') switchPage('pageChat');
    return '已发来一张共同行程邀请卡';
  };
  E.sharedDraft = function () {
    if (typeof openSharedScheduleDraft !== 'function') return 'shared_schedule.js 没有加载';
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const p = n => String(n).padStart(2, '0');
    const dateKey = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    openSharedScheduleDraft({ dateKey, time: '19:30', text: '一起吃饭' }, false);
    return `已打开 ${dateKey} 的共同行程预填`;
  };
  E.sharedComplete = function () {
    if (typeof calendarCheckSharedCompletion !== 'function') return 'calendar.js 没有加载';
    const n = calendarCheckSharedCompletion();
    return n ? `已检查 ${n} 个完成的共同行程，正向情绪权重已提高` : '没有需要结算的共同行程';
  };
  E.absencePreview = function (days, count) {
    const n = Math.max(0, Math.min(7, Number(days) == null ? 2 : Number(days) || 0));
    const c = Math.max(0, Math.min(5, Number(count) == null ? 2 : Number(count) || 0));
    if (typeof absenceFillCalendar === 'function') {
      absenceFillCalendar(Date.now() - n * 86400000, Date.now());
    }
    if (c && typeof absenceSendMessages === 'function') absenceSendMessages(c);
    if (typeof switchPage === 'function') switchPage('pageChat');
    return `已补 ${n} 天他的心情/日程，并补 ${c} 条离线消息`;
  };
  E.lifePreview = function (startHour, hours) {
    if (typeof absencePreviewOpen !== 'function') return 'offline_absence.js 没有加载';
    if (hours == null) {
      absencePreviewOpen(Number(startHour) || 6);
      return `已打开离线模拟：${Number(startHour) || 6} 小时`;
    }
    absencePreviewOpen(Number(hours) || 6, false, Number(startHour) || 0);
    return `已打开离线模拟：${Number(startHour) || 0}:00 起，${Number(hours) || 6} 小时`;
  };
  E.anniversaryPreview = function (kind) {
    if (typeof calendarAnniversaryPreview === 'function') return calendarAnniversaryPreview(kind);
    return 'calendar.js 没有加载';
  };
  E.anniversarySpecial = function (kind, overrides) {
    if (typeof showAnniversaryPopup !== 'function') return 'calendar.js 没有加载';
    const cat = ['birthday', 'together', 'custom', 'countdown'].includes(kind) ? kind : 'together';
    const now = new Date();
    const names = { birthday: '阿桃的生日', together: '在一起', custom: '纪念日', countdown: '旅行' };
    const item = {
      id: 'debug_special_anniv',
      name: names[cat],
      kind: cat === 'countdown' ? 'countdown' : 'annual',
      category: cat === 'countdown' ? 'countdown' : cat,
      year: cat === 'together' ? now.getFullYear() - 2 : now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      special: true,
      pinned: true,
      popupFront: '今天也想认真记住你。',
      popupMine: '希望明年也一起过。',
      popupHis: '我会一直在。',
      popupWallpaper: true,
      remind: []
    };
    if (overrides && typeof overrides === 'object') Object.assign(item, overrides);
    showAnniversaryPopup(item, true);
    return '已打开特殊贺卡预览；echoDebug.anniversarySpecialFlip() 可翻面。';
  };

  E.anniversarySpecialFlip = function () {
    const btn = document.getElementById('anniversaryPopupFlip');
    if (btn) { btn.click(); return '已翻面'; }
    return '当前没有打开的贺卡';
  };

  E.memoryBook = function () {
    if (typeof openMemoryBook === 'function') { openMemoryBook(); return '已打开回忆录'; }
    return 'calendar.js 没有加载';
  };

  E.memoryPages = function () {
    if (typeof memoryBookEntries !== 'function') return 'calendar.js 没有加载';
    const list = memoryBookEntries();
    if (!list.length) return '回忆录是空的';
    return list.map((entry, index) => {
      let textChars = 0;
      let photos = 0;
      const rows = entry && entry.page && Array.isArray(entry.page.rows) ? entry.page.rows : [];
      rows.forEach(row => {
        (Array.isArray(row && row.cells) ? row.cells : []).forEach(cell => {
          if (!cell || cell.hidden) return;
          if (cell.type === 'text') textChars += String(cell.html || '').length;
          if (cell.type === 'photo') photos += Array.isArray(cell.photos) ? cell.photos.length : 0;
        });
      });
      return `${index + 1}. ${entry.date || '无日期'} ｜ ${entry.title || '无标题'} ｜ ${entry.kind || ''} ｜ 文字 ${textChars} ｜ 图片 ${photos} ｜ ${entry.id}`;
    }).join('\n');
  };

  E.anniversaryShare = function () {
    if (typeof calendarAnniversaryPreview === 'function') {
      const result = calendarAnniversaryPreview('together');
      return result + '；点贺卡右上角的 ⤓ 可测试保存图片 / 收藏 / 回忆录';
    }
    return 'calendar.js 没有加载';
  };

  E.anniversaryChat = function () {
    if (typeof calendarTodayKey !== 'function' || typeof sendMessage !== 'function') return '日历或聊天未加载';
    const today = calendarTodayKey();
    const items = (typeof calendarAnniversaries === 'function' ? calendarAnniversaries() : [])
      .filter(item => item && typeof calendarAnniversaryMatches === 'function' && calendarAnniversaryMatches(item, today));
    if (!items.length) return '今天没有纪念日；可以先建一个今天的纪念日，或用 echoDebug.anniversaryShare() 看贺卡';
    items.forEach(item => {
      const quote = {
        sender: '纪念日',
        text: `${item.name || '纪念日'} · ${item.month}月${item.day}日`,
        time: Date.now(),
        kind: 'anniversary',
        anniversaryId: item.id
      };
      const line = typeof anniversaryChatCardLine === 'function'
        ? anniversaryChatCardLine(item, 'open')
        : (item.popupHis || '今天是我们的纪念日，我记着呢。');
      sendMessage(line, 'text', false, quote);
    });
    return `已发送 ${items.length} 条纪念日引用聊天`;
  };

  function debugTodayAnniversary(kind, special) {
    const today = calendarTodayKey();
    const parts = today.split('-').map(Number);
    const allowed = ['together', 'birthday_me', 'birthday_his', 'birthday', 'custom', 'countdown'];
    const cat = kind === undefined ? 'together' : (allowed.includes(kind) ? kind : 'custom');
    const names = {
      together: '在一起纪念日',
      birthday_me: '我的生日',
      birthday_his: '他的生日',
      birthday: '测试生日',
      custom: '测试纪念日',
      countdown: '测试倒数日'
    };
    if (!Array.isArray(calendarData.__anniversaries)) calendarData.__anniversaries = [];
    let item = calendarData.__anniversaries.find(x => x && x.id === 'debug_today_anniv');
    if (!item) {
      item = { id: 'debug_today_anniv', month: parts[1], day: parts[2] };
      calendarData.__anniversaries.push(item);
    }
    Object.assign(item, {
      name: names[cat],
      kind: cat === 'countdown' ? 'countdown' : 'annual',
      category: cat,
      year: cat === 'together' ? parts[0] - 3 : parts[0] - 20,
      month: parts[1],
      day: parts[2],
      special: special !== false,
      pinned: true,
      popupFront: '',
      popupMine: cat === 'birthday_his' ? '生日快乐，今年也一起过。' : '希望明年也一起过。',
      popupHis: cat === 'birthday_me' ? '生日快乐，今天你最大。' : '今天也想和你一起过。',
      cover: '',
      remind: []
    });
    calendarSave();
    return item;
  }

  function debugShowTodayAnniversary(item) {
    if (item.special === false) {
      if (typeof showAnniversaryReminder === 'function') {
        showAnniversaryReminder([{ item, info: { days: 0, dateLabel: '今天' } }]);
      }
      return '普通提醒弹窗';
    }
    if (typeof showAnniversaryPopup === 'function') {
      showAnniversaryPopup(item, false);
      return '贺卡弹窗';
    }
    return '弹窗未加载';
  }

  E.anniversaryToday = function (kind, special) {
    if (typeof calendarTodayKey !== 'function' || typeof calendarSave !== 'function') return '日历未加载';
    const item = debugTodayAnniversary(kind, special);
    const shown = debugShowTodayAnniversary(item);
    let text = '';
    if (typeof sendMessage === 'function' && typeof anniversaryChatQuote === 'function') {
      const line = typeof anniversaryChatCardLine === 'function'
        ? anniversaryChatCardLine(item, 'open')
        : '今天是我们的纪念日，我记着呢。';
      sendMessage(line, 'text', false, anniversaryChatQuote(item, calendarTodayKey()));
      text = '，并发送了开场引用';
    }
    return `已模拟纪念日当天首次进入：${shown}（${item.name}）${text}`;
  };

  E.anniversaryQuote = function (phase) {
    if (typeof calendarTodayKey !== 'function' || typeof sendMessage !== 'function') return '日历或聊天未加载';
    const today = calendarTodayKey();
    let item = (typeof calendarAnniversaries === 'function' ? calendarAnniversaries() : [])
      .find(x => x && x.id === 'debug_today_anniv');
    if (!item) item = debugTodayAnniversary('together', true);
    const late = String(phase || '').toLowerCase() === 'late';
    let shown = '';
    if (!late) shown = '（' + debugShowTodayAnniversary(item) + '）';
    const quote = typeof anniversaryChatQuote === 'function'
      ? anniversaryChatQuote(item, today)
      : { sender: '纪念日', text: item.name || '纪念日', time: Date.now(), kind: 'anniversary', anniversaryId: item.id };
    const text = typeof anniversaryChatCardLine === 'function'
      ? anniversaryChatCardLine(item, late ? 'late' : 'open')
      : (late ? '今天快结束了，还好今天也和你一起过。' : '今天是我们的纪念日，我记着呢。');
    sendMessage(text, 'text', false, quote);
    return late ? '已发送纪念日结束前的引用' : `已展示${shown}并发送开场引用；点引用应该打开贺卡`;
  };

  E.multiSelect = function (count) {
    if (typeof chatMultiStart !== 'function' || typeof chatMultiContextFromBubble !== 'function') return '聊天未加载';
    const n = Math.max(1, Math.min(30, Number(count) || 5));
    const rows = Array.from(document.querySelectorAll('#chat .row')).slice(-n);
    if (!rows.length) return '聊天里还没有消息';
    const first = rows[0].querySelector('.bubble');
    const ctx = first && chatMultiContextFromBubble(first);
    if (!ctx) return '找不到可选的消息';
    chatMultiStart(ctx);
    rows.slice(1).forEach(row => chatMultiToggleRow(row));
    return `已进入多选并选中最近 ${rows.length} 条`;
  };

  E.anniversaryReminder = function () {
    if (typeof showAnniversaryReminder !== 'function') return 'calendar.js 没有加载';
    showAnniversaryReminder([
      { item: { name: '在一起', category: 'together' }, info: { days: 3, dateLabel: '12月8日' } },
      { item: { name: '阿桃的生日', category: 'birthday' }, info: { days: 1, dateLabel: '12月6日' } }
    ]);
    return '已显示纪念日提醒预览；点「稍后再说」可关闭';
  };

  E.anniversaryReminderCheck = function () {
    if (typeof calendarCheckAnniversaryReminders === 'function') {
      calendarCheckAnniversaryReminders();
      return '已检查 7/3/1 天纪念日提醒；没有到日期就不会弹窗';
    }
    return 'calendar.js 没有加载';
  };
  E.moodDaily = function () {
    if (typeof moodDailyGet !== 'function') return 'chat_mood.js 没有加载';
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    const key = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const data = moodDailyGet(key);
    console.log(key, data || {});
    return data || {};
  };
  E.calendarToday = function () {
    const day = (typeof calendarToday === 'function') ? calendarToday() : null;
    if (day) console.log(day);
    return day;
  };
  E.season = function (name) {
    const labels = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
    const season = labels[name] ? name : 'winter';
    document.documentElement.dataset.season = season;
    if (typeof renderSeasonDecor === 'function') renderSeasonDecor();
    return `已切换到${labels[season]}季粒子；设置里的“季节 / 纪念日装饰”和“界面动效”仍然生效`;
  };
  E.seasonDecor = function () {
    const sig = document.getElementById('seasonDecor');
    const chat = document.getElementById('chatSeasonDecor');
    const data = {
      season: document.documentElement.dataset.season || 'winter',
      signature: sig ? sig.children.length : 0,
      chat: chat ? chat.children.length : 0,
      decorations: typeof chatSettings !== 'undefined' ? chatSettings.decorations !== false : true,
      animations: typeof chatSettings !== 'undefined' ? chatSettings.animations !== false : true
    };
    console.log(data);
    return data;
  };

  E.favorites = function () {
    const rows = (typeof favorites !== 'undefined' && Array.isArray(favorites)) ? favorites : [];
    console.table(rows.map(f => ({
      kind: f.kind,
      text: f.text || f.lyric || '',
      note: f.note || '',
      source: f.role === 'me' ? '我发的' : '他发的'
    })));
    return rows;
  };

  E.text = function (text) {
    sendMessage(String(text == null ? '测试消息' : text), 'text', false);
    return '已发送文字';
  };

  E.gift = function (name, price) {
    const n = String(name || '测试礼物');
    sendMessage({ name: n, icon: '🎁', price: Number(price) || 0, val: '送了你' + n }, 'gift', false);
    return '已发送礼物：' + n;
  };

  E.redpacket = function (amount, note) {
    sendMessage({ amount: String(amount || '52.00'), note: String(note || '测试红包'), isOpened: false }, 'redpacket', false);
    return '已发送红包';
  };

  E.transfer = function (amount, note) {
    sendMessage({ amount: String(amount || '520.00'), note: String(note || '测试转账'), isOpened: false }, 'transfer', false);
    return '已发送转账';
  };

  E.interact = function (name) {
    const n = String(name || '抱抱');
    const pool = (typeof interactLibrary !== 'undefined' && Array.isArray(interactLibrary)) ? interactLibrary : [];
    const it = pool.find(x => x && x.name === n) || { name: n, icon: '💞' };
    sendMessage({ name: it.name, icon: it.icon || '💞', val: '想' + it.name, isOpened: false, interact: true }, 'interact', false);
    return '已发送互动：' + it.name;
  };

  E.interactReply = function (kind, name) {
    const k = String(kind || 'accept').toLowerCase() === 'reject' ? 'reject' : 'accept';
    if (typeof INTERACT_ACCEPT_REPLIES === 'undefined' || typeof INTERACT_REJECT_REPLIES === 'undefined') {
      return '互动后续文案文件没有加载';
    }
    const table = k === 'reject' ? INTERACT_REJECT_REPLIES : INTERACT_ACCEPT_REPLIES;
    const n = String(name || '抱抱');
    const pool = (table[n] && table[n].length) ? table[n] : table.default;
    const line = pool[Math.floor(Math.random() * pool.length)];
    sendMessage(line, 'text', false);
    return '已发送' + (k === 'reject' ? '拒绝' : '接受') + '后续：' + line;
  };

  E.location = function (text) {
    sendMessage(String(text || '在你身边(CR)'), 'location', false);
    return '已发送位置';
  };

  E.locationDefaults = function () {
    locLibrary = [
      { id: 'l1', val: '我在DR世界' },
      { id: 'l2', val: '我在CR世界' },
      { id: 'l3', val: '在你身边(CR)' },
      { id: 'l4', val: '在忙(DR)' },
      { id: 'l5', val: '我在外出(DR)' },
      { id: 'l6', val: '正在来找你(DR-CR)' },
      { id: 'l7', val: '在工作(DR)' }
    ];
    try { localStorage.setItem('loc_library', JSON.stringify(locLibrary)); } catch (e) {}
    if (typeof refreshCardsUI === 'function') refreshCardsUI();
    return '位置库已重置为 7 条内置位置';
  };

  E.musicShare = function (title) {
    let t = title;
    if (!t && typeof pickRandomSong === 'function') {
      const s = pickRandomSong();
      t = s && s.title;
    }
    t = t || '测试歌曲';
    sendMessage({ name: t, artist: '测试', val: t, note: '测试分享' }, 'musicshare', false);
    return '已分享歌曲：' + t;
  };

  E.sharePlayable = function (title) {
    const list = (typeof MUSIC_PLAYLIST !== 'undefined' && Array.isArray(MUSIC_PLAYLIST))
      ? MUSIC_PLAYLIST.filter(s => s && s.kind !== 'book' && s.src)
      : [];
    let song = null;
    const q = title == null ? '' : String(title).trim();
    if (q) song = list.find(s => s.title === q) || list.find(s => s.title.includes(q));
    if (!song && typeof pickRandomSong === 'function') song = pickRandomSong();
    if (!song) return '没有可播放歌曲';
    sendMessage({ name: song.title, artist: song.artist, val: song.title, note: '测试分享' }, 'musicshare', false);
    return '已分享可播放音乐：' + song.title;
  };

  E.shareLyric = function (title) {
    const list = (typeof SHARE_ONLY_SONGS !== 'undefined' && Array.isArray(SHARE_ONLY_SONGS))
      ? SHARE_ONLY_SONGS
      : [];
    if (!list.length) return 'share_songs.js 还没有歌';
    let song = null;
    const q = title == null ? '' : String(title).trim();
    if (q) song = list.find(s => s && s.title === q) || list.find(s => s && s.title.includes(q));
    if (!song) song = list[Math.floor(Math.random() * list.length)];
    if (!song) return '没有找到这首歌';
    sendMessage({
      name: song.title,
      artist: song.artist || '分享',
      lyric: song.lyric || '',
      noPlay: true,
      val: song.title
    }, 'musicshare', false);
    return '已分享歌词卡：' + song.title;
  };

  E.musicInvite = function (title) {
    const t = title ? String(title) : '';
    sendMessage({ name: t, artist: '测试' }, 'musicinvite', false);
    return '已发送一起听邀请';
  };

  E.choice = function (title, options, pickCount) {
    const opts = (Array.isArray(options) ? options : ['选项 A', '选项 B'])
      .map(x => ({ text: String(x) }))
      .filter(x => x.text.trim());
    if (!opts.length) return '至少需要一个选项';
    const pick = Math.max(1, Math.min(Number(pickCount) || 1, opts.length));
    const t = String(title || '帮我选一下');
    sendMessage({ title: t, options: opts, pickCount: pick, chosen: [], val: t }, 'choice', false);
    return '已发送选择卡';
  };

  E.pat = function () {
    if (typeof triggerPat === 'function') {
      triggerPat(false);
      return '已拍一拍';
    }
    return '拍一拍函数不可用';
  };

  E.network = function (mode) {
    const m = String(mode || '2G');
    if (typeof setOtherNetworkMode === 'function') setOtherNetworkMode(m, { silent: false });
    return '网络已切换为 ' + m;
  };

  E.status = function (id, reason) {
    if (typeof STATUS_MAIN === 'undefined' || typeof otherStatus === 'undefined') return '状态函数不可用';
    const s = STATUS_MAIN.find(x => x && x.id === String(id || 'offline')) || STATUS_MAIN[0];
    otherStatus.main = s;
    otherStatus.sub = null;
    if (s.id === 'offline') {
      window.__offlineReason = reason || 'generic';
      if (typeof resetOfflineReturnState === 'function') resetOfflineReturnState();
    }
    if (typeof renderOtherStatus === 'function') renderOtherStatus();
    if (s.id === 'offline' && typeof setOtherNetworkMode === 'function') setOtherNetworkMode('2G', { silent: true });
    return '状态已切换为 ' + s.label;
  };

  E.offline = function (reason) { return E.status('offline', reason); };
  E.online = function () {
    if (typeof setOtherOnline === 'function') { setOtherOnline(); return '已恢复在线'; }
    return '在线函数不可用';
  };

  E.offlineAuto = function () {
    if (typeof sendOfflineAutoReply === 'function') {
      sendOfflineAutoReply();
      return '已尝试发送离线自动回复';
    }
    return '离线自动回复函数不可用';
  };

  E.offlineReturn = function () {
    const reason = window.__offlineReason || 'generic';
    let line = (typeof pickOfflineReturnLine === 'function') ? pickOfflineReturnLine(reason) : '';
    if (!line) {
      const lines = (typeof offlineReplyLines !== 'undefined' && Array.isArray(offlineReplyLines) && offlineReplyLines.length)
        ? offlineReplyLines : ['刚刚没看手机，怎么啦？'];
      line = lines[Math.floor(Math.random() * lines.length)];
    }
    if (Math.random() < 0.55) line += ' ' + (Math.random() < 0.5 ? '😭' : '🥺');
    if (typeof setOtherOnline === 'function') setOtherOnline();
    window.__offlineReason = '';
    if (typeof sendMessage === 'function') sendMessage(line, 'text', false);
    return '已模拟离线回来：' + line;
  };

  E.networkRecover = function () {
    if (typeof setOtherNetworkMode !== 'function') return '网络函数不可用';
    window.__slowNetworkStartedAt = Date.now() - 12000;
    window.__slowNetworkHadUserMsg = true;
    window.__lastNetworkRecoveryAt = 0;
    setOtherNetworkMode('WiFi', { silent: false });
    return '已模拟 2G → WiFi 恢复';
  };

  E.typing = function (on) {
    if (on === false) {
      if (typeof hideTypingIndicator === 'function') hideTypingIndicator();
      return '已收起正在输入';
    }
    if (typeof showTypingIndicator === 'function') showTypingIndicator('测试输入…');
    return '已显示正在输入';
  };

  E.signature = function (text) {
    if (text === undefined || text === null) return E.randomSignature();
    const value = String(text).trim();
    if (!value) return '签名不能为空';
    chatSettings.signature = value;
    saveAllData();
    const sigEl = document.getElementById('signatureBar');
    if (sigEl && sigEl.classList.contains('lyric-bubble')) {
      if (typeof savedSignatureText !== 'undefined') savedSignatureText = value;
    } else if (typeof setSignatureText === 'function') {
      setSignatureText(value);
    } else if (typeof applyChatSettings === 'function') {
      applyChatSettings();
    }
    return '个性签名已更新：' + value;
  };

  E.randomSignature = function () {
    if (typeof changeSignatureNow !== 'function') return '签名函数不可用';
    if (changeSignatureNow()) return '已随机换签名：' + chatSettings.signature;
    return '签名库为空或没有别的签名';
  };

  E.signatureList = function () {
    const list = (typeof signatureLibrary !== 'undefined' && Array.isArray(signatureLibrary)) ? signatureLibrary : [];
    if (!list.length) return '签名库为空';
    list.forEach((item, i) => console.log(i + 1 + '.', item && item.val));
    if (chatSettings && chatSettings.signature) say('当前：' + chatSettings.signature);
    return '共 ' + list.length + ' 条签名';
  };

  E.reply = function () {
    if (typeof randomReply === 'function') { randomReply(); return '已随机回复'; }
    return '随机回复函数不可用';
  };

  E.image = function (hour, month, day) {
    if (typeof sendRandomSvgImage !== 'function') return '内置图片函数不可用';
    const h = hour == null ? new Date().getHours() : Number(hour);
    const ok = sendRandomSvgImage({ hour: h, month, day, ignoreCooldown: true });
    if (!ok) return '没有符合这个时间的图片';
    const file = (typeof lastSvgImageFile !== 'undefined') ? lastSvgImageFile : '';
    return '已发送内置图片：' + file;
  };

  E.solar = function () {
    if (typeof solarTodayReport !== 'function') return '日照模块不可用';
    const report = solarTodayReport();
    console.table([report['上海'], report['广西']]);
    return '上海日出 ' + report['上海'].日出 + '，日落 ' + report['上海'].日落 +
      '；广西日出 ' + report['广西'].日出 + '，日落 ' + report['广西'].日落;
  };

  E.imageFile = function (file, caption) {
    if (typeof sendRandomSvgImage !== 'function') return '内置图片函数不可用';
    const name = String(file || '').trim();
    if (!name) return '用法：echoDebug.imageFile("bath_06_night.svg")';
    const ok = sendRandomSvgImage({ file: name, caption, ignoreCooldown: true });
    return ok ? '已发送内置图片：' + name : '找不到这张图片：' + name;
  };

  E.images = function () {
    if (typeof IMAGE_SVG_CATALOG === 'undefined' || !Array.isArray(IMAGE_SVG_CATALOG)) return '图片目录不可用';
    const rows = IMAGE_SVG_CATALOG.map(item => {
      const times = item.times
        ? Object.keys(item.times).filter(k => item.times[k] > 0).map(k => k + ':' + item.times[k]).join(' ')
        : '全天';
      const months = item.months
        ? Object.keys(item.months).filter(k => item.months[k] > 0).map(k => k + ':' + item.months[k]).join(' ')
        : '全年';
      const week = (item.weekday != null || item.weekend != null)
        ? `工作日:${item.weekday || 0} 周末:${item.weekend || 0}`
        : '不限';
      return {
        文件: item.file,
        分类: item.category,
        天气: item.weather || '',
        月份权重: months,
        星期权重: week,
        时段权重: times,
        配文数: (item.captions || []).length
      };
    });
    console.table(rows);
    return '共 ' + rows.length + ' 张内置图片';
  };

  E.captions = function (file) {
    if (typeof findSvgImageEntry !== 'function') return '图片目录不可用';
    const entry = findSvgImageEntry(file);
    if (!entry) return '找不到这张图片：' + String(file || '');
    const list = entry.captions || [];
    list.forEach((text, i) => console.log(i + 1 + '.', text));
    if (!list.length) return '这张图还没有配文';
    return entry.file + ' 共 ' + list.length + ' 条配文';
  };

  E.clearHisMoodToday = function () {
    if (typeof calendarEnsureDay !== 'function') return '日历模块不可用';
    const key = calendarTodayKey();
    const day = calendarEnsureDay(key);
    day.him = calendarEmptyHim();
    day.hisMoodDebugHold = true;
    delete day.hisMoodDue;
    delete day.hisMoodRemindRequested;
    if (typeof calendarHisMoodTimers !== 'undefined' && calendarHisMoodTimers.get) {
      const timer = calendarHisMoodTimers.get(key);
      if (timer) clearTimeout(timer);
      calendarHisMoodTimers.delete(key);
    }
    calendarSave();
    if (typeof calendarDraft !== 'undefined' && calendarDraft && calendarSelectedDate === key) {
      calendarDraft.him = calendarEmptyHim();
      const noteEl = document.getElementById('calendarHisNote');
      if (noteEl) noteEl.value = '';
      if (typeof calendarMoodPicker === 'function') calendarMoodPicker('hisMoodPicker', 'him');
    }
    if (typeof calendarUpdateHisMoodHint === 'function') calendarUpdateHisMoodHint();
    return '已清空今天他的心情和记录状态，可测试提醒按钮';
  };

  E.myMoodReminder = function () {
    if (typeof calendarEnsureDay !== 'function') return '日历模块不可用';
    const key = calendarTodayKey();
    const day = calendarEnsureDay(key);
    day.me = { mood: '', label: '', emoji: '', note: '' };
    calendarSave();
    if (typeof calendarDraft !== 'undefined' && calendarDraft && calendarSelectedDate === key) {
      calendarDraft.me = day.me;
      if (typeof calendarMoodPicker === 'function') calendarMoodPicker('myMoodPicker', 'me');
    }
    if (typeof refreshMoodQuoteCards === 'function') refreshMoodQuoteCards(key);
    if (typeof sendMyMoodReminderChat === 'function') sendMyMoodReminderChat(key);
    return '已清空今天我的心情，并让他发来引用提醒';
  };

  E.memoryBox = function (kind) {
    if (typeof maybeSendMemoryBox !== 'function') return '回忆盲盒模块不可用';
    const type = ['chat', 'favorite', 'memory'].includes(kind) ? kind : '';
    const ok = maybeSendMemoryBox(true, type);
    const label = { chat: '聊天记录', favorite: '收藏夹', memory: '回忆录' }[type] || '随机';
    return ok ? `已发送回忆盲盒（${label}）` : `没有可抽取的${label}内容`;
  };
  E.memoryBoxChat = function () { return E.memoryBox('chat'); };
  E.memoryBoxFavorite = function () { return E.memoryBox('favorite'); };
  E.memoryBoxMemory = function () { return E.memoryBox('memory'); };

  E.memoryBoxReset = function () {
    if (typeof memoryBoxReset !== 'function') return '回忆盲盒模块不可用';
    memoryBoxReset();
    return '已清除回忆盲盒冷却和已抽记录';
  };

  // 生活片段：查看库里有多少、某一小时可能拼出什么
  E.life = function () {
    if (typeof lifeLibrary === 'undefined') return '生活片段库不可用';
    const count = k => lifeLibrary.filter(x => x.kind === k).length;
    return `整句 ${count('whole')} · 动作 ${count('action')} · 地点 ${count('place')} · 细节 ${count('detail')}`;
  };
  E.lifeAt = function (hour) {
    if (typeof lifeLibComposeAt !== 'function') return '生活片段库不可用';
    const h = Math.max(0, Math.min(23, Number(hour) || 0));
    const out = [];
    for (let i = 0; i < 6; i++) {
      const s = lifeLibComposeAt(h);
      if (!s) { out.push('（这个小时没有素材）'); continue; }
      out.push(`${String(h).padStart(2, '0')}:00  ${s.icon} ${s.text}`);
    }
    return out.join('\n');
  };
  E.lifeWindows = function () {
    if (typeof lifeLibrary === 'undefined') return '生活片段库不可用';
    return lifeLibrary.filter(x => x.windows && x.windows.length)
      .map(x => `${x.text}: ` + x.windows.map(w => `${w.from}-${w.to} 权重${w.weight}`).join(' / '))
      .join('\n') || '没有分时段条目';
  };
  E.autoStatus = function () {
    const info = {
      autoReplyTime: (typeof chatSettings !== 'undefined') ? chatSettings.autoReplyTime : '?',
      autoReplyCount: (typeof chatSettings !== 'undefined') ? chatSettings.autoReplyCount : '?',
      maxCount: (typeof autoReplyMaxFor === 'function') ? autoReplyMaxFor(chatSettings.autoReplyTime) : '?',
      documentHidden: document.hidden,
      hisStatus: (typeof getOtherStatusMain === 'function') ? getOtherStatusMain() : '?',
      lastVisit: null,
      hiddenAt: null,
      lastInteractionTime: null,
      pendingReplies: (typeof pendingReplyCount !== 'undefined') ? pendingReplyCount : '?',
      autoTimers: (typeof autoCycleTimers !== 'undefined') ? autoCycleTimers.length : '?',
      isPc: (typeof absenceIsPc === 'function') ? absenceIsPc() : '?',
      idleFrom: (typeof pcIdleAt !== 'undefined' && pcIdleAt) ? new Date(pcIdleAt).toLocaleString() : null
    };
    try { info.lastVisit = new Date(Number(localStorage.getItem('echo_last_visit_at')) || 0).toLocaleString(); } catch (e) {}
    try { info.hiddenAt = new Date(Number(localStorage.getItem('echo_hidden_at')) || 0).toLocaleString(); } catch (e) {}
    if (typeof lastInteractionTime !== 'undefined') info.lastInteractionTime = new Date(lastInteractionTime).toLocaleString();
    return JSON.stringify(info, null, 2);
  };

  E.musicList = function () {
    if (typeof MUSIC_PLAYLIST === 'undefined') return '歌单不可用';
    return MUSIC_PLAYLIST.map((s, i) => `${i + 1}. ${s.title} - ${s.artist || ''}`).join('\n');
  };

  window.echoDebug = E;
})();
