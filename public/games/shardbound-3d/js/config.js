export const SAVE_KEY = 'zeroframe_shardbound_save_v1';

// 8 Distinct Enemy Combat Archetypes (unique weapons, silhouettes & tactical AI)
export const ENEMY_ARCHETYPES = {
  skirmisher: {
    id: 'skirmisher',
    tag: 'BLADE',
    weapon: 'cutlass',
    hpMult: 1.0,
    dmgMult: 1.0,
    speed: 5.2,
    range: 3.1,
    atkCd: 1.6
  },
  sniper: {
    id: 'sniper',
    tag: 'SNIPER',
    weapon: 'sniper_rifle',
    hpMult: 0.78,
    dmgMult: 1.35,
    speed: 4.5,
    range: 20.0,
    kiteDist: 10.5,
    atkCd: 2.8
  },
  shield_brute: {
    id: 'shield_brute',
    tag: 'SHIELD',
    weapon: 'shield_hammer',
    hpMult: 1.65,
    dmgMult: 1.25,
    speed: 3.6,
    range: 3.6,
    frontalBlock: 0.5,
    atkCd: 2.2
  },
  assassin: {
    id: 'assassin',
    tag: 'ASSASSIN',
    weapon: 'twin_daggers',
    hpMult: 0.88,
    dmgMult: 1.15,
    speed: 6.6,
    range: 2.9,
    dashCd: 4.2,
    atkCd: 1.15
  },
  halberdier: {
    id: 'halberdier',
    tag: 'LANCER',
    weapon: 'halberd',
    hpMult: 1.28,
    dmgMult: 1.2,
    speed: 4.7,
    range: 4.9,
    atkCd: 1.9
  },
  pyromancer: {
    id: 'pyromancer',
    tag: 'MAGE',
    weapon: 'staff',
    hpMult: 0.85,
    dmgMult: 1.4,
    speed: 4.2,
    range: 19.0,
    kiteDist: 9.5,
    aoeRadius: 4.2,
    atkCd: 3.2
  },
  berserker: {
    id: 'berserker',
    tag: 'HAMMER',
    weapon: 'greathammer',
    hpMult: 1.55,
    dmgMult: 1.45,
    speed: 4.4,
    range: 4.4,
    leapCd: 5.0,
    atkCd: 2.3
  },
  void_reaver: {
    id: 'void_reaver',
    tag: 'REAVER',
    weapon: 'void_scythe',
    hpMult: 1.38,
    dmgMult: 1.38,
    speed: 5.5,
    range: 4.8,
    atkCd: 1.85
  }
};

// Dynamic Threat Difficulty Scaling as Player Level Grows
export function getDifficultyProfile(playerLevel, islandUnlockLv) {
  const effectiveLv = Math.max(islandUnlockLv, Math.floor(playerLevel * 0.92));
  const tier =
    playerLevel >= 75 ? { name: 'V · APEX', color: '#e879f9' }
    : playerLevel >= 50 ? { name: 'IV · MASTER', color: '#f97316' }
    : playerLevel >= 25 ? { name: 'III · VETERAN', color: '#fbbf24' }
    : playerLevel >= 10 ? { name: 'II · CHALLENGER', color: '#38bdf8' }
    : { name: 'I · SCOUT', color: '#34d399' };

  const lvDelta = Math.max(0, playerLevel - islandUnlockLv);
  const hpScale = 1 + lvDelta * 0.11 + Math.pow(Math.max(0, playerLevel - 1) / 25, 1.45) * 0.35;
  const dmgScale = 1 + lvDelta * 0.065 + Math.max(0, playerLevel - 1) * 0.014;
  const speedScale = Math.min(1.45, 1 + Math.max(0, playerLevel - 1) * 0.0055);
  const rewardScale = 1 + lvDelta * 0.075;

  return { effectiveLv, tier, hpScale, dmgScale, speedScale, rewardScale };
}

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
    mobHp: 120,
    mobDmg: 12,
    mobGold: 40,
    mobXp: 54,
    mobSpawns: [
      { x: -5, z: -15, archetype: 'skirmisher', label: 'Sky-Bandit' },
      { x: 0, z: -17, archetype: 'skirmisher', label: 'Sky-Bandit' },
      { x: 5, z: -15, archetype: 'sniper', label: 'Sky-Sniper' },
      { x: -16, z: -24, archetype: 'shield_brute', label: 'Aegis Brute' },
      { x: 16, z: -24, archetype: 'assassin', label: 'Bandit Stalker' },
      { x: -14, z: -12, archetype: 'sniper', label: 'Sky-Sniper' }
    ],
    boss: {
      id: 'captain_vane',
      name: 'Captain Vane',
      level: 20,
      hp: 1750,
      dmg: 28,
      gold: 480,
      xp: 560,
      x: 0,
      z: -35,
      archetype: 'void_reaver',
      unlockText: 'Burst Carbine & Captain Bounty'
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
    mobHp: 490,
    mobDmg: 27,
    mobGold: 105,
    mobXp: 175,
    mobSpawns: [
      { x: 96, z: -12, archetype: 'halberdier', label: 'Glacier Lancer' },
      { x: 100, z: 12, archetype: 'shield_brute', label: 'Frost Vanguard' },
      { x: 114, z: -16, archetype: 'assassin', label: 'Ice Stalker' },
      { x: 114, z: 16, archetype: 'sniper', label: 'Frost Marksman' },
      { x: 124, z: 0, archetype: 'halberdier', label: 'Glacier Lancer' },
      { x: 108, z: 0, archetype: 'pyromancer', label: 'Cryo Warlock' }
    ],
    boss: {
      id: 'frost_warden',
      name: 'The Frost Warden',
      level: 45,
      hp: 5200,
      dmg: 48,
      gold: 1050,
      xp: 1420,
      x: 142,
      z: 0,
      archetype: 'halberdier',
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
    mobHp: 1240,
    mobDmg: 46,
    mobGold: 215,
    mobXp: 410,
    mobSpawns: [
      { x: -14, z: -98, archetype: 'berserker', label: 'Magma Crusher' },
      { x: 14, z: -98, archetype: 'pyromancer', label: 'Ash Pyromancer' },
      { x: -16, z: -118, archetype: 'shield_brute', label: 'Basalt Bulwark' },
      { x: 16, z: -118, archetype: 'assassin', label: 'Ember Blade' },
      { x: 0, z: -126, archetype: 'berserker', label: 'Magma Crusher' },
      { x: 0, z: -104, archetype: 'pyromancer', label: 'Ash Pyromancer' }
    ],
    boss: {
      id: 'ignis_colossus',
      name: 'Ignis Colossus',
      level: 75,
      hp: 12800,
      dmg: 76,
      gold: 2400,
      xp: 3500,
      x: 0,
      z: -146,
      archetype: 'berserker',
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
    mobHp: 2800,
    mobDmg: 72,
    mobGold: 450,
    mobXp: 900,
    mobSpawns: [
      { x: -96, z: -13, archetype: 'void_reaver', label: 'Eclipse Reaver' },
      { x: -96, z: 13, archetype: 'sniper', label: 'Void Deadeye' },
      { x: -115, z: -17, archetype: 'assassin', label: 'Phantom Twinblade' },
      { x: -115, z: 17, archetype: 'pyromancer', label: 'Astral Warlock' },
      { x: -126, z: 0, archetype: 'shield_brute', label: 'Umbral Warden' },
      { x: -108, z: 0, archetype: 'void_reaver', label: 'Eclipse Reaver' }
    ],
    boss: {
      id: 'archon_malakor',
      name: 'Archon Malakor',
      level: 100,
      hp: 30000,
      dmg: 108,
      gold: 6000,
      xp: 8600,
      x: -144,
      z: 0,
      archetype: 'void_reaver',
      unlockText: 'Singularity Rifle & Core Awakening'
    }
  }
];

export const BRIDGES = [
  { id: 'bridge_frostpeak', unlockLv: 20, targetIsland: 'frostpeak', x1: 45, y1: 0, z1: 0, x2: 71, y2: 6, z2: 0, halfWidth: 4.5, color: 0x38bdf8 },
  { id: 'bridge_cinder', unlockLv: 45, targetIsland: 'cinder', x1: 0, y1: 0, z1: -45, x2: 0, y2: 12, z2: -73, halfWidth: 4.5, color: 0xf97316 },
  { id: 'bridge_eclipse', unlockLv: 75, targetIsland: 'eclipse', x1: -45, y1: 0, z1: 0, x2: -69, y2: 18, z2: 0, halfWidth: 4.5, color: 0xc084fc }
];

export const RAID_PLATFORM = {
  id: 'raid_ring',
  name: 'Sky-Sea Raid Ring',
  levelRange: 'WORLD RAID',
  center: { x: 54, y: 15, z: -54 },
  radius: 22,
  spawn: { x: 54, y: 15, z: -42 }
};

// Player Customization Options
export const ARMOR_PALETTES = [
  { id: 'sky_hunter', name: 'Sky-Hunter Classic', slate: 0x3b4d63, steel: 0xb8c5d6, suit: 0x181d27, leather: 0x854d27, swatch: '#4b6584' },
  { id: 'crimson_ronin', name: 'Crimson Ronin', slate: 0x7f1d1d, steel: 0xf59e0b, suit: 0x1c1317, leather: 0x451a03, swatch: '#dc2626' },
  { id: 'glacier_valkyrie', name: 'Glacier Valkyrie', slate: 0x1e3a5f, steel: 0xe0f2fe, suit: 0x0f172a, leather: 0x334155, swatch: '#38bdf8' },
  { id: 'obsidian_eclipse', name: 'Obsidian Eclipse', slate: 0x24163d, steel: 0xc084fc, suit: 0x0e0b16, leather: 0x3b0764, swatch: '#a855f7' },
  { id: 'gilded_paladin', name: 'Gilded Paladin', slate: 0xdbe4f0, steel: 0xfbbf24, suit: 0x1e293b, leather: 0x78350f, swatch: '#fbbf24' },
  { id: 'emerald_tempest', name: 'Emerald Tempest', slate: 0x144536, steel: 0x6ee7b7, suit: 0x0e1d19, leather: 0x5c3a21, swatch: '#10b981' }
];

export const HELM_STYLES = [
  { id: 'wing_fins', name: 'Wing-Fin Helm', desc: 'Iconic cover-art swept silver ear-fins & armored ridge.' },
  { id: 'shogun_horns', name: 'Shogun Kabuto', desc: 'Curved golden samurai crescent crest horns.' },
  { id: 'valkyrie_crown', name: 'Valkyrie Diadem', desc: 'Radiant multi-spire sky-knight crown crest.' },
  { id: 'ronin_kasa', name: 'Steel Ronin Kasa', desc: 'Wide low-slung cel-shaded armored straw hat.' }
];

export const SCARF_COLORS = [
  { id: 'cover_orange', name: 'Ember Orange', hex: 0xea781c, css: '#ea781c' },
  { id: 'aether_cyan', name: 'Aether Cyan', hex: 0x38bdf8, css: '#38bdf8' },
  { id: 'crimson_silk', name: 'Crimson Silk', hex: 0xef4444, css: '#ef4444' },
  { id: 'royal_gold', name: 'Royal Gold', hex: 0xfbbf24, css: '#fbbf24' },
  { id: 'jade_wind', name: 'Jade Wind', hex: 0x34d399, css: '#34d399' },
  { id: 'void_violet', name: 'Void Violet', hex: 0xc084fc, css: '#c084fc' },
  { id: 'sync_core', name: 'Sync Core', hex: null, css: 'linear-gradient(135deg,#ff6b35,#38bdf8,#c084fc)' }
];

export const VISOR_COLORS = [
  { id: 'amber', name: 'Golden Amber', hex: 0xffe484, emissive: 0xfbbf24, css: '#fbbf24' },
  { id: 'cyan', name: 'Aether Cyan', hex: 0x7dd3fc, emissive: 0x38bdf8, css: '#38bdf8' },
  { id: 'crimson', name: 'Crimson Fury', hex: 0xfca5a5, emissive: 0xef4444, css: '#ef4444' },
  { id: 'emerald', name: 'Emerald Spirit', hex: 0x86efac, emissive: 0x22c55e, css: '#22c55e' },
  { id: 'violet', name: 'Astral Violet', hex: 0xf0abfc, emissive: 0xc084fc, css: '#c084fc' },
  { id: 'white', name: 'Starlight White', hex: 0xffffff, emissive: 0xe2e8f0, css: '#f8fafc' }
];

export const BACK_STYLES = [
  { id: 'twin_scarf', name: 'Twin Scarf Tails', desc: 'Cover-art forked billowing cloth ribbons.' },
  { id: 'battle_cape', name: 'Knight Battle Cape', desc: 'Broad articulated flowing cloak behind shoulders.' },
  { id: 'aether_wings', name: 'Energy Pinions', desc: 'Permanent stylized glowing sky-hunter wings.' },
  { id: 'floating_runes', name: 'Orbiting Shards', desc: 'Twin hovering crystalline spirit runes.' }
];

export const ACHIEVEMENTS = [
  { id: 'first_blood', title: 'First Blood', badge: 'INITIATE', desc: 'Defeat your first enemy in the skies.', goal: 1, stat: 'kills', gold: 150, rolls: 0 },
  { id: 'steel_wall', title: 'Steel Wall', badge: 'DEFLECTOR', desc: 'Land 5 timed 0.35s Deflect Parries.', goal: 5, stat: 'parries', gold: 350, rolls: 1 },
  { id: 'style_s', title: 'S-Rank Blademaster', badge: 'STYLISH', desc: 'Reach S-Rank or higher in a single combat combo.', goal: 1, stat: 'sRankCount', gold: 450, rolls: 0 },
  { id: 'resonator', title: 'Elemental Alchemist', badge: 'ALCHEMIST', desc: 'Trigger 3 Elemental Resonance explosions.', goal: 3, stat: 'resonances', gold: 500, rolls: 1 },
  { id: 'blade_collector', title: 'Master Forger', badge: 'FORGEMASTER', desc: 'Forge 3 or more Damascus Blades at Haven Forge.', goal: 3, stat: 'bladesOwned', gold: 650, rolls: 0 },
  { id: 'boss_hunter', title: 'Sky Conqueror', badge: 'CONQUEROR', desc: 'Defeat 2 different Island Bosses.', goal: 2, stat: 'bossesDefeated', gold: 900, rolls: 1 },
  { id: 'sword_sage', title: 'Sword Grandmaster', badge: 'SWORD SAGE', desc: 'Reach Sword Mastery Level 25.', goal: 25, stat: 'bladeMasteryLv', gold: 1200, rolls: 1 },
  { id: 'leviathan_slayer', title: 'Leviathan Slayer', badge: 'DRAGONBANE', desc: 'Slay the 15-minute Sky-Leviathan World Boss.', goal: 1, stat: 'leviathansSlain', gold: 2000, rolls: 2 }
];

export const TUTORIAL_STEPS = [
  { id: 'move', title: 'Step 1/5 — Move Across Haven Spire', hint: 'Hold W / A / S / D (or left thumbstick) to run forward toward the Crimson Torii Gate.' },
  { id: 'camera', title: 'Step 2/5 — Orbit Your Camera', hint: 'Click-and-Drag on the arena (or move locked mouse / right-side touch drag) to look around.' },
  { id: 'combo', title: 'Step 3/5 — 4-Hit Sword Combo', hint: 'Left Click (or ATK) near a Sky-Bandit to land 2 melee sword strikes and build Sword Mastery!' },
  { id: 'skill', title: 'Step 4/5 — Technique & Deflect', hint: 'Press [Z] Crescent Gale, Right Click (0.35s Deflect), or [Shift] Dodge-Roll!' },
  { id: 'loadout', title: 'Step 5/5 — Hybrid Loadout', hint: 'Press [2] for your Cyan Aether Revolver or [3] for your Pyro Core to claim +150G & 1 Free Altar Roll!' }
];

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
    desc: 'Heavy scarlet war-cleaver shattering shields with wide stagger arcs.'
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
  { id: 'aether_revolver', name: 'Aether Revolver', damage: 24, fireRate: 0.25, pellets: 1, spread: 0.004, cost: 0, reqBoss: null, color: 0x38bdf8, desc: 'Crisp over-the-shoulder sidearm with 1.5x headshot crits.' },
  { id: 'burst_carbine', name: 'Burst Carbine', damage: 40, fireRate: 0.16, pellets: 1, spread: 0.01, cost: 450, reqBoss: 'captain_vane', color: 0x34d399, desc: 'Rapid-fire tactical rifle unlocked from Captain Vane.' },
  { id: 'cryo_scattergun', name: 'Cryo Scattergun', damage: 28, fireRate: 0.44, pellets: 5, spread: 0.045, cost: 1300, reqBoss: 'frost_warden', color: 0x7dd3fc, desc: 'Five-pellet frost shotgun unlocked from The Frost Warden.' },
  { id: 'helios_railcannon', name: 'Helios Rail-Cannon', damage: 165, fireRate: 0.34, pellets: 1, spread: 0.002, cost: 3000, reqBoss: 'ignis_colossus', color: 0xfbbf24, desc: 'Superheated solar beam cannon unlocked from Ignis Colossus.' },
  { id: 'singularity_rifle', name: 'Singularity Rifle', damage: 290, fireRate: 0.21, pellets: 1, spread: 0.001, cost: 6200, reqBoss: 'archon_malakor', color: 0xc084fc, desc: 'Zero-recoil void rifle dropped by Archon Malakor.' }
];

export const CORES = {
  pyro: { id: 'pyro', name: 'Pyro Core', rarity: 'Starter', chance: 45, color: '#ff6b35', hex: 0xff6b35, skills: { z: { name: 'Ember Volley', cd: 4.5 }, x: { name: 'Magma Eruption', cd: 8.0 }, c: { name: 'Solar Collapse', cd: 13.0 }, f: { name: 'Flame Jet Dash', cd: 3.2 } }, desc: 'Ignites Gale vortices into burning Firestorm explosions.' },
  cryo: { id: 'cryo', name: 'Cryo Core', rarity: 'Uncommon', chance: 28, color: '#38bdf8', hex: 0x38bdf8, skills: { z: { name: 'Frost Lance', cd: 4.0 }, x: { name: 'Glacial Nova', cd: 8.5 }, c: { name: 'Hailstorm', cd: 13.0 }, f: { name: 'Ice-Glide', cd: 3.0 } }, desc: 'Freezes enemies solid in crystal ice to prime Overload Shatter.' },
  volt: { id: 'volt', name: 'Volt Core', rarity: 'Rare', chance: 17, color: '#eab308', hex: 0xeab308, skills: { z: { name: 'Arc Bolt', cd: 3.8 }, x: { name: 'Thunder Surge', cd: 7.5 }, c: { name: 'Skyfall Strike', cd: 12.5 }, f: { name: 'Lightning Blink', cd: 2.8 } }, desc: 'Shatters Cryo-frozen foes with Overload Shatter AOE lightning.' },
  gale: { id: 'gale', name: 'Gale Core', rarity: 'Epic', chance: 8, color: '#34d399', hex: 0x34d399, skills: { z: { name: 'Razor Wind', cd: 3.8 }, x: { name: 'Cyclone Vortex', cd: 8.0 }, c: { name: 'Tempest Slam', cd: 12.0 }, f: { name: 'True Sky-Flight', cd: 1.4 } }, desc: 'Pulls enemies together in cyclones & grants True Sky-Flight.' },
  void: { id: 'void', name: 'Void Core', rarity: 'Mythic (2%)', chance: 2, color: '#c084fc', hex: 0xc084fc, skills: { z: { name: 'Gravity Orb', cd: 4.2 }, x: { name: 'Rift Implosion', cd: 8.0 }, c: { name: 'Abyssal Nova', cd: 13.5 }, f: { name: 'Phase Warp', cd: 2.6 } }, desc: 'Collapses space with high-gravity rifts & phase blinks.' }
};

export const CORE_ROLL_COST = 250;
export const STAT_RESET_COST = 300;
export const AWAKENING_COST = 4000;

export const QUESTS = [
  { id: 'bandit_sweep', title: 'Clear the Sky-Bandits', islandId: 'haven', targetType: 'sky_bandit', targetCount: 3, rewardGold: 280, rewardXp: 170, desc: 'Defeat 3 Sky-Bandit raiders (Blades, Snipers, or Brutes) on Haven Spire.' },
  { id: 'parry_master', title: 'Steel Deflect Mastery', islandId: 'haven', targetType: 'parry_count', targetCount: 2, rewardGold: 340, rewardXp: 230, desc: 'Perform 2 timed 0.35s Right-Click Deflect Parries against foes.' },
  { id: 'boss_vane', title: 'Bounty: Captain Vane', islandId: 'haven', targetType: 'captain_vane', targetCount: 1, rewardGold: 580, rewardXp: 680, desc: 'Defeat Captain Vane (Lv. 20 Boss, 2 Phases) on Haven Spire.' },
  { id: 'frost_hunt', title: 'Frostpeak Patrol', islandId: 'frostpeak', targetType: 'glacier_raider', targetCount: 5, rewardGold: 660, rewardXp: 900, desc: 'Cross the Lv. 20 Sky-Gate to Frostpeak Atoll and defeat 5 Glacier forces.' },
  { id: 'boss_frost', title: 'Bounty: The Frost Warden', islandId: 'frostpeak', targetType: 'frost_warden', targetCount: 1, rewardGold: 1400, rewardXp: 2000, desc: 'Vanquish The Frost Warden (Lv. 45 Boss) on Frostpeak Atoll.' },
  { id: 'cinder_hunt', title: 'Ashes of Cinder Crag', islandId: 'cinder', targetType: 'ash_marauder', targetCount: 5, rewardGold: 1480, rewardXp: 2200, desc: 'Cross the Lv. 45 Sky-Gate to Cinder Crag and defeat 5 Ash forces.' },
  { id: 'boss_ignis', title: 'Bounty: Ignis Colossus', islandId: 'cinder', targetType: 'ignis_colossus', targetCount: 1, rewardGold: 2900, rewardXp: 4400, desc: 'Topple Ignis Colossus (Lv. 75 Boss) on Cinder Crag.' },
  { id: 'eclipse_hunt', title: 'Breach Eclipse Citadel', islandId: 'eclipse', targetType: 'void_knight', targetCount: 5, rewardGold: 3050, rewardXp: 4800, desc: 'Enter Eclipse Citadel (Lv. 75+) and defeat 5 Eclipse Vanguard.' },
  { id: 'boss_malakor', title: 'Apex Bounty: Archon Malakor', islandId: 'eclipse', targetType: 'archon_malakor', targetCount: 1, rewardGold: 6800, rewardXp: 9800, desc: 'Defeat Archon Malakor (Lv. 100 Boss) to unlock Singularity Rifle & Core Awakening.' }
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
    version: 3,
    level: 1,
    xp: 0,
    gold: 160,
    statPoints: 0,
    stats: { blade: 1, blaster: 1, aether: 1, vitality: 1 },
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
    tutorialCompleted: false,
    appearance: {
      armorPalette: 'sky_hunter',
      helmStyle: 'wing_fins',
      scarfColor: 'cover_orange',
      visorColor: 'amber',
      backStyle: 'twin_scarf'
    },
    records: {
      kills: 0,
      parries: 0,
      sRankCount: 0,
      resonances: 0,
      leviathansSlain: 0
    },
    claimedAchievements: [],
    equippedTitle: '',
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
    appearance: { ...def.appearance, ...(raw.appearance || {}) },
    records: { ...def.records, ...(raw.records || {}) },
    settings: { ...def.settings, ...(raw.settings || {}) }
  };
  const validIds = new Set(BLADES.map((b) => b.id));
  const mapBlade = (id) => (validIds.has(id) ? id : LEGACY_BLADE_MAP[id] || 'wind_fang_katana');
  merged.equippedBlade = mapBlade(merged.equippedBlade);
  merged.unlockedBlades = Array.from(
    new Set(['wind_fang_katana', ...(Array.isArray(merged.unlockedBlades) ? merged.unlockedBlades.map(mapBlade) : [])])
  );
  // Existing players who already leveled up won't be forced through the intro splash unless they haven't set tutorialCompleted
  if (typeof raw.tutorialCompleted !== 'boolean') {
    merged.tutorialCompleted = false;
  }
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
