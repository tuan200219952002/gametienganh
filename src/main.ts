import Phaser from 'phaser';
import { audio } from './audio';
import { DEFAULT_STATS, loadPlayerStats, registerAutoSave, savePlayerStats } from './platform';
import { QuizDeckManager } from './quizEngine';
import { BattleScene } from './scenes/BattleScene';
import {
  BotDifficulty,
  CefrLevel,
  DIFFICULTIES,
  FighterId,
  getExpForNextLevel,
  getFighterInfo,
  getWeaponGlowTier,
  HERO_CLASSES,
  HeroClassId,
  MatchResult,
  MissedQuestion,
  PlayerStats,
  QuizQuestion,
  SkillTier,
} from './types';
import { GameUI } from './ui';

const BATCH_SIZE = 20;

const STAGE_ENEMY_ROTATION: FighterId[] = [
  'goblin',
  'skeleton',
  'darkmage',
  'rogue',
  'mage',
  'paladin',
  'knight',
];

const BOSS_ENEMY_ROTATION: FighterId[] = ['golem', 'darkmage', 'goblin', 'paladin'];

class VocabArenaApp {
  private phaserGame: Phaser.Game;
  private scene!: BattleScene;
  private ui: GameUI;
  private deckManager = new QuizDeckManager();

  private stats: PlayerStats = { ...DEFAULT_STATS };
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private lastOutcome: 'VICTORY' | 'DEFEAT' = 'VICTORY';

  // Lobby selections
  private level: CefrLevel = 'A1';
  private difficulty: BotDifficulty = 'medium';
  private playerClass: HeroClassId = 'knight';
  private botClass: FighterId = 'goblin';

  // Stage / Tower progression state
  private stage = 1;
  private isBoss = false;
  private playerMaxHp = 120;
  private botMaxHp = 220;
  private playerHp = 120;
  private botHp = 220;
  private ultimateCharge = 0; // 0..100, fills every 4-5 correct answers

  // Active stage state
  private deck: QuizQuestion[] = [];
  private qIndex = 0;
  private correctCount = 0;
  private totalAnswered = 0;
  private combo = 0;
  private maxCombo = 0;
  private matchElapsedMs = 0;
  private questionElapsedMs = 0;
  private botTimerMs = 0;
  private botIntervalMs = 4800;
  private botDamage = 10;
  private countdownActive = false;
  private countdownRemainingMs = 0;
  private lastCountdownInt = 4;
  private answerLockMs = 0;
  private missed: MissedQuestion[] = [];

  private lastTickTime = 0;
  private paused = false;

  constructor() {
    const uiRoot = document.getElementById('ui-root')!;
    this.ui = new GameUI(uiRoot, {
      onSelectLevel: (lv) => {
        audio.unlock();
        audio.playSfx('click');
        this.level = lv;
        this.ui.setLobbySelections(this.level, this.difficulty, this.playerClass);
        this.syncWindowHandle();
      },
      onSelectDifficulty: (d) => {
        audio.unlock();
        audio.playSfx('click');
        this.difficulty = d;
        this.ui.setLobbySelections(this.level, this.difficulty, this.playerClass);
        this.syncWindowHandle();
      },
      onSelectClass: (cls) => {
        audio.unlock();
        audio.playSfx('click');
        this.playerClass = cls;
        this.ui.setLobbySelections(this.level, this.difficulty, this.playerClass);
        if (this.scene) {
          this.scene.setFighters(
            this.playerClass,
            this.botClass,
            false,
            getWeaponGlowTier(this.stats.heroLevel)
          );
        }
        this.syncWindowHandle();
      },
      onStartMatch: () => this.startNewRun(),
      onNextStage: () => this.startNextStage(),
      onRetryStage: () => this.retryCurrentStage(),
      onSelectAnswer: (idx) => this.handleAnswer(idx),
      onSpeakPrompt: () => {
        audio.unlock();
        const q = this.deck[this.qIndex];
        if (q) audio.speakWord(q.targetWord, 0.96);
      },
      onToggleMute: () => {
        audio.unlock();
        const next = !audio.isMuted();
        audio.setMuted(next);
        this.stats.muted = next;
        this.ui.setMutedIcon(next);
        savePlayerStats(this.stats).catch(() => {});
      },
      onExitToLobby: () => this.returnToLobby(),
      onSpeakWord: (word) => {
        audio.unlock();
        audio.speakWord(word, 0.95);
      },
    });

    const battleScene = new BattleScene();
    this.scene = battleScene;

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#d9b882',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
        antialias: true,
      },
      callbacks: {
        postBoot: (game) => {
          if (game.canvas) {
            game.canvas.style.touchAction = 'none';
            game.canvas.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
            });
          }
        },
      },
      scene: [battleScene],
    });

    this.bindKeyboard();
    this.exposeWindowHandle();

    // Hydrate saved stats asynchronously without blocking boot
    loadPlayerStats().then((loaded) => {
      this.stats = loaded;
      audio.setMuted(loaded.muted);
      this.ui.setMutedIcon(loaded.muted);
      this.ui.updateStats(this.stats);
      if (this.scene) {
        this.scene.setWeaponGlowTier(getWeaponGlowTier(this.stats.heroLevel));
      }
      this.syncWindowHandle();
    });

    registerAutoSave(() => this.stats);

    // Main simulation ticker synced with rAF
    this.lastTickTime = performance.now();
    const tick = (now: number) => {
      const dtMs = Math.min(50, Math.max(0, now - this.lastTickTime));
      this.lastTickTime = now;
      if (!this.paused) {
        this.stepSimulation(dtMs);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startNewRun();
        return;
      }
      if (this.screen === 'gameover' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        if (this.lastOutcome === 'VICTORY') {
          this.startNextStage();
        } else {
          this.retryCurrentStage();
        }
        return;
      }
      if (this.screen !== 'playing' || this.countdownActive) return;

      // Keys 1-4 answer quiz
      if (e.key >= '1' && e.key <= '4' && this.answerLockMs <= 0) {
        e.preventDefault();
        this.handleAnswer(Number(e.key) - 1);
      }
    });
  }

  private exposeWindowHandle(): void {
    window.game = {
      state: {
        screen: this.screen,
        score: this.stats.totalScore,
        playerHp: this.playerHp,
        playerMaxHp: this.playerMaxHp,
        botHp: this.botHp,
        botMaxHp: this.botMaxHp,
        combo: this.combo,
        stage: this.stage,
        isBoss: this.isBoss,
        ultimateCharge: this.ultimateCharge,
        heroLevel: this.stats.heroLevel,
        coins: this.stats.coins,
        questionIndex: this.qIndex,
        correctCount: this.correctCount,
        level: this.level,
        difficulty: this.difficulty,
        playerClass: this.playerClass,
        botClass: this.botClass,
        finisherActive: false,
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil((seconds * 1000) / 16));
        const stepMs = (seconds * 1000) / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(stepMs);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastTickTime = performance.now();
      },
      startMatch: () => this.startNewRun(),
      nextStage: () => this.startNextStage(),
      answerOption: (idx: number) => this.handleAnswer(idx),
    };
  }

  private syncWindowHandle(): void {
    if (!window.game) return;
    window.game.state.screen = this.screen;
    window.game.state.score = this.stats.totalScore;
    window.game.state.playerHp = Math.ceil(this.playerHp);
    window.game.state.playerMaxHp = this.playerMaxHp;
    window.game.state.botHp = Math.ceil(this.botHp);
    window.game.state.botMaxHp = this.botMaxHp;
    window.game.state.combo = this.combo;
    window.game.state.stage = this.stage;
    window.game.state.isBoss = this.isBoss;
    window.game.state.ultimateCharge = Math.round(this.ultimateCharge);
    window.game.state.heroLevel = this.stats.heroLevel;
    window.game.state.coins = this.stats.coins;
    window.game.state.questionIndex = this.qIndex;
    window.game.state.correctCount = this.correctCount;
    window.game.state.level = this.level;
    window.game.state.difficulty = this.difficulty;
    window.game.state.playerClass = this.playerClass;
    window.game.state.botClass = this.botClass;
    window.game.state.finisherActive = false;
  }

  private computePlayerMaxHp(): number {
    return 120 + Math.min(60, (this.stats.heroLevel - 1) * 6);
  }

  private pickEnemyForStage(stage: number, isBoss: boolean): FighterId {
    if (isBoss) {
      const bossIdx = Math.floor(stage / 3) - 1;
      const bossList = BOSS_ENEMY_ROTATION.filter((id) => id !== this.playerClass);
      return bossList[bossIdx % bossList.length] || 'golem';
    }
    const nonBossIdx = stage - 1 - Math.floor((stage - 1) / 3);
    const pool = STAGE_ENEMY_ROTATION.filter((id) => id !== this.playerClass);
    return pool[nonBossIdx % pool.length] || 'goblin';
  }

  public startNewRun(): void {
    this.stage = 1;
    this.playerMaxHp = this.computePlayerMaxHp();
    this.playerHp = this.playerMaxHp;
    this.ultimateCharge = 0;
    this.startStage(false);
  }

  public startNextStage(): void {
    this.stage += 1;
    this.playerMaxHp = this.computePlayerMaxHp();
    const heal = Math.round(this.playerMaxHp * 0.4);
    this.playerHp = Math.min(this.playerMaxHp, Math.max(1, this.playerHp) + heal);
    this.startStage(true);
  }

  public retryCurrentStage(): void {
    this.playerMaxHp = this.computePlayerMaxHp();
    this.playerHp = this.playerMaxHp;
    this.ultimateCharge = 0;
    this.startStage(false);
  }

  private startStage(preserveComboAndUlt: boolean): void {
    audio.unlock();
    audio.playSfx('click');
    audio.startBgm();

    this.isBoss = this.stage % 3 === 0;
    this.botClass = this.pickEnemyForStage(this.stage, this.isBoss);

    const diffCfg = DIFFICULTIES.find((d) => d.id === this.difficulty) || DIFFICULTIES[1];
    const stageSpeedFactor = Math.max(0.74, 1 - (this.stage - 1) * 0.03);
    this.botIntervalMs = Math.round(diffCfg.intervalMs * stageSpeedFactor);
    this.botDamage = Math.round(diffCfg.damage * (this.isBoss ? 1.25 : 1 + (this.stage - 1) * 0.05));

    this.botMaxHp = this.isBoss
      ? 380 + Math.floor(this.stage / 3 - 1) * 80
      : 220 + (this.stage - 1) * 35;
    this.botHp = this.botMaxHp;

    this.deck = [this.deckManager.drawQuestion(this.level, 1)];
    this.qIndex = 0;
    this.correctCount = 0;
    this.totalAnswered = 0;
    if (!preserveComboAndUlt) {
      this.combo = 0;
      this.ultimateCharge = 0;
    }
    this.maxCombo = this.combo;
    this.matchElapsedMs = 0;
    this.questionElapsedMs = 0;
    this.botTimerMs = 0;
    this.answerLockMs = 0;
    this.missed = [];

    this.screen = 'playing';
    this.countdownActive = true;
    this.countdownRemainingMs = 1800;
    this.lastCountdownInt = 4;

    audio.setBattleIntensity(this.isBoss, this.combo);

    this.scene.setLobbyDemo(false);
    this.scene.setFighters(
      this.playerClass,
      this.botClass,
      this.isBoss,
      getWeaponGlowTier(this.stats.heroLevel)
    );
    this.scene.setPlayerCombo(this.combo);

    this.ui.showBattle(
      this.playerClass,
      this.botClass,
      this.stage,
      this.isBoss,
      this.level,
      this.stats.heroLevel,
      this.stats.coins
    );
    this.ui.updateHp(this.playerHp, this.playerMaxHp, this.botHp, this.botMaxHp);
    this.ui.updateUltimate(this.ultimateCharge);
    this.ui.updateCombo(this.combo);
    this.ui.updateTimer(0);
    this.ui.renderQuestion(this.deck[0], 0);
    this.syncWindowHandle();
  }

  public returnToLobby(): void {
    audio.unlock();
    audio.playSfx('click');
    audio.stopBgm();

    this.screen = 'title';
    this.countdownActive = false;
    this.scene.setLobbyDemo(true);
    this.scene.setFighters(
      this.playerClass,
      this.botClass,
      false,
      getWeaponGlowTier(this.stats.heroLevel)
    );
    this.scene.setPlayerCombo(0);
    this.ui.showLobby();
    this.ui.updateStats(this.stats);
    this.syncWindowHandle();
  }

  private stepSimulation(dtMs: number): void {
    if (this.screen !== 'playing') return;

    // 1. Snappy 3, 2, 1 countdown
    if (this.countdownActive) {
      this.countdownRemainingMs -= dtMs;
      const num = Math.ceil(this.countdownRemainingMs / 600);
      if (num !== this.lastCountdownInt && num >= 1) {
        this.lastCountdownInt = num;
        this.ui.showCountdown(String(num));
        audio.playSfx('count');
      }
      if (this.countdownRemainingMs <= 0) {
        this.countdownActive = false;
        this.ui.showCountdown(this.isBoss ? 'BOSS ĐẤU!' : 'ĐẤU!');
        audio.playSfx('go');
        setTimeout(() => this.ui.showCountdown(null), 450);
        const firstQ = this.deck[0];
        if (firstQ?.kind === 'ipa_en') {
          audio.speakWord(firstQ.targetWord, 0.96);
        }
      }
      return;
    }

    // 2. Stage timers
    this.matchElapsedMs += dtMs;
    this.questionElapsedMs += dtMs;
    this.ui.updateTimer(this.matchElapsedMs);

    // 3. Ultra-fast auto-advance (~0.2s) for rapid-fire combo rhythm
    if (this.answerLockMs > 0) {
      this.answerLockMs -= dtMs;
      if (this.answerLockMs <= 0) {
        this.advanceQuestion();
      }
    }

    // 4. Bot AI periodic auto-attack
    this.botTimerMs += dtMs;
    this.scene.setBotCharge(this.botTimerMs / this.botIntervalMs);
    if (this.botTimerMs >= this.botIntervalMs) {
      this.botTimerMs = 0;
      this.executeBotAttack(false);
    }
  }

  private handleAnswer(chosenIdx: number): void {
    if (this.screen !== 'playing' || this.countdownActive || this.answerLockMs > 0) return;
    audio.unlock();

    const q = this.deck[this.qIndex];
    if (!q || chosenIdx < 0 || chosenIdx >= q.options.length) return;

    this.totalAnswered += 1;
    const isCorrect = chosenIdx === q.correctIndex;
    const speedSec = this.questionElapsedMs / 1000;

    if (isCorrect) {
      this.correctCount += 1;
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);

      // Charge Ultimate bar (+28% if fast, +22% normal)
      const isFast = speedSec < 2.2;
      const ultGain = isFast ? 28 : 22;
      this.ultimateCharge = Math.min(100, this.ultimateCharge + ultGain);

      // Automatically trigger Ultimate / Critical on fast answers, combo milestones, or low-HP finish!
      const ultReady = this.ultimateCharge >= 100;
      const comboUlt = this.combo >= 5 && this.combo % 5 === 0;
      const lowHpFinish = this.botHp <= this.botMaxHp * 0.24 && (isFast || this.combo >= 3);

      let skillTier: SkillTier = 1;
      if (ultReady || comboUlt || lowHpFinish) {
        skillTier = 3;
        if (ultReady) {
          this.ultimateCharge = 0;
        }
      } else if (this.combo >= 3 || (this.combo >= 2 && isFast)) {
        skillTier = 2;
      }

      const speedBonus = speedSec < 1.6 ? 6 : speedSec < 2.4 ? 4 : speedSec < 3.6 ? 2 : 0;
      const comboBonus = Math.min(12, Math.floor(this.combo / 2) * 2);
      const tierBonus = skillTier === 3 ? 18 : skillTier === 2 ? 6 : 0;
      const isCrit = isFast || skillTier === 3;
      const damage = 14 + speedBonus + comboBonus + tierBonus;

      const heroInfo = HERO_CLASSES.find((c) => c.id === this.playerClass) || HERO_CLASSES[0];
      let callout: string | undefined;
      if (lowHpFinish && this.botHp - damage <= 0) callout = 'ĐÒN KẾT LIỄU!';
      else if (skillTier === 3) callout = heroInfo.ultName;
      else if (skillTier === 2) callout = isCrit ? 'LIÊN HOÀN CHÍ MẠNG!' : 'LIÊN HOÀN!';
      else if (isCrit) callout = 'CHÍ MẠNG!';

      // Occasional dramatic weapon Clash on non-ultimate hits when Bot is still standing
      const isClash =
        skillTier < 3 &&
        this.botHp - damage > 0 &&
        this.combo >= 2 &&
        Math.random() < 0.2;

      this.botHp = Math.max(0, this.botHp - damage);
      this.botTimerMs = Math.max(0, this.botTimerMs - (skillTier === 3 ? 2100 : skillTier === 2 ? 1200 : 800));

      // Punchy layered combat SFX
      audio.playSfx('correct');
      audio.playSfx(heroInfo.sfxKind);
      if (skillTier === 3) {
        audio.playSfx('ultimate');
        audio.playSfx('crit');
      } else if (isCrit) {
        audio.playSfx('crit');
      } else {
        audio.playSfx('hit');
      }
      audio.setBattleIntensity(this.isBoss, this.combo);

      this.scene.setPlayerCombo(this.combo);
      this.scene.playAttack({
        attackerSide: 'player',
        damage,
        skillTier,
        isCrit,
        callout: isClash ? undefined : callout,
        isClash,
      });

      this.ui.updateCombo(this.combo);
      this.ui.updateUltimate(this.ultimateCharge);
      this.ui.updateHp(this.playerHp, this.playerMaxHp, this.botHp, this.botMaxHp);
      this.ui.showAnswerFeedback(q, chosenIdx, true, this.correctCount);
      audio.speakWord(q.targetWord, 1.08);

      if (this.botHp <= 0) {
        this.finishStage('VICTORY');
        return;
      }

      // Ultra-snappy ~0.2s transition so players can rapid-fire combo chains!
      this.answerLockMs = 200;
    } else {
      // Wrong answer: reset combo, record missed word, Bot immediately counter-attacks!
      this.combo = 0;
      audio.setBattleIntensity(this.isBoss, 0);
      this.scene.setPlayerCombo(0);
      this.missed.push({
        word: q.targetWord,
        ipa: q.targetIpa,
        meaning: q.targetMeaning,
        chosenLabel: q.options[chosenIdx]?.label ?? '',
        correctLabel: q.options[q.correctIndex]?.label ?? '',
        kindLabel: q.kindLabel,
      });

      audio.playSfx('wrong');
      this.ui.updateCombo(0);
      this.ui.showAnswerFeedback(q, chosenIdx, false, this.correctCount);
      audio.speakWord(q.targetWord, 1.0);

      this.executeBotAttack(true);
      if (this.playerHp <= 0) return;

      this.answerLockMs = 260;
    }

    this.syncWindowHandle();
  }

  private executeBotAttack(isCounter: boolean): void {
    if (this.screen !== 'playing' || this.botHp <= 0) return;

    // Player has a lively chance to Parry incoming attacks (higher when on a combo!)
    const parryChance = isCounter ? 0.14 : this.combo >= 3 ? 0.34 : 0.22;
    const parried = Math.random() < parryChance;
    const dmg = parried ? 0 : Math.round(this.botDamage * (isCounter ? 1.15 : 1.0));
    const botInfo = getFighterInfo(this.botClass);

    if (!parried) {
      this.playerHp = Math.max(0, this.playerHp - dmg);
      audio.playSfx(botInfo.sfxKind);
      audio.playSfx('hit');
    } else {
      audio.playSfx('clang');
    }

    const callout = parried
      ? 'PARRY!'
      : isCounter
        ? 'PHẢN CÔNG!'
        : this.isBoss && Math.random() < 0.45
          ? botInfo.ultName
          : undefined;

    this.scene.playAttack({
      attackerSide: 'bot',
      damage: dmg,
      skillTier: this.isBoss ? 2 : isCounter ? 2 : 1,
      isCrit: false,
      callout,
      isParried: parried,
    });

    this.ui.updateHp(this.playerHp, this.playerMaxHp, this.botHp, this.botMaxHp);
    this.syncWindowHandle();

    if (this.playerHp <= 0) {
      this.finishStage('DEFEAT');
    }
  }

  private advanceQuestion(): void {
    if (this.screen !== 'playing') return;
    this.qIndex += 1;
    this.questionElapsedMs = 0;

    if (this.qIndex >= this.deck.length) {
      const next = this.deckManager.drawQuestion(this.level, this.deck.length + 1);
      this.deck.push(next);
    }

    const nextQ = this.deck[this.qIndex];
    this.ui.renderQuestion(nextQ, this.correctCount);
    if (nextQ.kind === 'ipa_en') {
      audio.speakWord(nextQ.targetWord, 0.96);
    }
    this.syncWindowHandle();
  }

  private finishStage(outcome: 'VICTORY' | 'DEFEAT'): void {
    if (this.screen === 'gameover') return;
    this.screen = 'gameover';
    this.lastOutcome = outcome;
    this.scene.setBotCharge(0);

    audio.playSfx('ko');
    this.scene.playKo(outcome === 'VICTORY' ? 'bot' : 'player');

    if (outcome === 'VICTORY') {
      setTimeout(() => audio.playSfx('victory'), 520);
    }

    // Calculate 1-3 stars
    const acc = this.totalAnswered > 0 ? this.correctCount / this.totalAnswered : 0;
    const hpRatio = this.playerHp / this.playerMaxHp;
    let stars = 0;
    if (outcome === 'VICTORY') {
      stars = 1;
      if (acc >= 0.7 || hpRatio >= 0.5) stars = 2;
      if (acc >= 0.85 && hpRatio >= 0.65) stars = 3;
    }

    const diffCfg = DIFFICULTIES.find((d) => d.id === this.difficulty) || DIFFICULTIES[1];
    const bossMult = this.isBoss ? 2.0 : 1.0;
    const basePts = this.correctCount * 20 + Math.round(this.playerHp * 1.5) + this.maxCombo * 12;
    const winBonus = outcome === 'VICTORY' ? 150 + this.stage * 25 : 0;
    const bonusPoints = Math.round((basePts + winBonus) * diffCfg.scoreMult * bossMult);

    const expGained =
      outcome === 'VICTORY'
        ? Math.round((45 + this.stage * 10 + this.correctCount * 4) * bossMult)
        : Math.max(10, this.correctCount * 3);
    const coinsGained =
      outcome === 'VICTORY'
        ? Math.round((25 + this.stage * 8 + this.maxCombo * 2) * bossMult)
        : Math.max(5, this.correctCount * 2);

    const prevGlowTier = getWeaponGlowTier(this.stats.heroLevel);
    let leveledUp = false;
    this.stats.exp += expGained;
    this.stats.coins += coinsGained;
    while (this.stats.exp >= getExpForNextLevel(this.stats.heroLevel)) {
      this.stats.exp -= getExpForNextLevel(this.stats.heroLevel);
      this.stats.heroLevel += 1;
      leveledUp = true;
    }
    const newGlowTier = getWeaponGlowTier(this.stats.heroLevel);
    const unlockedWeaponGlow = newGlowTier > prevGlowTier ? newGlowTier : 0;

    let isNewFastest = false;
    this.stats.totalScore += bonusPoints;
    if (outcome === 'VICTORY') {
      this.stats.wins += 1;
      this.stats.currentStreak += 1;
      this.stats.bestStreak = Math.max(this.stats.bestStreak, this.stats.currentStreak);
      this.stats.highestStage = Math.max(this.stats.highestStage, this.stage + 1);
      if (this.stats.fastestWinMs === null || this.matchElapsedMs < this.stats.fastestWinMs) {
        this.stats.fastestWinMs = Math.round(this.matchElapsedMs);
        isNewFastest = true;
      }
    } else {
      this.stats.losses += 1;
      this.stats.currentStreak = 0;
    }

    savePlayerStats(this.stats).catch(() => {});

    const nextMaxHp = this.computePlayerMaxHp();
    const healAmount =
      outcome === 'VICTORY'
        ? Math.min(nextMaxHp - Math.ceil(this.playerHp), Math.round(nextMaxHp * 0.4))
        : 0;

    const result: MatchResult = {
      outcome,
      stage: this.stage,
      isBoss: this.isBoss,
      stars,
      correctCount: this.correctCount,
      totalAnswered: this.totalAnswered,
      elapsedMs: this.matchElapsedMs,
      bonusPoints,
      expGained,
      coinsGained,
      leveledUp,
      newHeroLevel: this.stats.heroLevel,
      unlockedWeaponGlow,
      healAmount: Math.max(0, healAmount),
      playerHp: Math.ceil(this.playerHp),
      playerMaxHp: this.playerMaxHp,
      botHp: Math.ceil(this.botHp),
      botMaxHp: this.botMaxHp,
      maxCombo: this.maxCombo,
      missed: [...this.missed],
      isNewFastest,
    };

    this.syncWindowHandle();
    // Let the player enjoy the epic K.O. launch, slam, and victory dance before showing the result modal
    setTimeout(() => {
      if (this.screen === 'gameover') {
        this.ui.showResult(result);
      }
    }, 1450);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new VocabArenaApp();
});
