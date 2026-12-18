// ===== 陪着我：落地 / 呼吸 / 睡前 / 显化 =====
// 本地小层，不写聊天记录，不联网；只暂停在线自动回复。
(function () {
  const AFFIRM_CATS = [
    { id: 'all', name: '随机' },
    { id: 'safe', name: '安全感' },
    { id: 'confident', name: '自信' },
    { id: 'abundant', name: '富足' },
    { id: 'wealth', name: '富裕' },
    { id: 'body', name: '身体' },
    { id: 'rest', name: '休息' },
    { id: 'relation', name: '关系' },
    { id: 'bond', name: '相处' },
    { id: 'appearance', name: '外貌' },
    { id: 'heal', name: '疗愈' }
  ];
  const AFFIRMATIONS = {
    safe: [
      '我现在是安全的，可以慢一点。',
      '此刻没有危险，我的身体可以慢慢放松。',
      '我可以先停在这里，不用马上处理所有事。',
      '我的感受是真的，但它不会伤害我。',
      '我可以害怕，也可以同时留在当下。',
      '我可以把注意力放回呼吸，一次只做一件事。',
      '我现在不需要解释，也不需要证明什么。',
      '我可以被接住，也可以自己站稳。',
      '我可以先把脚放回地面，感受它托住我。',
      '此刻我可以什么都不做，先让自己缓一缓。',
      '我的身体知道怎么保护我，我可以配合它慢下来。',
      '我可以把注意力放在眼前这一小块地方。'
    ],
    confident: [
      '我做成过很多事，这次也可以一步一步来。',
      '我不需要完美，才有资格开始。',
      '我的判断有价值，我可以相信自己的感受。',
      '我可以不会，但我可以学。',
      '我不必和任何人比较，我有自己的节奏。',
      '我可以表达需要，也可以拒绝不舒服的事。',
      '我走过的路，已经证明了我比想象中更有力量。',
      '我可以紧张，也可以带着紧张往前走。',
      '我做过的事里，有很多比我想象中更难的。',
      '我可以相信自己的判断，也可以随时调整。',
      '我不需要一次就做对，我可以边做边学。',
      '我的声音值得被听见，我的想法值得被认真对待。'
    ],
    abundant: [
      '我值得拥有足够的时间、空间和选择。',
      '我可以接受好的东西进入我的生活。',
      '我不需要靠透支自己来换取价值。',
      '我的生活有空间容纳更多可能。',
      '我可以慢慢积累，不必一次拥有一切。',
      '我愿意为自己争取合理的回报。',
      '我可以让别人帮助我，也可以接住善意。',
      '我可以允许生活变得轻松一点。',
      '我不需要靠匮乏感推动自己。',
      '我可以拥有丰盛的关系、休息和注意力。',
      '我值得被善待，也值得拥有余裕。',
      '我的内在可以一点点变得充盈。',
      '我不必等到拥有更多，才开始好好生活。'
    ],
    wealth: [
      '我值得拥有足够的钱。',
      '金钱可以自然地流向我，我也可以安心地接住它。',
      '我的价值不取决于存款，但我值得拥有足够的钱。',
      '我可以赚到让我安心的钱，也可以花得心安。',
      '我不需要为每一笔开销感到羞耻。',
      '我可以拥有稳定、持续、越来越好的收入。',
      '我允许自己过上不必时时计算的生活。',
      '钱可以成为照顾我的工具，而不是压着我的东西。',
      '我可以慢慢建立起让自己安心的存款。',
      '我的收入可以稳定增长。',
      '我可以找到适合自己的赚钱方式。',
      '我可以安心收下我应得的钱。',
      '我可以让钱为我工作，而不是追着钱跑。',
      '我值得通过自己的劳动获得体面的回报。'
    ],
    body: [
      '我的身体已经在尽力保护我，我可以对它温柔一点。',
      '我可以慢慢呼吸，让肩膀放下来。',
      '我可以休息，身体不需要一直紧绷。',
      '我可以听见身体的需要，并且回应它。',
      '我现在可以喝一口水，活动一下。',
      '我的身体不是敌人，它一直站在我这边。',
      '我可以把肩膀放下来，让呼吸变深一点。',
      '我的身体在慢慢恢复，我可以给它时间。',
      '我可以选择让身体舒服一点的姿势。',
      '我值得被好好照顾，先从一口热水和一次休息开始。'
    ],
    rest: [
      '我允许自己休息，这不是退步。',
      '今天做到一点，就已经够了。',
      '我可以把没做完的事留到明天。',
      '我不需要一直有用，才值得被留下。',
      '我可以什么都不做，只是待一会儿。',
      '休息是我应得的，不是奖励。',
      '我今天已经够努力了，可以停在这里。',
      '我可以关掉一会儿世界，等有力气再打开。',
      '慢下来不会让我落后，只会让我走得更稳。',
      '我可以把明天的事留给明天。'
    ],
    relation: [
      '我值得被温柔对待，包括被我自己。',
      '我可以被爱，不需要先变得更好。',
      '我不需要讨好谁，才能留在关系里。',
      '我可以设立边界，真正在意我的人会尊重它。',
      '我可以慢慢相信，有人愿意听我说话。',
      '我不用一个人扛下所有事。',
      '我可以靠近让我舒服的人，也可以远离让我消耗的人。',
      '我值得被认真回应，而不是被敷衍。',
      '我可以表达不舒服，而不必先证明自己有理。',
      '真正适合我的关系，不需要我一直小心翼翼。'
    ],
    bond: [
      '我能感觉到他在我身边，这让我很安心。',
      '和他相处时，我可以做自己，不需要表演。',
      '我可以接住他的温柔，也可以回给他温柔。',
      '我们之间可以很顺畅，不需要猜来猜去。',
      '我可以放心依赖他，也可以保留自己的空间。',
      '被他陪着的时候，我感到温暖，也感到幸福。',
      '我值得一段让我放松、而不是让我紧绷的关系。',
      '我们可以慢慢来，不用急着证明什么。',
      '我可以安心地喜欢他，也可以安心地做自己。',
      '他的陪伴让我觉得，今天也没有那么难熬。',
      '我们可以有安静的时候，不需要一直找话题。',
      '我可以把开心和不开心都告诉他，他不会因此离开。'
    ],
    appearance: [
      '我的皮肤在慢慢变好，我可以温柔地照顾它。',
      '我的骨相很好看，镜头和光都会站在我这边。',
      '我的眼睛有神，笑起来很好看。',
      '我的头发在变得更健康、更有光泽。',
      '我的身体比例很好，穿什么都舒服。',
      '我不需要变成别人，我本来就耐看。',
      '我可以慢慢养出让自己喜欢的样子。',
      '我照镜子的时候，可以对自己友善一点。',
      '我的脸型有自己的特点，不需要套进同一种模板。',
      '我的嘴唇颜色在变好，气色也会越来越好。',
      '我可以拥有干净的皮肤和舒展的表情。',
      '我笑起来的样子很好看，不用先修正哪里。'
    ],
    heal: [
      '那些发生在过去的事，不是我的错。',
      '我现在的反应，是身体在努力保护我。',
      '我可以慢慢放下警惕，一次只放一点点。',
      '我可以先照顾当下的自己，不必急着原谅谁。',
      '我的感受是合理的，我不需要为自己的受伤感到羞耻。',
      '我可以设立边界，也可以离开让我不舒服的地方。',
      '我可以慢一点恢复，不需要按别人的进度。',
      '我可以允许自己记得，也允许自己暂时不想起。',
      '我值得被温柔对待，尤其是在我脆弱的时候。',
      '我可以把今天过完，就已经很好了。',
      '我不需要独自消化所有情绪，我可以求助。',
      '我可以重新学习，什么是安全的靠近。',
      '焦虑来的时候，我可以先慢一点，不必马上解决。',
      '心跳加快是身体在保护我，不是我要失控了。',
      '我可以把担心先放下来，等有力气再处理。',
      '今天没有力气，不代表我失败了。',
      '我可以只完成最小的一件事，也算数。',
      '我可以允许自己暂时没有方向。',
      '我可以先和一个人说一句话，不需要立刻融入人群。',
      '别人怎么看我，不决定我的价值。',
      '我可以慢慢靠近人群，也可以随时退开。',
      '面对长辈、老师或领导，我可以紧张，但不需要把自己变小。',
      '我有权提问、拒绝，也有权表达不同意见。',
      '对方的身份，不等于他可以否定我。',
      '我可以先从门口站一会儿开始。',
      '找工作是我在观察对方，不只是对方在挑我。',
      '我可以慢慢扩大自己的活动范围，不用一步到位。',
      '谨慎不是缺点，它曾经保护过我。',
      '我可以害怕，同时只做一点点。',
      '现在不是当时，我已经长大，有能力离开。',
      '我可以看着房间里的东西，把自己带回现在。',
      '我可以慢慢来，不需要向任何人证明我已经好了。'
    ]
  };
  const GROUND_STEPS = [
    ['先慢慢看一圈。', '找出你看到的五样东西，不用说出来。'],
    ['再感受一下。', '找出四样你能摸到的东西：衣服、桌面、椅背都算。'],
    ['听一听。', '找出三种你现在能听到的声音。'],
    ['闻一闻。', '找出两种气味，或者回想一个让你安心的味道。'],
    ['最后。', '找出一件你现在能尝到的东西，或者喝一口水。'],
    ['好。', '你回来了。不用马上做什么，坐一会儿也可以。']
  ];
  const BREATH_TEXT = [
    ['吸气', '慢慢来，不用吸满。'],
    ['停一下', '肩膀放松，不用用力。'],
    ['呼气', '把今天先放下一点。'],
    ['停一下', '我在。']
  ];
  const SLEEP_TEXT = [
    ['吸气', '不用说话，我陪你躺一会儿。'],
    ['停一下', '今天到这里就可以了。'],
    ['呼气', '什么都不用想。'],
    ['停一下', '晚安，我在。']
  ];
  const SIT_LINES = [
    ['坐好就可以了。', '眼睛可以睁开，看着一个固定的地方。'],
    ['不用控制呼吸。', '它自己会呼吸，你只需要待着。'],
    ['听到声音，就只是听到。', '不用判断，也不用赶走它。'],
    ['走神了也没关系。', '发现走神，回来就好。'],
    ['可以感受身体被椅子托住。', '不用用力，重量交给它。'],
    ['如果开始不舒服，就睁开眼。', '看看房间里的东西，回到现在。'],
    ['还有一点时间。', '不用做得好，坐着就够。'],
    ['快结束了。', '慢慢动一下手指和脚。']
  ];

  let overlay = null;
  let mode = 'ground';
  let running = false;
  let timer = null;
  let tick = 0;
  let durationSec = 0;
  let elapsed = 0;
  let sleepStartedAt = 0;
  let sleepFrom = 0;
  let sitMinutes = 10;
  let sleepMinutes = 10;
  let affirmCat = 'all';
  let affirmRead = 'line';
  let affirmTimers = [];
  let soundUrl = '';
  let soundAudio = null;
  let groundIndex = 0;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function avatarHtml() {
    try {
      const url = (typeof chatSettings !== 'undefined' && chatSettings.otherAvatar) ? String(chatSettings.otherAvatar) : '';
      if (url) return `<img src="${url.replace(/"/g, '&quot;')}" alt="">`;
    } catch (e) {}
    return '<span class="companion-avatar-fallback">🤍</span>';
  }

  function build() {
    overlay = document.createElement('div');
    overlay.id = 'companionOverlay';
    overlay.innerHTML = `<div class="companion-card">
      <div class="companion-head">
        <button type="button" class="companion-back" id="companionBack">‹</button>
        <b class="companion-title" id="companionTitle">陪着我</b>
        <div class="companion-sound">
          <button type="button" class="companion-sound-btn" id="companionSoundBtn">声音</button>
          <div class="companion-sound-menu" id="companionSoundMenu">
            <button type="button" data-sound="">关</button>
            <button type="button" data-sound="music/stream/white_noise_rain.mp3?v=20261212j">夏雨打叶</button>
            <button type="button" data-sound="music/stream/white_noise_fireplace.mp3?v=20261212j">炉焰温声</button>
            <button type="button" data-sound="music/stream/white_noise_boiling.mp3?v=20261212j">汤涌清音</button>
            <button type="button" data-sound="music/stream/white_noise_snowfire.mp3?v=20261212p">雪夜壁炉</button>
            <button type="button" data-sound="music/stream/white_noise_iceflow.mp3?v=20261212p">极地冰流</button>
          </div>
        </div>
        <button type="button" class="companion-close">×</button>
      </div>
      <div class="companion-menu" id="companionMenu">
        <button type="button" class="companion-menu-card" data-mode="ground"><span>🌿</span><b>落地</b><small>把注意力拉回现在</small></button>
        <button type="button" class="companion-menu-card" data-mode="breath"><span>🫧</span><b>呼吸</b><small>跟着圆慢慢呼吸</small></button>
        <button type="button" class="companion-menu-card" data-mode="sit"><span>🪷</span><b>静坐</b><small>不用控制呼吸，坐一会儿</small></button>
        <button type="button" class="companion-menu-card" data-mode="sleep"><span>🌙</span><b>睡前</b><small>不用说话，我陪你躺一会儿</small></button>
        <button type="button" class="companion-menu-card" data-mode="affirm"><span>✧</span><b>显化</b><small>抽一句说给自己听</small></button>
      </div>
      <div class="companion-mode" id="companionMode">
        <div class="companion-stage">
          <div class="companion-aura"></div>
          <div class="companion-presence">
            <span class="companion-avatar">${avatarHtml()}</span>
            <span class="companion-who"><b>陆昀霏</b><em>：“陪着你。”</em></span>
          </div>
          <div class="companion-cats" id="companionCats"></div>
          <div class="companion-read-modes" id="companionReadModes">
            <button type="button" data-read="line" class="active">逐行</button>
            <button type="button" data-read="type">打字</button>
            <button type="button" data-read="breath">呼吸显隐</button>
          </div>
          <div class="companion-durations" id="companionDurations"></div>
          <div class="companion-weather" id="companionWeather"></div>
          <div class="companion-visual">
            <div class="companion-progress"><i></i></div>
            <div class="companion-breath"><span></span></div>
            <div class="companion-moon"></div>
            <div class="companion-sit"><i></i></div>
          </div>
          <div class="companion-affirm" id="companionAffirm"></div>
          <div class="companion-line" id="companionLine">我在这儿。</div>
          <div class="companion-sub" id="companionSub">不用急，先坐一会儿。</div>
          <div class="companion-timer" id="companionTimer"></div>
        </div>
        <div class="companion-foot">
          <button type="button" class="companion-main" id="companionMain">开始</button>
          <button type="button" class="companion-ghost" id="companionNext" style="display:none;">下一步</button>
          <button type="button" class="companion-ghost" id="companionDraw" style="display:none;">再抽一句</button>
        </div>
        <div class="companion-note">不想说话也没关系，我就在这儿。</div>
      </div>
    </div>`;
    document.body.appendChild(overlay);
    setWeather('');
    overlay.addEventListener('click', e => { if (e.target === overlay) close(false); });
    overlay.querySelector('.companion-close').onclick = () => close(false);
    overlay.querySelectorAll('.companion-menu [data-mode]').forEach(btn => {
      btn.onclick = () => enterMode(btn.dataset.mode);
    });
    overlay.querySelector('#companionBack').onclick = showMenu;
    overlay.querySelector('#companionMain').onclick = toggleRun;
    overlay.querySelector('#companionNext').onclick = () => {
      if (groundIndex >= GROUND_STEPS.length - 1) groundIndex = 0;
      else groundIndex++;
      renderGround();
    };
    overlay.querySelector('#companionDraw').onclick = drawAffirmation;
    overlay.querySelectorAll('#companionReadModes [data-read]').forEach(btn => {
      btn.onclick = () => {
        affirmRead = (btn.dataset.read === 'breath' || btn.dataset.read === 'type') ? btn.dataset.read : 'line';
        overlay.querySelectorAll('#companionReadModes [data-read]').forEach(b => b.classList.toggle('active', b.dataset.read === affirmRead));
        drawAffirmation();
      };
    });
    const soundBtn = overlay.querySelector('#companionSoundBtn');
    const soundMenu = overlay.querySelector('#companionSoundMenu');
    if (soundBtn) soundBtn.onclick = e => { e.stopPropagation(); soundMenu.classList.toggle('show'); };
    overlay.querySelectorAll('#companionSoundMenu [data-sound]').forEach(btn => {
      btn.onclick = () => {
        setSound(btn.dataset.sound || '');
        soundMenu.classList.remove('show');
      };
    });
  }

  function setWeather(kind) {
    if (!overlay) return;
    const box = overlay.querySelector('#companionWeather');
    if (!box) return;
    overlay.dataset.sound = kind || '';
    box.innerHTML = '';
    const count = kind === 'rain' ? 26
      : kind === 'snowfire' ? 42
      : kind === 'iceflow' ? 24
      : kind === 'bubbles' ? 16
      : kind === 'smoke' ? 22 : 14;
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('i');
      dot.style.left = (Math.random() * 100).toFixed(1) + '%';
      dot.style.animationDelay = (-Math.random() * 12).toFixed(1) + 's';
      dot.style.animationDuration = (kind === 'rain' ? 1.1 + Math.random() * 0.8
        : kind === 'iceflow' ? 12 + Math.random() * 10
        : 8 + Math.random() * 9).toFixed(1) + 's';
      box.appendChild(dot);
    }
  }

  function setSound(url) {
    soundUrl = url || '';
    setWeather(soundUrl.indexOf('rain') >= 0 ? 'rain'
      : soundUrl.indexOf('snowfire') >= 0 ? 'snowfire'
      : soundUrl.indexOf('fireplace') >= 0 ? 'smoke'
      : soundUrl.indexOf('iceflow') >= 0 ? 'iceflow'
      : soundUrl.indexOf('boiling') >= 0 ? 'bubbles' : '');
    try { localStorage.setItem('echo_companion_sound', soundUrl); } catch (e) {}
    if (!soundAudio) {
      soundAudio = new Audio();
      soundAudio.loop = true;
      soundAudio.volume = 0.35;
      soundAudio.preload = 'auto';
    }
    if (!soundUrl) {
      soundAudio.pause();
      return;
    }
    const same = soundAudio.getAttribute('src') === soundUrl;
    if (!same) {
      soundAudio.src = soundUrl;
      try { soundAudio.load(); } catch (e) {}
    }
    const p = soundAudio.play();
    if (p && p.catch) {
      p.catch(() => {
        setTimeout(() => {
          if (soundUrl && soundAudio) soundAudio.play().catch(() => {});
        }, 800);
      });
    }
  }

  // ===== 呼吸提示音：闭眼也能听出该吸气、屏息还是呼气 =====
  let cueCtx = null;
  function ensureCueCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!cueCtx) cueCtx = new AC();
    if (cueCtx.state === 'suspended') cueCtx.resume().catch(() => {});
    return cueCtx;
  }
  // 一颗很轻的铃：基音 + 一点八度泛音，自然衰减，不拖成一条长音
  function breathBell(ctx, freq, when, vol, dur) {
    const env = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    [1, 2].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      const mix = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      mix.gain.value = i === 0 ? 1 : 0.2;
      osc.connect(mix);
      mix.connect(filter);
      osc.start(when);
      osc.stop(when + dur + 0.05);
    });
    filter.connect(env);
    env.connect(ctx.destination);
    env.gain.setValueAtTime(0.0001, when);
    env.gain.exponentialRampToValueAtTime(vol, when + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  }
  function playBreathCue(phase) {
    const ctx = ensureCueCtx();
    if (!ctx) return;
    const t = ctx.currentTime + 0.03;
    // 吸气：两个音轻轻往上；呼气：两个音往下；屏息：一声很低的小点
    if (phase === 0) {
      breathBell(ctx, 523.25, t, 0.055, 1.8);
      breathBell(ctx, 659.25, t + 0.16, 0.045, 1.8);
    } else if (phase === 2) {
      breathBell(ctx, 440.00, t, 0.055, 1.9);
      breathBell(ctx, 329.63, t + 0.18, 0.05, 1.9);
    } else {
      breathBell(ctx, 261.63, t, 0.03, 1.1);
    }
  }

  let textFadeTimer = null;
  function setText(line, sub) {
    const l = document.getElementById('companionLine');
    const s = document.getElementById('companionSub');
    if (!l && !s) return;
    if (textFadeTimer) clearTimeout(textFadeTimer);
    l && l.classList.add('is-fading');
    s && s.classList.add('is-fading');
    textFadeTimer = setTimeout(() => {
      if (l) l.textContent = line || '';
      if (s) s.textContent = sub || '';
      l && l.classList.remove('is-fading');
      s && s.classList.remove('is-fading');
      textFadeTimer = null;
    }, 420);
  }

  function setTimerLabel() {
    const el = document.getElementById('companionTimer');
    if (!el) return;
    if (!durationSec) { el.textContent = ''; return; }
    const left = Math.max(0, durationSec - elapsed);
    el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  }

  function stopTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  const MODE_NAMES = { ground: '落地', breath: '呼吸', sit: '静坐', sleep: '睡前', affirm: '显化' };

  function enterMode(next) {
    const menu = document.getElementById('companionMenu');
    const modeBox = document.getElementById('companionMode');
    if (menu) menu.style.display = 'none';
    if (modeBox) modeBox.style.display = 'flex';
    const title = document.getElementById('companionTitle');
    if (title) title.textContent = MODE_NAMES[next] || '陪着我';
    const back = document.getElementById('companionBack');
    if (back) back.style.visibility = 'visible';
    switchMode(next);
  }

  function showMenu() {
    stopTimer();
    running = false;
    const wasSleep = mode === 'sleep' && sleepFrom;
    const sleepMs = wasSleep ? Date.now() - sleepFrom : 0;
    if (wasSleep) {
      if (sleepMs >= 60 * 60 * 1000 && typeof window.absenceSettleSleep === 'function') {
        window.absenceSettleSleep(sleepFrom, Date.now());
      }
      sleepFrom = 0;
      window.__companionSleeping = false;
    }
    const menu = document.getElementById('companionMenu');
    const modeBox = document.getElementById('companionMode');
    if (menu) menu.style.display = 'flex';
    if (modeBox) modeBox.style.display = 'none';
    const title = document.getElementById('companionTitle');
    if (title) title.textContent = '陪着我';
    const back = document.getElementById('companionBack');
    if (back) back.style.visibility = 'hidden';
  }

  function switchMode(next) {
    stopTimer();
    clearAffirmTimers();
    const affirmBox = document.getElementById('companionAffirm');
    if (affirmBox) affirmBox.innerHTML = '';
    running = false;
    window.__companionSleeping = false;
    sleepFrom = 0;
    elapsed = 0;
    tick = 0;
    mode = next;
    const main = document.getElementById('companionMain');
    const nextBtn = document.getElementById('companionNext');
    const drawBtn = document.getElementById('companionDraw');
    const cats = document.getElementById('companionCats');
    if (cats) cats.style.display = next === 'affirm' ? 'flex' : 'none';
    const stage = overlay.querySelector('.companion-stage');
    stage.classList.toggle('is-sleep', next === 'sleep');
    stage.classList.remove('is-breathing', 'mode-ground', 'mode-breath', 'mode-sit', 'mode-sleep', 'mode-affirm');
    stage.classList.add('mode-' + next);
    const readModes = document.getElementById('companionReadModes');
    if (readModes) readModes.style.display = next === 'affirm' ? 'flex' : 'none';
    renderDurations(next);
    if (main) { main.textContent = '开始'; main.style.display = ''; }
    if (nextBtn) nextBtn.style.display = 'none';
    if (drawBtn) drawBtn.style.display = 'none';
    if (next === 'ground') {
      groundIndex = 0;
      durationSec = 0;
      renderGround();
    } else if (next === 'breath') {
      durationSec = 180;
      setText('准备好了就点开始。', '跟着圆就好，睁着眼也可以，不舒服随时停。');
      setTimerLabel();
      nextBtn && (nextBtn.style.display = 'none');
    } else if (next === 'sit') {
      durationSec = sitMinutes * 60;
      setText('不着急，先坐下来。', '眼睛想睁着就睁着，怎么舒服怎么来。');
      setTimerLabel();
    } else if (next === 'sleep') {
      durationSec = sleepMinutes * 60;
      setText('要睡了吗？舒服地躺好吧^^', '我就安静陪着你，好梦。');
      setTimerLabel();
    } else {
      durationSec = 0;
      setText('抽一句给自己。', '这些话说给你听，我在旁边。');
      setTimerLabel();
      if (main) main.style.display = 'none';
      if (drawBtn) drawBtn.style.display = '';
      renderAffirmCats();
      drawAffirmation();
    }
  }

  function renderGround() {
    const step = GROUND_STEPS[groundIndex];
    setText(step[0], step[1]);
    const fill = document.querySelector('.companion-progress i');
    if (fill) fill.style.width = ((groundIndex + 1) / GROUND_STEPS.length * 100) + '%';
    const nextBtn = document.getElementById('companionNext');
    if (nextBtn) {
      nextBtn.style.display = '';
      nextBtn.textContent = groundIndex >= GROUND_STEPS.length - 1 ? '重新开始' : '下一步';
    }
    const main = document.getElementById('companionMain');
    if (main) main.style.display = 'none';
    durationSec = 0;
    setTimerLabel();
  }

  function renderDurations(next) {
    const box = document.getElementById('companionDurations');
    if (!box) return;
    if (next !== 'sit' && next !== 'sleep') {
      box.style.display = 'none';
      box.innerHTML = '';
      return;
    }
    const cur = next === 'sit' ? sitMinutes : sleepMinutes;
    const mins = next === 'sleep' ? [10, 20, 30, 40, 50, 60] : [5, 10, 15, 30];
    box.style.display = 'flex';
    box.innerHTML = mins.map(m =>
      `<button type="button" data-min="${m}" class="${m === cur ? 'active' : ''}">${m} 分钟</button>`
    ).join('');
    box.querySelectorAll('[data-min]').forEach(btn => {
      btn.onclick = () => {
        const m = Number(btn.dataset.min) || 10;
        if (next === 'sit') sitMinutes = m;
        else sleepMinutes = m;
        switchMode(next);
      };
    });
  }

  function renderAffirmCats() {
    const box = document.getElementById('companionCats');
    if (!box) return;
    box.innerHTML = AFFIRM_CATS.map(c =>
      `<button type="button" data-cat="${c.id}" class="${affirmCat === c.id ? 'active' : ''}">${c.name}</button>`
    ).join('');
    box.querySelectorAll('[data-cat]').forEach(btn => {
      btn.onclick = () => {
        affirmCat = btn.dataset.cat;
        renderAffirmCats();
        drawAffirmation();
      };
    });
  }

  function clearAffirmTimers() {
    affirmTimers.forEach(t => clearTimeout(t));
    affirmTimers = [];
  }

  function affirmLines(text) {
    const parts = (String(text).match(/[^，。；！？]+[，。；！？]?/g) || [text])
      .map(s => s.trim()).filter(Boolean);
    if (parts.length <= 2) return parts;
    // 最多两行：后面的句子并到第二行，避免行数太多反而难读。
    return [parts[0], parts.slice(1).join('')];
  }

  function drawAffirmation() {
    clearAffirmTimers();
    const pool = affirmCat === 'all'
      ? Object.keys(AFFIRMATIONS).reduce((all, k) => all.concat(AFFIRMATIONS[k]), [])
      : (AFFIRMATIONS[affirmCat] || []);
    const text = pool[Math.floor(Math.random() * pool.length)] || '我可以慢一点。';
    const box = document.getElementById('companionAffirm');
    if (!box) return;
    box.innerHTML = '';
    if (affirmRead === 'breath') {
      const span = document.createElement('span');
      span.className = 'affirm-breath';
      span.textContent = text;
      box.appendChild(span);
      return;
    }
    if (affirmRead === 'type') {
      let delay = 0;
      affirmLines(text).forEach(line => {
        const wrap = document.createElement('span');
        wrap.className = 'type-line';
        const read = document.createElement('span');
        read.className = 'type-read';
        const unread = document.createElement('span');
        unread.className = 'type-unread';
        unread.textContent = line;
        wrap.appendChild(read);
        wrap.appendChild(unread);
        box.appendChild(wrap);
        for (let i = 1; i <= line.length; i++) {
          affirmTimers.push(setTimeout(() => {
            read.textContent = line.slice(0, i);
            unread.textContent = line.slice(i);
          }, delay + i * 95));
        }
        delay += line.length * 95 + 750;
      });
      return;
    }
    affirmLines(text).forEach((line, i) => {
      const span = document.createElement('span');
      span.className = 'affirm-line';
      span.textContent = line;
      box.appendChild(span);
      affirmTimers.push(setTimeout(() => span.classList.add('show'), 250 + i * 2200));
    });
  }

  function toggleRun() {
    if (mode === 'affirm') return;
    if (mode === 'ground') {
      groundIndex = 0;
      renderGround();
      return;
    }
    if (running) {
      running = false;
      stopTimer();
      const main = document.getElementById('companionMain');
      if (main) main.textContent = '继续';
      return;
    }
    if (mode === 'sit') {
      running = true;
      elapsed = 0;
      let sitIndex = 0;
      const main = document.getElementById('companionMain');
      if (main) main.textContent = '暂停';
      const showSit = () => {
        const l = SIT_LINES[Math.min(sitIndex, SIT_LINES.length - 1)];
        setText(l[0], l[1]);
      };
      showSit();
      timer = setInterval(() => {
        elapsed++;
        setTimerLabel();
        if (elapsed % 50 === 0 && sitIndex < SIT_LINES.length - 1) {
          sitIndex++;
          showSit();
        }
        if (elapsed >= durationSec) {
          stopTimer();
          running = false;
          setText('可以了。', '慢慢动一下手指和脚，再起来。');
          if (main) main.textContent = '重新开始';
          // 静坐放完也按挂机算：等你下一次操作时结算这期间。
          window.__sleepPendingFrom = Date.now() - durationSec * 1000;
        }
      }, 1000);
      return;
    }
    running = true;
    elapsed = 0;
    tick = 0;
    if (mode === 'sleep') {
      if (!sleepFrom) sleepFrom = Date.now();
      sleepStartedAt = sleepFrom;
      window.__companionSleeping = true;
    }
    const main = document.getElementById('companionMain');
    if (main) main.textContent = '暂停';
    const stage = overlay.querySelector('.companion-stage');
    stage.classList.add('is-breathing');
    const lines = mode === 'sleep' ? SLEEP_TEXT : BREATH_TEXT;
    const beats = mode === 'sleep' ? [5, 2, 8, 2] : [5, 2, 6, 2];
    const cycle = beats.reduce((a, b) => a + b, 0);
    let lastPhase = -1;
    const setPhase = () => {
      let pos = elapsed % cycle;
      let phase = 0;
      for (let i = 0; i < beats.length; i++) {
        if (pos < beats[i]) { phase = i; break; }
        pos -= beats[i];
      }
      if (phase !== lastPhase) {
        lastPhase = phase;
        if (mode === 'breath') playBreathCue(phase, beats[phase]);
        setText(lines[phase][0], lines[phase][1]);
      }
      setTimerLabel();
    };
    lastPhase = -1;
    setPhase();
    timer = setInterval(() => {
      elapsed++;
      tick++;
      setPhase();
      if (durationSec && elapsed >= durationSec) {
        stopTimer();
        running = false;
        stage.classList.remove('is-breathing');
        setText(mode === 'sleep' ? '晚安。' : '可以了。', mode === 'sleep' ? '不用回我，睡吧。' : '慢慢睁开眼，不着急。');
        if (main) main.textContent = '重新开始';
        if (mode === 'sleep') setTimeout(() => close(true), 4000);
      }
    }, 1000);
  }

  function fadeMusicOut(ms) {
    if (typeof musicAudio === 'undefined' || typeof musicPause !== 'function') {
      if (typeof musicPause === 'function') musicPause();
      return;
    }
    const startVol = musicAudio.volume;
    const t0 = performance.now();
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / (ms || 900));
      musicAudio.volume = Math.max(0, startVol * (1 - k));
      if (k < 1) requestAnimationFrame(tick);
      else {
        try { musicPause(); } catch (e) {}
        musicAudio.volume = startVol;
        if (typeof window.abortMusicAudioFetches === 'function') window.abortMusicAudioFetches();
      }
    };
    requestAnimationFrame(tick);
  }

  function open() {
    if (!overlay) build();
    // 进入陪伴页先把播放器音量渐弱再暂停，避免和里面的白噪音叠在一起。
    if (typeof musicPlaying !== 'undefined' && musicPlaying) fadeMusicOut(900);
    window.__companionOpen = true;
    overlay.classList.add('show');
    showMenu();
  }

  function close(autoEnded) {
    const wasSleep = mode === 'sleep' && sleepFrom;
    const sleepMs = wasSleep ? Date.now() - sleepFrom : 0;
    stopTimer();
    running = false;
    if (overlay) overlay.classList.remove('show');
    window.__companionOpen = false;
    if (soundAudio) soundAudio.pause();
    sleepStartedAt = 0;
    if (wasSleep) {
      // 自然放完：人可能已经睡着了，等下次操作再按离开结算。
      if (autoEnded) {
        window.__sleepPendingFrom = sleepFrom;
      } else if (sleepMs >= 60 * 60 * 1000 && typeof window.absenceSettleSleep === 'function') {
        window.absenceSettleSleep(sleepFrom, Date.now());
      }
    }
    sleepFrom = 0;
    window.__companionSleeping = false;
    if (typeof scheduleAutoCycle === 'function') scheduleAutoCycle();
  }

  function wakeSettle() {
    if (!window.__sleepPendingFrom) return;
    const from = window.__sleepPendingFrom;
    window.__sleepPendingFrom = 0;
    if (typeof window.absenceSettleSleep === 'function') window.absenceSettleSleep(from, Date.now());
  }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(evt => {
    document.addEventListener(evt, wakeSettle, { passive: true });
  });

  window.openCompanion = open;

  document.addEventListener('DOMContentLoaded', () => {
    const tool = document.getElementById('toolCompanion');
    if (tool) tool.onclick = () => {
      if (typeof closePanels === 'function') closePanels();
      open();
    };
  });
  if (document.readyState !== 'loading') {
    const tool = document.getElementById('toolCompanion');
    if (tool) tool.onclick = () => {
      if (typeof closePanels === 'function') closePanels();
      open();
    };
  }
})();
