// ===== 小游戏：猜数字 / 猜拳，以及他的游戏邀请 =====
const GAME_INVITE_COOLDOWN = 30 * 60 * 1000;
const GAME_INVITE_KEY = 'echo_last_game_invite_at';

let guessState = { target: 0, tries: 0, done: false };
let rpsState = { round: 0, me: 0, him: 0, done: false };
let gameMode = '';
let gameBusy = false;
let gameTimers = [];

function clearGameTimers() {
  gameTimers.forEach(id => { clearTimeout(id); clearInterval(id); });
  gameTimers = [];
}

function gameLater(fn, ms) {
  const id = setTimeout(fn, ms);
  gameTimers.push(id);
  return id;
}

function gameHimName() {
  return (typeof chatSettings !== 'undefined' && chatSettings.otherName) ? chatSettings.otherName : '他';
}

function gameMyNickname() {
  if (typeof myCallName === 'function') return myCallName();
  return (typeof chatSettings !== 'undefined' && chatSettings.myName) ? chatSettings.myName : '你';
}

function lastGameInviteAt() {
  try { return parseInt(localStorage.getItem(GAME_INVITE_KEY) || '0', 10) || 0; } catch (e) { return 0; }
}

function hasPendingGameInvite() {
  return Array.isArray(chatHistory) && chatHistory.some(m =>
    m && m.type === 'gameinvite' && m.content && !m.content.isOpened
  );
}

function sendRandomGameInvite() {
  if (typeof sendMessage !== 'function') return false;
  if (hasPendingGameInvite()) return false;
  if (Date.now() - lastGameInviteAt() < GAME_INVITE_COOLDOWN) return false;
  const modal = document.getElementById('gameModal');
  if (modal && modal.classList.contains('show')) return false;

  const games = [
    { game: 'guess', gameName: '猜数字' },
    { game: 'rps', gameName: '猜拳' }
  ];
  const pick = games[Math.floor(Math.random() * games.length)];
  sendMessage({
    game: pick.game,
    gameName: pick.gameName,
    isOpened: false,
    val: '想和你玩一局' + pick.gameName
  }, 'gameinvite', false);
  try { localStorage.setItem(GAME_INVITE_KEY, String(Date.now())); } catch (e) {}
  return true;
}

function gameInviteReplyLine(kind, game) {
  const table = kind === 'reject' ? GAME_REJECT_REPLIES : GAME_ACCEPT_REPLIES;
  const key = (game === 'guess' || game === 'rps') ? game : 'default';
  const pool = (table && table[key] && table[key].length) ? table[key] : (table && table.default) || [];
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : '';
}

function scheduleGameInviteReply(kind, game) {
  if (typeof sendMessage !== 'function') return;
  const line = gameInviteReplyLine(kind, game);
  if (!line) return;
  const delay = 900 + Math.random() * 900;
  setTimeout(() => sendMessage(line, 'text', false), delay);
}

function sendGameInviteReplyNow(kind, game) {
  const line = gameInviteReplyLine(kind, game);
  if (line && typeof sendMessage === 'function') sendMessage(line, 'text', false);
  return line;
}

function gameLog(id, text, mine) {
  const box = document.getElementById(id);
  if (!box) return;
  const line = document.createElement('div');
  line.className = 'game-line' + (mine ? ' me' : '');
  line.textContent = text;
  box.appendChild(line);
  box.scrollTop = box.scrollHeight;
}

function setGameStage(emoji, animation, text) {
  const el = document.getElementById('gameStageEmoji');
  if (el) {
    el.textContent = emoji;
    el.className = 'game-stage-emoji';
    void el.offsetWidth;
    if (animation) el.classList.add(animation);
  }
  const textEl = document.getElementById('gameStageText');
  if (textEl) textEl.textContent = text || '';
}

function showGameLobby() {
  clearGameTimers();
  gameBusy = false;
  gameMode = '';
  const lobby = document.getElementById('gameLobby');
  const play = document.getElementById('gamePlay');
  if (lobby) lobby.style.display = 'block';
  if (play) play.style.display = 'none';
}

function showGame(mode) {
  clearGameTimers();
  gameMode = mode === 'rps' ? 'rps' : 'guess';
  gameBusy = false;
  const lobby = document.getElementById('gameLobby');
  const play = document.getElementById('gamePlay');
  const title = document.getElementById('gamePlayTitle');
  const guess = document.getElementById('gameGuess');
  const rps = document.getElementById('gameRps');
  if (lobby) lobby.style.display = 'none';
  if (play) play.style.display = 'block';
  if (title) title.textContent = gameMode === 'rps' ? '猜拳' : '猜数字';
  if (guess) guess.style.display = gameMode === 'guess' ? 'block' : 'none';
  if (rps) rps.style.display = gameMode === 'rps' ? 'block' : 'none';
  if (gameMode === 'guess') resetGuess(); else resetRps();
}

function resetGuess() {
  clearGameTimers();
  gameBusy = false;
  guessState = { target: 1 + Math.floor(Math.random() * 100), tries: 0, done: false };
  const hint = document.getElementById('gameGuessHint');
  const log = document.getElementById('gameGuessLog');
  const input = document.getElementById('gameGuessInput');
  if (hint) hint.textContent = `${gameHimName()}想好了一个 1～100 的数字。`;
  if (log) log.innerHTML = '';
  if (input) { input.value = ''; input.disabled = false; }
  setGameStage('🤔', 'game-bounce', '在想一个数字……');
  gameLog('gameGuessLog', `${gameHimName()}：我想好了，你猜。`);
}

function submitGuess() {
  if (guessState.done || gameBusy) return;
  const input = document.getElementById('gameGuessInput');
  const hint = document.getElementById('gameGuessHint');
  const value = input ? Number(input.value) : NaN;
  if (!Number.isFinite(value) || value < 1 || value > 100 || Math.floor(value) !== value) {
    showToast('请输入 1～100 的整数');
    return;
  }

  gameBusy = true;
  guessState.tries++;
  gameLog('gameGuessLog', `我：${value}`, true);
  if (input) { input.value = ''; input.disabled = true; }
  setGameStage('🤔', 'game-bounce', '让我看看……');

  gameLater(() => {
    if (value === guessState.target) {
      guessState.done = true;
      const hitLines = [
        `猜中了，就是 ${guessState.target}。`,
        `厉害，${guessState.target}，被你找到了。`,
        `对，就是 ${guessState.target}。`,
        `这都能猜到，${guessState.target}。`
      ];
      setGameStage('🎉', 'game-pop', `猜中了！是 ${guessState.target}`);
      gameLog('gameGuessLog', `${gameHimName()}：${gamePick(hitLines)}`);
      if (hint) hint.textContent = `猜中了！用了 ${guessState.tries} 次。`;
      if (typeof boostMood === 'function') boostMood('happy', 1.1, 2 * 60000);
    } else {
      const tooHigh = value > guessState.target;
      const emoji = tooHigh ? '⬇️' : '⬆️';
      const replies = tooHigh
        ? ['大了。', '有点大，再小一点。', '高了。', '往上了一点，再收收。', '不是这个，往小猜。']
        : ['小了。', '再大一点。', '低了。', '还差一点，往大猜。', '不是这个，再大胆点。'];
      setGameStage(emoji, 'game-pop', tooHigh ? '大了' : '小了');
      gameLog('gameGuessLog', `${gameHimName()}：${gamePick(replies)}`);
      if (guessState.tries >= 7) {
        guessState.done = true;
        const failLines = [
          `七次到了，答案是 ${guessState.target}。`,
          `没猜中，答案是 ${guessState.target}。`,
          `差一点，答案其实是 ${guessState.target}。`
        ];
        setGameStage('💤', 'game-pop', `答案是 ${guessState.target}`);
        gameLog('gameGuessLog', `${gameHimName()}：${gamePick(failLines)}`);
        if (hint) hint.textContent = `没猜中，答案是 ${guessState.target}。`;
      } else if (hint) {
        hint.textContent = `还剩 ${7 - guessState.tries} 次机会。`;
      }
    }
    gameBusy = false;
    if (input) input.disabled = guessState.done;
    if (!guessState.done && input) input.focus();
  }, 560);
}

const RPS_NAMES = { rock: '石头', scissors: '剪刀', paper: '布' };
const RPS_EMOJI = { rock: '✊', scissors: '✌️', paper: '🖐️' };
const RPS_WINS = { rock: 'scissors', scissors: 'paper', paper: 'rock' };

const RPS_ROUND_WIN = ['你赢了。', '这局你厉害。', '我输了。', '被你算到了。'];
const RPS_ROUND_LOSE = ['我赢了。', '这局我拿下。', '嘿嘿，我赢了。', '你输啦。'];
const RPS_ROUND_DRAW = ['平局。', '想到一块去了。', '再来一局？'];
const RPS_FINAL_WIN = ['你赢了！', '这局归你。', '厉害，我认输。'];
const RPS_FINAL_LOSE = ['我赢了。', '这局我的。', '承让。'];
const RPS_FINAL_DRAW = ['平局。', '谁也没赢。', '再来一局？'];
function gamePick(list) { return list[Math.floor(Math.random() * list.length)]; }

function resetRps() {
  clearGameTimers();
  gameBusy = false;
  rpsState = { round: 0, me: 0, him: 0, done: false };
  const hint = document.getElementById('gameRpsHint');
  const log = document.getElementById('gameRpsLog');
  if (hint) hint.textContent = '三局两胜，出吧。';
  if (log) log.innerHTML = '';
  setGameStage('✊', 'game-bounce', '石头、剪刀、布……');
  gameLog('gameRpsLog', `${gameHimName()}：三局两胜，你先出。`);
}

function playRps(player) {
  if (rpsState.done || gameBusy) return;
  gameBusy = true;
  const buttons = document.querySelectorAll('[data-rps]');
  buttons.forEach(btn => { btn.disabled = true; });

  const keys = Object.keys(RPS_NAMES);
  const him = keys[Math.floor(Math.random() * keys.length)];
  const cycle = ['✊', '✌️', '🖐️'];
  let i = 0;
  setGameStage(cycle[0], 'game-shake', '');
  const interval = setInterval(() => {
    i++;
    setGameStage(cycle[i % cycle.length], 'game-shake', '');
  }, 90);
  gameTimers.push(interval);

  gameLater(() => {
    clearInterval(interval);
    rpsState.round++;
    let result;
    let line;
    let stageEmoji;
    if (player === him) {
      result = '平局';
      line = gamePick(RPS_ROUND_DRAW);
      stageEmoji = '🤝';
    } else if (RPS_WINS[player] === him) {
      result = '你赢了';
      line = gamePick(RPS_ROUND_WIN);
      stageEmoji = '🎉';
      rpsState.me++;
    } else {
      result = '我赢了';
      line = gamePick(RPS_ROUND_LOSE);
      stageEmoji = '😏';
      rpsState.him++;
    }

    setGameStage(stageEmoji, 'game-pop', result);
    gameLog('gameRpsLog', `我：${RPS_NAMES[player]}`, true);
    gameLog('gameRpsLog', `${gameHimName()}：${RPS_NAMES[him]}，${line}`);

    const hint = document.getElementById('gameRpsHint');
    if (hint) hint.textContent = `第 ${rpsState.round} 局 · 你 ${rpsState.me} : ${rpsState.him} ${gameHimName()}`;

    if (rpsState.round >= 3) {
      rpsState.done = true;
      let final;
      if (rpsState.me > rpsState.him) {
        final = gamePick(RPS_FINAL_WIN);
        setGameStage('🏆', 'game-pop', final);
      } else if (rpsState.me < rpsState.him) {
        final = gamePick(RPS_FINAL_LOSE);
        setGameStage('😏', 'game-pop', final);
      } else {
        final = gamePick(RPS_FINAL_DRAW);
        setGameStage('🤝', 'game-pop', final);
      }
      gameLog('gameRpsLog', `${gameHimName()}：${final}`);
      if (hint) hint.textContent = `${final} 你 ${rpsState.me} : ${rpsState.him} ${gameHimName()}`;
      if (typeof boostMood === 'function') {
        if (rpsState.me > rpsState.him) boostMood('happy', 1.1, 2 * 60000);
        else if (rpsState.me < rpsState.him) boostMood('playful', 1.1, 2 * 60000);
      }
    }
    gameBusy = false;
    buttons.forEach(btn => { btn.disabled = rpsState.done; });
  }, 720);
}

function openGameModal(mode) {
  if (typeof closePanels === 'function') closePanels();
  const modal = document.getElementById('gameModal');
  if (modal) modal.classList.add('show');
  if (mode === 'guess' || mode === 'rps') showGame(mode);
  else showGameLobby();
}

function closeGameModal() {
  clearGameTimers();
  gameBusy = false;
  const modal = document.getElementById('gameModal');
  if (modal) modal.classList.remove('show');
}

(function bindGameUI() {
  const close = document.getElementById('closeGameBtn');
  if (close) close.onclick = closeGameModal;
  document.querySelectorAll('[data-game-select]').forEach(btn => {
    btn.onclick = () => showGame(btn.dataset.gameSelect);
  });
  const back = document.getElementById('gameBackBtn');
  if (back) back.onclick = showGameLobby;
  const guessBtn = document.getElementById('gameGuessBtn');
  if (guessBtn) guessBtn.onclick = submitGuess;
  const guessInput = document.getElementById('gameGuessInput');
  if (guessInput) guessInput.onkeydown = e => { if (e.key === 'Enter') submitGuess(); };
  const guessReset = document.getElementById('gameGuessReset');
  if (guessReset) guessReset.onclick = resetGuess;
  const rpsReset = document.getElementById('gameRpsReset');
  if (rpsReset) rpsReset.onclick = resetRps;
  document.querySelectorAll('[data-rps]').forEach(btn => {
    btn.onclick = () => playRps(btn.dataset.rps);
  });
  const tool = document.getElementById('toolGame');
  if (tool) tool.onclick = () => openGameModal('');
})();

window.openGameModal = openGameModal;
window.sendRandomGameInvite = sendRandomGameInvite;
