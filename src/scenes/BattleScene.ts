import Phaser from 'phaser';
import { audio } from '../audio';
import { ALL_FIGHTERS, FighterId, getFighterInfo, SkillTier } from '../types';

export type FighterSide = 'player' | 'bot';
type AttackPattern = 'horizontal_slash' | 'jump_cleave' | 'dash_through' | 'rising_flurry' | 'spinning_burst';

export interface AttackParams {
  attackerSide: FighterSide;
  damage: number;
  skillTier: SkillTier;
  isCrit: boolean;
  callout?: string;
  isParried?: boolean;
  isClash?: boolean;
}

interface FighterRig {
  side: FighterSide;
  fighterId: FighterId;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  auraGlow: Phaser.GameObjects.Image;
  auraRing: Phaser.GameObjects.Graphics;
  chargeRing: Phaser.GameObjects.Graphics;
  homeX: number;
  homeY: number;
  baseScale: number;
  scaleMult: number;
  busy: boolean;
  inStrikePhase: boolean;
  engaged: boolean;
  ko: boolean;
  idlePhase: number;
  comboStep: number;
  returnTimer: Phaser.Time.TimerEvent | null;
  attackQueue: AttackParams[];
}

export class BattleScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private dimOverlay!: Phaser.GameObjects.Rectangle;
  private flashOverlay!: Phaser.GameObjects.Rectangle;
  private speedlinesOverlay!: Phaser.GameObjects.Image;
  private playerRig!: FighterRig;
  private botRig!: FighterRig;
  private mageOrbs: Phaser.GameObjects.Image[] = [];
  private groundY = 392;
  private arenaCenterX = 640;
  private fighterScale = 0.56;
  private ambientTimer = 0;
  private auraParticleTimer = 0;
  private isLobbyDemo = true;
  private isBossStage = false;
  private playerCombo = 0;
  private weaponGlowTier = 0;
  private hitStopRemainingMs = 0;
  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super('BattleScene');
  }

  preload(): void {
    this.load.image('arena_bg', 'assets/backgrounds/arena_bg.png');
    for (const fighter of ALL_FIGHTERS) {
      this.load.image(fighter.spriteKey, fighter.spriteUrl);
      this.load.spritesheet(fighter.attackSheetKey, fighter.attackSheetUrl, {
        frameWidth: 512,
        frameHeight: 512,
      });
    }
  }

  create(): void {
    this.isLobbyDemo = true;
    this.ambientTimer = 0;
    this.auraParticleTimer = 0;
    this.hitStopRemainingMs = 0;

    this.ensureTexturesAndAnims();

    this.bg = this.add.image(0, 0, 'arena_bg').setOrigin(0.5, 0.695).setDepth(0);

    // Background dim layer for Ultimate skills (sits behind fighters & VFX)
    this.dimOverlay = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0x090d1f, 0)
      .setOrigin(0, 0)
      .setDepth(6);

    // Full-screen white impact flash overlay for K.O. & Ultimates
    this.flashOverlay = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0xffffff, 0)
      .setOrigin(0, 0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(28);

    // Anime radial action speedlines overlay for Crits, Ultimates & K.O.
    this.speedlinesOverlay = this.add
      .image(this.scale.width * 0.5, this.scale.height * 0.5, 'vfx_speedlines')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(24);

    // 3 Orbiting elemental orbs for Mage / DarkMage classes
    this.mageOrbs = [0xf97316, 0x38bdf8, 0xc084fc].map((col) =>
      this.add
        .image(0, 0, 'vfx_glow')
        .setTint(col)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(0.32)
        .setAlpha(0)
        .setDepth(11)
    );

    this.playerRig = this.createFighterRig('player', 'knight');
    this.botRig = this.createFighterRig('bot', 'goblin');

    this.layoutArena(this.scale.width, this.scale.height);

    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.layoutArena(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
        this.onResizeBound = undefined;
      }
    });

    this.events.emit('scene-ready');
  }

  private ensureTexturesAndAnims(): void {
    if (!this.textures.exists('vfx_dot')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xffffff, 1);
      g.fillCircle(12, 12, 12);
      g.generateTexture('vfx_dot', 24, 24);
      g.destroy();
    }

    if (!this.textures.exists('vfx_star')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xffffff, 1);
      const cx = 16;
      const cy = 16;
      const pts: Phaser.Math.Vector2[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 15 : 6;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        pts.push(new Phaser.Math.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
      }
      g.fillPoints(pts, true);
      g.generateTexture('vfx_star', 32, 32);
      g.destroy();
    }

    // Soft radial ground shadow texture (dark oval anchored under feet)
    if (!this.textures.exists('vfx_shadow')) {
      const tex = this.textures.createCanvas('vfx_shadow', 256, 64);
      if (tex) {
        const ctx = tex.getContext();
        ctx.clearRect(0, 0, 256, 64);
        ctx.save();
        ctx.translate(128, 32);
        ctx.scale(1, 0.25);
        const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 120);
        grad.addColorStop(0, 'rgba(15, 23, 42, 0.65)');
        grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.38)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 120, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        tex.refresh();
      }
    }

    // Soft additive aura glow orb texture
    if (!this.textures.exists('vfx_glow')) {
      const tex = this.textures.createCanvas('vfx_glow', 128, 128);
      if (tex) {
        const ctx = tex.getContext();
        ctx.clearRect(0, 0, 128, 128);
        const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        grad.addColorStop(0.42, 'rgba(255, 255, 255, 0.48)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 128);
        tex.refresh();
      }
    }

    // Tapered anime crescent slash texture (razor-sharp tips + soft bloom + hot white core)
    if (!this.textures.exists('vfx_slash_crescent')) {
      const tex = this.textures.createCanvas('vfx_slash_crescent', 256, 256);
      if (tex) {
        const ctx = tex.getContext();
        ctx.clearRect(0, 0, 256, 256);
        const drawCrescent = (outerR: number, innerR: number, shiftX: number, fillStyle: string, blur: number) => {
          ctx.save();
          ctx.filter = blur > 0 ? `blur(${blur}px)` : 'none';
          ctx.fillStyle = fillStyle;
          ctx.beginPath();
          ctx.arc(118, 128, outerR, -Math.PI * 0.56, Math.PI * 0.56, false);
          ctx.arc(118 - shiftX, 128, innerR, Math.PI * 0.48, -Math.PI * 0.48, true);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };
        drawCrescent(112, 92, 26, 'rgba(255, 255, 255, 0.42)', 10);
        drawCrescent(108, 92, 24, 'rgba(255, 255, 255, 0.88)', 3);
        drawCrescent(104, 96, 16, 'rgba(255, 255, 255, 1.0)', 0);
        tex.refresh();
      }
    }

    // Smooth soft-edged energy beam texture (no harsh rectangle edges!)
    if (!this.textures.exists('vfx_beam_soft')) {
      const tex = this.textures.createCanvas('vfx_beam_soft', 128, 256);
      if (tex) {
        const ctx = tex.getContext();
        ctx.clearRect(0, 0, 128, 256);
        const grad = ctx.createLinearGradient(0, 0, 128, 0);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.22, 'rgba(255, 255, 255, 0.35)');
        grad.addColorStop(0.42, 'rgba(255, 255, 255, 0.88)');
        grad.addColorStop(0.5, 'rgba(255, 255, 255, 1.0)');
        grad.addColorStop(0.58, 'rgba(255, 255, 255, 0.88)');
        grad.addColorStop(0.78, 'rgba(255, 255, 255, 0.35)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 256);
        tex.refresh();
      }
    }

    // Soft luminous shockwave ring texture
    if (!this.textures.exists('vfx_ring_soft')) {
      const tex = this.textures.createCanvas('vfx_ring_soft', 256, 256);
      if (tex) {
        const ctx = tex.getContext();
        ctx.clearRect(0, 0, 256, 256);
        const grad = ctx.createRadialGradient(128, 128, 64, 128, 128, 126);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.58, 'rgba(255, 255, 255, 0.14)');
        grad.addColorStop(0.78, 'rgba(255, 255, 255, 0.95)');
        grad.addColorStop(0.86, 'rgba(255, 255, 255, 1.0)');
        grad.addColorStop(0.94, 'rgba(255, 255, 255, 0.38)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
        tex.refresh();
      }
    }

    // Elongated velocity-aligned spark streak needle
    if (!this.textures.exists('vfx_spark_streak')) {
      const tex = this.textures.createCanvas('vfx_spark_streak', 128, 24);
      if (tex) {
        const ctx = tex.getContext();
        ctx.clearRect(0, 0, 128, 24);
        const grad = ctx.createLinearGradient(0, 12, 128, 12);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.85)');
        grad.addColorStop(0.88, 'rgba(255, 255, 255, 1.0)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(4, 12);
        ctx.quadraticCurveTo(86, 2, 124, 12);
        ctx.quadraticCurveTo(86, 22, 4, 12);
        ctx.closePath();
        ctx.fill();
        tex.refresh();
      }
    }

    // Detailed spinning arcane magic rune circle texture
    if (!this.textures.exists('vfx_magic_rune')) {
      const tex = this.textures.createCanvas('vfx_magic_rune', 256, 256);
      if (tex) {
        const ctx = tex.getContext();
        ctx.clearRect(0, 0, 256, 256);
        ctx.translate(128, 128);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 114, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 96, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 56, 0, Math.PI * 2);
        ctx.stroke();
        // Hexagram star
        ctx.lineWidth = 2.5;
        for (let t = 0; t < 2; t++) {
          ctx.beginPath();
          for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI * 2) / 3 + (t * Math.PI) / 3 - Math.PI / 2;
            const px = Math.cos(a) * 95;
            const py = Math.sin(a) * 95;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
        // Rune ticks between outer rings
        for (let i = 0; i < 24; i++) {
          const a = (i * Math.PI * 2) / 24;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 98, Math.sin(a) * 98);
          ctx.lineTo(Math.cos(a) * 112, Math.sin(a) * 112);
          ctx.stroke();
        }
        tex.refresh();
      }
    }

    // Anime radial action speedlines overlay
    if (!this.textures.exists('vfx_speedlines')) {
      const tex = this.textures.createCanvas('vfx_speedlines', 512, 512);
      if (tex) {
        const ctx = tex.getContext();
        ctx.clearRect(0, 0, 512, 512);
        ctx.translate(256, 256);
        for (let i = 0; i < 54; i++) {
          const a = (i * Math.PI * 2) / 54 + (i % 3) * 0.018;
          const innerR = 135 + (i % 5) * 16;
          const outerR = 260;
          const spread = 0.012 + (i % 3) * 0.005;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.78)' : 'rgba(255, 255, 255, 0.68)';
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
          ctx.lineTo(Math.cos(a - spread) * outerR, Math.sin(a - spread) * outerR);
          ctx.lineTo(Math.cos(a + spread) * outerR, Math.sin(a + spread) * outerR);
          ctx.closePath();
          ctx.fill();
        }
        tex.refresh();
      }
    }

    // Glowing energy petal texture
    if (!this.textures.exists('vfx_petal')) {
      const tex = this.textures.createCanvas('vfx_petal', 32, 32);
      if (tex) {
        const ctx = tex.getContext();
        ctx.clearRect(0, 0, 32, 32);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(16, 2);
        ctx.bezierCurveTo(28, 10, 26, 24, 16, 30);
        ctx.bezierCurveTo(6, 24, 4, 10, 16, 2);
        ctx.closePath();
        ctx.fill();
        tex.refresh();
      }
    }

    for (const fighter of ALL_FIGHTERS) {
      const animKey = `${fighter.id}_attack_anim`;
      if (!this.anims.exists(animKey)) {
        const total = fighter.sheetFrameCount;
        const frames: { key: string; frame: number }[] = [];
        for (let f = 0; f < total; f += 2) {
          frames.push({ key: fighter.attackSheetKey, frame: f });
        }
        this.anims.create({
          key: animKey,
          frames,
          frameRate: 26,
          repeat: 0,
        });
      }
    }
  }

  private createFighterRig(side: FighterSide, fighterId: FighterId): FighterRig {
    const info = getFighterInfo(fighterId);
    const shadow = this.add
      .image(0, 0, 'vfx_shadow')
      .setOrigin(0.5, 0.5)
      .setDepth(4);
    const chargeRing = this.add.graphics().setDepth(5);
    const auraRing = this.add.graphics().setDepth(7).setBlendMode(Phaser.BlendModes.ADD);
    const auraGlow = this.add
      .image(0, 0, 'vfx_glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(8);
    const sprite = this.add
      .sprite(0, 0, info.spriteKey)
      .setOrigin(0.5, 1)
      .setDepth(side === 'player' ? 10 : 9);
    if (side === 'bot') {
      sprite.setFlipX(true);
    }
    return {
      side,
      fighterId,
      sprite,
      shadow,
      auraGlow,
      auraRing,
      chargeRing,
      homeX: 0,
      homeY: 0,
      baseScale: 0.56,
      scaleMult: 1.0,
      busy: false,
      inStrikePhase: false,
      engaged: false,
      ko: false,
      idlePhase: side === 'player' ? 0 : Math.PI * 0.7,
      comboStep: 0,
      returnTimer: null,
      attackQueue: [],
    };
  }

  private syncShadow(rig: FighterRig): void {
    const lift = Math.max(0, rig.homeY - rig.sprite.y);
    const shrink = Phaser.Math.Clamp(1 - lift / 210, 0.4, 1.0);
    const baseW = 0.92 * rig.baseScale;
    const baseH = 0.76 * rig.baseScale;
    rig.shadow.setPosition(rig.sprite.x, rig.homeY - 2);
    rig.shadow.setScale(baseW * shrink, baseH * shrink);
    rig.shadow.setAlpha((rig.ko ? 0.45 : 0.92) * shrink);
  }

  public layoutArena(width: number, height: number): void {
    if (!this.bg || !this.playerRig || !this.botRig) return;
    const w = Math.max(320, width);
    const h = Math.max(320, height);

    if (this.dimOverlay) {
      this.dimOverlay.setSize(w, h);
    }
    if (this.flashOverlay) {
      this.flashOverlay.setSize(w, h);
    }
    if (this.speedlinesOverlay) {
      this.speedlinesOverlay.setPosition(w * 0.5, h * 0.5).setDisplaySize(w * 1.06, h * 1.06);
    }

    const isShortLandscape = h < 500;
    const isPortrait = h > w * 1.1;
    const stageGroundRatio = isShortLandscape ? 0.43 : isPortrait ? 0.46 : 0.515;
    this.groundY = Math.round(h * stageGroundRatio);
    this.arenaCenterX = Math.round(w * 0.5);

    const anchorY = 0.685;
    const bgScale = Math.max(
      w / 2048,
      h / 1024,
      this.groundY / (1024 * anchorY),
      (h - this.groundY) / (1024 * (1 - anchorY))
    );
    this.bg.setOrigin(0.5, anchorY).setPosition(w * 0.5, this.groundY).setScale(bgScale);

    // Position fighters closer together near the center for intense close-quarters brawls!
    const spread = Math.min(w * 0.115, isPortrait ? w * 0.16 : 122);
    this.fighterScale = Phaser.Math.Clamp(
      Math.min(w / 1380, h / 800) * (isShortLandscape ? 0.64 : 0.78),
      0.36,
      0.74
    );

    const pInfo = getFighterInfo(this.playerRig.fighterId);
    const bInfo = getFighterInfo(this.botRig.fighterId);

    this.playerRig.homeX = Math.round(this.arenaCenterX - spread);
    this.playerRig.homeY = this.groundY;
    this.playerRig.baseScale = this.fighterScale * this.playerRig.scaleMult * pInfo.baseScaleComp;

    this.botRig.homeX = Math.round(this.arenaCenterX + spread);
    this.botRig.homeY = this.groundY;
    this.botRig.baseScale = this.fighterScale * this.botRig.scaleMult * bInfo.baseScaleComp;

    for (const rig of [this.playerRig, this.botRig]) {
      if (!rig.busy && !rig.ko) {
        rig.sprite.setPosition(rig.homeX, rig.homeY);
        rig.sprite.setScale(rig.baseScale);
      }
      this.syncShadow(rig);
    }
  }

  public setLobbyDemo(active: boolean): void {
    this.isLobbyDemo = active;
  }

  public setFighters(
    playerClass: FighterId,
    botClass: FighterId,
    isBoss = false,
    weaponGlowTier = 0
  ): void {
    this.isBossStage = isBoss;
    this.weaponGlowTier = weaponGlowTier;
    this.playerRig.scaleMult = 1.0;
    this.botRig.scaleMult = isBoss ? (botClass === 'golem' ? 1.18 : 1.24) : 1.0;

    this.applyFighterClass(this.playerRig, playerClass);
    this.applyFighterClass(this.botRig, botClass);
    this.layoutArena(this.scale.width, this.scale.height);
    this.resetFighters();
  }

  public setPlayerCombo(combo: number): void {
    this.playerCombo = combo;
  }

  public setWeaponGlowTier(tier: number): void {
    this.weaponGlowTier = tier;
  }

  private getComboVfxMult(): number {
    if (this.playerCombo >= 15) return 1.65;
    if (this.playerCombo >= 10) return 1.42;
    if (this.playerCombo >= 5) return 1.22;
    return 1.0;
  }

  private applyFighterClass(rig: FighterRig, fighterId: FighterId): void {
    rig.fighterId = fighterId;
    const info = getFighterInfo(fighterId);
    rig.sprite.anims.stop();
    rig.sprite.setTexture(info.spriteKey);
    rig.sprite.setFlipX(rig.side === 'bot');
  }

  public resetFighters(): void {
    this.hitStopRemainingMs = 0;
    this.tweens.timeScale = 1;
    this.tweens.killAll();
    this.cameras.main.setZoom(1);
    if (this.dimOverlay) this.dimOverlay.setAlpha(0);
    if (this.flashOverlay) this.flashOverlay.setAlpha(0);
    if (this.speedlinesOverlay) this.speedlinesOverlay.setAlpha(0);

    for (const rig of [this.playerRig, this.botRig]) {
      const info = getFighterInfo(rig.fighterId);
      if (rig.returnTimer) {
        rig.returnTimer.remove(false);
        rig.returnTimer = null;
      }
      rig.attackQueue = [];
      rig.busy = false;
      rig.inStrikePhase = false;
      rig.engaged = false;
      rig.ko = false;
      rig.comboStep = 0;
      rig.sprite.anims.stop();
      rig.sprite.setTexture(info.spriteKey);
      rig.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      rig.sprite.setAlpha(1);
      rig.sprite.setAngle(0);
      rig.sprite.setFlipX(rig.side === 'bot');
      rig.sprite.setPosition(rig.homeX, rig.homeY);
      rig.sprite.setScale(rig.baseScale);
      rig.chargeRing.clear();
      rig.auraRing.clear();
      this.syncShadow(rig);
    }
  }

  public setBotCharge(ratio: number): void {
    if (!this.botRig || this.botRig.ko) return;
    const g = this.botRig.chargeRing;
    g.clear();

    // Persistent Boss ground aura ring
    if (this.isBossStage && !this.isLobbyDemo) {
      const pulse = 0.55 + 0.35 * Math.sin(this.ambientTimer * 5);
      const bx = 104 * this.botRig.baseScale;
      const by = 28 * this.botRig.baseScale;
      g.lineStyle(5, 0xf97316, 0.5 * pulse);
      g.strokeEllipse(this.botRig.sprite.x, this.botRig.homeY - 2, bx * 2, by * 2);
      g.lineStyle(2.5, 0xfde047, 0.72 * pulse);
      g.strokeEllipse(this.botRig.sprite.x, this.botRig.homeY - 2, bx * 1.6, by * 1.5);
    }

    if (ratio <= 0.15) return;
    const r = Math.min(1, ratio);
    const radiusX = 82 * this.botRig.baseScale;
    const radiusY = 23 * this.botRig.baseScale;
    const color = r > 0.8 ? 0xef4444 : r > 0.55 ? 0xf97316 : 0xfacc15;
    g.lineStyle(4, color, 0.38 + r * 0.58);
    g.strokeEllipse(this.botRig.sprite.x, this.botRig.homeY - 2, radiusX * 2, radiusY * 2);
  }

  private triggerHitStop(ms: number): void {
    if (ms <= 0) return;
    this.hitStopRemainingMs = Math.max(this.hitStopRemainingMs, ms);
    this.tweens.timeScale = 0.03;
    if (this.playerRig?.sprite.anims.isPlaying) this.playerRig.sprite.anims.pause();
    if (this.botRig?.sprite.anims.isPlaying) this.botRig.sprite.anims.pause();
  }

  public update(_time: number, delta: number): void {
    const dtMs = Math.min(delta, 50);

    // Hit-stop freeze frame handling (never deadlocks because it uses real update delta)
    if (this.hitStopRemainingMs > 0) {
      this.hitStopRemainingMs -= dtMs;
      if (this.hitStopRemainingMs <= 0) {
        this.hitStopRemainingMs = 0;
        this.tweens.timeScale = 1;
        if (this.playerRig?.sprite.anims.isPaused) this.playerRig.sprite.anims.resume();
        if (this.botRig?.sprite.anims.isPaused) this.botRig.sprite.anims.resume();
      }
      return;
    }

    const dt = dtMs / 1000;
    this.ambientTimer += dt;
    this.auraParticleTimer += dt;

    for (const rig of [this.playerRig, this.botRig]) {
      if (!rig) continue;
      if (!rig.busy && !rig.ko) {
        rig.idlePhase += dt * 4.2;
        const breath = Math.sin(rig.idlePhase);
        rig.sprite.setScale(
          rig.baseScale * (1 - breath * 0.025),
          rig.baseScale * (1 + breath * 0.028)
        );
        rig.sprite.y = rig.homeY;
      }
      this.syncShadow(rig);
    }

    this.updateFighterAuras();

    if (this.isLobbyDemo && this.ambientTimer > 3.2) {
      this.ambientTimer = 0;
      const attacker: FighterSide = Math.random() < 0.5 ? 'player' : 'bot';
      this.playDemoHop(attacker);
    }
  }

  private updateFighterAuras(): void {
    // 1. Player combo fire/light aura (scales dramatically at 5x, 10x, 15x+)
    if (this.playerRig && !this.playerRig.ko) {
      const pInfo = getFighterInfo(this.playerRig.fighterId);
      const comboTier =
        this.playerCombo >= 15 ? 4 : this.playerCombo >= 10 ? 3 : this.playerCombo >= 5 ? 2 : this.playerCombo >= 3 ? 1 : 0;
      const totalAura = Math.max(comboTier, this.weaponGlowTier);
      this.playerRig.auraRing.clear();

      if (totalAura > 0 && !this.isLobbyDemo) {
        const pulse = 0.86 + 0.16 * Math.sin(this.ambientTimer * (6 + comboTier * 2));
        const auraColor =
          comboTier >= 4
            ? 0xfef08a
            : comboTier >= 3
              ? 0xf43f5e
              : comboTier >= 2
                ? 0xf97316
                : pInfo.accentHex;
        const px = this.playerRig.sprite.x;
        const py = this.playerRig.sprite.y - 125 * this.playerRig.baseScale;
        const glowScale = (1.35 + comboTier * 0.52) * this.playerRig.baseScale * pulse;

        this.playerRig.auraGlow
          .setPosition(px, py)
          .setTint(auraColor)
          .setScale(glowScale)
          .setAlpha(Math.min(0.85, (0.38 + comboTier * 0.13) * pulse));

        // Blazing ground aura ring for Combo 5x+
        if (comboTier >= 2) {
          const rx = (88 + comboTier * 18) * this.playerRig.baseScale * pulse;
          const ry = (24 + comboTier * 5) * this.playerRig.baseScale * pulse;
          this.playerRig.auraRing.lineStyle(4 + comboTier, auraColor, 0.72 * pulse);
          this.playerRig.auraRing.strokeEllipse(px, this.playerRig.homeY - 2, rx * 2, ry * 2);
          this.playerRig.auraRing.lineStyle(2.5, 0xffffff, 0.85 * pulse);
          this.playerRig.auraRing.strokeEllipse(px, this.playerRig.homeY - 2, rx * 1.45, ry * 1.45);
        }
      } else {
        this.playerRig.auraGlow.setAlpha(0);
      }
    }

    // 2. Boss fiery aura
    if (this.botRig && !this.botRig.ko && this.isBossStage && !this.isLobbyDemo) {
      const pulse = 0.82 + 0.18 * Math.sin(this.ambientTimer * 5.2);
      this.botRig.auraGlow
        .setPosition(this.botRig.sprite.x, this.botRig.sprite.y - 135 * this.botRig.baseScale)
        .setTint(0xf97316)
        .setScale(2.5 * this.botRig.baseScale * pulse)
        .setAlpha(0.55 * pulse);
    } else if (this.botRig) {
      this.botRig.auraGlow.setAlpha(0);
    }

    // 2b. Orbiting elemental orbs around Mage / DarkMage (Onmyoji-style visual polish!)
    const orbHost =
      this.playerRig && !this.playerRig.ko && (this.playerRig.fighterId === 'mage' || this.playerRig.fighterId === 'darkmage')
        ? this.playerRig
        : this.botRig && !this.botRig.ko && (this.botRig.fighterId === 'mage' || this.botRig.fighterId === 'darkmage')
          ? this.botRig
          : null;
    if (orbHost && this.mageOrbs.length === 3) {
      const cx = orbHost.sprite.x;
      const cy = orbHost.sprite.y - 140 * orbHost.baseScale;
      const rx = 86 * orbHost.baseScale;
      const ry = 26 * orbHost.baseScale;
      for (let i = 0; i < 3; i++) {
        const a = this.ambientTimer * 3.1 + (i * Math.PI * 2) / 3;
        const ox = cx + Math.cos(a) * rx;
        const oy = cy + Math.sin(a) * ry + Math.sin(this.ambientTimer * 4.5 + i) * 8;
        const depth = Math.sin(a) > 0 ? 12 : 8;
        const sc = (0.34 + (Math.sin(a) + 1) * 0.11) * Math.max(0.7, orbHost.baseScale + 0.25);
        this.mageOrbs[i].setPosition(ox, oy).setScale(sc).setAlpha(0.92).setDepth(depth);
      }
    } else {
      for (const orb of this.mageOrbs) orb.setAlpha(0);
    }

    // Rising fire/light motes (faster & denser as Combo climbs!)
    const moteInterval = this.playerCombo >= 15 ? 0.07 : this.playerCombo >= 10 ? 0.1 : this.playerCombo >= 5 ? 0.14 : 0.22;
    if (this.auraParticleTimer >= moteInterval) {
      this.auraParticleTimer = 0;
      if (this.playerRig && !this.playerRig.ko && !this.isLobbyDemo) {
        const pInfo = getFighterInfo(this.playerRig.fighterId);
        const comboTier =
          this.playerCombo >= 15 ? 4 : this.playerCombo >= 10 ? 3 : this.playerCombo >= 5 ? 2 : this.playerCombo >= 3 ? 1 : 0;
        const totalAura = Math.max(comboTier, this.weaponGlowTier);
        if (totalAura > 0) {
          const moteCount = comboTier >= 4 ? 3 : comboTier >= 2 ? 2 : 1;
          for (let i = 0; i < moteCount; i++) {
            const color =
              comboTier >= 4
                ? i % 2 === 0
                  ? 0xffffff
                  : 0xfde047
                : comboTier >= 3
                  ? i % 2 === 0
                    ? 0xf43f5e
                    : 0xfacc15
                  : comboTier >= 2
                    ? i % 2 === 0
                      ? 0xf97316
                      : 0xfef08a
                    : pInfo.accentHex;
            this.spawnAuraMote(
              this.playerRig.sprite.x + Phaser.Math.Between(-58, 58) * this.playerRig.baseScale,
              this.playerRig.sprite.y - Phaser.Math.Between(12, 195) * this.playerRig.baseScale,
              color,
              comboTier >= 2
            );
          }
        }
      }
      if (this.botRig && !this.botRig.ko && this.isBossStage && !this.isLobbyDemo) {
        this.spawnAuraMote(
          this.botRig.sprite.x + Phaser.Math.Between(-60, 60) * this.botRig.baseScale,
          this.botRig.sprite.y - Phaser.Math.Between(20, 210) * this.botRig.baseScale,
          Math.random() < 0.5 ? 0xf97316 : 0xef4444,
          true
        );
      }
    }
  }

  private spawnAuraMote(x: number, y: number, color: number, isStar: boolean): void {
    const mote = this.add
      .image(x, y, isStar ? 'vfx_star' : 'vfx_dot')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(Phaser.Math.FloatBetween(0.32, 0.68))
      .setAlpha(0.92)
      .setDepth(11);
    this.tweens.add({
      targets: mote,
      y: y - Phaser.Math.Between(52, 108),
      x: x + Phaser.Math.Between(-22, 22),
      alpha: 0,
      scale: 0.06,
      duration: Phaser.Math.Between(360, 580),
      ease: 'Quad.easeOut',
      onComplete: () => mote.destroy(),
    });
  }

  private playDemoHop(side: FighterSide): void {
    const rig = side === 'player' ? this.playerRig : this.botRig;
    if (!rig || rig.busy || rig.ko) return;
    rig.busy = true;
    this.tweens.add({
      targets: rig.sprite,
      y: rig.homeY - 32,
      duration: 190,
      yoyo: true,
      ease: 'Quad.easeOut',
      onUpdate: () => this.syncShadow(rig),
      onComplete: () => {
        rig.busy = false;
        rig.sprite.y = rig.homeY;
        this.syncShadow(rig);
      },
    });
  }

  /**
   * Action Queue + Animation Cancel entry point.
   * Rapid consecutive answers chain directly into varied combo moves without retreating!
   */
  public playAttack(params: AttackParams): void {
    const attacker = params.attackerSide === 'player' ? this.playerRig : this.botRig;
    const defender = params.attackerSide === 'player' ? this.botRig : this.playerRig;
    if (!attacker || !defender || attacker.ko) return;

    // Cancel any pending retreat timer immediately!
    if (attacker.returnTimer) {
      attacker.returnTimer.remove(false);
      attacker.returnTimer = null;
    }

    // If currently in active strike lunge, queue next combo move (max 2 queued so it stays snappy)
    if (attacker.inStrikePhase) {
      if (attacker.attackQueue.length < 2) {
        attacker.attackQueue.push(params);
      } else {
        attacker.attackQueue[attacker.attackQueue.length - 1] = params;
      }
      return;
    }

    this.executeAttackNow(params);
  }

  private executeAttackNow(params: AttackParams): void {
    const attacker = params.attackerSide === 'player' ? this.playerRig : this.botRig;
    const defender = params.attackerSide === 'player' ? this.botRig : this.playerRig;
    if (!attacker || !defender || attacker.ko) return;

    // Dramatic Weapon Clash interaction!
    if (params.isClash && !defender.ko && !params.isParried) {
      this.executeClashInteraction(attacker, defender, params);
      return;
    }

    const dir = attacker.side === 'player' ? 1 : -1;
    const cls = attacker.fighterId;
    const tier = params.skillTier;
    const info = getFighterInfo(cls);
    const isMelee = info.attackStyle === 'melee';
    const vfxMult = attacker.side === 'player' ? this.getComboVfxMult() : 1.0;

    // Animation cancel any recovery/retreat tween cleanly
    this.tweens.killTweensOf(attacker.sprite);
    attacker.busy = true;
    attacker.inStrikePhase = true;
    attacker.engaged = true;
    attacker.sprite.setDepth(14);
    defender.sprite.setDepth(9);

    // Choose varied attack pattern in sequence (5 distinct combat choreographies!)
    const patterns: AttackPattern[] = [
      'horizontal_slash',
      'jump_cleave',
      'dash_through',
      'rising_flurry',
      'spinning_burst',
    ];
    const pattern: AttackPattern = patterns[attacker.comboStep % patterns.length];
    attacker.comboStep += 1;

    // Dramatic Ultimate dim + anime speedlines + camera zoom punch for Tier 3!
    if (tier === 3 && !params.isParried) {
      this.flashUltimateDim();
      this.flashSpeedlines(0.85, 420);
      this.cameras.main.zoomTo(1.11, 110, 'Cubic.easeOut');
      this.time.delayedCall(460, () => {
        if (!attacker.ko && !defender.ko) {
          this.cameras.main.zoomTo(1.0, 240, 'Quad.easeInOut');
        }
      });
    } else if (params.isCrit && !params.isParried) {
      this.flashSpeedlines(0.42, 220);
      this.cameras.main.zoomTo(1.045, 70, 'Cubic.easeOut');
      this.time.delayedCall(150, () => {
        if (!attacker.ko && !defender.ko) {
          this.cameras.main.zoomTo(1.0, 160, 'Quad.easeInOut');
        }
      });
    }

    const animScale = attacker.baseScale * info.sheetScaleComp;
    const startPosX = attacker.sprite.x;

    // Always face toward the opponent on launch (player faces right, bot faces left)
    const facingLeft = dir < 0;
    attacker.sprite.setFlipX(facingLeft);
    if (!defender.ko) {
      defender.sprite.setFlipX(defender.side === 'bot');
    }
    const moveDir = dir;

    // Play whoosh SFX on lunge launch
    audio.playSfx('whoosh');

    // Pre-strike flair
    this.spawnGroundDust(startPosX, attacker.homeY, -moveDir, tier === 3 ? 10 : 5);
    if (tier >= 2) {
      this.spawnChargeFlash(
        startPosX + moveDir * 24 * attacker.baseScale,
        attacker.homeY - 125 * attacker.baseScale,
        tier === 3 ? 0xfde047 : info.accentHex,
        (tier === 3 ? 2.4 : 1.55) * vfxMult
      );
    }

    if (cls === 'mage' || cls === 'darkmage') {
      this.spawnMagicCircle(
        startPosX,
        attacker.homeY - 2,
        tier,
        cls === 'darkmage' ? 0x7c3aed : undefined
      );
    }
    if (cls === 'paladin' && tier >= 2) {
      this.spawnPaladinAura(startPosX, attacker.homeY - 120 * attacker.baseScale, tier === 3);
    }

    // Compute dynamic targetX based on attack pattern (always staying on attacker's side facing defender)
    let targetX: number;
    let hopHeight: number;
    let dashDuration: number;

    if (!isMelee) {
      // Ranged classes step forward or levitate-cast without retreating each shot
      const rangedBase = attacker.homeX + dir * (pattern === 'dash_through' ? 46 : 24);
      targetX = rangedBase;
      hopHeight = pattern === 'jump_cleave' ? 54 : 18;
      dashDuration = 105;
    } else if (pattern === 'dash_through') {
      // Anime Flash-Cut! Dash cleanly behind the defender leaving glowing afterimages, then snap-slash!
      const behindOffset = Math.round(78 * this.fighterScale);
      targetX = Phaser.Math.Clamp(defender.homeX + moveDir * behindOffset, 80, this.scale.width - 80);
      hopHeight = 14;
      dashDuration = 100;
    } else if (pattern === 'jump_cleave') {
      // High leaping overhead slam right in front of the opponent!
      const closeOffset = Math.round(64 * this.fighterScale);
      targetX = defender.homeX - moveDir * closeOffset;
      hopHeight = Math.round(130 * Math.max(0.75, this.fighterScale + 0.35));
      dashDuration = 155;
    } else if (pattern === 'spinning_burst') {
      // Mid-air spinning vortex strike!
      const closeOffset = Math.round(58 * this.fighterScale);
      targetX = defender.homeX - moveDir * closeOffset;
      hopHeight = Math.round(74 * Math.max(0.75, this.fighterScale + 0.3));
      dashDuration = 125;
    } else {
      // Close-quarters horizontal slash or rising flurry right in their face
      const closeOffset = Math.round(60 * this.fighterScale);
      targetX = defender.homeX - moveDir * closeOffset;
      hopHeight = pattern === 'rising_flurry' ? 42 : 20;
      dashDuration = 105;
    }

    // Launch attack animation immediately (zero sluggish slide-back!)
    attacker.sprite.setScale(animScale);
    attacker.sprite.setAngle(moveDir * (pattern === 'jump_cleave' ? 16 : 10));
    attacker.sprite.play(`${cls}_attack_anim`, true);

    if (isMelee) {
      this.spawnSpeedTrail(
        attacker,
        startPosX,
        targetX,
        tier === 3 ? 0xfde047 : info.accentHex,
        pattern === 'dash_through' ? 6 : tier === 3 ? 5 : 3
      );
    }
    if (cls === 'rogue' && tier >= 2) {
      this.spawnRogueClones(attacker, defender.homeX, tier === 3 ? 5 : 3);
    }

    // Parabolic hop arc during dash
    this.tweens.add({
      targets: attacker.sprite,
      y: attacker.homeY - hopHeight,
      duration: Math.round(dashDuration * 0.52),
      yoyo: true,
      ease: pattern === 'jump_cleave' ? 'Sine.easeOut' : 'Quad.easeOut',
      onUpdate: () => this.syncShadow(attacker),
    });

    // Forward lunge tween
    this.tweens.add({
      targets: attacker.sprite,
      x: targetX,
      duration: dashDuration,
      ease: 'Cubic.easeOut',
      onUpdate: () => this.syncShadow(attacker),
      onComplete: () => {
        if (attacker.ko) return;

        // On dash_through, face back toward the defender after crossing behind them!
        const strikeDir = pattern === 'dash_through' && isMelee ? -moveDir : moveDir;
        attacker.sprite.setFlipX(strikeDir < 0);

        attacker.sprite.y = attacker.homeY;
        attacker.sprite.setAngle(strikeDir * (pattern === 'jump_cleave' ? 18 : 11));
        this.spawnGroundDust(targetX, attacker.homeY, strikeDir, pattern === 'jump_cleave' ? 12 : 6);

        // Pattern-specific bonus melee slash VFX!
        if (!params.isParried) {
          this.spawnPatternBonusVfx(pattern, defender, strikeDir, tier === 3 ? 0xfde047 : info.accentHex, vfxMult);
          this.spawnClassSkillVfx(cls, attacker, defender, tier, strikeDir, vfxMult);

          if (params.isCrit) {
            // Big white/gold shockwave ring (2x character size) on Critical Hits!
            this.spawnShockwaveRing(
              defender.homeX,
              defender.homeY - 125 * defender.baseScale,
              0xffffff,
              5.4 * vfxMult,
              11
            );
            this.spawnShockwaveRing(
              defender.homeX,
              defender.homeY - 125 * defender.baseScale,
              0xfde047,
              4.2 * vfxMult,
              8
            );
          }

          if (tier >= 2 || params.isCrit) {
            this.spawnHitstopFlash(defender.homeX, defender.homeY - 125 * defender.baseScale, tier === 3);
            this.triggerHitStop(tier === 3 ? 65 : 50);
          }
        }

        if (params.isParried) {
          this.playParryEffect(defender, strikeDir);
        } else {
          this.playHitReaction(defender, params.damage, tier, params.isCrit, vfxMult);
        }

        if (params.callout) {
          const calloutY = Math.max(58, attacker.homeY - 355 * this.fighterScale);
          this.spawnFloatingCallout(
            params.isParried ? defender.homeX : this.arenaCenterX - strikeDir * 24,
            calloutY,
            params.callout,
            tier === 3 ? '#fde047' : params.isCrit ? '#fde047' : params.isParried ? '#38bdf8' : '#fb923c',
            tier === 3 ? 42 : 34
          );
        }

        // Brief follow-through, then IMMEDIATELY chain queued attack or stay engaged before retreating!
        const chainReadyDelay = tier === 3 ? 160 : 95;
        this.time.delayedCall(chainReadyDelay, () => {
          attacker.inStrikePhase = false;
          if (attacker.ko) return;

          // If another attack is queued, chain straight into it with ZERO retreat!
          if (attacker.attackQueue.length > 0) {
            const next = attacker.attackQueue.shift()!;
            this.executeAttackNow(next);
            return;
          }

          // Stay poised in close quarters; only retreat to homeX if no follow-up arrives within ~640ms
          const retreatWait = attacker.side === 'player' ? 640 : 260;
          attacker.returnTimer = this.time.delayedCall(retreatWait, () => {
            attacker.returnTimer = null;
            if (attacker.ko || attacker.inStrikePhase) return;
            this.retreatToHome(attacker);
          });
        });
      },
    });
  }

  private executeClashInteraction(
    attacker: FighterRig,
    defender: FighterRig,
    params: AttackParams
  ): void {
    const dir = attacker.side === 'player' ? 1 : -1;
    const aInfo = getFighterInfo(attacker.fighterId);
    const dInfo = getFighterInfo(defender.fighterId);

    this.tweens.killTweensOf(attacker.sprite);
    this.tweens.killTweensOf(defender.sprite);

    attacker.busy = true;
    attacker.inStrikePhase = true;
    defender.busy = true;
    attacker.sprite.setDepth(14);
    defender.sprite.setDepth(13);

    const clashX = this.arenaCenterX;
    const clashY = this.groundY - 120 * this.fighterScale;
    const offset = Math.round(44 * this.fighterScale);

    attacker.sprite.setFlipX(dir < 0);
    defender.sprite.setFlipX(dir > 0);
    attacker.sprite.setScale(attacker.baseScale * aInfo.sheetScaleComp);
    defender.sprite.setScale(defender.baseScale * dInfo.sheetScaleComp);
    attacker.sprite.play(`${attacker.fighterId}_attack_anim`, true);
    defender.sprite.play(`${defender.fighterId}_attack_anim`, true);

    audio.playSfx('whoosh');

    // Both fighters rush into the center!
    this.tweens.add({
      targets: attacker.sprite,
      x: clashX - dir * offset,
      angle: dir * 14,
      duration: 100,
      ease: 'Cubic.easeOut',
      onUpdate: () => this.syncShadow(attacker),
    });

    this.tweens.add({
      targets: defender.sprite,
      x: clashX + dir * offset,
      angle: -dir * 14,
      duration: 100,
      ease: 'Cubic.easeOut',
      onUpdate: () => this.syncShadow(defender),
      onComplete: () => {
        if (attacker.ko || defender.ko) return;

        // MASSIVE CLASH SPARKS & CLANG!
        audio.playSfx('clang');
        this.triggerHitStop(55);
        this.cameras.main.shake(220, 0.015);

        this.spawnHitstopFlash(clashX, clashY, true);
        this.spawnShockwaveRing(clashX, clashY, 0xffffff, 4.6, 10);
        this.spawnShockwaveRing(clashX, clashY, 0xfacc15, 3.4, 7);
        this.spawnImpactParticles(clashX, clashY, 0xfde047, 28);
        this.spawnWeaponSlashArc(clashX, clashY, dir, 0x38bdf8, 130, 22, -32);
        this.spawnWeaponSlashArc(clashX, clashY, -dir, 0xf97316, 130, 22, 32);

        this.spawnFloatingCallout(
          clashX,
          Math.max(62, this.groundY - 340 * this.fighterScale),
          'CLASH!',
          '#fef08a',
          46
        );

        // Attacker breaks through the clash & deals full hit!
        this.time.delayedCall(120, () => {
          if (!defender.ko) {
            this.playHitReaction(defender, params.damage, params.skillTier, params.isCrit, this.getComboVfxMult());
            defender.busy = false;
          }
          attacker.inStrikePhase = false;
          if (attacker.attackQueue.length > 0 && !attacker.ko) {
            const next = attacker.attackQueue.shift()!;
            this.executeAttackNow(next);
          } else {
            attacker.returnTimer = this.time.delayedCall(560, () => {
              attacker.returnTimer = null;
              if (!attacker.ko && !attacker.inStrikePhase) this.retreatToHome(attacker);
            });
          }
        });
      },
    });
  }

  private retreatToHome(rig: FighterRig): void {
    const info = getFighterInfo(rig.fighterId);
    rig.engaged = false;
    rig.sprite.setFlipX(rig.side === 'bot');
    this.tweens.add({
      targets: rig.sprite,
      x: rig.homeX,
      y: rig.homeY,
      angle: 0,
      duration: 185,
      ease: 'Quad.easeInOut',
      onUpdate: () => this.syncShadow(rig),
      onComplete: () => {
        if (!rig.ko && !rig.inStrikePhase) {
          rig.sprite.anims.stop();
          rig.sprite.setTexture(info.spriteKey);
          rig.sprite.setScale(rig.baseScale);
          rig.sprite.setDepth(rig.side === 'player' ? 10 : 9);
          rig.sprite.setFlipX(rig.side === 'bot');
          rig.sprite.y = rig.homeY;
          rig.sprite.angle = 0;
          rig.busy = false;
          this.syncShadow(rig);
        }
      },
    });
  }

  private spawnPatternBonusVfx(
    pattern: AttackPattern,
    defender: FighterRig,
    dir: number,
    color: number,
    vfxMult: number
  ): void {
    const tx = defender.homeX;
    const ty = defender.homeY - 120 * defender.baseScale;
    if (pattern === 'jump_cleave') {
      // Huge overhead vertical crescent cleave + ground crack + ground shockwave!
      this.spawnWeaponSlashArc(tx, ty - 18, dir, color, Math.round(165 * vfxMult), Math.round(28 * vfxMult), 68);
      this.spawnShockwaveRing(tx, defender.homeY - 4, color, 3.8 * vfxMult, 8);
      this.spawnGroundCrack(tx, defender.homeY - 2, color, vfxMult);
    } else if (pattern === 'dash_through') {
      // Anime Flash-Cut! 3 razor-sharp delayed cross slashes bursting across the defender!
      this.spawnAnimeCutLine(tx, ty, 240 * vfxMult, -14, color);
      this.time.delayedCall(45, () => this.spawnAnimeCutLine(tx, ty - 16, 220 * vfxMult, 26, 0xffffff));
      this.time.delayedCall(90, () => this.spawnAnimeCutLine(tx, ty + 14, 230 * vfxMult, -38, 0xfde047));
    } else if (pattern === 'rising_flurry') {
      // Rapid 3-hit staggered slash flurry!
      this.spawnWeaponSlashArc(tx, ty + 10, dir, color, Math.round(135 * vfxMult), 22, -45);
      this.time.delayedCall(55, () => {
        this.spawnWeaponSlashArc(tx + 8, ty - 16, -dir, 0xffffff, Math.round(145 * vfxMult), 22, 35);
      });
      this.time.delayedCall(110, () => {
        this.spawnXSlash(tx, ty, Math.round(125 * vfxMult), color, 18);
      });
    } else if (pattern === 'spinning_burst') {
      // Spinning vortex ring + petal burst!
      this.spawnShockwaveRing(tx, ty, color, 4.0 * vfxMult, 10);
      this.spawnWeaponSlashArc(tx, ty, dir, color, Math.round(150 * vfxMult), 24, 0);
      this.spawnWeaponSlashArc(tx, ty, -dir, 0xfef08a, Math.round(150 * vfxMult), 24, 0);
      this.spawnPetalBurst(tx, ty, [color, 0xffffff, 0xfde047], 14);
    }
  }

  private flashSpeedlines(alpha = 0.65, duration = 300): void {
    if (!this.speedlinesOverlay) return;
    this.tweens.killTweensOf(this.speedlinesOverlay);
    this.speedlinesOverlay.setAlpha(alpha).setAngle(Phaser.Math.Between(-15, 15));
    this.tweens.add({
      targets: this.speedlinesOverlay,
      alpha: 0,
      angle: this.speedlinesOverlay.angle + 12,
      duration,
      ease: 'Cubic.easeOut',
    });
  }

  /** Razor-sharp anime cut line cutting cleanly across the target */
  private spawnAnimeCutLine(x: number, y: number, length: number, angleDeg: number, color: number): void {
    const beam = this.add
      .image(x, y, 'vfx_spark_streak')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAngle(angleDeg)
      .setDisplaySize(length * 1.45, 34)
      .setAlpha(0.95)
      .setDepth(21);
    const core = this.add
      .image(x, y, 'vfx_spark_streak')
      .setTint(0xffffff)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAngle(angleDeg)
      .setDisplaySize(length * 1.35, 13)
      .setAlpha(1)
      .setDepth(22);

    this.tweens.add({
      targets: [beam, core],
      scaleY: 0.05,
      scaleX: beam.scaleX * 1.35,
      alpha: 0,
      duration: 210,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        beam.destroy();
        core.destroy();
      },
    });
  }

  /** Glowing energy ground crack under heavy slam impacts */
  private spawnGroundCrack(x: number, y: number, color: number, vfxMult = 1.0): void {
    const g = this.add.graphics().setDepth(7).setBlendMode(Phaser.BlendModes.ADD);
    const rays = 6;
    for (let i = 0; i < rays; i++) {
      const a = (i * Math.PI * 2) / rays + Phaser.Math.FloatBetween(-0.25, 0.25);
      const len = Phaser.Math.Between(52, 95) * vfxMult;
      const mx = x + Math.cos(a) * len * 0.55 + Phaser.Math.Between(-8, 8);
      const my = y + Math.sin(a) * len * 0.18;
      const ex = x + Math.cos(a) * len;
      const ey = y + Math.sin(a) * len * 0.32;
      g.lineStyle(6, color, 0.65);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(mx, my);
      g.lineTo(ex, ey);
      g.strokePath();
      g.lineStyle(2.5, 0xffffff, 0.95);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(mx, my);
      g.lineTo(ex, ey);
      g.strokePath();
    }
    this.tweens.add({
      targets: g,
      alpha: 0,
      duration: 580,
      delay: 180,
      ease: 'Quad.easeOut',
      onComplete: () => g.destroy(),
    });
  }

  private spawnPetalBurst(x: number, y: number, colors: number[], count = 16): void {
    for (let i = 0; i < count; i++) {
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(70, 210);
      const p = this.add
        .image(x, y, 'vfx_petal')
        .setTint(colors[i % colors.length])
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(Phaser.Math.FloatBetween(0.45, 0.95))
        .setAngle(Phaser.Math.Between(0, 360))
        .setDepth(21);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(a) * dist,
        y: y + Math.sin(a) * dist - 30,
        angle: p.angle + Phaser.Math.Between(-240, 240),
        alpha: 0,
        scale: 0.15,
        duration: Phaser.Math.Between(380, 680),
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnChargeFlash(x: number, y: number, color: number, scale: number): void {
    const glow = this.add
      .image(x, y, 'vfx_glow')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.45 * scale)
      .setAlpha(0.95)
      .setDepth(17);
    this.tweens.add({
      targets: glow,
      scale: 2.1 * scale,
      alpha: 0,
      duration: 220,
      ease: 'Cubic.easeOut',
      onComplete: () => glow.destroy(),
    });
  }

  private spawnHitstopFlash(x: number, y: number, ultimate: boolean): void {
    const flash = this.add
      .image(x, y, 'vfx_star')
      .setTint(ultimate ? 0xfef08a : 0xffffff)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(ultimate ? 4.2 : 2.4)
      .setAlpha(1)
      .setDepth(22);
    this.tweens.add({
      targets: flash,
      scale: ultimate ? 7.2 : 4.2,
      angle: 55,
      alpha: 0,
      duration: ultimate ? 250 : 155,
      ease: 'Cubic.easeOut',
      onComplete: () => flash.destroy(),
    });
  }

  private spawnSpeedTrail(
    attacker: FighterRig,
    fromX: number,
    toX: number,
    color: number,
    count: number
  ): void {
    const info = getFighterInfo(attacker.fighterId);
    const dir = attacker.side === 'player' ? 1 : -1;
    const trailFromX = Math.abs(toX - fromX) < 24 ? toX - dir * Math.round(56 * this.fighterScale) : fromX;
    for (let i = 0; i < count; i++) {
      const t = (i + 1) / (count + 1);
      const gx = Phaser.Math.Linear(trailFromX, toX, t);
      const ghost = this.add
        .sprite(gx, attacker.homeY - 6, info.spriteKey)
        .setOrigin(0.5, 1)
        .setScale(attacker.baseScale)
        .setFlipX(attacker.side === 'bot')
        .setTint(color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.56 - i * 0.06)
        .setDepth(8);
      this.tweens.add({
        targets: ghost,
        alpha: 0,
        duration: 190 + i * 35,
        onComplete: () => ghost.destroy(),
      });
    }
  }

  private spawnGroundDust(x: number, y: number, dir: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const puff = this.add
        .image(x + Phaser.Math.Between(-20, 20), y - Phaser.Math.Between(2, 12), 'vfx_dot')
        .setTint(0xf5deb3)
        .setAlpha(0.76)
        .setScale(Phaser.Math.FloatBetween(0.45, 0.96))
        .setDepth(12);
      this.tweens.add({
        targets: puff,
        x: puff.x + dir * Phaser.Math.Between(22, 72) + Phaser.Math.Between(-16, 16),
        y: puff.y - Phaser.Math.Between(12, 42),
        scale: 0.14,
        alpha: 0,
        duration: Phaser.Math.Between(240, 400),
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  /** Tapered anime crescent slash using smooth pre-rendered bloom texture */
  private spawnWeaponSlashArc(
    x: number,
    y: number,
    dir: number,
    color: number,
    radius: number,
    _thickness: number,
    angleTilt = -18
  ): void {
    const baseScale = (radius / 108) * 1.15;
    const outer = this.add
      .image(x, y, 'vfx_slash_crescent')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAngle(dir > 0 ? angleTilt : -angleTilt)
      .setScale(dir > 0 ? baseScale * 0.58 : -baseScale * 0.58, baseScale * 0.62)
      .setAlpha(0.95)
      .setDepth(19);
    const core = this.add
      .image(x, y, 'vfx_slash_crescent')
      .setTint(0xffffff)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAngle(dir > 0 ? angleTilt : -angleTilt)
      .setScale(dir > 0 ? baseScale * 0.5 : -baseScale * 0.5, baseScale * 0.52)
      .setAlpha(1.0)
      .setDepth(20);

    this.tweens.add({
      targets: [outer, core],
      scaleX: dir > 0 ? baseScale * 1.42 : -baseScale * 1.42,
      scaleY: baseScale * 1.38,
      angle: outer.angle + dir * 38,
      alpha: 0,
      duration: 240,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        outer.destroy();
        core.destroy();
      },
    });
  }

  private flashUltimateDim(): void {
    if (!this.dimOverlay) return;
    this.tweens.killTweensOf(this.dimOverlay);
    this.tweens.add({
      targets: this.dimOverlay,
      alpha: 0.68,
      duration: 80,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.time.delayedCall(300, () => {
          if (!this.dimOverlay || !this.dimOverlay.active) return;
          this.tweens.add({
            targets: this.dimOverlay,
            alpha: 0,
            duration: 300,
            ease: 'Quad.easeIn',
          });
        });
      },
    });
  }

  private flashScreenWhite(alpha = 0.55, duration = 220): void {
    if (!this.flashOverlay) return;
    this.tweens.killTweensOf(this.flashOverlay);
    this.flashOverlay.setAlpha(alpha);
    this.tweens.add({
      targets: this.flashOverlay,
      alpha: 0,
      duration,
      ease: 'Quad.easeOut',
    });
  }

  private spawnShockwaveRing(x: number, y: number, color: number, maxScale = 3.6, _thickness = 8): void {
    const targetScale = maxScale * 0.36;
    const ring = this.add
      .image(x, y, 'vfx_ring_soft')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(targetScale * 0.18)
      .setAlpha(0.98)
      .setDepth(17);
    this.tweens.add({
      targets: ring,
      scale: targetScale,
      alpha: 0,
      duration: 340,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private spawnLightningBolt(x: number, topY: number, bottomY: number, color: number, width = 10): void {
    const bolt = this.add.graphics().setDepth(20).setBlendMode(Phaser.BlendModes.ADD);
    const segs = 8;
    const dy = (bottomY - topY) / segs;

    const drawPath = (lineW: number, col: number, alpha: number) => {
      bolt.lineStyle(lineW, col, alpha);
      bolt.beginPath();
      bolt.moveTo(x, topY);
      let cx = x;
      for (let i = 1; i < segs; i++) {
        cx = x + Phaser.Math.Between(-38, 38);
        bolt.lineTo(cx, topY + dy * i);
      }
      bolt.lineTo(x, bottomY);
      bolt.strokePath();
    };

    drawPath(width * 2.6, color, 0.55);
    drawPath(width, 0xffffff, 1.0);

    this.tweens.add({
      targets: bolt,
      alpha: 0,
      duration: 310,
      ease: 'Quad.easeOut',
      onComplete: () => bolt.destroy(),
    });
  }

  /** Raining & bursting shower of light particles across the entire arena for Ultimates */
  private spawnArenaParticleShower(centerX: number, groundY: number, colors: number[], count = 48): void {
    for (let i = 0; i < count; i++) {
      const sx = centerX + Phaser.Math.Between(-340, 340);
      const sy = Phaser.Math.Between(0, Math.max(40, groundY - 220));
      const p = this.add
        .image(sx, sy, i % 2 === 0 ? 'vfx_star' : 'vfx_dot')
        .setTint(colors[i % colors.length])
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(Phaser.Math.FloatBetween(0.45, 1.15))
        .setAlpha(0.95)
        .setDepth(21);
      this.tweens.add({
        targets: p,
        x: sx + Phaser.Math.Between(-90, 90),
        y: groundY + Phaser.Math.Between(-30, 30),
        angle: Phaser.Math.Between(-360, 360),
        alpha: 0,
        scale: 0.1,
        duration: Phaser.Math.Between(420, 820),
        delay: Phaser.Math.Between(0, 180),
        ease: 'Quad.easeIn',
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnRogueClones(attacker: FighterRig, defenderX: number, count: number): void {
    const info = getFighterInfo('rogue');
    for (let i = 0; i < count; i++) {
      const offsetX = count >= 4 ? (i % 2 === 0 ? -95 : 95) + (i - 1.5) * 24 : (i === 0 ? -80 : 80);
      const cx = defenderX + offsetX;
      const ghost = this.add
        .sprite(cx, attacker.homeY, info.spriteKey)
        .setOrigin(0.5, 1)
        .setScale(attacker.baseScale)
        .setFlipX(cx > defenderX)
        .setTint(i % 2 === 0 ? 0xa855f7 : 0xf43f5e)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.82)
        .setDepth(13);
      this.tweens.add({
        targets: ghost,
        alpha: 0,
        x: defenderX + (cx < defenderX ? 24 : -24),
        y: attacker.homeY - 22,
        duration: 320 + i * 55,
        onComplete: () => ghost.destroy(),
      });
    }
  }

  private spawnMagicCircle(x: number, y: number, tier: SkillTier, overrideColor?: number): void {
    const outerColor = overrideColor ?? (tier === 3 ? 0xfde047 : tier === 2 ? 0x38bdf8 : 0xa855f7);
    const scaleBase = (tier === 3 ? 2.15 : tier === 2 ? 1.45 : 1.05) * this.fighterScale;
    // Perspective-squashed spinning arcane rune circle!
    const rune = this.add
      .image(x, y, 'vfx_magic_rune')
      .setTint(outerColor)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(scaleBase * 0.5, scaleBase * 0.17)
      .setAlpha(0.96)
      .setDepth(7);

    this.tweens.add({
      targets: rune,
      scaleX: scaleBase * 1.25,
      scaleY: scaleBase * 0.42,
      angle: tier === 3 ? 160 : 95,
      alpha: 0,
      duration: tier === 3 ? 780 : 480,
      ease: 'Cubic.easeOut',
      onComplete: () => rune.destroy(),
    });
  }

  private spawnPaladinAura(x: number, y: number, ultimate: boolean): void {
    const ring = this.add
      .circle(x, y, ultimate ? 62 : 42, 0xfef08a, ultimate ? 0.5 : 0.34)
      .setStrokeStyle(ultimate ? 10 : 7, 0xfacc15, 0.98)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(12);
    this.tweens.add({
      targets: ring,
      scale: ultimate ? 5.2 : 3.4,
      alpha: 0,
      duration: ultimate ? 520 : 360,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private spawnClassSkillVfx(
    cls: FighterId,
    attacker: FighterRig,
    defender: FighterRig,
    tier: SkillTier,
    dir: number,
    vfxMult: number
  ): void {
    const info = getFighterInfo(cls);
    const startX = attacker.sprite.x + dir * 48 * attacker.baseScale;
    const startY = attacker.homeY - 125 * attacker.baseScale;
    const endX = defender.homeX;
    const endY = defender.homeY - 125 * defender.baseScale;

    // Baseline hit ring for all tiers (scaled 2x bigger!)
    if (tier === 1) {
      this.spawnShockwaveRing(endX, endY, info.accentHex, 2.8 * vfxMult, 7);
    } else if (tier === 2) {
      this.spawnShockwaveRing(endX, endY, info.accentHex, 4.4 * vfxMult, 10);
      this.time.delayedCall(80, () => {
        if (!defender.ko) {
          this.spawnImpactParticles(endX + Phaser.Math.Between(-24, 24), endY, 0xffffff, Math.round(18 * vfxMult));
        }
      });
    } else {
      // Every Tier 3 Ultimate gets a massive ground magic circle, screen flash, lightning & particle rain!
      this.flashScreenWhite(0.38, 220);
      this.spawnMagicCircle(endX, defender.homeY - 2, 3, info.accentHex);
      this.spawnArenaParticleShower(endX, defender.homeY, [0xffffff, 0xfde047, info.accentHex], Math.round(48 * vfxMult));
    }

    // ===== KNIGHT (HIỆP SĨ) =====
    if (cls === 'knight') {
      if (tier === 1) {
        this.spawnWeaponSlashArc(endX - dir * 18, endY, dir, 0x38bdf8, Math.round(132 * vfxMult), Math.round(22 * vfxMult), -24);
        this.spawnSwordWave(startX, startY, endX, dir, 0x38bdf8, Math.round(96 * vfxMult), Math.round(18 * vfxMult));
      } else if (tier === 2) {
        this.spawnWeaponSlashArc(endX - dir * 16, endY - 12, dir, 0x38bdf8, Math.round(162 * vfxMult), Math.round(26 * vfxMult), -32);
        this.spawnSwordWave(startX, startY - 12, endX, dir, 0x38bdf8, Math.round(118 * vfxMult), Math.round(22 * vfxMult));
        this.time.delayedCall(85, () => {
          this.spawnWeaponSlashArc(endX - dir * 10, endY + 10, dir, 0xfacc15, Math.round(176 * vfxMult), Math.round(28 * vfxMult), 28);
          this.spawnSwordWave(startX + dir * 14, startY + 12, endX, dir, 0xfacc15, Math.round(132 * vfxMult), Math.round(24 * vfxMult));
        });
      } else {
        // THIÊN KIẾM GIÁNG TRẦN: Triple Giant Sky Swords + soft radiant pillar + ground cracks + lightning!
        this.spawnWeaponSlashArc(endX - dir * 12, endY, dir, 0xfde047, Math.round(220 * vfxMult), 34, -35);
        this.spawnHolyPillar(endX, defender.homeY, Math.round(230 * vfxMult), defender.homeY + 25);
        this.spawnGiantSkySword(endX, defender.homeY, vfxMult * 1.15);
        this.time.delayedCall(75, () => this.spawnGiantSkySword(endX - 78, defender.homeY + 4, vfxMult * 0.85));
        this.time.delayedCall(140, () => this.spawnGiantSkySword(endX + 78, defender.homeY + 4, vfxMult * 0.85));
        this.spawnLightningBolt(endX - 90, 0, defender.homeY - 10, 0xfde047, 13);
        this.spawnLightningBolt(endX + 90, 0, defender.homeY - 10, 0x38bdf8, 12);
        this.spawnLightningBolt(endX, 0, defender.homeY - 10, 0xffffff, 11);
        this.spawnGroundCrack(endX, defender.homeY - 2, 0xfde047, vfxMult * 1.35);
        this.spawnShockwaveRing(endX, defender.homeY - 10, 0xfacc15, 7.2 * vfxMult, 14);
        this.spawnShockwaveRing(endX, defender.homeY - 10, 0xffffff, 5.6 * vfxMult, 10);
        this.spawnPetalBurst(endX, endY, [0xfde047, 0x38bdf8, 0xffffff], 22);
      }
      return;
    }

    // ===== MAGE (PHÁP SƯ) =====
    if (cls === 'mage') {
      if (tier === 1) {
        this.spawnFireball(startX, startY, endX, endY, Math.round(34 * vfxMult), 0xf97316);
      } else if (tier === 2) {
        this.spawnFireball(startX, startY - 22, endX, endY - 14, Math.round(40 * vfxMult), 0xa855f7);
        this.time.delayedCall(80, () => {
          this.spawnFireball(startX, startY + 18, endX, endY + 12, Math.round(44 * vfxMult), 0x38bdf8);
        });
        this.spawnLightningBolt(endX, 0, endY, 0x38bdf8, 11);
      } else {
        // THIÊN THẠCH LÔI ĐÌNH: 6 blazing meteors with glowing fire tails + soft violet-cyan beam!
        for (let i = 0; i < 6; i++) {
          this.time.delayedCall(i * 55, () => {
            const tx = endX + (i - 2.5) * 34;
            const mx = tx - dir * 165;
            const my = -20;
            const tailAngle = Phaser.Math.RadToDeg(Math.atan2(defender.homeY - my, tx - mx));
            const tail = this.add
              .image(mx, my, 'vfx_spark_streak')
              .setTint(0xf97316)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setOrigin(0.9, 0.5)
              .setAngle(tailAngle)
              .setDisplaySize(170, 54)
              .setDepth(18);
            const meteor = this.add
              .image(mx, my, 'vfx_glow')
              .setTint(0xf97316)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setScale(1.15)
              .setDepth(19);
            const core = this.add.circle(mx, my, 20, 0xffffff, 1).setDepth(20);
            this.tweens.add({
              targets: [tail, meteor, core],
              x: tx,
              y: defender.homeY - 18,
              duration: 185,
              ease: 'Quad.easeIn',
              onComplete: () => {
                this.spawnShockwaveRing(tx, defender.homeY - 12, 0xa855f7, 4.2 * vfxMult, 8);
                this.spawnImpactParticles(tx, defender.homeY - 24, 0xf97316, 16);
                if (i === 2) this.spawnGroundCrack(endX, defender.homeY - 2, 0xa855f7, vfxMult * 1.3);
                tail.destroy();
                meteor.destroy();
                core.destroy();
              },
            });
          });
        }
        const pillarH = defender.homeY + 28;
        const pillar = this.add
          .image(endX, pillarH * 0.5, 'vfx_beam_soft')
          .setTint(0x7c3aed)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDisplaySize(Math.round(240 * vfxMult), pillarH)
          .setAlpha(0.85)
          .setDepth(16);
        const pillarCore = this.add
          .image(endX, pillarH * 0.5, 'vfx_beam_soft')
          .setTint(0x38bdf8)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDisplaySize(Math.round(110 * vfxMult), pillarH)
          .setAlpha(1.0)
          .setDepth(17);
        this.spawnLightningBolt(endX, 0, defender.homeY - 10, 0x38bdf8, 14);
        this.spawnLightningBolt(endX - 62, 0, defender.homeY - 10, 0xc084fc, 11);
        this.spawnLightningBolt(endX + 62, 0, defender.homeY - 10, 0xfde047, 11);
        this.tweens.add({
          targets: [pillar, pillarCore],
          scaleX: 0.05,
          alpha: 0,
          duration: 540,
          ease: 'Cubic.easeOut',
          onComplete: () => {
            pillar.destroy();
            pillarCore.destroy();
          },
        });
      }
      return;
    }

    // ===== ROGUE (SÁT THỦ) =====
    if (cls === 'rogue') {
      if (tier === 1) {
        this.spawnWeaponSlashArc(endX - dir * 10, endY, dir, 0x5eead4, Math.round(126 * vfxMult), Math.round(20 * vfxMult), -30);
        this.spawnShurikenBurst(startX, startY, endX, endY, dir, 3);
        this.spawnXSlash(endX, endY, Math.round(96 * vfxMult), 0x5eead4, Math.round(14 * vfxMult));
      } else if (tier === 2) {
        this.spawnShurikenBurst(startX, startY, endX, endY, dir, 5);
        this.spawnXSlash(endX, endY, Math.round(142 * vfxMult), 0xc084fc, Math.round(18 * vfxMult));
        this.time.delayedCall(85, () => {
          this.spawnXSlash(endX + 10, endY - 10, Math.round(156 * vfxMult), 0xf43f5e, Math.round(18 * vfxMult));
        });
      } else {
        // ẢNH SÁT LIÊN HOÀN: Judgement-Cut style 8 intersecting anime speed slashes + crimson detonation!
        const cutColors = [0xa855f7, 0xf43f5e, 0x5eead4, 0xfde047];
        for (let i = 0; i < 8; i++) {
          this.time.delayedCall(i * 32, () => {
            const ox = endX + Phaser.Math.Between(-55, 55);
            const oy = endY + Phaser.Math.Between(-45, 45);
            const ang = Phaser.Math.Between(-75, 75);
            this.spawnAnimeCutLine(ox, oy, 290 * vfxMult, ang, cutColors[i % cutColors.length]);
          });
        }
        this.time.delayedCall(260, () => {
          this.spawnShockwaveRing(endX, endY, 0xf43f5e, 6.8 * vfxMult, 14);
          this.spawnShockwaveRing(endX, endY, 0xa855f7, 5.2 * vfxMult, 10);
          this.spawnPetalBurst(endX, endY, [0xf43f5e, 0xc084fc, 0xffffff], 24);
          this.spawnImpactParticles(endX, endY, 0xf43f5e, 28);
        });
        this.spawnXSlash(endX, endY, Math.round(210 * vfxMult), 0xa855f7, 26);
        this.spawnLightningBolt(endX - 50, 0, defender.homeY - 10, 0xc084fc, 11);
        this.spawnLightningBolt(endX + 50, 0, defender.homeY - 10, 0xf43f5e, 11);
      }
      return;
    }

    // ===== PALADIN (THÁNH KỴ SĨ) =====
    if (cls === 'paladin') {
      if (tier === 1) {
        this.spawnWeaponSlashArc(endX - dir * 14, endY, dir, 0xfde047, Math.round(138 * vfxMult), Math.round(22 * vfxMult), 16);
        this.spawnHolyPillar(endX, defender.homeY, Math.round(105 * vfxMult), defender.homeY + 10);
      } else if (tier === 2) {
        this.spawnHolyPiercingBeam(startX, startY, endX + dir * 140, endY, Math.round(54 * vfxMult), 0xfde047);
        this.time.delayedCall(80, () => {
          this.spawnHolyPillar(endX, defender.homeY, Math.round(150 * vfxMult), defender.homeY + 10);
        });
      } else {
        // THÁNH QUANG XUYÊN PHÁ
        this.spawnPaladinAura(attacker.sprite.x, startY, true);
        this.spawnHolyPiercingBeam(startX - dir * 14, startY, endX + dir * 320, endY, Math.round(118 * vfxMult), 0xfef08a);
        this.spawnHolyPillar(endX, defender.homeY, Math.round(225 * vfxMult), defender.homeY + 20);
        this.spawnLightningBolt(endX - 65, 0, defender.homeY - 10, 0xfde047, 13);
        this.spawnLightningBolt(endX + 65, 0, defender.homeY - 10, 0xffffff, 12);
        this.spawnShockwaveRing(endX, endY, 0xfef08a, 6.8 * vfxMult, 14);
      }
      return;
    }

    // ===== GOBLIN RAIDER =====
    if (cls === 'goblin') {
      this.spawnWeaponSlashArc(endX - dir * 16, endY - 8, dir, 0xf97316, tier >= 2 ? 158 : 126, tier >= 2 ? 26 : 20, -38);
      if (tier >= 2) {
        this.time.delayedCall(85, () => {
          this.spawnWeaponSlashArc(endX - dir * 12, endY + 12, dir, 0xef4444, 168, 28, 25);
          this.spawnShockwaveRing(endX, defender.homeY - 12, 0xf97316, 4.6, 10);
        });
      }
      this.spawnGroundDust(endX, defender.homeY, dir, 10);
      return;
    }

    // ===== SKELETON ARCHER =====
    if (cls === 'skeleton') {
      const count = tier >= 2 ? 3 : 1;
      for (let i = 0; i < count; i++) {
        this.time.delayedCall(i * 60, () => {
          this.spawnBoneArrow(
            startX,
            startY + (i - (count - 1) / 2) * 22,
            endX,
            endY + (i - (count - 1) / 2) * 18,
            dir,
            tier >= 2 ? 0x34d399 : 0xfef08a
          );
        });
      }
      return;
    }

    // ===== SHADOW MAGE =====
    if (cls === 'darkmage') {
      this.spawnFireball(startX, startY - 10, endX, endY, tier >= 2 ? 38 : 30, 0x7c3aed);
      if (tier >= 2) {
        this.time.delayedCall(85, () => {
          this.spawnFireball(startX, startY + 14, endX, endY + 8, 38, 0xc084fc);
          this.spawnLightningBolt(endX, 0, defender.homeY - 10, 0xa855f7, 12);
        });
      }
      return;
    }

    // ===== STONE GOLEM BOSS =====
    if (cls === 'golem') {
      this.spawnShockwaveRing(endX, defender.homeY - 8, 0xf59e0b, 5.8, 13);
      this.spawnShockwaveRing(endX, defender.homeY - 8, 0xfef08a, 4.0, 9);
      this.spawnGroundDust(endX, defender.homeY, dir, 18);
      this.spawnGroundDust(endX, defender.homeY, -dir, 14);
      for (let i = 0; i < 12; i++) {
        const rock = this.add
          .rectangle(
            endX + Phaser.Math.Between(-45, 45),
            defender.homeY - 10,
            Phaser.Math.Between(14, 24),
            Phaser.Math.Between(14, 22),
            i % 2 === 0 ? 0x9ca3af : 0xf59e0b,
            1
          )
          .setDepth(18);
        this.tweens.add({
          targets: rock,
          x: rock.x + Phaser.Math.Between(-130, 130),
          y: rock.y - Phaser.Math.Between(80, 185),
          angle: Phaser.Math.Between(-280, 280),
          alpha: 0,
          duration: Phaser.Math.Between(340, 520),
          ease: 'Cubic.easeOut',
          onComplete: () => rock.destroy(),
        });
      }
    }
  }

  private spawnBoneArrow(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    dir: number,
    color: number
  ): void {
    const arrow = this.add.graphics().setDepth(18).setBlendMode(Phaser.BlendModes.ADD);
    arrow.lineStyle(12, color, 0.58);
    arrow.lineBetween(-54 * dir, 0, 26 * dir, 0);
    arrow.lineStyle(5, 0xffffff, 1.0);
    arrow.lineBetween(-42 * dir, 0, 26 * dir, 0);
    arrow.fillStyle(color, 1);
    arrow.fillTriangle(26 * dir, -14, 26 * dir, 14, 50 * dir, 0);
    arrow.setPosition(startX, startY);

    this.tweens.add({
      targets: arrow,
      x: endX,
      y: endY,
      duration: 145,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.spawnImpactParticles(endX, endY, color, 14);
        arrow.destroy();
      },
    });
  }

  private spawnSwordWave(
    startX: number,
    startY: number,
    endX: number,
    dir: number,
    color: number,
    radius: number,
    thickness: number
  ): void {
    const wave = this.add.graphics().setDepth(16).setBlendMode(Phaser.BlendModes.ADD);
    wave.lineStyle(thickness * 1.9, color, 0.45);
    wave.beginPath();
    wave.arc(0, 0, radius, -Math.PI * 0.48, Math.PI * 0.48, false);
    wave.strokePath();
    wave.lineStyle(thickness, color, 0.96);
    wave.beginPath();
    wave.arc(0, 0, radius - 3, -Math.PI * 0.44, Math.PI * 0.44, false);
    wave.strokePath();
    wave.lineStyle(Math.max(5, thickness * 0.42), 0xffffff, 1.0);
    wave.beginPath();
    wave.arc(0, 0, radius - 7, -Math.PI * 0.36, Math.PI * 0.36, false);
    wave.strokePath();
    wave.setPosition(startX, startY);
    if (dir < 0) wave.setScale(-1, 1);

    this.tweens.add({
      targets: wave,
      x: endX + dir * 48,
      alpha: 0,
      scaleY: 1.48,
      duration: 245,
      ease: 'Cubic.easeOut',
      onComplete: () => wave.destroy(),
    });
  }

  /** Colossal Heavenly Sky Sword descending straight from top edge of screen! */
  private spawnGiantSkySword(targetX: number, groundY: number, vfxMult: number): void {
    const scale = 1.45 * Math.min(1.35, vfxMult);
    const sword = this.add.graphics().setDepth(21).setBlendMode(Phaser.BlendModes.ADD);
    // Outer radiant aura blade
    sword.fillStyle(0xfacc15, 0.55);
    sword.fillTriangle(-54, -290, 54, -290, 0, 22);
    // Blazing white-hot core blade
    sword.fillStyle(0xffffff, 0.98);
    sword.fillTriangle(-24, -276, 24, -276, 0, 4);
    // Ornate golden crossguard
    sword.fillStyle(0xfde047, 0.98);
    sword.fillRoundedRect(-96, -314, 192, 30, 10);
    // Hilt & pommel
    sword.fillStyle(0xf59e0b, 0.95);
    sword.fillRect(-15, -384, 30, 72);
    sword.fillStyle(0xffffff, 0.98);
    sword.fillCircle(0, -392, 20);

    sword.setScale(scale).setPosition(targetX, -20).setAlpha(0.98);

    this.tweens.add({
      targets: sword,
      y: groundY - 8,
      duration: 165,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.spawnImpactParticles(targetX, groundY - 24, 0xfde047, 38);
        this.spawnGroundDust(targetX, groundY, 1, 12);
        this.spawnGroundDust(targetX, groundY, -1, 12);
        this.tweens.add({
          targets: sword,
          alpha: 0,
          scaleX: scale * 1.45,
          duration: 420,
          delay: 120,
          ease: 'Quad.easeOut',
          onComplete: () => sword.destroy(),
        });
      },
    });
  }

  private spawnFireball(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    radius: number,
    color: number
  ): void {
    const halo = this.add.circle(startX, startY, radius * 1.6, color, 0.35).setBlendMode(Phaser.BlendModes.ADD).setDepth(15);
    const orb = this.add.circle(startX, startY, radius, color, 0.96).setBlendMode(Phaser.BlendModes.ADD).setDepth(16);
    const inner = this.add.circle(startX, startY, radius * 0.55, 0xffffff, 1).setDepth(17);
    this.tweens.add({
      targets: [halo, orb, inner],
      x: endX,
      y: endY,
      scale: 1.65,
      duration: 165,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.spawnImpactParticles(endX, endY, color, 18);
        halo.destroy();
        orb.destroy();
        inner.destroy();
      },
    });
  }

  private spawnShurikenBurst(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    dir: number,
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      const star = this.add
        .image(startX, startY + (i - (count - 1) / 2) * 20, 'vfx_star')
        .setTint(i % 2 === 0 ? 0x2dd4bf : 0xc084fc)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(1.65)
        .setDepth(17);
      this.tweens.add({
        targets: star,
        x: endX,
        y: endY + (i - (count - 1) / 2) * 16,
        angle: 620 * dir,
        duration: 155 + i * 24,
        onComplete: () => star.destroy(),
      });
    }
  }

  private spawnXSlash(x: number, y: number, size: number, color: number, _thickness: number): void {
    this.spawnAnimeCutLine(x, y, size * 1.9, 42, color);
    this.spawnAnimeCutLine(x, y, size * 1.9, -42, 0xffffff);
  }

  private spawnHolyPillar(x: number, groundY: number, width: number, height: number): void {
    const outer = this.add
      .image(x, groundY - height * 0.5, 'vfx_beam_soft')
      .setTint(0xfacc15)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDisplaySize(width * 1.6, height)
      .setAlpha(0.75)
      .setDepth(15);
    const core = this.add
      .image(x, groundY - height * 0.5, 'vfx_beam_soft')
      .setTint(0xffffff)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDisplaySize(width * 0.72, height)
      .setAlpha(1.0)
      .setDepth(17);
    this.tweens.add({
      targets: [outer, core],
      scaleX: 0.04,
      alpha: 0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        outer.destroy();
        core.destroy();
      },
    });
  }

  private spawnHolyPiercingBeam(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    thickness: number,
    color: number
  ): void {
    const len = Phaser.Math.Distance.Between(startX, startY, endX, endY);
    const ang = Phaser.Math.RadToDeg(Math.atan2(endY - startY, endX - startX)) + 90;
    const midX = (startX + endX) * 0.5;
    const midY = (startY + endY) * 0.5;
    const outer = this.add
      .image(midX, midY, 'vfx_beam_soft')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAngle(ang)
      .setDisplaySize(thickness * 1.75, len)
      .setAlpha(0.88)
      .setDepth(18);
    const core = this.add
      .image(midX, midY, 'vfx_beam_soft')
      .setTint(0xffffff)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAngle(ang)
      .setDisplaySize(thickness * 0.72, len)
      .setAlpha(1.0)
      .setDepth(19);
    this.tweens.add({
      targets: [outer, core],
      scaleX: 0.04,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        outer.destroy();
        core.destroy();
      },
    });
  }

  private playParryEffect(defender: FighterRig, incomingDir: number): void {
    const px = defender.sprite.x - incomingDir * 32 * defender.baseScale;
    const py = defender.homeY - 125 * defender.baseScale;

    audio.playSfx('clang');
    this.triggerHitStop(50);
    this.cameras.main.shake(150, 0.009);

    // Defender braces in weapon guard stance
    this.tweens.add({
      targets: defender.sprite,
      x: defender.sprite.x + incomingDir * 16,
      angle: -incomingDir * 12,
      duration: 95,
      yoyo: true,
      ease: 'Quad.easeOut',
      onUpdate: () => this.syncShadow(defender),
      onComplete: () => {
        if (!defender.ko && !defender.busy) {
          defender.sprite.angle = 0;
        }
      },
    });

    // Bright parry shield arc + metallic spark flare!
    const shield = this.add
      .circle(px, py, 82 * defender.baseScale, 0x38bdf8, 0.34)
      .setStrokeStyle(9, 0xe0f2fe, 1.0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(19);
    this.tweens.add({
      targets: shield,
      scale: 2.1,
      alpha: 0,
      duration: 300,
      ease: 'Cubic.easeOut',
      onComplete: () => shield.destroy(),
    });

    this.spawnHitstopFlash(px, py, false);
    this.spawnShockwaveRing(px, py, 0x38bdf8, 3.6, 8);
    this.spawnImpactParticles(px, py, 0xfef08a, 24);
  }

  private playHitReaction(
    defender: FighterRig,
    damage: number,
    tier: SkillTier,
    isCrit: boolean,
    vfxMult = 1.0
  ): void {
    if (defender.ko) return;
    const knockDir = defender.side === 'bot' ? 1 : -1;
    const heavy = tier >= 2 || isCrit;

    // Phaser 4 safe full-body white flash
    defender.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(tier === 3 ? 160 : heavy ? 130 : 100, () => {
      if (defender.sprite && defender.sprite.active) {
        defender.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });

    // Ground-slide knockback with continuous dust puffs under feet!
    const push = tier === 3 ? 86 : heavy ? 62 : 38;
    const popY = tier === 3 ? 34 : heavy ? 18 : 8;
    this.spawnGroundDust(defender.sprite.x, defender.homeY, knockDir, heavy ? 10 : 5);

    let slideDustTick = 0;
    this.tweens.add({
      targets: defender.sprite,
      x: defender.homeX + knockDir * push,
      y: defender.homeY - popY,
      angle: knockDir * (tier === 3 ? 22 : heavy ? 15 : 9),
      duration: heavy ? 130 : 100,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        this.syncShadow(defender);
        slideDustTick += 1;
        if (slideDustTick % 2 === 0) {
          this.spawnGroundDust(defender.sprite.x, defender.homeY, -knockDir, 2);
        }
      },
      onComplete: () => {
        if (defender.ko) return;
        this.tweens.add({
          targets: defender.sprite,
          x: defender.homeX,
          y: defender.homeY,
          angle: 0,
          duration: 180,
          ease: 'Quad.easeInOut',
          onUpdate: () => this.syncShadow(defender),
          onComplete: () => {
            if (!defender.ko && !defender.busy) {
              defender.sprite.x = defender.homeX;
              defender.sprite.y = defender.homeY;
              defender.sprite.angle = 0;
              this.syncShadow(defender);
            }
          },
        });
      },
    });

    // Scaled impact sparks
    this.spawnImpactParticles(
      defender.homeX,
      defender.homeY - 125 * defender.baseScale,
      tier === 3 ? 0xfde047 : heavy ? 0xfacc15 : 0xfb7185,
      Math.round((tier === 3 ? 44 : heavy ? 28 : 16) * vfxMult)
    );

    // Floating damage number arcing cleanly ABOVE the character's head
    const headTopY = Math.max(66, defender.homeY - 310 * this.fighterScale);
    this.spawnArcingDamageNumber(
      defender.homeX + Phaser.Math.Between(-16, 16),
      headTopY,
      `-${damage}`,
      knockDir,
      tier === 3 ? '#fde047' : heavy ? '#fef08a' : '#ffffff',
      tier === 3 ? 54 : heavy ? 42 : 32
    );

    // Camera shake
    if (tier === 3) {
      this.cameras.main.shake(380, 0.024);
    } else if (heavy) {
      this.cameras.main.shake(230, 0.014);
    } else {
      this.cameras.main.shake(105, 0.006);
    }
  }

  /** Epic K.O. finishing blow: massive white shockwave, parabolic air launch & ground slam, big K.O. text, winner dance! */
  public playKo(loserSide: FighterSide): void {
    const loser = loserSide === 'player' ? this.playerRig : this.botRig;
    const winner = loserSide === 'player' ? this.botRig : this.playerRig;
    if (!loser || !winner) return;

    // Cancel any pending attack queues / timers
    for (const r of [loser, winner]) {
      if (r.returnTimer) {
        r.returnTimer.remove(false);
        r.returnTimer = null;
      }
      r.attackQueue = [];
    }

    loser.ko = true;
    loser.busy = true;
    loser.inStrikePhase = false;
    loser.chargeRing.clear();
    loser.auraRing.clear();
    loser.auraGlow.setAlpha(0);

    const dir = loser.side === 'bot' ? 1 : -1;
    const impactX = loser.sprite.x;
    const impactY = loser.homeY - 125 * loser.baseScale;

    this.triggerHitStop(90);
    this.flashScreenWhite(0.75, 320);
    this.flashSpeedlines(0.92, 540);
    this.cameras.main.shake(520, 0.028);
    this.cameras.main.zoomTo(1.1, 140, 'Cubic.easeOut');
    this.time.delayedCall(580, () => {
      this.cameras.main.zoomTo(1.0, 360, 'Quad.easeInOut');
    });

    // Massive bright white & gold shockwave rings expanding across the entire arena!
    this.spawnShockwaveRing(impactX, impactY, 0xffffff, 9.5, 16);
    this.spawnShockwaveRing(impactX, impactY, 0xfef08a, 7.2, 12);
    this.spawnShockwaveRing(impactX, impactY, 0x38bdf8, 5.2, 9);

    const flash = this.add
      .image(impactX, impactY, 'vfx_glow')
      .setTint(0xffffff)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.0)
      .setDepth(22);
    this.tweens.add({
      targets: flash,
      scale: 7.8,
      alpha: 0,
      duration: 540,
      ease: 'Cubic.easeOut',
      onComplete: () => flash.destroy(),
    });

    // 16 radial light rays
    const rays = this.add.graphics().setPosition(impactX, impactY).setDepth(21).setBlendMode(Phaser.BlendModes.ADD);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      const len = i % 2 === 0 ? 240 : 165;
      rays.lineStyle(i % 2 === 0 ? 10 : 6, i % 2 === 0 ? 0xfef08a : 0xffffff, 0.96);
      rays.lineBetween(Math.cos(a) * 20, Math.sin(a) * 20, Math.cos(a) * len, Math.sin(a) * len);
    }
    this.tweens.add({
      targets: rays,
      scale: 2.1,
      angle: 36,
      alpha: 0,
      duration: 560,
      ease: 'Cubic.easeOut',
      onComplete: () => rays.destroy(),
    });

    this.spawnImpactParticles(impactX, impactY, 0xfacc15, 52);
    this.spawnArenaParticleShower(this.arenaCenterX, this.groundY, [0xffffff, 0xfde047, 0x38bdf8], 40);

    // Parabolic air launch -> slam onto the ground with bounce & dust explosion!
    this.tweens.killTweensOf(loser.sprite);
    loser.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    const startX = loser.sprite.x;
    const landX = Phaser.Math.Clamp(startX + dir * 145, 70, this.scale.width - 70);
    const peakHeight = Math.round(195 * Math.max(0.7, this.fighterScale + 0.35));

    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 600,
      ease: 'Linear',
      onUpdate: (tween) => {
        const t = tween.getValue() ?? 0;
        if (t > 0.28) {
          loser.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
        loser.sprite.x = Phaser.Math.Linear(startX, landX, t);
        const arc = -4 * peakHeight * t * (1 - t);
        loser.sprite.y = loser.homeY + arc + t * 14;
        loser.sprite.angle = dir * Phaser.Math.Linear(0, 450, t);
        this.syncShadow(loser);
      },
      onComplete: () => {
        // Hard ground slam!
        this.cameras.main.shake(240, 0.018);
        this.spawnShockwaveRing(landX, loser.homeY - 4, 0xffffff, 3.6, 8);
        this.spawnGroundDust(landX, loser.homeY, dir, 14);
        this.spawnGroundDust(landX, loser.homeY, -dir, 14);

        // Bounce settle on the arena floor
        this.tweens.add({
          targets: loser.sprite,
          y: loser.homeY - 26,
          x: landX + dir * 18,
          duration: 120,
          yoyo: true,
          ease: 'Quad.easeOut',
          onUpdate: () => this.syncShadow(loser),
          onComplete: () => {
            loser.sprite.y = loser.homeY + 14;
            loser.sprite.alpha = 0.85;
            this.syncShadow(loser);
          },
        });
      },
    });

    // Massive centered "K.O." callout
    this.spawnKoBanner();

    // Winner returns smoothly and dances in celebration!
    this.time.delayedCall(260, () => {
      this.playVictoryCelebration(winner.side);
    });
  }

  private spawnKoBanner(): void {
    const cy = Math.max(115, this.groundY - 195 * this.fighterScale);
    const label = this.add
      .text(this.arenaCenterX, cy, 'K.O.!', {
        fontFamily: "'Lilita One', 'Varela Round', sans-serif",
        fontSize: '92px',
        color: '#fde047',
        stroke: '#1e1b4b',
        strokeThickness: 14,
        shadow: { offsetX: 0, offsetY: 8, color: 'rgba(15,23,42,0.75)', blur: 10, fill: true },
      })
      .setOrigin(0.5)
      .setDepth(27)
      .setScale(0.2);

    this.tweens.add({
      targets: label,
      scale: 1.18,
      duration: 240,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: label,
          scale: 1.0,
          duration: 180,
          ease: 'Quad.easeInOut',
          onComplete: () => {
            this.tweens.add({
              targets: label,
              y: cy - 28,
              alpha: 0,
              duration: 550,
              delay: 520,
              ease: 'Quad.easeIn',
              onComplete: () => label.destroy(),
            });
          },
        });
      },
    });
  }

  public playVictoryCelebration(winnerSide: FighterSide): void {
    const winner = winnerSide === 'player' ? this.playerRig : this.botRig;
    if (!winner || winner.ko) return;
    this.tweens.killTweensOf(winner.sprite);
    winner.busy = true;
    winner.inStrikePhase = false;

    const info = getFighterInfo(winner.fighterId);
    winner.sprite.anims.stop();
    winner.sprite.setTexture(info.spriteKey);
    winner.sprite.setScale(winner.baseScale);
    winner.sprite.setFlipX(winner.side === 'bot');
    winner.sprite.setAngle(0);

    // Move back to homeX while jumping joyfully
    this.tweens.add({
      targets: winner.sprite,
      x: winner.homeX,
      duration: 220,
      ease: 'Quad.easeOut',
      onUpdate: () => this.syncShadow(winner),
    });

    // Joyous victory dance (repeated hops + energetic tilt sway)
    this.tweens.add({
      targets: winner.sprite,
      y: winner.homeY - 58,
      duration: 210,
      yoyo: true,
      repeat: 6,
      ease: 'Sine.easeOut',
      onUpdate: () => this.syncShadow(winner),
      onComplete: () => {
        winner.sprite.y = winner.homeY;
        winner.sprite.angle = 0;
        this.syncShadow(winner);
      },
    });

    this.tweens.add({
      targets: winner.sprite,
      angle: { from: -14, to: 14 },
      duration: 210,
      yoyo: true,
      repeat: 6,
      ease: 'Sine.easeInOut',
    });

    const colors = [0x38bdf8, 0xfacc15, 0x4ade80, 0xf472b6, 0xa855f7, 0xfb923c];
    for (let i = 0; i < 44; i++) {
      const cx = Phaser.Math.Between(Math.round(this.arenaCenterX - 300), Math.round(this.arenaCenterX + 300));
      const cy = Phaser.Math.Between(20, 110);
      const confetti = this.add
        .image(cx, cy, i % 2 === 0 ? 'vfx_star' : 'vfx_dot')
        .setTint(colors[i % colors.length])
        .setScale(Phaser.Math.FloatBetween(0.42, 0.85))
        .setDepth(22);
      this.tweens.add({
        targets: confetti,
        y: this.groundY + 45,
        x: cx + Phaser.Math.Between(-95, 95),
        angle: Phaser.Math.Between(-420, 420),
        alpha: 0,
        duration: Phaser.Math.Between(1100, 1950),
        delay: Phaser.Math.Between(0, 420),
        onComplete: () => confetti.destroy(),
      });
    }
  }

  private spawnImpactParticles(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.24, 0.24);
      const speed = Phaser.Math.Between(95, 255);
      const isStreak = i % 3 !== 0;
      const p = this.add
        .image(x, y, isStreak ? 'vfx_spark_streak' : 'vfx_star')
        .setTint(i % 4 === 0 ? 0xffffff : color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAngle(isStreak ? Phaser.Math.RadToDeg(angle) : Phaser.Math.Between(0, 360))
        .setScale(
          isStreak ? Phaser.Math.FloatBetween(0.45, 0.95) : Phaser.Math.FloatBetween(0.45, 1.05),
          isStreak ? Phaser.Math.FloatBetween(0.35, 0.72) : Phaser.Math.FloatBetween(0.45, 1.05)
        )
        .setDepth(20);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed - 22,
        alpha: 0,
        scaleX: isStreak ? 0.12 : 0.08,
        scaleY: 0.06,
        duration: Phaser.Math.Between(240, 440),
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnArcingDamageNumber(
    startX: number,
    startY: number,
    text: string,
    driftDir: number,
    color: string,
    fontSize: number
  ): void {
    const label = this.add
      .text(startX, startY, text, {
        fontFamily: "'Lilita One', 'Varela Round', sans-serif",
        fontSize: `${fontSize}px`,
        color,
        stroke: '#1e1b4b',
        strokeThickness: Math.max(6, Math.round(fontSize * 0.2)),
        shadow: { offsetX: 0, offsetY: 4, color: 'rgba(15,23,42,0.55)', blur: 4, fill: true },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setScale(0.35);

    const driftX = driftDir * Phaser.Math.Between(42, 72);
    const peakHeight = Phaser.Math.Between(62, 86);

    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 780,
      ease: 'Linear',
      onUpdate: (tween) => {
        const t = tween.getValue() ?? 0;
        const arcY = -peakHeight * (1 - Math.pow((t - 0.55) / 0.55, 2) * 0.35) * Math.min(1, t * 2.4);
        label.x = startX + driftX * t;
        label.y = startY + arcY;
        const popScale = t < 0.2 ? Phaser.Math.Linear(0.35, 1.2, t / 0.2) : Phaser.Math.Linear(1.2, 0.94, (t - 0.2) / 0.8);
        label.setScale(popScale);
        if (t > 0.58) {
          label.setAlpha(Math.max(0, 1 - (t - 0.58) / 0.42));
        }
      },
      onComplete: () => label.destroy(),
    });
  }

  public spawnFloatingCallout(
    x: number,
    y: number,
    text: string,
    color = '#fde047',
    fontSize = 34
  ): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: "'Lilita One', 'Varela Round', sans-serif",
        fontSize: `${fontSize}px`,
        color,
        stroke: '#1e1b4b',
        strokeThickness: Math.max(6, Math.round(fontSize * 0.2)),
        shadow: { offsetX: 0, offsetY: 4, color: 'rgba(15,23,42,0.5)', blur: 5, fill: true },
      })
      .setOrigin(0.5)
      .setDepth(25)
      .setScale(0.35);

    this.tweens.add({
      targets: label,
      scale: 1.14,
      y: y - 36,
      duration: 230,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: label,
          y: y - 68,
          alpha: 0,
          duration: 480,
          delay: 150,
          ease: 'Quad.easeIn',
          onComplete: () => label.destroy(),
        });
      },
    });
  }
}
