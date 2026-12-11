export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
export type BotDifficulty = 'easy' | 'medium' | 'hard';
export type HeroClassId = 'knight' | 'rogue' | 'paladin' | 'mage';
export type EnemyArchetypeId = 'goblin' | 'skeleton' | 'darkmage' | 'golem';
export type FighterId = HeroClassId | EnemyArchetypeId;
export type SkillTier = 1 | 2 | 3;

export type QuestionKind =
  | 'en_vi'
  | 'vi_en'
  | 'ipa_en'
  | 'fill_blank'
  | 'syn_ant';

export interface VocabEntry {
  word: string;
  ipa: string;
  meaning: string;
  pos: string;
  level: CefrLevel;
  synonym?: string;
  antonym?: string;
  blankSentence?: string; // Uses "___" for the target word
}

export interface QuizQuestion {
  index: number;
  total: number;
  kind: QuestionKind;
  kindLabel: string;
  prompt: string;
  subPrompt?: string;
  targetWord: string;
  targetIpa: string;
  targetMeaning: string;
  options: {
    label: string;
    ipa?: string;
    isCorrect: boolean;
  }[];
  correctIndex: number;
}

export interface MissedQuestion {
  word: string;
  ipa: string;
  meaning: string;
  chosenLabel: string;
  correctLabel: string;
  kindLabel: string;
}

export interface FighterInfo {
  id: FighterId;
  name: string;
  viName: string;
  weapon: string;
  skillDesc: string;
  ultName: string;
  color: string;
  accentHex: number;
  spriteKey: string;
  spriteUrl: string;
  attackSheetKey: string;
  attackSheetUrl: string;
  portraitUrl: string;
  baseScaleComp: number;
  sheetScaleComp: number;
  sheetFrameCount: number;
  attackStyle: 'melee' | 'ranged';
  sfxKind: 'slash' | 'magic';
}

export interface HeroClassInfo extends FighterInfo {
  id: HeroClassId;
}

export interface PlayerStats {
  schemaVersion: number;
  totalScore: number;
  wins: number;
  losses: number;
  draws: number;
  currentStreak: number;
  bestStreak: number;
  fastestWinMs: number | null;
  muted: boolean;
  // Stage progression & RPG rewards
  exp: number;
  heroLevel: number;
  coins: number;
  highestStage: number;
}

export interface MatchConfig {
  level: CefrLevel;
  difficulty: BotDifficulty;
  playerClass: HeroClassId;
  botClass: FighterId;
}

export interface MatchResult {
  outcome: 'VICTORY' | 'DEFEAT';
  stage: number;
  isBoss: boolean;
  stars: number;
  correctCount: number;
  totalAnswered: number;
  elapsedMs: number;
  bonusPoints: number;
  expGained: number;
  coinsGained: number;
  leveledUp: boolean;
  newHeroLevel: number;
  unlockedWeaponGlow: number; // 0 = none, 1 = tier 1 unlocked, 2 = tier 2 unlocked
  healAmount: number;
  playerHp: number;
  playerMaxHp: number;
  botHp: number;
  botMaxHp: number;
  maxCombo: number;
  missed: MissedQuestion[];
  isNewFastest: boolean;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    playerHp: number;
    playerMaxHp: number;
    botHp: number;
    botMaxHp: number;
    combo: number;
    stage: number;
    isBoss: boolean;
    ultimateCharge: number;
    heroLevel: number;
    coins: number;
    questionIndex: number;
    correctCount: number;
    level: CefrLevel;
    difficulty: BotDifficulty;
    playerClass: HeroClassId;
    botClass: FighterId;
    finisherActive: boolean;
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMatch?: () => void;
  nextStage?: () => void;
  answerOption?: (idx: number) => void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
        delete(key: string): Promise<void>;
        clear(): Promise<void>;
        keys(): Promise<string[]>;
        onAutoSave?(
          callback: (reason: string) => Record<string, unknown> | unknown | void,
          options?: { intervalMs?: number; key?: string }
        ): () => void;
      };
      gamepad?: {
        setControls?: (config: unknown) => void;
      };
    };
  }
}

export function getExpForNextLevel(heroLevel: number): number {
  return 100 + (heroLevel - 1) * 60;
}

export function getWeaponGlowTier(heroLevel: number): number {
  if (heroLevel >= 4) return 2;
  if (heroLevel >= 2) return 1;
  return 0;
}

export const HERO_CLASSES: HeroClassInfo[] = [
  {
    id: 'knight',
    name: 'Knight',
    viName: 'Hiệp sĩ',
    weapon: 'Kiếm dài',
    skillDesc: 'Thiên Kiếm Ánh Sáng & Lôi Kích',
    ultName: 'THIÊN KIẾM GIÁNG TRẦN!',
    color: '#3b82f6',
    accentHex: 0x38bdf8,
    spriteKey: 'hero_knight',
    spriteUrl: 'assets/sprites/knight.png',
    attackSheetKey: 'hero_knight_attack',
    attackSheetUrl: 'assets/sprites/knight_attack_8x4.png',
    portraitUrl: 'assets/sprites/knight.png',
    baseScaleComp: 1.0,
    sheetScaleComp: 1.0,
    sheetFrameCount: 26,
    attackStyle: 'melee',
    sfxKind: 'slash',
  },
  {
    id: 'rogue',
    name: 'Rogue',
    viName: 'Sát thủ',
    weapon: 'Song đao & Phi tiêu',
    skillDesc: 'Phân Thân Chữ X & Mưa Phi Tiêu',
    ultName: 'ẢNH SÁT LIÊN HOÀN!',
    color: '#8b5cf6',
    accentHex: 0xc084fc,
    spriteKey: 'hero_rogue',
    spriteUrl: 'assets/sprites/rogue.png',
    attackSheetKey: 'hero_rogue_attack',
    attackSheetUrl: 'assets/sprites/rogue_attack_8x4.png',
    portraitUrl: 'assets/sprites/rogue.png',
    baseScaleComp: 1.0,
    sheetScaleComp: 1.035,
    sheetFrameCount: 29,
    attackStyle: 'melee',
    sfxKind: 'slash',
  },
  {
    id: 'paladin',
    name: 'Paladin',
    viName: 'Thánh kỵ sĩ',
    weapon: 'Thương dài & Khiên',
    skillDesc: 'Hào Quang & Cột Sáng Thánh',
    ultName: 'THÁNH QUANG XUYÊN PHÁ!',
    color: '#f59e0b',
    accentHex: 0xfde047,
    spriteKey: 'hero_paladin',
    spriteUrl: 'assets/sprites/paladin.png',
    attackSheetKey: 'hero_paladin_attack',
    attackSheetUrl: 'assets/sprites/paladin_attack_8x4.png',
    portraitUrl: 'assets/sprites/paladin.png',
    baseScaleComp: 1.0,
    sheetScaleComp: 1.195,
    sheetFrameCount: 28,
    attackStyle: 'melee',
    sfxKind: 'magic',
  },
  {
    id: 'mage',
    name: 'Mage',
    viName: 'Pháp sư',
    weapon: 'Gậy phép',
    skillDesc: 'Vòng Ma Thuật, Thiên Thạch & Sét',
    ultName: 'THIÊN THẠCH LÔI ĐÌNH!',
    color: '#ec4899',
    accentHex: 0xa855f7,
    spriteKey: 'hero_mage',
    spriteUrl: 'assets/sprites/mage.png',
    attackSheetKey: 'hero_mage_attack',
    attackSheetUrl: 'assets/sprites/mage_attack_8x4.png',
    portraitUrl: 'assets/sprites/mage.png',
    baseScaleComp: 1.0,
    sheetScaleComp: 0.975,
    sheetFrameCount: 25,
    attackStyle: 'ranged',
    sfxKind: 'magic',
  },
];

export const ENEMY_ARCHETYPES: FighterInfo[] = [
  {
    id: 'goblin',
    name: 'Goblin Raider',
    viName: 'Yêu Tinh Rìu Chiến',
    weapon: 'Rìu chiến sứt mẻ',
    skillDesc: 'Bổ Rìu Cuồng Nộ',
    ultName: 'CUỒNG RÌU PHÁ ĐẤT!',
    color: '#22c55e',
    accentHex: 0xf97316,
    spriteKey: 'enemy_goblin',
    spriteUrl: 'assets/sprites/enemy_goblin.png',
    attackSheetKey: 'enemy_goblin_attack',
    attackSheetUrl: 'assets/sprites/enemy_goblin_attack_8x4.png',
    portraitUrl: 'assets/sprites/enemy_goblin.png',
    baseScaleComp: 0.85,
    sheetScaleComp: 1.021,
    sheetFrameCount: 24,
    attackStyle: 'melee',
    sfxKind: 'slash',
  },
  {
    id: 'skeleton',
    name: 'Bone Archer',
    viName: 'Xương Cung Thủ',
    weapon: 'Cung gỗ & Tên xương',
    skillDesc: 'Loạt Tên Xuyên Phá',
    ultName: 'MƯA TÊN U MINH!',
    color: '#ef4444',
    accentHex: 0x34d399,
    spriteKey: 'enemy_skeleton',
    spriteUrl: 'assets/sprites/enemy_skeleton.png',
    attackSheetKey: 'enemy_skeleton_attack',
    attackSheetUrl: 'assets/sprites/enemy_skeleton_attack_8x4.png',
    portraitUrl: 'assets/sprites/enemy_skeleton.png',
    baseScaleComp: 0.86,
    sheetScaleComp: 1.091,
    sheetFrameCount: 25,
    attackStyle: 'ranged',
    sfxKind: 'slash',
  },
  {
    id: 'darkmage',
    name: 'Shadow Mage',
    viName: 'Pháp Sư Hắc Ám',
    weapon: 'Trượng Hắc Thạch',
    skillDesc: 'Cầu Hắc Ám & Sét Tím',
    ultName: 'LÔI ĐÌNH BÓNG TỐI!',
    color: '#7c3aed',
    accentHex: 0xa855f7,
    spriteKey: 'enemy_darkmage',
    spriteUrl: 'assets/sprites/enemy_darkmage.png',
    attackSheetKey: 'enemy_darkmage_attack',
    attackSheetUrl: 'assets/sprites/enemy_darkmage_attack_8x4.png',
    portraitUrl: 'assets/sprites/enemy_darkmage.png',
    baseScaleComp: 0.86,
    sheetScaleComp: 0.962,
    sheetFrameCount: 24,
    attackStyle: 'ranged',
    sfxKind: 'magic',
  },
  {
    id: 'golem',
    name: 'Stone Golem',
    viName: 'Khổng Lồ Đá Cổ',
    weapon: 'Nắm đấm Cổ Ngữ',
    skillDesc: 'Địa Chấn Nham Thạch',
    ultName: 'ĐỊA CHẤN CỔ NGỮ!',
    color: '#d97706',
    accentHex: 0xf59e0b,
    spriteKey: 'enemy_golem',
    spriteUrl: 'assets/sprites/enemy_golem.png',
    attackSheetKey: 'enemy_golem_attack',
    attackSheetUrl: 'assets/sprites/enemy_golem_attack_8x4.png',
    portraitUrl: 'assets/sprites/enemy_golem.png',
    baseScaleComp: 0.96,
    sheetScaleComp: 1.265,
    sheetFrameCount: 27,
    attackStyle: 'melee',
    sfxKind: 'slash',
  },
];

export const ALL_FIGHTERS: FighterInfo[] = [...HERO_CLASSES, ...ENEMY_ARCHETYPES];

export function getFighterInfo(id: FighterId): FighterInfo {
  return ALL_FIGHTERS.find((f) => f.id === id) || HERO_CLASSES[0];
}

export const CEFR_LEVELS: { id: CefrLevel; label: string; desc: string; badgeColor: string }[] = [
  { id: 'A1', label: 'A1', desc: 'Cơ bản', badgeColor: '#22c55e' },
  { id: 'A2', label: 'A2', desc: 'Sơ cấp', badgeColor: '#14b8a6' },
  { id: 'B1', label: 'B1', desc: 'Trung cấp', badgeColor: '#3b82f6' },
  { id: 'B2', label: 'B2', desc: 'Trên trung cấp', badgeColor: '#a855f7' },
  { id: 'C1', label: 'C1', desc: 'Cao cấp', badgeColor: '#ef4444' },
];

export const DIFFICULTIES: {
  id: BotDifficulty;
  label: string;
  intervalMs: number;
  damage: number;
  scoreMult: number;
  desc: string;
}[] = [
  { id: 'easy', label: 'Dễ', intervalMs: 6500, damage: 7, scoreMult: 1.0, desc: 'Bot ra đòn chậm' },
  { id: 'medium', label: 'Trung bình', intervalMs: 4800, damage: 10, scoreMult: 1.35, desc: 'Nhịp đấu cân bằng' },
  { id: 'hard', label: 'Khó', intervalMs: 3400, damage: 14, scoreMult: 1.8, desc: 'Bot áp lực cực nhanh' },
];
