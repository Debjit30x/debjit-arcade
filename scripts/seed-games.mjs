#!/usr/bin/env node
/**
 * seed-games.mjs
 *
 * Scans the 5 sibling game folders in `..`, builds each game for standalone web
 * (`base: './'`) with any CrazyGames SDK script tags stripped out, copies builds
 * into `public/games/<slug>/`, copies `store-assets/cover-16x9.png` into
 * `public/assets/covers/<slug>.png` (or generates a dark monochrome SVG cover
 * fallback), generates rich SEO player pages at `public/play/<slug>/index.html`
 * (including longDescription, Pro Tips, Game FAQs, and FAQPage JSON-LD), vendors
 * `jszip.min.js` into the private ops vault, and outputs `public/data/games.json`,
 * `public/sitemap.xml`, and `public/robots.txt`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PARENT_DIR = path.resolve(ROOT_DIR, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const GAMES_OUT_DIR = path.join(PUBLIC_DIR, 'games');
const PLAY_OUT_DIR = path.join(PUBLIC_DIR, 'play');
const COVERS_OUT_DIR = path.join(PUBLIC_DIR, 'assets', 'covers');
const DATA_OUT_DIR = path.join(PUBLIC_DIR, 'data');
const VENDOR_OUT_DIR = path.join(PUBLIC_DIR, 'studio-ops-9x7k', 'vendor');

const SITE_URL = (process.env.SITE_URL || 'https://zeroframeplay.pages.dev').replace(/\/+$/, '');

const GAME_SOURCES = [
  {
    standalone: true,
    slug: 'shardbound-3d',
    genre: 'RPG',
    category: 'RPG',
    orientation: 'landscape',
    featured: true,
    aspect: '16:9',
    order: 1,
    cover: 'games/shardbound-3d/thumb.png',
    fallbackTitle: 'ShardBound 3D',
    fallbackDescription:
      'Cel-shaded anime-fantasy 3D Sword Mastery Action RPG across 4 floating sky islands. Battle 8 distinct enemy classes & 2-phase bosses with dynamic difficulty scaling, customize your 3D warrior, chain D→SSS combos, and raid the 15-minute Sky-Leviathan.',
    longDescription:
      'ShardBound 3D is a stylized cel-shaded anime-fantasy 3D Sword Mastery Action RPG built procedurally in Three.js WebGL with custom canvas textures, 3-tone toon shading, ink outlines, and selective bloom lighting. New players are welcomed by an interactive 5-step Guided Training walkthrough on Haven Spire (+150G & 1 Free Shard Altar Roll) before stepping through the crimson Torii arch into fast, responsive Blade & Blaster combat.\n\nFace 8 distinct enemy classes—each carrying unique 3D weapons and tactical combat AI—plus multi-phase Island Bosses that enrage at 50% HP: Sky-Bandit Skirmishers, laser-telegraphed Snipers, frontal-blocking Tower Shield Brutes (flank, parry-stun, or shatter with heavy finishers), smoke-blinking Twin-Dagger Assassins, long-reach Halberdiers, ground-AOE Pyromancers, leap-slamming Berserkers, and multi-orb Void Reavers. Enemy Threat Tiers (I · SCOUT through V · APEX) scale dynamically as your player level rises so battles stay rewarding all the way to Lv. 100.\n\nSword Mastery sits at the center of combat. Forge five Damascus-steel blades at the Haven Spire Forge—Wind-Fang Katana, Frostbite Nodachi, Crimson Cleaver, Tempest Twin-Blades, and Eclipse Greatsword—and level Mastery from Lv. 1 to Lv. 100 to unlock Crescent Gale [Z], Iaido Flash-Step [X] at Lv. 10, Thousand-Cut Domain [C] at Lv. 25, and Awakened Blade Aura at Lv. 50+. Combine 0.35s Right-Click Deflect Parries (granting a 2x counter-crit), i-frame Shift Dodge-Rolls, rechargeable [R] Aether Healing Flasks, physical 3D bouncing Loot Drops, and Stylish D→SSS Combo Ranks (up to +55% Gold & XP) with Slot [2] Aether Blasters and Slot [3] Elemental Cores (Pyro, Cryo, Volt, Gale, Mythic 2% Void).\n\nPersonalize your Sky-Hunter in real time via the live 3D Wardrobe (6 Armor Palettes, 4 Sculpted 3D Helmet Crests, 7 Scarf/Cape Colors, 6 Visor Eye Glows, and 4 Back Accessories), track threats on your circular tactical radar minimap, unlock Achievements & equippable Hunter Titles, raid the 15-minute Sky-Leviathan World Boss, and back up saves anytime with portable Save Codes.',
    proTips: [
      'Watch each enemy class nameplate and telegraph: flank or use heavy finishers/[Z]/[X] skills to shatter Shield Brutes, tap Shift to Dodge-Roll out of Pyromancer ground AOE rings, and Right-Click Deflect Sniper laser bolts back for massive damage.',
      'Keep your Stylish Combo Rank climbing from D to SSS without getting hit to earn up to +55% bonus Gold and XP on every kill, and press [R] to drink your Aether Healing Flask (refills every 3 kills or on Haven Plaza).',
      'Open the Sky-Hunter Wardrobe (top-left mask icon or Sky-Tailor Mirror on Haven Plaza) to customize your 3D armor palette, Shogun/Valkyrie/Ronin helmet crest, glowing visor, and cape/wings live in real time.',
      'Push Sword Mastery to Lv. 10 for Iaido Flash-Step [X], Lv. 25 for Thousand-Cut Domain [C], and claim Achievements in the Trophies menu for Gold, Free Shard Altar Rolls, and equippable Hunter Title badges.'
    ],
    faqs: [
      {
        question: 'What enemy types and difficulty scaling exist in ShardBound 3D?',
        answer: 'ShardBound 3D features 8 distinct enemy archetypes with unique weapons and AI—Skirmishers, laser-aiming Snipers, frontal-blocking Shield Brutes, blinking Assassins, Halberdiers, AOE Pyromancers, leap-slamming Berserkers, and Void Reavers—plus 2-Phase Enraged Bosses. Dynamic Threat Tiers (I–V) scale enemy HP, damage, speed, and rewards as your player level climbs.'
      },
      {
        question: 'Can I customize my character and replay the tutorial?',
        answer: 'Yes! Click the Wardrobe mask button on the HUD (or visit the Sky-Tailor Mirror on Haven Plaza) for a live 3D preview of 6 Armor Palettes, 4 3D Helmet Crests (Wing-Fin, Shogun Kabuto, Valkyrie Diadem, Ronin Kasa), 7 Scarf/Cape Colors, 6 glowing Visor Colors, and 4 Back Accessories. You can also replay the 5-step Guided Training anytime from Settings.'
      },
      {
        question: 'How do Deflect Parries, Dodge-Rolls, Aether Flasks, and Style Ranks work?',
        answer: 'Press Right Click within 0.35s of a strike or projectile to trigger a golden Deflect Parry (2x counter-crit). Tap Shift (or DODGE on mobile) for an i-frame Dodge-Roll, press R to drink your 3-charge Aether Healing Flask, and chain hits to climb from D to SSS Style Rank for up to +55% Gold and XP.'
      },
      {
        question: 'How do Elemental Cores, Resonance combos, and Save Codes work?',
        answer: 'Roll Pyro, Cryo, Volt, Gale, or Mythic 2% Void Cores at the Shard Altar to trigger Overload Shatter (Cryo + Volt) and Firestorm (Gale + Pyro) Resonance explosions. All progress, customizations, and titles auto-save in localStorage and can be exported or imported anytime via Settings.'
      }
    ],
    tags: ['RPG', 'Anime', 'Sword Mastery', 'Action', '3D', 'WebGL'],
    fallbackControls: {
      desktop: 'W/A/S/D or Arrows move relative to camera, Tap Shift i-frame Dodge-Roll (hold Sprint), Space jump/double-jump, Click-to-Lock or Click-and-Drag orbit camera, Left Click combo / Blaster fire, Right Click 0.35s Deflect Parry / Aim zoom, R Aether Heal Flask, 1/2/3 switch Blade/Blaster/Core, Z/X/C skills, F Sky-Dash/Flight, Q swap Core, E interact, M mute.',
      mobile: 'Rotate device to 16:9 landscape: left-thumb joystick moves, right-side drag orbits camera, bottom-right buttons trigger ATK, PARRY, DODGE, Z, X, C, DASH, and JUMP, top-right Flask pill heals, and top-center pills switch 1/2/3 loadouts.'
    }
  },
  {
    folder: 'Bus 3d',
    slug: 'bus-rush-3d',
    genre: 'Arcade',
    category: 'Arcade',
    orientation: 'adaptive',
    featured: false,
    aspect: '16:9',
    order: 2,
    fallbackTitle: 'Bus Rush 3D',
    fallbackDescription:
      'Drive an open-top passenger bus across elevated sky highways, board commuters, dodge cross-traffic, and reach the arrival plaza.',
    longDescription:
      'Bus Rush 3D puts you in the driver seat of an open-top passenger shuttle racing along elevated sky-highway courses suspended high above the clouds. Each stage challenges you to manage throttle, braking, and snappy lane changes as you pull into bustling roadside stops to load waiting commuters before weaving safely past cross-traffic intersections, construction barriers, and speeding oncoming vehicles.\n\nAcross 50 handcrafted levels, the route architecture escalates from wide sunlit sky ramps to tighter multi-lane overpasses with staggered bus stops and faster traffic patterns. Threading close past moving cars triggers high-reward near-miss coin combos, while delivering your entire passenger crowd cleanly to the arrival plaza earns maximum star ratings.\n\nCoins earned from clean runs, passenger bonuses, and near-miss streaks can be spent inside the Bus Garage to unlock 6 custom procedural 3D bus styles. Every drive saves automatically in your browser so you can pick up your campaign on desktop or mobile at any time without downloads.',
    proTips: [
      'Ease off the gas slightly before tight cross-traffic intersections—a controlled half-second brake saves your full passenger crowd and preserves your arrival bonus.',
      'Line up cleanly with roadside bus stop zones ahead of time so waiting commuters board smoothly without clipping the guardrails.',
      'Aim for controlled near-misses alongside slower cars on wide straightaways to stack bonus coins faster for the Bus Garage.',
      'Tap the horn (H on desktop) as a quick audio cue while approaching busy merges, and practice feathering W/S rather than holding full throttle through blind curves.'
    ],
    faqs: [
      {
        question: 'How many levels and unlockable buses are in Bus Rush 3D?',
        answer: 'Bus Rush 3D includes 50 handcrafted sky-highway levels and 6 procedural custom bus styles that you can unlock in the Bus Garage using coins earned during runs.'
      },
      {
        question: 'What are the best controls for steering in Bus Rush 3D?',
        answer: 'On desktop, hold W or Up Arrow for gas, S or Down Arrow to brake, and use A/D, Left/Right Arrows, or horizontal mouse dragging to change lanes. On mobile, hold the on-screen Gas and Brake pedals while dragging left or right to steer.'
      },
      {
        question: 'How do near-miss bonuses work?',
        answer: 'Passing closely beside moving traffic without colliding awards near-miss coin bonuses that stack onto your stage completion payout at the arrival plaza.'
      },
      {
        question: 'Can I replay earlier levels in Bus Rush 3D?',
        answer: 'Yes. Open the Levels selector from the title or pause menu at any time to revisit completed stages, farm extra coins, or improve your star rating.'
      }
    ],
    fallbackControls: {
      desktop: 'W / Up Arrow to accelerate, S / Down Arrow to brake, A / D or Left / Right Arrows (or drag) to steer, H to honk, P / Esc to pause.',
      mobile: 'Hold Gas and Brake pedals for speed and drag left or right to switch lanes.'
    }
  },
  {
    folder: 'CrownHold',
    slug: 'crownhold',
    genre: 'Strategy',
    category: 'Strategy',
    orientation: 'adaptive',
    featured: false,
    aspect: '16:9',
    order: 3,
    fallbackTitle: 'Crownhold',
    fallbackDescription:
      'Command royal legions in a tactical 3D territory enclosure game. Link castle towers, close triangular loops, and seize rival strongholds.',
    longDescription:
      'Crownhold is a tactical 3D real-time territory strategy game built around supply-line geometry and decisive geometric encirclement. You command the blue royal faction across miniature medieval battlefields dotted with neutral forts and rival Red and Gold strongholds. Dragging from one of your towers to another establishes a live troop lane that continuously dispatches marching soldiers to reinforce allies or besiege enemy garrisons.\n\nWhat elevates Crownhold beyond classic tower-capture games is its signature enclosure mechanic: whenever your connected blue supply lanes form a closed triangular or polygonal loop, a golden enclosure shockwave erupts across the interior, instantly seizing neutral and enemy towers trapped inside your perimeter. Balancing frontline defense while assembling flanking loops turns tight stalemates into sweeping victories.\n\nSpanning 60 progressively tougher campaign battles, Crownhold rewards rapid threat reading and clean lane pruning. Swipe directly across any of your own supply lines to sever it instantly, redirecting garrisons to defend exposed castles or complete a game-winning encirclement.',
    proTips: [
      'Expand toward low-garrison neutral towers in the first three seconds of a battle to establish a wider triangle anchor before Red or Gold factions fortify the center.',
      'Watch for opportunities to close a three-tower loop around an entrenched enemy castle—an enclosure shockwave captures heavily fortified interiors far faster than a frontal siege.',
      'Swipe across redundant supply lanes to sever them immediately so your rear towers stop leaking troops and rebuild defensive garrison counts.',
      'On multi-faction maps, let Red and Gold drain each other along one flank while you silently close a wide enclosure loop around the weakened winner.'
    ],
    faqs: [
      {
        question: 'How does the territory enclosure shockwave work in Crownhold?',
        answer: 'Connect your blue castle towers with supply lanes so they form a closed triangular or multi-sided loop. Closing the perimeter triggers a golden enclosure shockwave that automatically flips towers caught inside the enclosed area.'
      },
      {
        question: 'How do I cancel or redirect a troop supply lane?',
        answer: 'Swipe directly across any active blue supply lane using your mouse or finger to cut it cleanly. The source tower immediately stops sending troops along that path and begins regenerating its garrison.'
      },
      {
        question: 'How many campaign battles are included in Crownhold?',
        answer: 'Crownhold features 60 handcrafted tactical campaign battles introducing neutral forts, choke points, and rival Red and Gold AI factions.'
      },
      {
        question: 'Does Crownhold save my campaign progress automatically?',
        answer: 'Yes. Completed battles and campaign unlocks are saved locally in your browser storage automatically after each victory.'
      }
    ],
    fallbackControls: {
      desktop: 'Click and drag between towers to send troops, close loops to capture territory, swipe across a lane to cut it, R to restart, Esc to pause.',
      mobile: 'Touch and drag between towers to deploy supply lanes, close loops to enclose territory, and swipe across your lane to sever it.'
    }
  },
  {
    folder: 'Glacier rush 3d',
    slug: 'glacier-rush-3d',
    genre: 'Runner',
    category: 'Runner',
    orientation: 'adaptive',
    featured: false,
    aspect: '16:9',
    order: 4,
    fallbackTitle: 'Glacier Rush 3D',
    fallbackDescription:
      'Carve down alpine peaks at full speed, dodge pines and boulders, launch off snow ramps, and hold mid-air spins for landing boosts.',
    longDescription:
      'Glacier Rush 3D drops you onto steep, sunlit alpine mountainsides for an endless high-speed downhill sledding run. Carve left and right through dense evergreen groves, jagged granite boulders, and icy chutes as your sled accelerates across dynamically shifting mountain biomes from crisp Alpine Day slopes to twilight ridges.\n\nSpeed and style go hand in hand on every descent. Hitting wooden and snow-packed launch ramps sends your sled soaring above hazards; holding Left Click, Spacebar, or touching the screen while airborne spins your sled through full 360-degree aerial rotations. Releasing right before touchdown aligns your runners for a clean landing turbo boost that surges your speed gauge forward while racking up extra distance.\n\nAlong the slopes, scoop up gleaming coin lines along with Coin Magnet and Nitro Overdrive powerups that pull nearby currency into your path or blast straight down the peak at maximum velocity. Spend accumulated coins in the Sled Garage to unlock new sled designs with distinct silhouettes and chase new personal best distances.',
    proTips: [
      'Release your spin input just before your sled touches the snow—landing misaligned slows your momentum, whereas a clean release triggers a huge turbo boost.',
      'Prioritize Coin Magnet powerups early in a run so you can stay on the safest obstacle-free carving line while still sweeping coins across adjacent lanes.',
      'Aim straight up the center of snow ramps to get maximum hang time, giving yourself room to complete a clean 360-degree spin safely.',
      'Look further down the mountain rather than directly at your sled runners so you can weave around dense pine clusters before high-speed Nitro bursts kick in.'
    ],
    faqs: [
      {
        question: 'How do you perform 360-degree mid-air spins and landing boosts?',
        answer: 'Launch off a snow ramp, then press and hold Left Click, Spacebar, or touch the screen while airborne to spin. Release right before landing to nail a clean touchdown and activate a turbo speed boost.'
      },
      {
        question: 'What powerups appear during runs in Glacier Rush 3D?',
        answer: 'You can collect Coin Magnets, which pull nearby coins toward your sled for several seconds, and Nitro Overdrive, which rockets you downhill at peak speed.'
      },
      {
        question: 'What can I unlock with coins in the Sled Garage?',
        answer: 'Coins collected across all runs are banked permanently in your browser and can be spent in the Sled Garage to unlock new custom sled models.'
      },
      {
        question: 'Does Glacier Rush 3D work in portrait mode on phones?',
        answer: 'Yes. On mobile devices, ZeroFrame automatically expands Glacier Rush 3D to a full-bleed portrait viewport so drag steering and hold-to-spin controls feel effortless.'
      }
    ],
    fallbackControls: {
      desktop: 'Move mouse or press A / D or Left / Right Arrows to steer; hold Left Click or Spacebar mid-air to spin and release before landing.',
      mobile: 'Drag left or right to carve down the mountain and press and hold while airborne to spin before releasing for a boost.'
    }
  },
  {
    folder: 'mochi-cat-dance',
    slug: 'mochi-cat-dance',
    genre: 'Rhythm',
    category: 'Rhythm',
    orientation: 'adaptive',
    featured: false,
    aspect: '16:9',
    order: 5,
    fallbackTitle: 'Mochi Cat Dance',
    fallbackDescription:
      'Tap four rhythm lanes on the beat with an expressive 3D chibi cat, stack Fever multipliers, and unlock playful wardrobe accessories.',
    longDescription:
      'Mochi Cat Dance brings cozy desk-stage choreography and crisp four-lane rhythm gameplay together in a charming 3D musical arcade experience. Watch your adorable chibi cat react in real time with paw waves, joyful hops, and expressive spins as you tap each falling beat marker right when it crosses the target rings.\n\nPrecision timing is rewarded at every measure. Stringing together Perfect and Great hits builds your streak counter, rains down payday coins and lucky envelopes, and charges the Fever gauge. Once Fever activates, every note earns 2x coin multipliers and lights up the desk stage with celebratory motion across 30 structured tempo stages plus an Endless Beat mode for high-score chasers.\n\nAll earned payday coins can be spent in the 3D Wardrobe to unlock and equip 6 playful accessories for your dancer. With crisp synthesized audio and instant touch or keyboard response, Mochi Cat Dance plays smoothly on laptops, desktop keyboards, and mobile touchscreens alike.',
    proTips: [
      'Focus your eyes slightly above the target rings rather than at the very top of the lane so your hands lock onto the exact beat cadence.',
      'Protect your streak during slower opening measures to trigger Fever Mode early—activating Fever during dense choruses dramatically increases payday coin yields.',
      'On desktop, rest your fingers on A, S, D, and Spacebar (or the four Arrow Keys) so each of the four gesture lanes has a dedicated finger with zero travel time.',
      'Use Endless Beat mode once you master the tempo patterns to build huge coin payouts quickly and unlock all 6 Wardrobe accessories.'
    ],
    faqs: [
      {
        question: 'Which keys control the four beat lanes on desktop?',
        answer: 'You can press A, S, D, and W or Spacebar—or use the four Arrow Keys—in time with the incoming markers. Press P or Esc at any time to pause.'
      },
      {
        question: 'How does Fever Mode work in Mochi Cat Dance?',
        answer: 'Hitting consecutive Perfect and Great notes fills your Fever gauge. When full, Fever Mode activates automatically, awarding 2x coin multipliers while you maintain your rhythm.'
      },
      {
        question: 'How many stages and game modes are included?',
        answer: 'Mochi Cat Dance features 30 progressively faster rhythm stages ranging from relaxed warm-up tempos to energetic beats, plus an Endless Beat mode where you can cash out accumulated coins.'
      },
      {
        question: 'How do I customize my cat dancer?',
        answer: 'Open the Wardrobe menu from the title, pause, or stage-clear screen to spend earned payday coins on 6 unlockable 3D accessories.'
      }
    ],
    fallbackControls: {
      desktop: 'Press A, S, D, W / Spacebar (or Arrow Keys) on the beat; press P or Esc to pause.',
      mobile: 'Tap the four bottom beat pads in time with incoming markers to chain Perfect combos.'
    }
  },
  {
    folder: 'Magnetic nut and bolt',
    slug: 'magnetic-nut-bolt-trail',
    genre: 'Puzzle',
    category: 'Puzzle',
    orientation: 'adaptive',
    featured: false,
    aspect: '16:9',
    order: 6,
    fallbackTitle: 'Magnetic Nut & Bolt Trail',
    fallbackDescription:
      'Steer a magnetic chain of metallic nuts through multiplier and polarity gates, dodge workshop hazards, and thread giant bolts for torque bonuses.',
    longDescription:
      'Magnetic Nut & Bolt Trail blends tactile workshop physics with split-second arithmetic puzzle choices across 120 suspended mechanical tracks. You guide a gleaming, magnetized chain of metallic hex nuts hurtling down elevated steel runways lined with multiplier gates, size calibrators, and magnetic polarity changers.\n\nEvery gate forces an instant decision: weigh additive versus multiplicative gates, calibrate your nut gauge cleanly, and weave your trailing metal links around whirling circular saw blades and heavy workshop crushers that can shear precious nuts off your stack. Keeping your magnetic chain intact requires smooth lateral control—sweeping too sharply can swing the tail end into a hazard even if the lead nut clears it.\n\nSurvive to the end of the workshop course and your remaining stack launches into the finale, spinning rapidly onto giant threaded bolts to rack up massive torque bonuses and coin rewards across 120 escalating stages.',
    proTips: [
      'Always read paired gates two segments ahead: a small addition gate before a x2 multiplier gate yields a far larger nut chain than taking the multiplier first.',
      'Make smooth, early steering adjustments around spinning saw blades—abrupt last-second swerves can whip the back half of a long magnetic chain into the blade.',
      'Pay attention to polarity and size calibrator gates so your stack stays matched for maximum threading bonuses on the giant finish-line bolts.',
      'If a narrow hazard corridor looks risky, staying centered with a slightly smaller intact chain beats losing half your stack to a workshop crusher.'
    ],
    faqs: [
      {
        question: 'How many levels are in Magnetic Nut & Bolt Trail?',
        answer: 'Magnetic Nut & Bolt Trail includes 120 workshop levels featuring escalating gate combinations, saw blades, crushers, and multi-bolt torque finales.'
      },
      {
        question: 'How do I steer the magnetic chain accurately?',
        answer: 'Click and drag horizontally with your mouse or use A/D or Left/Right Arrow keys on desktop. On mobile, touch and drag smoothly anywhere across the screen.'
      },
      {
        question: 'How do torque bonuses at the end of a level work?',
        answer: 'At the finish line, every metallic nut remaining in your magnetic chain threads onto giant workshop bolts, multiplying your final score and coin reward based on stack length and calibration.'
      },
      {
        question: 'Can I mute audio or pause mid-run?',
        answer: 'Yes. Press M on desktop to toggle sound effects or press P / Esc to pause your run at any point.'
      }
    ],
    fallbackControls: {
      desktop: 'Click and drag horizontally or use A / D or Left / Right Arrows to steer; P / Esc to pause, M to mute.',
      mobile: 'Touch and drag left or right anywhere on screen to steer through gates and avoid hazards.'
    }
  }
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function emptyDir(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  fs.mkdirSync(dir, { recursive: true });
}

function copyDirRecursive(src, dest) {
  ensureDir(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function stripExternalSdkTags(html) {
  return html
    .replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*(?:crazygames|poki|gamedistribution|googlesyndication|doubleclick|adservice)[^"']*["'][^>]*>\s*<\/script>\s*/gi, '')
    .replace(/<script\b[^>]*>[\s\S]*?(?:sdk\.crazygames\.com|crazygames-sdk)[\s\S]*?<\/script>\s*/gi, '');
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/<\//g, '<\\/');
}

function generateMonochromeSvgCover(title, genre, index) {
  const num = String(index).padStart(2, '0');
  const safeTitle = escapeXml(title.toUpperCase());
  const safeGenre = escapeXml(genre.toUpperCase());
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
  <rect width="1600" height="900" fill="#09090B"/>
  <rect x="48" y="48" width="1504" height="804" fill="none" stroke="#27272A" stroke-width="2"/>
  <rect x="96" y="96" width="220" height="48" rx="24" fill="#F4F4F5"/>
  <text x="206" y="128" fill="#09090B" font-family="Consolas, Menlo, monospace" font-size="22" font-weight="700" text-anchor="middle" letter-spacing="3">${safeGenre}</text>
  <text x="1504" y="132" fill="#A1A1AA" font-family="Consolas, Menlo, monospace" font-size="24" text-anchor="end" letter-spacing="4">ZF-${num} // 16:9</text>
  <text x="96" y="490" fill="#FFFFFF" font-family="Helvetica Neue, Arial, sans-serif" font-size="88" font-weight="800" letter-spacing="-2">${safeTitle}</text>
  <line x1="96" y1="540" x2="1504" y2="540" stroke="#27272A" stroke-width="2"/>
  <text x="96" y="610" fill="#A1A1AA" font-family="Consolas, Menlo, monospace" font-size="24" letter-spacing="4">ZEROFRAME // STANDALONE WEB EDITION // ZERO ADS</text>
</svg>
`;
}

function generatePlayerPageHtml(game) {
  const pageUrl = `${SITE_URL}/play/${encodeURIComponent(game.slug)}/`;
  const ogImage = `${SITE_URL}/${String(game.cover).replace(/^\/+/, '')}`;
  const safeTitle = escapeHtml(game.title);
  const safeGenre = escapeHtml(game.genre);
  const safeDesc = escapeHtml(game.description);
  const safeDesktop = escapeHtml(game.controls?.desktop || 'Keyboard and mouse controls.');
  const safeMobile = escapeHtml(game.controls?.mobile || 'Touch and drag controls.');
  const safeOrientation = escapeHtml(game.orientation || 'adaptive');

  const longParagraphs = String(game.longDescription || game.description || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const proTips = Array.isArray(game.proTips) ? game.proTips.filter(Boolean) : [];
  const faqs = Array.isArray(game.faqs) ? game.faqs.filter((f) => f && f.question && f.answer) : [];

  const faqJsonLd = faqs.length
    ? `\n    <script type="application/ld+json">\n${safeJsonLd({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer
          }
        }))
      })}\n    </script>`
    : '';

  const tipsSectionHtml = proTips.length
    ? `
        <section class="article-panel" aria-label="${safeTitle} Pro Tips">
          <p class="article-kicker">Strategy &amp; Mastery</p>
          <h2 class="article-heading">${safeTitle} Pro Tips</h2>
          <ol class="tips-grid">
${proTips
  .map(
    (tip, idx) => `            <li class="tip-card">
              <span class="tip-num">${String(idx + 1).padStart(2, '0')}</span>
              <p class="tip-text">${escapeHtml(tip)}</p>
            </li>`
  )
  .join('\n')}
          </ol>
        </section>`
    : '';

  const faqSectionHtml = faqs.length
    ? `
        <section class="article-panel" aria-label="${safeTitle} FAQ">
          <p class="article-kicker">Common Questions</p>
          <h2 class="article-heading">${safeTitle} FAQ</h2>
          <div class="faq-list">
${faqs
  .map(
    (item) => `            <details class="faq-item" open>
              <summary class="faq-question">${escapeHtml(item.question)}</summary>
              <div class="faq-answer">
                <p>${escapeHtml(item.answer)}</p>
              </div>
            </details>`
  )
  .join('\n')}
          </div>
        </section>`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="site-base" content="../../" />
    <meta name="game-slug" content="${escapeHtml(game.slug)}" />
    <meta name="game-orientation" content="${safeOrientation}" />
    <meta name="description" content="${safeDesc}" />
    <meta name="theme-color" content="#09090B" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="ZeroFrame" />
    <meta property="og:title" content="${safeTitle} — Play Free on ZeroFrame" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:url" content="${escapeHtml(pageUrl)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle} — Play Free on ZeroFrame" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
    <link rel="canonical" href="${escapeHtml(pageUrl)}" />
    <title>${safeTitle} — Play Free on ZeroFrame</title>
    <link rel="icon" type="image/svg+xml" href="../../favicon.svg" />
    <link rel="stylesheet" href="../../assets/css/style.css" />${faqJsonLd}
  </head>
  <body class="player-page" data-game-orientation="${safeOrientation}">
    <script>
      (function () {
        var w = window.innerWidth;
        var h = window.innerHeight;
        var isPortrait = h > w;
        var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
        var isTouch = coarse || (!fine && (navigator.maxTouchPoints || 0) > 0);
        var isMobile = isTouch ? (w < 1024 || Math.min(w, h) <= 600 || isPortrait) : (isPortrait ? w <= 900 : Math.min(w, h) <= 500);
        document.body.dataset.deviceMode = isMobile ? 'mobile' : 'desktop';
        document.body.dataset.orientation = isPortrait ? 'portrait' : 'landscape';
        document.body.dataset.gameOrientation = '${safeOrientation}';
      })();
    </script>

    <div id="rotate-overlay" class="rotate-overlay" hidden role="dialog" aria-modal="true" aria-labelledby="rotate-heading">
      <div class="rotate-card">
        <svg class="rotate-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="14" y="6" width="20" height="36" rx="3.5" />
          <circle cx="24" cy="36" r="1.4" fill="currentColor" />
        </svg>
        <p class="rotate-kicker">16:9 WIDESCREEN ARENA</p>
        <h2 id="rotate-heading" class="rotate-heading">Rotate Device to Landscape for 16:9 Combat</h2>
        <p class="rotate-sub">${safeTitle} is built for horizontal 16:9 play with dual-thumb controls.</p>
        <button id="btn-landscape-fs" class="btn btn-primary rotate-cta" type="button">⛶ Enter Fullscreen Landscape</button>
        <a class="btn btn-ghost btn-sm rotate-back" href="../../">← Back to ZeroFrame</a>
      </div>
    </div>

    <div class="mobile-floating-bar" aria-label="Mobile quick controls">
      <a class="floating-pill" href="../../" aria-label="Back to Games">←</a>
      <button
        id="btn-mobile-fullscreen"
        class="floating-pill"
        type="button"
        aria-label="Toggle Fullscreen"
        title="Fullscreen"
      >
        ⛶
      </button>
    </div>

    <header class="site-header">
      <div class="container header-inner">
        <a class="brand" href="../../" aria-label="ZeroFrame Home">
          <img class="brand-logo" src="../../assets/logo.svg" alt="" width="34" height="34" />
          <span class="brand-text">ZEROFRAME</span>
        </a>
        <nav class="header-nav" aria-label="Primary Navigation">
          <a class="header-nav-link" href="../../">Games</a>
          <a class="header-nav-link" href="../../faq/">FAQ</a>
          <a class="header-nav-link" href="../../about/">About</a>
          <a class="header-nav-link" href="../../contact/">Contact</a>
        </nav>
      </div>
    </header>

    <main class="player-main">
      <section class="cinema-shell" aria-label="Game Theater">
        <div id="theater-stage" class="theater-stage">
          <div id="stage-overlay" class="stage-overlay">
            <div class="loading-bar" aria-hidden="true"></div>
            <span id="stage-overlay-text">LOADING ${safeTitle.toUpperCase()}...</span>
          </div>
          <iframe
            id="game-frame"
            class="game-iframe"
            title="${safeTitle} — Playable Build"
            allow="fullscreen; autoplay; gamepad; pointer-lock"
            allowfullscreen
            loading="eager"
          ></iframe>
        </div>

        <div class="theater-bar">
          <div class="theater-bar-left">
            <a class="btn btn-ghost btn-sm" href="../../" title="Back to catalog">← Back</a>
            <h1 id="player-title" class="theater-title">${safeTitle}</h1>
            <span id="player-genre" class="genre-pill">${safeGenre}</span>
          </div>

          <div class="theater-bar-right" role="toolbar" aria-label="Player Controls">
            <button
              id="btn-controls"
              type="button"
              class="btn btn-ghost btn-sm"
              aria-expanded="false"
              aria-controls="controls-drawer"
            >
              Controls
            </button>
            <button
              id="btn-reload"
              type="button"
              class="btn btn-ghost btn-sm"
              title="Reload game"
            >
              ↻ Reload
            </button>
            <button
              id="btn-fullscreen"
              type="button"
              class="btn btn-primary btn-sm"
              title="Toggle fullscreen (F)"
            >
              ⛶ Fullscreen
            </button>
          </div>
        </div>

        <div id="controls-drawer" class="controls-drawer" hidden>
          <div class="drawer-grid">
            <div class="drawer-card">
              <p class="drawer-label">About</p>
              <p id="dossier-desc" class="drawer-text">${safeDesc}</p>
            </div>
            <div class="drawer-card">
              <p class="drawer-label">Desktop Controls</p>
              <p id="controls-desktop" class="drawer-text">${safeDesktop}</p>
            </div>
            <div class="drawer-card">
              <p class="drawer-label">Mobile Controls</p>
              <p id="controls-mobile" class="drawer-text">${safeMobile}</p>
            </div>
          </div>
        </div>
      </section>

      <section class="switcher-section" aria-label="More Games">
        <div class="switcher-head">
          <h2 class="switcher-heading">More Games</h2>
          <a class="btn btn-ghost btn-sm" href="../../">View All</a>
        </div>
        <div id="switcher-strip" class="switcher-strip"></div>
      </section>

      <article class="game-article" aria-label="${safeTitle} Guide and FAQ">
        <section class="article-panel">
          <p class="article-kicker">Game Overview // ${safeGenre}</p>
          <h2 class="article-heading">About ${safeTitle}</h2>
          <div class="article-copy">
${longParagraphs.map((p) => `            <p>${escapeHtml(p)}</p>`).join('\n')}
          </div>
          <div class="article-controls-row">
            <div class="drawer-card">
              <p class="drawer-label">Desktop Controls</p>
              <p class="drawer-text">${safeDesktop}</p>
            </div>
            <div class="drawer-card">
              <p class="drawer-label">Mobile Controls</p>
              <p class="drawer-text">${safeMobile}</p>
            </div>
          </div>
        </section>${tipsSectionHtml}${faqSectionHtml}
      </article>
    </main>

    <footer class="site-footer">
      <div class="container footer-inner">
        <div class="footer-brand">
          <span class="footer-title">ZEROFRAME</span>
          <span class="footer-note">Original instant-play browser games · 100% ad-free</span>
        </div>
        <nav class="footer-nav" aria-label="Footer Links">
          <a href="../../about/">About</a>
          <a href="../../faq/">FAQ</a>
          <a href="../../updates/">Updates</a>
          <a href="../../privacy-policy/">Privacy Policy</a>
          <a href="../../terms/">Terms</a>
          <a href="../../contact/">Contact</a>
        </nav>
      </div>
    </footer>

    <script type="module" src="../../assets/js/player.js"></script>
  </body>
</html>
`;
}

function buildGame(gameDir, slug) {
  const viteBin = path.join(gameDir, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(viteBin)) {
    throw new Error(`Vite binary not found for ${slug} at ${viteBin}`);
  }
  console.log(`\n[BUILD] ${slug} (${gameDir})`);
  execFileSync(process.execPath, [viteBin, 'build', '--base=./', '--mode', 'web'], {
    cwd: gameDir,
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'production' }
  });
}

function readMetadata(gameDir, spec) {
  const metaPath = path.join(gameDir, 'store-assets', 'metadata.json');
  let raw = {};
  if (fs.existsSync(metaPath)) {
    try {
      raw = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    } catch (err) {
      console.warn(`[WARN] Failed to parse ${metaPath}: ${err.message}`);
    }
  }
  const tags = Array.isArray(raw.tags) && raw.tags.length > 0 ? raw.tags : [spec.genre, '3D', 'HTML5'];
  return {
    title: raw.title || spec.fallbackTitle,
    description: raw.description || spec.fallbackDescription,
    longDescription: raw.longDescription || spec.longDescription || raw.description || spec.fallbackDescription,
    proTips: Array.isArray(raw.proTips) && raw.proTips.length > 0 ? raw.proTips : spec.proTips || [],
    faqs: Array.isArray(raw.faqs) && raw.faqs.length > 0 ? raw.faqs : spec.faqs || [],
    tags,
    controls: {
      desktop: raw.controls?.desktop || spec.fallbackControls.desktop,
      mobile: raw.controls?.mobile || spec.fallbackControls.mobile
    }
  };
}

function generateSitemapXml(games, lastmod) {
  const staticUrls = [
    { loc: `${SITE_URL}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${SITE_URL}/faq/`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_URL}/updates/`, changefreq: 'weekly', priority: '0.7' },
    { loc: `${SITE_URL}/about/`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${SITE_URL}/privacy-policy/`, changefreq: 'yearly', priority: '0.4' },
    { loc: `${SITE_URL}/terms/`, changefreq: 'yearly', priority: '0.4' },
    { loc: `${SITE_URL}/contact/`, changefreq: 'monthly', priority: '0.5' }
  ];

  const gameUrls = games
    .filter((g) => !g.hidden)
    .map((g) => ({
      loc: `${SITE_URL}/play/${encodeURIComponent(g.slug)}/`,
      changefreq: 'monthly',
      priority: g.featured ? '0.9' : '0.8'
    }));

  const rows = [...staticUrls, ...gameUrls]
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows}
</urlset>
`;
}

function generateRobotsTxt() {
  return `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
}

function vendorJsZip() {
  const jszipSrc = path.join(ROOT_DIR, 'node_modules', 'jszip', 'dist', 'jszip.min.js');
  if (fs.existsSync(jszipSrc)) {
    ensureDir(VENDOR_OUT_DIR);
    fs.copyFileSync(jszipSrc, path.join(VENDOR_OUT_DIR, 'jszip.min.js'));
    console.log('[VENDOR] Copied jszip.min.js -> public/studio-ops-9x7k/vendor/jszip.min.js');
  } else {
    console.warn('[WARN] node_modules/jszip/dist/jszip.min.js not found. Run npm install first.');
  }
}

function main() {
  console.log(`=== ZeroFrame :: Seeding Games (${SITE_URL}) ===`);
  ensureDir(PUBLIC_DIR);
  ensureDir(GAMES_OUT_DIR);
  ensureDir(PLAY_OUT_DIR);
  ensureDir(COVERS_OUT_DIR);
  ensureDir(DATA_OUT_DIR);

  const today = new Date().toISOString().slice(0, 10);
  const gamesCatalog = [];

  for (const spec of GAME_SOURCES) {
    let record;
    if (spec.standalone) {
      const standaloneIndex = path.join(GAMES_OUT_DIR, spec.slug, 'index.html');
      const standaloneCover = path.join(PUBLIC_DIR, spec.cover);
      if (!fs.existsSync(standaloneIndex)) {
        throw new Error(`Missing standalone game entry: ${standaloneIndex}`);
      }
      if (!fs.existsSync(standaloneCover)) {
        throw new Error(`Missing standalone game cover: ${standaloneCover}`);
      }
      console.log(`\n[STANDALONE] Verified ${spec.slug} (${standaloneIndex})`);
      record = {
        id: spec.slug,
        slug: spec.slug,
        title: spec.fallbackTitle,
        genre: spec.genre,
        category: spec.category || spec.genre,
        orientation: spec.orientation || 'adaptive',
        tags: spec.tags || [spec.genre, '3D', 'WebGL'],
        description: spec.fallbackDescription,
        longDescription: spec.longDescription,
        proTips: spec.proTips || [],
        faqs: spec.faqs || [],
        controls: spec.fallbackControls,
        cover: spec.cover,
        path: `games/${spec.slug}/index.html`,
        aspect: spec.aspect,
        featured: spec.featured,
        hidden: false,
        addedAt: today,
        order: spec.order
      };
    } else {
      const gameDir = path.join(PARENT_DIR, spec.folder);
      if (!fs.existsSync(gameDir)) {
        throw new Error(`Missing sibling game folder: ${gameDir}`);
      }

      buildGame(gameDir, spec.slug);

      const distDir = path.join(gameDir, 'dist');
      const distIndex = path.join(distDir, 'index.html');
      if (!fs.existsSync(distIndex)) {
        throw new Error(`Build did not produce ${distIndex}`);
      }

      const outGameDir = path.join(GAMES_OUT_DIR, spec.slug);
      emptyDir(outGameDir);
      copyDirRecursive(distDir, outGameDir);

      const outIndexPath = path.join(outGameDir, 'index.html');
      const originalHtml = fs.readFileSync(outIndexPath, 'utf8');
      const cleanHtml = stripExternalSdkTags(originalHtml);
      if (/crazygames\.com/i.test(cleanHtml)) {
        throw new Error(`CrazyGames script reference still present in ${outIndexPath}`);
      }
      fs.writeFileSync(outIndexPath, cleanHtml, 'utf8');

      const meta = readMetadata(gameDir, spec);

      const srcCoverPng = path.join(gameDir, 'store-assets', 'cover-16x9.png');
      let coverRelPath;
      if (fs.existsSync(srcCoverPng)) {
        const destCoverPng = path.join(COVERS_OUT_DIR, `${spec.slug}.png`);
        fs.copyFileSync(srcCoverPng, destCoverPng);
        coverRelPath = `assets/covers/${spec.slug}.png`;
        console.log(`[COVER] Copied ${spec.folder}/store-assets/cover-16x9.png -> public/${coverRelPath}`);
      } else {
        const destCoverSvg = path.join(COVERS_OUT_DIR, `${spec.slug}.svg`);
        fs.writeFileSync(destCoverSvg, generateMonochromeSvgCover(meta.title, spec.genre, spec.order), 'utf8');
        coverRelPath = `assets/covers/${spec.slug}.svg`;
        console.log(`[COVER] Generated SVG fallback -> public/${coverRelPath}`);
      }

      record = {
        id: spec.slug,
        slug: spec.slug,
        title: meta.title,
        genre: spec.genre,
        category: spec.category || spec.genre,
        orientation: spec.orientation || 'adaptive',
        tags: meta.tags,
        description: meta.description,
        longDescription: meta.longDescription,
        proTips: meta.proTips,
        faqs: meta.faqs,
        controls: meta.controls,
        cover: coverRelPath,
        path: `games/${spec.slug}/index.html`,
        aspect: spec.aspect,
        featured: spec.featured,
        hidden: false,
        addedAt: today,
        order: spec.order
      };
    }

    const playSlugDir = path.join(PLAY_OUT_DIR, spec.slug);
    ensureDir(playSlugDir);
    fs.writeFileSync(path.join(playSlugDir, 'index.html'), generatePlayerPageHtml(record), 'utf8');
    console.log(`[PLAY]  Generated enriched SEO page public/play/${spec.slug}/index.html`);

    gamesCatalog.push(record);
  }

  const catalogPayload = {
    site: {
      name: 'ZEROFRAME',
      tagline: 'INSTANT BROWSER GAMES // ZERO ADS',
      url: SITE_URL,
      updatedAt: new Date().toISOString()
    },
    genres: ['All', 'RPG', 'Arcade', 'Strategy', 'Runner', 'Rhythm', 'Puzzle'],
    games: gamesCatalog
  };
  const gamesJsonPath = path.join(DATA_OUT_DIR, 'games.json');
  fs.writeFileSync(gamesJsonPath, `${JSON.stringify(catalogPayload, null, 2)}\n`, 'utf8');
  console.log(`\n[DATA] Wrote ${gamesJsonPath} (${gamesCatalog.length} games)`);

  const sitemapPath = path.join(PUBLIC_DIR, 'sitemap.xml');
  fs.writeFileSync(sitemapPath, generateSitemapXml(gamesCatalog, today), 'utf8');
  console.log(`[SEO]  Wrote ${sitemapPath}`);

  const robotsPath = path.join(PUBLIC_DIR, 'robots.txt');
  fs.writeFileSync(robotsPath, generateRobotsTxt(), 'utf8');
  console.log(`[SEO]  Wrote ${robotsPath}`);

  vendorJsZip();

  console.log(`\n=== ZeroFrame seed complete: all ${gamesCatalog.length} games, SEO guides & FAQs ready ===`);
}

main();
