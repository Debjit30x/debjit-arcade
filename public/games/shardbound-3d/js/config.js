export const SAVE_KEY = 'zeroframe_shardbound_save_v1';

export const ISLANDS = [
  {
    id: 'haven',
    name: 'Haven Spire',
    levelRange: 'Lv. 1–20',
    unlockLv: 1,
    center: { x: 0, y: 0, z: 0 },
    radius: 48,
    spawn: { x: 0, y: 0, z: 4 },
    safePlaza: { x: 0, z: -7, radius: 13.5 },
    skyTop: 0x1d4ed8,
    skyHorizon: 0x93c5fd,
    fogColor: 0x8ec5fc,
    topColor: 0x3b8c5a,
    rimColor: 0xe2e8f0,
    rockColor: 0x475569,
    mobType: 'sky_bandit',
    mobLabel: 'Sky-Bandit',
    mobLevel: 4,
    mobHp: 110,
    mobDmg: 11,
    mobGold: 32,
    mobXp: 46,
    mobSpawns: [
      { x: -5, z: 18 },
      { x: 0, z: 20 },
      { x: 5, z: 18 },
      { x: -16, z: 26 },
      { x: 16, z: 26 }
    ],
    boss: {
      id: 'captain_vane',
      name: 'Captain Vane',
      level: 20,
      hp: 1550,
      dmg: 26,
      gold: 380,
      xp: 480,
      x: 0,
      z: 36,
      unlockText: 'Twin Viper Blades & Burst Carbine'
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
    skyTop: 0x0f172a,
    skyHorizon: 0x7dd3fc,
    fogColor: 0xbae6fd,
    topColor: 0xe0f2fe,
    rimColor: 0x38bdf8,
    rockColor: 0x334155,
    mobType: 'glacier_raider',
    mobLabel: 'Glacier Raider',
    mobLevel: 28,
    mobHp: 440,
    mobDmg: 24,
    mobGold: 85,
    mobXp: 155,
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
      gold: 900,
      xp: 1250,
      x: 142,
      z: 0,
      unlockText: 'Glacier Claymore & Cryo Scattergun'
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
    skyTop: 0x450a0a,
    skyHorizon: 0xfb923c,
    fogColor: 0xfdba74,
    topColor: 0x292524,
    rimColor: 0xf97316,
    rockColor: 0x1c1917,
    mobType: 'ash_marauder',
    mobLabel: 'Ash Marauder',
    mobLevel: 56,
    mobHp: 1100,
    mobDmg: 42,
    mobGold: 185,
    mobXp: 360,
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
      gold: 2100,
      xp: 3100,
      x: 0,
      z: -146,
      unlockText: 'Solar Odachi & Helios Rail-Cannon'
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
    skyTop: 0x090514,
    skyHorizon: 0x6d28d9,
    fogColor: 0x4c1d95,
    topColor: 0x1e1b4b,
    rimColor: 0xa855f7,
    rockColor: 0x0f172a,
    mobType: 'void_knight',
    mobLabel: 'Void Knight',
    mobLevel: 85,
    mobHp: 2450,
    mobDmg: 65,
    mobGold: 380,
    mobXp: 780,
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
      gold: 5200,
      xp: 7500,
      x: -144,
      z: 0,
      unlockText: 'Eclipse Scythe, Singularity Rifle & Core Awakening'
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
  center: { x: 52, y: 15, z: -52 },
  radius: 22,
  spawn: { x: 52, y: 15, z: -40 }
};

export const BLADES = [
  {
    id: 'steel_katana',
    name: 'Steel Katana',
    damage: 28,
    speed: 1.0,
    range: 4.0,
    cost: 0,
    reqBoss: null,
    color: 0xe2e8f0,
    accent: 0x94a3b8,
    desc: 'Crisp Haven Spire forged blade. Reliable 4-hit combo & parry.'
  },
  {
    id: 'twin_viper',
    name: 'Twin Viper Blades',
    damage: 52,
    speed: 1.24,
    range: 4.1,
    cost: 420,
    reqBoss: 'captain_vane',
    color: 0x34d399,
    accent: 0x10b981,
    desc: 'Dual emerald blades unlocked after defeating Captain Vane.'
  },
  {
    id: 'glacier_claymore',
    name: 'Glacier Claymore',
    damage: 96,
    speed: 0.94,
    range: 4.8,
    cost: 1250,
    reqBoss: 'frost_warden',
    color: 0x7dd3fc,
    accent: 0x0284c7,
    desc: 'Wide crystalline greatsword forged on Frostpeak Atoll.'
  },
  {
    id: 'solar_odachi',
    name: 'Solar Odachi',
    damage: 175,
    speed: 1.06,
    range: 5.2,
    cost: 2900,
    reqBoss: 'ignis_colossus',
    color: 0xfb923c,
    accent: 0xf59e0b,
    desc: 'Molten greatsword igniting Gale vortices into Firestorms.'
  },
  {
    id: 'eclipse_scythe',
    name: 'Eclipse Scythe',
    damage: 310,
    speed: 1.15,
    range: 5.7,
    cost: 6200,
    reqBoss: 'archon_malakor',
    color: 0xc084fc,
    accent: 0x7e22ce,
    desc: 'Apex dimensional reaper unlocked from Archon Malakor.'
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
    desc: 'High-precision starter six-shooter with crisp 1.5x headshot crits.'
  },
  {
    id: 'burst_carbine',
    name: 'Burst Carbine',
    damage: 38,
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
    damage: 26,
    fireRate: 0.44,
    pellets: 5,
    spread: 0.045,
    cost: 1300,
    reqBoss: 'frost_warden',
    color: 0x7dd3fc,
    desc: 'Five-pellet frost shotgun devastating close-range raiders.'
  },
  {
    id: 'helios_railcannon',
    name: 'Helios Rail-Cannon',
    damage: 160,
    fireRate: 0.34,
    pellets: 1,
    spread: 0.002,
    cost: 3000,
    reqBoss: 'ignis_colossus',
    color: 0xfbbf24,
    desc: 'Hyper-velocity solar beam cannon unlocked from Ignis Colossus.'
  },
  {
    id: 'singularity_rifle',
    name: 'Singularity Rifle',
    damage: 285,
    fireRate: 0.21,
    pellets: 1,
    spread: 0.001,
    cost: 6500,
    reqBoss: 'archon_malakor',
    color: 0xc084fc,
    desc: 'Mythic zero-recoil void rifle dropped by Archon Malakor.'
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
      f: { name: 'Flame Jet Dash', cd: 3.5 }
    },
    desc: 'Ignites Gale vortices into massive Firestorm explosions.'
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
      f: { name: 'Ice-Glide', cd: 3.2 }
    },
    desc: 'Freezes enemies solid in crystal blocks to prime Overload Shatter.'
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
      f: { name: 'Lightning Blink', cd: 3.0 }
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
      f: { name: 'True Sky-Flight', cd: 1.5 }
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
      f: { name: 'Phase Warp', cd: 2.8 }
    },
    desc: 'Warps spacetime with high-gravity rifts and instant phase blinks.'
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
    rewardGold: 260,
    rewardXp: 160,
    desc: 'Defeat 3 Sky-Bandits patrolling Haven Spire.'
  },
  {
    id: 'parry_master',
    title: 'Deflect & Counter',
    islandId: 'haven',
    targetType: 'parry_count',
    targetCount: 2,
    rewardGold: 300,
    rewardXp: 210,
    desc: 'Perform 2 timed Right-Click Parries against enemy attacks or projectiles.'
  },
  {
    id: 'boss_vane',
    title: 'Bounty: Captain Vane',
    islandId: 'haven',
    targetType: 'captain_vane',
    targetCount: 1,
    rewardGold: 550,
    rewardXp: 650,
    desc: 'Defeat Captain Vane (Lv. 20 Boss) on Haven Spire to unlock Twin Viper Blades & Burst Carbine.'
  },
  {
    id: 'frost_hunt',
    title: 'Frostpeak Patrol',
    islandId: 'frostpeak',
    targetType: 'glacier_raider',
    targetCount: 5,
    rewardGold: 620,
    rewardXp: 850,
    desc: 'Cross the Lv. 20 Sky-Gate to Frostpeak Atoll and defeat 5 Glacier Raiders.'
  },
  {
    id: 'boss_frost',
    title: 'Bounty: The Frost Warden',
    islandId: 'frostpeak',
    targetType: 'frost_warden',
    targetCount: 1,
    rewardGold: 1350,
    rewardXp: 1900,
    desc: 'Vanquish The Frost Warden (Lv. 45 Boss) to unlock Glacier Claymore & Cryo Scattergun.'
  },
  {
    id: 'cinder_hunt',
    title: 'Ashes of Cinder Crag',
    islandId: 'cinder',
    targetType: 'ash_marauder',
    targetCount: 5,
    rewardGold: 1400,
    rewardXp: 2100,
    desc: 'Cross the Lv. 45 Sky-Gate to Cinder Crag and defeat 5 Ash Marauders.'
  },
  {
    id: 'boss_ignis',
    title: 'Bounty: Ignis Colossus',
    islandId: 'cinder',
    targetType: 'ignis_colossus',
    targetCount: 1,
    rewardGold: 2800,
    rewardXp: 4200,
    desc: 'Topple Ignis Colossus (Lv. 75 Boss) to unlock Solar Odachi & Helios Rail-Cannon.'
  },
  {
    id: 'eclipse_hunt',
    title: 'Breach Eclipse Citadel',
    islandId: 'eclipse',
    targetType: 'void_knight',
    targetCount: 5,
    rewardGold: 2900,
    rewardXp: 4600,
    desc: 'Enter Eclipse Citadel (Lv. 75+) and defeat 5 Void Knights.'
  },
  {
    id: 'boss_malakor',
    title: 'Apex Bounty: Archon Malakor',
    islandId: 'eclipse',
    targetType: 'archon_malakor',
    targetCount: 1,
    rewardGold: 6500,
    rewardXp: 9500,
    desc: 'Defeat Archon Malakor (Lv. 100 Boss) to unlock Eclipse Scythe, Singularity Rifle & Core Awakening.'
  }
];

export const DAILY_REWARDS = [
  { day: 1, label: '200 Gold', gold: 200, xp: 80, rolls: 0, shardSec: 0 },
  { day: 2, label: '350 Gold + XP', gold: 350, xp: 180, rolls: 0, shardSec: 0 },
  { day: 3, label: 'Free Altar Roll', gold: 250, xp: 200, rolls: 1, shardSec: 0 },
  { day: 4, label: '550 Gold', gold: 550, xp: 340, rolls: 0, shardSec: 0 },
  { day: 5, label: '750 Gold + Buff', gold: 750, xp: 450, rolls: 0, shardSec: 600 },
  { day: 6, label: '1,100 Gold', gold: 1100, xp: 650, rolls: 0, shardSec: 0 },
  { day: 7, label: '2x Free Rolls + 1,800G', gold: 1800, xp: 1200, rolls: 2, shardSec: 900 }
];

export function xpForLevel(lv) {
  return Math.floor(100 * Math.pow(1.075, Math.max(0, lv - 1)) + (lv - 1) * 35);
}

export function masteryXpForLevel(lv) {
  return Math.floor(60 + lv * 22);
}

export function getDefaultSave() {
  return {
    version: 1,
    level: 1,
    xp: 0,
    gold: 120,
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
    equippedBlade: 'steel_katana',
    unlockedBlades: ['steel_katana'],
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
  return { ...getDefaultSave(), ...parsed };
}
