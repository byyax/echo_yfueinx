// ===== 信号检测 =====
// 纯随机的小互动：显示双方连接状态，不影响真实网络或回复概率。
const SIGNAL_STAGES = [
  { key: 'perfect', title: '信号畅通无阻', desc: '连接很稳，像你就在我旁边。', color: '#6fbf73', min: 94, max: 100 },
  { key: 'good', title: '信号良好', desc: '有一点点波动，不影响聊天。', color: '#7fb8a4', min: 78, max: 93 },
  { key: 'normal', title: '信号一般', desc: '有点卡顿，但还听得清。', color: '#d6ad55', min: 55, max: 77 },
  { key: 'weak', title: '信号模糊不清', desc: '断断续续的，请耐心等一下。', color: '#d58a55', min: 28, max: 54 },
  { key: 'bad', title: '线路修复中', desc: '连接不太稳定，我还在努力听见你。', color: '#d56b78', min: 5, max: 27 }
];

let signalTimer = null;

function signalBuildWave() {
  const box = document.getElementById('signalWaveform');
  if (!box) return;
  box.innerHTML = '';
  for (let i = 0; i < 14; i++) {
    const bar = document.createElement('i');
    bar.style.animationDelay = `${(i % 7) * 0.09}s`;
    box.appendChild(bar);
  }
}

function signalRunCheck() {
  const modal = document.getElementById('signalModal');
  const card = document.getElementById('signalCard');
  const percent = document.getElementById('signalPercent');
  const title = document.getElementById('signalTitle');
  const desc = document.getElementById('signalDesc');
  if (!modal || !card) return;
  modal.classList.add('show');
  card.className = 'signal-card checking';
  if (percent) percent.textContent = '--';
  if (title) title.textContent = '正在检测…';
  if (desc) desc.textContent = '看看我们之间的信号怎么样。';
  signalBuildWave();
  if (signalTimer) clearTimeout(signalTimer);
  signalTimer = setTimeout(() => {
    const stage = SIGNAL_STAGES[Math.floor(Math.random() * SIGNAL_STAGES.length)];
    const value = stage.min + Math.floor(Math.random() * (stage.max - stage.min + 1));
    card.className = 'signal-card level-' + stage.key;
    card.style.setProperty('--signal-color', stage.color);
    if (percent) percent.textContent = value + '%';
    if (title) title.textContent = stage.title;
    if (desc) desc.textContent = stage.desc;
  }, 900 + Math.random() * 500);
}

function signalClose() {
  if (signalTimer) { clearTimeout(signalTimer); signalTimer = null; }
  const modal = document.getElementById('signalModal');
  if (modal) modal.classList.remove('show');
}

const toolSignal = document.getElementById('toolSignal');
if (toolSignal) toolSignal.onclick = () => {
  if (typeof closePanels === 'function') closePanels();
  signalRunCheck();
};
const signalRetry = document.getElementById('signalRetry');
if (signalRetry) signalRetry.onclick = signalRunCheck;
const signalCloseBtn = document.getElementById('signalClose');
if (signalCloseBtn) signalCloseBtn.onclick = signalClose;

window.signalRunCheck = signalRunCheck;
window.signalClose = signalClose;
