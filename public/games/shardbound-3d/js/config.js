export const SAVE_KEY = 'zeroframe_shardbound_save_v1';

// Haven Spire is oriented so player spawns at (0, y, 6) facing -Z (camYaw = 0)
// straight through the crimson Torii Gate toward the 3 Sky-Bandits (-Z) & Captain Vane!
export const ISLANDS = [
  {
    id: 'haven',
    name: 'Haven Spire',
    levelRange: 'Lv. 1–20',
    unlockLv: 1,
    center: { x: 0, y: 0, z: 0 },
    radius: 48,
    spawn: { x: 0, y: 0, z: 6 },
    safePlaza: { x: 0, z: 6, radius: 13.5 },
    skyTop: 0x164299,
    skyMid: 0x4da8eb,
    skyHorizon: 0xffcfa0,
    fogColor: 0xd9e8f5,
    rockHex: '#5b6678',
    veinHex: '#7dd3fc',
    grassColor: 0x52b868,
    mobType: 'sky_bandit',
    mobLabel: 'Sky-Bandit',
    mobLevel: 4,
    mobHp: 115,
    mobDmg: 11,
    mobGold: 38,
    mobXp: 52,
    mobSpawns: [
      { x: -5, z: -15 },
      { x: 0, z: -17 },
      { x: 5, z: -15 },
      { x: -16, z: -24 },
      { x: 16, z: -24 }
    ],
    boss: {
      id: 'captain_vane',
      name: 'Captain Vane',
      level: 20,
      hp: 1550,
      dmg: 25,
      gold: 460,
      xp: 520,
      x: 0,
      z: -35,
      unlockText: 'Burst Carbine & Big Gold Bounty'
    }
  },
  {
    id: 'frostpeak',
    name: 'Frostpeak Atoll',
    levelRange: 'Lv. 20–45',
    unlockLv: 20,
    center: { x: 114, y: 6, z: 0 },
    radius: 46,
    spawn: { x: 78, y: 6, z: 0 },
    skyTop: 0x0f2557,
    skyMid: 0x38bdf8,
    skyHorizon: 0xe0f2fe,
    fogColor: 0xcbe8fa,
    rockHex: '#475569',
    veinHex: '#38bdf8',
    grassColor: 0x7dd3fc,
    mobType: 'glacier_raider',
    mobLabel: 'Glacier Raider',
    mobLevel: 28,
    mobHp: 450,
    mobDmg: 24,
    mobGold: 95,
    mobXp: 165,
    mobSpawns: [
      { x: 98, z: -12 },
      { x: 102, z: 12 },
      { x: 114, z: -16 },
      { x: 114, z: 16 },
      { x: 124, z: 0 }
    ],
    boss: {
      id: 'frost_warden',
      name: 'The Frost Warden',
      level: 45,
      hp: 4600,
      dmg: 44,
      gold: 980,
      xp: 1320,
      x: 142,
      z: 0,
      unlockText: 'Cryo Scattergun & Glacial Bounty'
    }
  },
  {
    id: 'cinder',
    name: 'Cinder Crag',
    levelRange: 'Lv. 45–75',
    unlockLv: 45,
    center: { x: 0, y: 12, z: -116 },
    radius: 46,
    spawn: { x: 0, y: 12, z: -78 },
    skyTop: 0x3b0b12,
    skyMid: 0xb45309,
    skyHorizon: 0xfdba74,
    fogColor: 0xe6b58f,
    rockHex: '#272220',
    veinHex: '#ff6b2b',
    grassColor: 0xf97316,
    mobType: 'ash_marauder',
    mobLabel: 'Ash Marauder',
    mobLevel: 56,
    mobHp: 1120,
    mobDmg: 42,
    mobGold: 195,
    mobXp: 380,
    mobSpawns: [
      { x: -14, z: -98 },
      { x: 14, z: -98 },
      { x: -16, z: -118 },
      { x: 16, z: -118 },
      { x: 0, z: -128 }
    ],
    boss: {
      id: 'ignis_colossus',
      name: 'Ignis Colossus',
      level: 75,
      hp: 11200,
      dmg: 68,
      gold: 2200,
      xp: 3200,
      x: 0,
      z: -146,
      unlockText: 'Helios Rail-Cannon & Volcanic Bounty'
    }
  },
  {
    id: 'eclipse',
    name: 'Eclipse Citadel',
    levelRange: 'Lv. 75–100',
    unlockLv: 75,
    center: { x: -114, y: 18, z: 0 },
    radius: 48,
    spawn: { x: -76, y: 18, z: 0 },
    skyTop: 0x0b061d,
    skyMid: 0x4c1d95,
    skyHorizon: 0xc084fc,
    fogColor: 0x6b4c9a,
    rockHex: '#1e1b38',
    veinHex: '#c084fc',
    grassColor: 0xa855f7,
    mobType: 'void_knight',
    mobLabel: 'Void Knight',
    mobLevel: 85,
    mobHp: 2480,
    mobDmg: 65,
    mobGold: 410,
    mobXp: 820,
    mobSpawns: [
      { x: -96, z: -13 },
      { x: -96, z: 13 },
      { x: -115, z: -17 },
      { x: -115, z: 17 },
      { x: -126, z: 0 }
    ],
    boss: {
      id: 'archon_malakor',
      name: 'Archon Malakor',
      level: 100,
      hp: 26000,
      dmg: 96,
      gold: 5500,
      xp: 7800,
      x: -144,
      z: 0,
      unlockText: 'Singularity Rifle & Core Awakening'
    }
  }
];

export const BRIDGES = [
  {
    id: 'bridge_frostpeak',
    unlockLv: 20,
    targetIsland: 'frostpeak',
    x1: 45, y1: 0, z1: 0,
    x2: 71, y2: 6, z2: 0,
    halfWidth: 4.5,
    color: 0x38bdf8
  },
  {
    id: 'bridge_cinder',
    unlockLv: 45,
    targetIsland: 'cinder',
    x1: 0, y1: 0, z1: -45,
    x2: 0, y2: 12, z2: -73,
    halfWidth: 4.5,
    color: 0xf97316
  },
  {
    id: 'bridge_eclipse',
    unlockLv: 75,
    targetIsland: 'eclipse',
    x1: -45, y1: 0, z1: 0,
    x2: -69, y2: 18, z2: 0,
    halfWidth: 4.5,
    color: 0xc084fc
  }
];

export const RAID_PLATFORM = {
  id: 'raid_ring',
  name: 'Sky-Sea Raid Ring',
  levelRange: 'WORLD RAID',
  center: { x: 54, y: 15, z: -54 },
  radius: 22,
  spawn: { x: 54, y: 15, z: -42 }
};

// 5 Forgeable Blades (all unlockable with Gold at Haven Spire Forge)
export const BLADES = [
  {
    id: 'wind_fang_katana',
    name: 'Wind-Fang Katana',
    damage: 30,
    speed: 1.05,
    range: 4.1,
    comboHits: 4,
    cost: 0,
    color: 0xfbbf24,
    accent: 0xf59e0b,
    damascusBase: '#fef3c7',
    damascusStreak: '#d97706',
    effect: 'balanced',
    desc: 'Molten-gold forged Damascus katana paired with your cyan Aether Revolver.'
  },
  {
    id: 'frostbite_nodachi',
    name: 'Frostbite Nodachi',
    damage: 56,
    speed: 0.96,
    range: 5.0,
    comboHits: 4,
    cost: 420,
    color: 0x7dd3fc,
    accent: 0x0ea5e9,
    damascusBase: '#e0f2fe',
    damascusStreak: '#0284c7',
    effect: 'chill',
    desc: 'Extended glacial great-katana that chills & slows struck foes.'
  },
  {
    id: 'crimson_cleaver',
    name: 'Crimson Cleaver',
    damage: 105,
    speed: 0.88,
    range: 4.9,
    comboHits: 4,
    cost: 1100,
    color: 0xf87171,
    accent: 0xef4444,
    damascusBase: '#fee2e2',
    damascusStreak: '#b91c1c',
    effect: 'stagger',
    desc: 'Heavy scarlet war-cleaver dealing massive stagger & wide arcs.'
  },
  {
    id: 'tempest_twin_blades',
    name: 'Tempest Twin-Blades',
    damage: 145,
    speed: 1.38,
    range: 4.3,
    comboHits: 6,
    cost: 2400,
    color: 0xfde047,
    accent: 0xeab308,
    damascusBase: '#fef9c3',
    damascusStreak: '#ca8a04',
    effect: 'volt_flurry',
    desc: 'Ultra-fast 6-hit dual-blade storm unleashing Volt lightning sparks.'
  },
  {
    id: 'eclipse_greatsword',
    name: 'Eclipse Greatsword',
    damage: 295,
    speed: 1.02,
    range: 5.6,
    comboHits: 4,
    cost: 5200,
    color: 0xc084fc,
    accent: 0x9333ea,
    damascusBase: '#f3e8ff',
    damascusStreak: '#6b21a8',
    effect: 'eclipse_wave',
    desc: 'Endgame obsidian greatsword launching piercing dark-energy waves.'
  }
];

export const BLASTERS = [
  {
    id: 'aether_revolver',
    name: 'Aether Revolver',
    damage: 24,
    fireRate: 0.25,
    pellets: 1,
    spread: 0.004,
    cost: 0,
    reqBoss: null,
    color: 0x38bdf8,
    desc: 'Crisp over-the-shoulder sidearm with 1.5x headshot crits.'
  },
  {
    id: 'burst_carbine',
    name: 'Burst Carbine',
    damage: 40,
    fireRate: 0.16,
    pellets: 1,
    spread: 0.01,
    cost: 450,
    reqBoss: 'captain_vane',
    color: 0x34d399,
    desc: 'Rapid-fire tactical rifle unlocked from Captain Vane.'
  },
  {
    id: 'cryo_scattergun',
    name: 'Cryo Scattergun',
    damage: 28,
    fireRate: 0.44,
    pellets: 5,
    spread: 0.045,
    cost: 1300,
    reqBoss: 'frost_warden',
    color: 0x7dd3fc,
    desc: 'Five-pellet frost shotgun unlocked from The Frost Warden.'
  },
  {
    id: 'helios_railcannon',
    name: 'Helios Rail-Cannon',
    damage: 165,
    fireRate: 0.34,
    pellets: 1,
    spread: 0.002,
    cost: 3000,
    reqBoss: 'ignis_colossus',
    color: 0xfbbf24,
    desc: 'Superheated solar beam cannon unlocked from Ignis Colossus.'
  },
  {
    id: 'singularity_rifle',
    name: 'Singularity Rifle',
    damage: 290,
    fireRate: 0.21,
    pellets: 1,
    spread: 0.001,
    cost: 6200,
    reqBoss: 'archon_malakor',
    color: 0xc084fc,
    desc: 'Zero-recoil void rifle dropped by Archon Malakor.'
  }
];

export const CORES = {
  pyro: {
    id: 'pyro',
    name: 'Pyro Core',
    rarity: 'Starter',
    chance: 45,
    color: '#ff6b35',
    hex: 0xff6b35,
    skills: {
      z: { name: 'Ember Volley', cd: 4.5 },
      x: { name: 'Magma Eruption', cd: 8.0 },
      c: { name: 'Solar Collapse', cd: 13.0 },
      f: { name: 'Flame Jet Dash', cd: 3.2 }
    },
    desc: 'Ignites Gale vortices into burning Firestorm explosions.'
  },
  cryo: {
    id: 'cryo',
    name: 'Cryo Core',
    rarity: 'Uncommon',
    chance: 28,
    color: '#38bdf8',
    hex: 0x38bdf8,
    skills: {
      z: { name: 'Frost Lance', cd: 4.0 },
      x: { name: 'Glacial Nova', cd: 8.5 },
      c: { name: 'Hailstorm', cd: 13.0 },
      f: { name: 'Ice-Glide', cd: 3.0 }
    },
    desc: 'Freezes enemies solid in crystal ice to prime Overload Shatter.'
  },
  volt: {
    id: 'volt',
    name: 'Volt Core',
    rarity: 'Rare',
    chance: 17,
    color: '#eab308',
    hex: 0xeab308,
    skills: {
      z: { name: 'Arc Bolt', cd: 3.8 },
      x: { name: 'Thunder Surge', cd: 7.5 },
      c: { name: 'Skyfall Strike', cd: 12.5 },
      f: { name: 'Lightning Blink', cd: 2.8 }
    },
    desc: 'Shatters Cryo-frozen foes with Overload Shatter AOE lightning.'
  },
  gale: {
    id: 'gale',
    name: 'Gale Core',
    rarity: 'Epic',
    chance: 8,
    color: '#34d399',
    hex: 0x34d399,
    skills: {
      z: { name: 'Razor Wind', cd: 3.8 },
      x: { name: 'Cyclone Vortex', cd: 8.0 },
      c: { name: 'Tempest Slam', cd: 12.0 },
      f: { name: 'True Sky-Flight', cd: 1.4 }
    },
    desc: 'Pulls enemies together in cyclones & grants True Sky-Flight.'
  },
  void: {
    id: 'void',
    name: 'Void Core',
    rarity: 'Mythic (2%)',
    chance: 2,
    color: '#c084fc',
    hex: 0xc084fc,
    skills: {
      z: { name: 'Gravity Orb', cd: 4.2 },
      x: { name: 'Rift Implosion', cd: 8.0 },
      c: { name: 'Abyssal Nova', cd: 13.5 },
      f: { name: 'Phase Warp', cd: 2.6 }
    },
    desc: 'Collapses space with high-gravity rifts & phase blinks.'
  }
};

export const CORE_ROLL_COST = 250;
export const STAT_RESET_COST = 300;
export const AWAKENING_COST = 4000;

export const QUESTS = [
  {
    id: 'bandit_sweep',
    title: 'Clear the Sky-Bandits',
    islandId: 'haven',
    targetType: 'sky_bandit',
    targetCount: 3,
    rewardGold: 280,
    rewardXp: 170,
    desc: 'Defeat 3 Sky-Bandits beyond the Haven Spire Torii Gate.'
  },
  {
    id: 'parry_master',
    title: 'Steel Deflect Mastery',
    islandId: 'haven',
    targetType: 'parry_count',
    targetCount: 2,
    rewardGold: 340,
    rewardXp: 230,
    desc: 'Perform 2 timed 0.35s Right-Click Deflect Parries against foes.'
  },
  {
    id: 'boss_vane',
    title: 'Bounty: Captain Vane',
    islandId: 'haven',
    targetType: 'captain_vane',
    targetCount: 1,
    rewardGold: 580,
    rewardXp: 680,
    desc: 'Defeat Captain Vane (Lv. 20 Boss) on Haven Spire.'
  },
  {
    id: 'frost_hunt',
    title: 'Frostpeak Patrol',
    islandId: 'frostpeak',
    targetType: 'glacier_raider',
    targetCount: 5,
    rewardGold: 660,
    rewardXp: 900,
    desc: 'Cross the Lv. 20 Sky-Gate to Frostpeak Atoll and defeat 5 Glacier Raiders.'
  },
  {
    id: 'boss_frost',
    title: 'Bounty: The Frost Warden',
    islandId: 'frostpeak',
    targetType: 'frost_warden',
    targetCount: 1,
    rewardGold: 1400,
    rewardXp: 2000,
    desc: 'Vanquish The Frost Warden (Lv. 45 Boss) on Frostpeak Atoll.'
  },
  {
    id: 'cinder_hunt',
    title: 'Ashes of Cinder Crag',
    islandId: 'cinder',
    targetType: 'ash_marauder',
    targetCount: 5,
    rewardGold: 1480,
    rewardXp: 2200,
    desc: 'Cross the Lv. 45 Sky-Gate to Cinder Crag and defeat 5 Ash Marauders.'
  },
  {
    id: 'boss_ignis',
    title: 'Bounty: Ignis Colossus',
    islandId: 'cinder',
    targetType: 'ignis_colossus',
    targetCount: 1,
    rewardGold: 2900,
    rewardXp: 4400,
    desc: 'Topple Ignis Colossus (Lv. 75 Boss) on Cinder Crag.'
  },
  {
    id: 'eclipse_hunt',
    title: 'Breach Eclipse Citadel',
    islandId: 'eclipse',
    targetType: 'void_knight',
    targetCount: 5,
    rewardGold: 3050,
    rewardXp: 4800,
    desc: 'Enter Eclipse Citadel (Lv. 75+) and defeat 5 Void Knights.'
  },
  {
    id: 'boss_malakor',
    title: 'Apex Bounty: Archon Malakor',
    islandId: 'eclipse',
    targetType: 'archon_malakor',
    targetCount: 1,
    rewardGold: 6800,
    rewardXp: 9800,
    desc: 'Defeat Archon Malakor (Lv. 100 Boss) to unlock Singularity Rifle & Core Awakening.'
  }
];

export const DAILY_REWARDS = [
  { day: 1, label: '220 Gold', gold: 220, xp: 90, rolls: 0, shardSec: 0 },
  { day: 2, label: '380 Gold + XP', gold: 380, xp: 190, rolls: 0, shardSec: 0 },
  { day: 3, label: 'Free Altar Roll', gold: 280, xp: 220, rolls: 1, shardSec: 0 },
  { day: 4, label: '580 Gold', gold: 580, xp: 360, rolls: 0, shardSec: 0 },
  { day: 5, label: '800 Gold + Buff', gold: 800, xp: 480, rolls: 0, shardSec: 600 },
  { day: 6, label: '1,150 Gold', gold: 1150, xp: 680, rolls: 0, shardSec: 0 },
  { day: 7, label: '2x Free Rolls + 1,900G', gold: 1900, xp: 1300, rolls: 2, shardSec: 900 }
];

export function xpForLevel(lv) {
  return Math.floor(100 * Math.pow(1.075, Math.max(0, lv - 1)) + (lv - 1) * 35);
}

export function masteryXpForLevel(lv) {
  return Math.floor(55 + lv * 20);
}

const LEGACY_BLADE_MAP = {
  steel_katana: 'wind_fang_katana',
  twin_viper: 'frostbite_nodachi',
  glacier_claymore: 'crimson_cleaver',
  solar_odachi: 'tempest_twin_blades',
  eclipse_scythe: 'eclipse_greatsword'
};

export function getDefaultSave() {
  return {
    version: 2,
    level: 1,
    xp: 0,
    gold: 160,
    statPoints: 0,
    stats: {
      blade: 1,
      blaster: 1,
      aether: 1,
      vitality: 1
    },
    bladeMasteryLv: 1,
    bladeMasteryXp: 0,
    blasterMasteryLv: 1,
    blasterMasteryXp: 0,
    equippedSlot: 1,
    equippedBlade: 'wind_fang_katana',
    unlockedBlades: ['wind_fang_katana'],
    equippedBlaster: 'aether_revolver',
    unlockedBlasters: ['aether_revolver'],
    equippedCore: 'pyro',
    unlockedCores: ['pyro'],
    awakened: false,
    freeRolls: 0,
    defeatedBosses: [],
    activeQuestId: 'bandit_sweep',
    questProgress: 0,
    completedQuests: [],
    starlightBuffRemaining: 0,
    dailyStreak: 0,
    lastDailyDate: '',
    nextLeviathanEpoch: Date.now() + 15 * 60 * 1000,
    settings: {
      muted: false,
      sensitivity: 1.0,
      pointerLock: true,
      quality: 'high'
    }
  };
}

export function migrateSave(raw) {
  const def = getDefaultSave();
  if (!raw || typeof raw !== 'object') return def;
  const merged = {
    ...def,
    ...raw,
    stats: { ...def.stats, ...(raw.stats || {}) },
    settings: { ...def.settings, ...(raw.settings || {}) }
  };
  const validIds = new Set(BLADES.map((b) => b.id));
  const mapBlade = (id) => (validIds.has(id) ? id : LEGACY_BLADE_MAP[id] || 'wind_fang_katana');
  merged.equippedBlade = mapBlade(merged.equippedBlade);
  merged.unlockedBlades = Array.from(
    new Set(['wind_fang_katana', ...(Array.isArray(merged.unlockedBlades) ? merged.unlockedBlades.map(mapBlade) : [])])
  );
  return merged;
}

export function encodeSaveCode(saveObj) {
  const json = JSON.stringify(saveObj);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return 'SB3D1:' + btoa(bin);
}

export function decodeSaveCode(codeStr) {
  const trimmed = String(codeStr || '').trim();
  if (!trimmed.startsWith('SB3D1:')) {
    throw new Error('Invalid Save Code prefix (expected SB3D1:...).');
  }
  const b64 = trimmed.slice(6);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const parsed = JSON.parse(new TextDecoder().decode(bytes));
  if (!parsed || typeof parsed !== 'object' || typeof parsed.level !== 'number') {
    throw new Error('Corrupted save payload.');
  }
  return migrateSave(parsed);
}
