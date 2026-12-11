import {
  BotDifficulty,
  CEFR_LEVELS,
  CefrLevel,
  DIFFICULTIES,
  FighterId,
  getExpForNextLevel,
  getFighterInfo,
  getWeaponGlowTier,
  HERO_CLASSES,
  HeroClassId,
  MatchResult,
  PlayerStats,
  QuizQuestion,
} from './types';

export interface UiCallbacks {
  onSelectLevel: (level: CefrLevel) => void;
  onSelectDifficulty: (diff: BotDifficulty) => void;
  onSelectClass: (cls: HeroClassId) => void;
  onStartMatch: () => void;
  onNextStage: () => void;
  onRetryStage: () => void;
  onSelectAnswer: (idx: number) => void;
  onSpeakPrompt: () => void;
  onToggleMute: () => void;
  onExitToLobby: () => void;
  onSpeakWord: (word: string) => void;
}

export function formatTime(ms: number): string {
  const totalSec = Math.max(0, ms) / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const tenths = Math.floor((totalSec * 10) % 10);
  return `${mins}:${secs.toString().padStart(2, '0')}.${tenths}`;
}

export class GameUI {
  private root: HTMLElement;
  private cb: UiCallbacks;

  private lobbyEl!: HTMLElement;
  private battleEl!: HTMLElement;
  private resultEl!: HTMLElement;
  private reviewModalEl!: HTMLElement;

  // Battle dynamic elements
  private stageBadgeEl!: HTMLElement;
  private comboBadgeEl!: HTMLElement;
  private heroHudPillEl!: HTMLElement;
  private countdownEl!: HTMLElement;
  private qIndexEl!: HTMLElement;
  private qKindEl!: HTMLElement;
  private qCorrectEl!: HTMLElement;
  private qPromptEl!: HTMLElement;
  private qSubEl!: HTMLElement;
  private qIpaRevealEl!: HTMLElement;
  private qSpeakBtn!: HTMLButtonElement;
  private optionBtns: HTMLButtonElement[] = [];

  private playerNameEl!: HTMLElement;
  private playerHpFill!: HTMLElement;
  private playerHpText!: HTMLElement;
  private ultFillEl!: HTMLElement;
  private ultTextEl!: HTMLElement;
  private ultTrackEl!: HTMLElement;
  private botNameEl!: HTMLElement;
  private botHpFill!: HTMLElement;
  private botHpText!: HTMLElement;
  private timerEl!: HTMLElement;
  private muteBtn!: HTMLButtonElement;

  private selectedLevel: CefrLevel = 'A1';
  private selectedDifficulty: BotDifficulty = 'medium';
  private selectedClass: HeroClassId = 'knight';
  private isTouch = false;

  constructor(root: HTMLElement, cb: UiCallbacks) {
    this.root = root;
    this.cb = cb;
    this.isTouch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    this.buildDom();
  }

  private buildDom(): void {
    this.root.innerHTML = '';

    // 1. LOBBY SCREEN
    this.lobbyEl = document.createElement('div');
    this.lobbyEl.className = 'screen-layer lobby-screen';
    this.lobbyEl.innerHTML = `
      <div class="lobby-shell">
        <header class="lobby-header">
          <div class="title-badge">
            <span class="title-spark">⚔️</span>
            <h1>ĐẤU TRƯỜNG TỪ VỰNG</h1>
            <span class="title-spark">✨</span>
          </div>
          <p class="subtitle">Vượt Ải Leo Tháp 1v1 • Trả lời nhanh, tích Nộ tung Tuyệt kỹ hạ gục Boss!</p>
        </header>

        <div class="lobby-grid">
          <section class="clay-card lobby-panel">
            <div class="panel-group">
              <div class="group-label">1. Chọn trình độ tiếng Anh (CEFR)</div>
              <div class="pill-row" id="level-pills"></div>
            </div>

            <div class="panel-group">
              <div class="group-label">2. Chọn độ khó Bot AI</div>
              <div class="pill-row diff-row" id="diff-pills"></div>
            </div>

            <div class="panel-group">
              <div class="group-label">3. Chọn chiến binh của bạn</div>
              <div class="hero-grid" id="hero-cards"></div>
            </div>
          </section>

          <aside class="lobby-side">
            <div class="clay-card stats-card">
              <div class="group-label">🏆 Hồ sơ Chiến binh</div>
              <div class="hero-progress-box" id="hero-progress-box"></div>
              <div class="stats-grid" id="stats-grid"></div>
            </div>

            <button class="cta-btn" id="start-btn" type="button" aria-label="Start - Bắt đầu Leo Tháp">
              <span class="cta-icon">⚔️</span>
              <span>Bắt đầu Leo Tháp</span>
            </button>

            <div class="clay-card rules-card">
              <div class="group-label">📜 Luật chơi Vượt Ải</div>
              <ul class="rules-list">
                <li><strong>Đấu liên hoàn đến K.O.</strong> qua từng Ải (cứ <strong>3 ải gặp 1 Boss</strong> máu cao &amp; thưởng x2).</li>
                <li>Trả lời <strong>đúng &amp; nhanh</strong> để tích <strong>COMBO 3 bậc chiêu</strong> và nạp đầy <strong>Thanh Nộ</strong> tung Tuyệt kỹ.</li>
                <li>Thắng ải để nhận <strong>EXP &amp; Xu</strong>, lên cấp mở khóa <strong>Hào quang Vũ khí</strong> và hồi máu đánh tiếp ngay!</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    `;
    this.root.appendChild(this.lobbyEl);

    // Populate levels
    const levelRow = this.lobbyEl.querySelector('#level-pills')!;
    for (const lv of CEFR_LEVELS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'clay-pill';
      btn.dataset.level = lv.id;
      btn.innerHTML = `<span class="pill-code" style="background:${lv.badgeColor}">${lv.label}</span><span class="pill-desc">${lv.desc}</span>`;
      btn.addEventListener('click', () => this.cb.onSelectLevel(lv.id));
      levelRow.appendChild(btn);
    }

    // Populate difficulties
    const diffRow = this.lobbyEl.querySelector('#diff-pills')!;
    for (const d of DIFFICULTIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'clay-pill diff-pill';
      btn.dataset.diff = d.id;
      btn.innerHTML = `<strong>${d.label}</strong><small>${d.desc}</small>`;
      btn.addEventListener('click', () => this.cb.onSelectDifficulty(d.id));
      diffRow.appendChild(btn);
    }

    // Populate hero cards
    const heroGrid = this.lobbyEl.querySelector('#hero-cards')!;
    for (const hero of HERO_CLASSES) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'hero-card';
      card.dataset.hero = hero.id;
      card.style.setProperty('--hero-color', hero.color);
      card.innerHTML = `
        <div class="hero-thumb-wrap">
          <img src="${hero.portraitUrl}" alt="${hero.viName}" class="hero-thumb" />
        </div>
        <div class="hero-meta">
          <div class="hero-name">${hero.name} <span>(${hero.viName})</span></div>
          <div class="hero-weapon">🗡️ ${hero.weapon}</div>
          <div class="hero-skill">✨ ${hero.skillDesc}</div>
        </div>
      `;
      card.addEventListener('click', () => this.cb.onSelectClass(hero.id));
      heroGrid.appendChild(card);
    }

    this.lobbyEl.querySelector('#start-btn')!.addEventListener('click', () => {
      this.cb.onStartMatch();
    });

    // 2. BATTLE SCREEN
    this.battleEl = document.createElement('div');
    this.battleEl.className = 'screen-layer battle-screen hidden';
    this.battleEl.innerHTML = `
      <div class="battle-top-bar">
        <div class="top-left-cluster">
          <div class="stage-badge" id="stage-badge">🏰 Ải 1 • A1</div>
          <div class="combo-badge hidden" id="combo-badge">5x COMBO!</div>
        </div>
        <div class="top-actions">
          <div class="hero-hud-pill" id="hero-hud-pill">Lv.1 • 🪙 0</div>
          <button type="button" class="icon-btn" id="mute-btn" title="Bật/Tắt âm thanh">🔊</button>
          <button type="button" class="icon-btn exit-btn" id="exit-btn" title="Thoát về sảnh">🏠 Sảnh</button>
        </div>
      </div>

      <div class="countdown-banner hidden" id="countdown-banner">3</div>

      <div class="battle-bottom-dock">
        <div class="quiz-box" id="quiz-box">
          <div class="quiz-header">
            <span class="q-pill q-index" id="q-index">Câu #1</span>
            <span class="q-pill q-kind" id="q-kind">Anh → Việt</span>
            <span class="q-pill q-correct" id="q-correct">Đúng: 0</span>
          </div>

          <div class="quiz-prompt-row">
            <div class="quiz-prompt-main">
              <div class="q-prompt" id="q-prompt">apple</div>
              <div class="q-sub" id="q-sub"></div>
              <div class="q-ipa-reveal" id="q-ipa-reveal"></div>
            </div>
            <button type="button" class="speak-btn" id="q-speak-btn" title="Nghe phát âm">🔊</button>
          </div>

          <div class="options-grid" id="options-grid">
            ${[0, 1, 2, 3]
              .map(
                (i) => `
              <button type="button" class="opt-btn" data-opt="${i}">
                <span class="opt-num">${i + 1}</span>
                <span class="opt-text"></span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="status-bar">
          <div class="hp-side player-side">
            <div class="hp-label-row">
              <span class="fighter-tag" id="player-name">Bạn • Hiệp sĩ</span>
              <span class="hp-val" id="player-hp-text">100/100</span>
            </div>
            <div class="hp-track"><div class="hp-fill player-fill" id="player-hp-fill"></div></div>
            <div class="ult-row">
              <span class="ult-lbl">⚡ Nộ</span>
              <div class="ult-track" id="ult-track"><div class="ult-fill" id="ult-fill"></div></div>
              <span class="ult-val" id="ult-text">0%</span>
            </div>
          </div>

          <div class="timer-pill" id="match-timer">0:00.0</div>

          <div class="hp-side bot-side">
            <div class="hp-label-row">
              <span class="hp-val" id="bot-hp-text">100/100</span>
              <span class="fighter-tag" id="bot-name">Bot • Pháp sư</span>
            </div>
            <div class="hp-track"><div class="hp-fill bot-fill" id="bot-hp-fill"></div></div>
          </div>
        </div>
      </div>
    `;
    this.root.appendChild(this.battleEl);

    this.stageBadgeEl = this.battleEl.querySelector('#stage-badge')!;
    this.comboBadgeEl = this.battleEl.querySelector('#combo-badge')!;
    this.heroHudPillEl = this.battleEl.querySelector('#hero-hud-pill')!;
    this.countdownEl = this.battleEl.querySelector('#countdown-banner')!;
    this.qIndexEl = this.battleEl.querySelector('#q-index')!;
    this.qKindEl = this.battleEl.querySelector('#q-kind')!;
    this.qCorrectEl = this.battleEl.querySelector('#q-correct')!;
    this.qPromptEl = this.battleEl.querySelector('#q-prompt')!;
    this.qSubEl = this.battleEl.querySelector('#q-sub')!;
    this.qIpaRevealEl = this.battleEl.querySelector('#q-ipa-reveal')!;
    this.qSpeakBtn = this.battleEl.querySelector('#q-speak-btn')!;
    this.playerNameEl = this.battleEl.querySelector('#player-name')!;
    this.playerHpFill = this.battleEl.querySelector('#player-hp-fill')!;
    this.playerHpText = this.battleEl.querySelector('#player-hp-text')!;
    this.ultFillEl = this.battleEl.querySelector('#ult-fill')!;
    this.ultTextEl = this.battleEl.querySelector('#ult-text')!;
    this.ultTrackEl = this.battleEl.querySelector('#ult-track')!;
    this.botNameEl = this.battleEl.querySelector('#bot-name')!;
    this.botHpFill = this.battleEl.querySelector('#bot-hp-fill')!;
    this.botHpText = this.battleEl.querySelector('#bot-hp-text')!;
    this.timerEl = this.battleEl.querySelector('#match-timer')!;
    this.muteBtn = this.battleEl.querySelector('#mute-btn')!;

    this.optionBtns = Array.from(this.battleEl.querySelectorAll('.opt-btn'));
    this.optionBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => this.cb.onSelectAnswer(idx));
    });

    this.qSpeakBtn.addEventListener('click', () => this.cb.onSpeakPrompt());
    this.muteBtn.addEventListener('click', () => this.cb.onToggleMute());
    this.battleEl.querySelector('#exit-btn')!.addEventListener('click', () => this.cb.onExitToLobby());

    // 3. END SCREEN
    this.resultEl = document.createElement('div');
    this.resultEl.className = 'screen-layer result-screen hidden';
    this.root.appendChild(this.resultEl);

    // 4. MISSED WORDS MODAL
    this.reviewModalEl = document.createElement('div');
    this.reviewModalEl.className = 'screen-layer review-modal hidden';
    this.root.appendChild(this.reviewModalEl);

    this.syncLobbySelections();
  }

  public setLobbySelections(level: CefrLevel, diff: BotDifficulty, cls: HeroClassId): void {
    this.selectedLevel = level;
    this.selectedDifficulty = diff;
    this.selectedClass = cls;
    this.syncLobbySelections();
  }

  private syncLobbySelections(): void {
    this.lobbyEl.querySelectorAll<HTMLElement>('[data-level]').forEach((el) => {
      el.classList.toggle('active', el.dataset.level === this.selectedLevel);
    });
    this.lobbyEl.querySelectorAll<HTMLElement>('[data-diff]').forEach((el) => {
      el.classList.toggle('active', el.dataset.diff === this.selectedDifficulty);
    });
    this.lobbyEl.querySelectorAll<HTMLElement>('[data-hero]').forEach((el) => {
      el.classList.toggle('active', el.dataset.hero === this.selectedClass);
    });
  }

  public updateStats(stats: PlayerStats): void {
    const expNeed = getExpForNextLevel(stats.heroLevel);
    const expPct = Math.min(100, Math.round((stats.exp / expNeed) * 100));
    const glowTier = getWeaponGlowTier(stats.heroLevel);
    const glowText =
      glowTier >= 2
        ? '✨ Vũ khí Huyền thoại'
        : glowTier === 1
          ? '✨ Vũ khí Phát sáng'
          : '🔒 Lv.2 mở Hào quang';

    const progBox = this.lobbyEl.querySelector('#hero-progress-box')!;
    progBox.innerHTML = `
      <div class="exp-header">
        <span class="lv-tag">Cấp ${stats.heroLevel}</span>
        <span class="glow-tag ${glowTier > 0 ? 'unlocked' : ''}">${glowText}</span>
      </div>
      <div class="exp-track"><div class="exp-fill" style="width:${expPct}%"></div></div>
      <div class="exp-sub">EXP: ${stats.exp}/${expNeed}</div>
    `;

    const grid = this.lobbyEl.querySelector('#stats-grid')!;
    grid.innerHTML = `
      <div class="stat-item">
        <span class="stat-num">🪙 ${stats.coins.toLocaleString('vi-VN')}</span>
        <span class="stat-lbl">Xu thưởng</span>
      </div>
      <div class="stat-item">
        <span class="stat-num">🏰 Ải ${stats.highestStage}</span>
        <span class="stat-lbl">Ải cao nhất</span>
      </div>
      <div class="stat-item">
        <span class="stat-num">${stats.currentStreak} <small>(Max ${stats.bestStreak})</small></span>
        <span class="stat-lbl">Chuỗi thắng</span>
      </div>
      <div class="stat-item">
        <span class="stat-num">${stats.totalScore.toLocaleString('vi-VN')}</span>
        <span class="stat-lbl">Tổng điểm</span>
      </div>
    `;
  }

  public setMutedIcon(muted: boolean): void {
    this.muteBtn.textContent = muted ? '🔇' : '🔊';
  }

  public showLobby(): void {
    this.lobbyEl.classList.remove('hidden');
    this.battleEl.classList.add('hidden');
    this.resultEl.classList.add('hidden');
    this.reviewModalEl.classList.add('hidden');
  }

  public showBattle(
    playerClass: HeroClassId,
    botClass: FighterId,
    stage: number,
    isBoss: boolean,
    level: CefrLevel,
    heroLevel: number,
    coins: number
  ): void {
    const pInfo = getFighterInfo(playerClass);
    const bInfo = getFighterInfo(botClass);
    this.playerNameEl.textContent = `Bạn • ${pInfo.viName}`;
    this.botNameEl.textContent = isBoss ? `👑 BOSS • ${bInfo.viName}` : `${bInfo.viName}`;

    this.stageBadgeEl.textContent = isBoss ? `👑 BOSS • Ải ${stage} • ${level}` : `🏰 Ải ${stage} • ${level}`;
    this.stageBadgeEl.classList.toggle('boss-mode', isBoss);
    this.botHpFill.classList.toggle('boss-fill', isBoss);
    this.heroHudPillEl.textContent = `Lv.${heroLevel} • 🪙 ${coins}`;

    this.lobbyEl.classList.add('hidden');
    this.battleEl.classList.remove('hidden');
    this.resultEl.classList.add('hidden');
    this.reviewModalEl.classList.add('hidden');
    this.updateCombo(0);
  }

  public showCountdown(text: string | null): void {
    if (!text) {
      this.countdownEl.classList.add('hidden');
      return;
    }
    this.countdownEl.textContent = text;
    this.countdownEl.classList.remove('hidden');
    this.countdownEl.classList.remove('pop');
    void this.countdownEl.offsetWidth;
    this.countdownEl.classList.add('pop');
  }

  public renderQuestion(q: QuizQuestion, correctCount: number): void {
    this.qIndexEl.textContent = `Câu #${q.index}`;
    this.qKindEl.textContent = q.kindLabel;
    this.qCorrectEl.textContent = `Đúng: ${correctCount}`;
    this.qPromptEl.textContent = q.prompt;
    this.qSubEl.textContent = q.subPrompt || '';
    this.qIpaRevealEl.textContent = '';
    this.qIpaRevealEl.classList.remove('visible');

    this.qSpeakBtn.classList.toggle('highlight', q.kind === 'ipa_en');
    this.qSpeakBtn.disabled = false;

    this.optionBtns.forEach((btn, idx) => {
      const opt = q.options[idx];
      btn.disabled = false;
      btn.classList.remove('correct', 'wrong', 'dimmed');
      const textSpan = btn.querySelector('.opt-text')!;
      textSpan.innerHTML = opt ? `<span class="opt-main">${opt.label}</span>` : '';
    });
  }

  public showAnswerFeedback(
    q: QuizQuestion,
    chosenIdx: number,
    isCorrect: boolean,
    correctCount: number
  ): void {
    this.qCorrectEl.textContent = `Đúng: ${correctCount}`;
    this.qIpaRevealEl.textContent = `${q.targetWord}  ${q.targetIpa}  •  ${q.targetMeaning}`;
    this.qIpaRevealEl.classList.add('visible');

    this.optionBtns.forEach((btn, idx) => {
      btn.disabled = true;
      const opt = q.options[idx];
      if (idx === q.correctIndex) {
        btn.classList.add('correct');
        if (opt?.ipa) {
          btn.querySelector('.opt-text')!.innerHTML = `<span class="opt-main">${opt.label}</span><span class="opt-ipa">${opt.ipa}</span>`;
        }
      } else if (idx === chosenIdx && !isCorrect) {
        btn.classList.add('wrong');
      } else {
        btn.classList.add('dimmed');
      }
    });
  }

  public updateHp(playerHp: number, playerMaxHp: number, botHp: number, botMaxHp: number): void {
    const pPct = Math.max(0, Math.min(100, (playerHp / playerMaxHp) * 100));
    const bPct = Math.max(0, Math.min(100, (botHp / botMaxHp) * 100));
    this.playerHpFill.style.width = `${pPct}%`;
    this.playerHpText.textContent = `${Math.max(0, Math.ceil(playerHp))}/${playerMaxHp}`;
    this.botHpFill.style.width = `${bPct}%`;
    this.botHpText.textContent = `${Math.max(0, Math.ceil(botHp))}/${botMaxHp}`;
  }

  public updateUltimate(charge: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(charge)));
    this.ultFillEl.style.width = `${clamped}%`;
    this.ultTextEl.textContent = clamped >= 100 ? 'ĐẦY!' : `${clamped}%`;
    this.ultTrackEl.classList.toggle('ready', clamped >= 80);
  }

  public updateTimer(ms: number): void {
    this.timerEl.textContent = formatTime(ms);
  }

  public updateCombo(combo: number): void {
    if (combo < 2) {
      this.comboBadgeEl.classList.add('hidden');
      return;
    }
    this.comboBadgeEl.classList.remove('hidden');
    const tier = combo >= 10 ? 'tier-15' : combo >= 5 ? 'tier-10' : combo >= 3 ? 'tier-5' : 'tier-2';
    this.comboBadgeEl.className = `combo-badge ${tier}`;
    this.comboBadgeEl.textContent = `${combo}x COMBO!`;
  }

  public showResult(result: MatchResult): void {
    this.resultEl.classList.remove('hidden');

    const isWin = result.outcome === 'VICTORY';
    const outcomeColor = isWin ? (result.isBoss ? '#f59e0b' : '#22c55e') : '#ef4444';
    const bannerTitle = isWin
      ? result.isBoss
        ? `HẠ GỤC BOSS ẢI ${result.stage}!`
        : `THẮNG ẢI ${result.stage}!`
      : `THẤT BẠI TẠI ẢI ${result.stage}`;
    const outcomeVi = isWin
      ? result.healAmount > 0
        ? `💚 Hồi +${result.healAmount} HP chuẩn bị sang Ải ${result.stage + 1}!`
        : `Sẵn sàng chinh phục Ải ${result.stage + 1}!`
      : 'Đừng nản chí — Hãy thử lại ngay!';

    const starsHtml = [1, 2, 3]
      .map((n) => `<span class="star-icon ${n <= result.stars ? 'lit' : ''}">★</span>`)
      .join('');

    const levelUpHtml = result.leveledUp
      ? `<div class="levelup-banner">🎉 LÊN CẤP Lv.${result.newHeroLevel}! (+5 Máu tối đa)${
          result.unlockedWeaponGlow > 0
            ? ` • ✨ Mở khóa Hào quang Vũ khí Bậc ${result.unlockedWeaponGlow}!`
            : ''
        }</div>`
      : '';

    const primaryActionHtml = isWin
      ? `<button type="button" class="action-btn primary next-stage-btn" id="btn-next-stage">⚔️ Ải tiếp theo (Ải ${result.stage + 1})</button>`
      : `<button type="button" class="action-btn primary" id="btn-retry-stage">🔄 Đánh lại Ải ${result.stage}</button>`;

    this.resultEl.innerHTML = `
      <div class="clay-card result-card">
        <div class="result-banner" style="background:${outcomeColor}">${bannerTitle}</div>
        <div class="result-sub">${outcomeVi}</div>
        <div class="stars-row">${starsHtml}</div>
        ${levelUpHtml}

        <div class="reward-strip">
          <span class="reward-pill exp-pill">⭐ +${result.expGained} EXP</span>
          <span class="reward-pill coin-pill">🪙 +${result.coinsGained} Xu</span>
          <span class="reward-pill pts-pill">🏆 +${result.bonusPoints} Điểm</span>
        </div>

        <div class="result-stats">
          <div class="r-stat">
            <span class="r-val">${result.correctCount}/${result.totalAnswered}</span>
            <span class="r-lbl">Câu trả lời đúng</span>
          </div>
          <div class="r-stat">
            <span class="r-val">${formatTime(result.elapsedMs)}</span>
            <span class="r-lbl">Thời gian ${result.isNewFastest ? '🔥 Kỷ lục!' : ''}</span>
          </div>
          <div class="r-stat">
            <span class="r-val">${result.maxCombo}x</span>
            <span class="r-lbl">Chuỗi Combo cao nhất</span>
          </div>
          <div class="r-stat">
            <span class="r-val">${result.playerHp}/${result.playerMaxHp}</span>
            <span class="r-lbl">Máu còn lại</span>
          </div>
        </div>

        <div class="result-actions">
          ${primaryActionHtml}
          <div class="result-secondary-row">
            <button type="button" class="action-btn secondary" id="btn-review" ${result.missed.length === 0 ? 'disabled' : ''}>
              📖 Ôn câu sai (${result.missed.length})
            </button>
            <button type="button" class="action-btn neutral" id="btn-lobby">🏠 Về sảnh</button>
          </div>
        </div>
      </div>
    `;

    this.resultEl.querySelector('#btn-next-stage')?.addEventListener('click', () => {
      this.cb.onNextStage();
    });
    this.resultEl.querySelector('#btn-retry-stage')?.addEventListener('click', () => {
      this.cb.onRetryStage();
    });
    this.resultEl.querySelector('#btn-review')?.addEventListener('click', () => {
      if (result.missed.length > 0) this.showReviewModal(result);
    });
    this.resultEl.querySelector('#btn-lobby')?.addEventListener('click', () => {
      this.cb.onExitToLobby();
    });
  }

  private showReviewModal(result: MatchResult): void {
    this.reviewModalEl.classList.remove('hidden');
    const itemsHtml = result.missed
      .map(
        (m, i) => `
      <div class="review-item">
        <div class="review-main">
          <div class="review-word">${i + 1}. <strong>${m.word}</strong> <span class="review-ipa">${m.ipa}</span></div>
          <div class="review-meaning">Nghĩa đúng: <strong>${m.meaning}</strong></div>
          <div class="review-chosen">Bạn chọn: <span class="bad-txt">${m.chosenLabel}</span> (${m.kindLabel})</div>
        </div>
        <button type="button" class="speak-btn small" data-speak="${m.word}" title="Nghe phát âm">🔊</button>
      </div>
    `
      )
      .join('');

    this.reviewModalEl.innerHTML = `
      <div class="clay-card review-card">
        <div class="review-header">
          <h3>📖 Từ vựng cần ôn lại (${result.missed.length})</h3>
          <button type="button" class="icon-btn" id="close-review">✕</button>
        </div>
        <div class="review-list">${itemsHtml}</div>
      </div>
    `;

    this.reviewModalEl.querySelector('#close-review')?.addEventListener('click', () => {
      this.reviewModalEl.classList.add('hidden');
    });
    this.reviewModalEl.querySelectorAll<HTMLButtonElement>('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.speak) this.cb.onSpeakWord(btn.dataset.speak);
      });
    });
  }
}
