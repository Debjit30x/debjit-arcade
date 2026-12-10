import * as THREE from 'three';
import { BLADES, BLASTERS, CORES } from './config.js';
import {
  createToonMaterial,
  addInkOutline,
  getDamascusSteelTexture,
  getMossyStoneTextureSet,
  getWeatheredWoodTextureSet,
  getGlowRuneTexture
} from './textures.js';

export function createBladeMesh(bladeId, isAwakenedAura = false) {
  const def = BLADES.find((b) => b.id === bladeId) || BLADES[0];
  const group = new THREE.Group();

  const wrapMat = createToonMaterial({ color: 0x1e1b2e });
  const goldMat = createToonMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.35 });
  const damTex = getDamascusSteelTexture(def.damascusBase, def.damascusStreak);
  const bladeMat = new THREE.MeshStandardMaterial({
    map: damTex,
    color: 0xffffff,
    emissive: def.accent,
    emissiveIntensity: isAwakenedAura ? 0.55 : 0.16,
    metalness: 0.72,
    roughness: 0.24
  });

  // Pommel & wrapped tsuka hilt
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), goldMat);
  pommel.position.y = -0.02;
  group.add(pommel);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.36, 8), wrapMat);
  grip.position.y = 0.17;
  group.add(grip);

  // Ornate Tsuba handguard
  const guard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.04, 8),
    isAwakenedAura ? new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.2 }) : goldMat
  );
  guard.position.y = 0.36;
  guard.scale.set(1.25, 1, 0.72);
  group.add(guard);

  // Curved sculpted blade segments per blade archetype
  const isHeavy = bladeId === 'crimson_cleaver' || bladeId === 'eclipse_greatsword';
  const isLong = bladeId === 'frostbite_nodachi' || bladeId === 'eclipse_greatsword';
  const len = isLong ? 1.65 : bladeId === 'tempest_twin_blades' ? 1.12 : 1.32;
  const w = bladeId === 'crimson_cleaver' ? 0.24 : bladeId === 'eclipse_greatsword' ? 0.22 : 0.095;
  const curve = isHeavy ? 0.06 : 0.11;

  const segs = 4;
  const segLen = len / segs;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const segW = w * (1 - t0 * 0.28);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(segW, segLen + 0.02, 0.036), bladeMat);
    mesh.position.set(0, 0.38 + (i + 0.5) * segLen, Math.pow(t1, 1.8) * curve);
    mesh.rotation.x = t0 * curve * 0.85;
    addInkOutline(mesh, 1.07);
    group.add(mesh);
  }

  // Sharp curved kissaki tip
  const tip = new THREE.Mesh(new THREE.ConeGeometry(w * 0.52, 0.32, 4), bladeMat);
  tip.position.set(0, 0.38 + len + 0.14, curve * 1.18);
  tip.rotation.x = curve * 0.95;
  addInkOutline(tip, 1.08);
  group.add(tip);

  // Glowing Awakened Blade Aura (Sword Mastery Lv. 50+)
  if (isAwakenedAura) {
    const auraMat = new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const aura = new THREE.Mesh(new THREE.BoxGeometry(w * 1.65, len + 0.32, 0.11), auraMat);
    aura.position.set(0, 0.38 + (len + 0.2) * 0.5, curve * 0.55);
    group.add(aura);
  }

  return group;
}

export function createSpectralBlade(colorHex = 0x38bdf8) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.85, 4), mat);
  blade.rotation.x = Math.PI * 0.5;
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.08), mat);
  cross.position.z = -0.68;
  grp.add(blade, cross);
  return grp;
}

export function createBlasterMesh(blasterId, isGolden = false) {
  const def = BLASTERS.find((b) => b.id === blasterId) || BLASTERS[0];
  const group = new THREE.Group();

  const bodyMat = createToonMaterial({ color: isGolden ? 0xd97706 : 0x273043 });
  const glowColor = isGolden ? 0xfde047 : def.color;
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.75,
    roughness: 0.2
  });

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.14), bodyMat);
  grip.position.set(0, 0.05, -0.05);
  grip.rotation.x = 0.24;
  addInkOutline(grip, 1.07);
  group.add(grip);

  const barrelLen = blasterId === 'helios_railcannon' || blasterId === 'singularity_rifle' ? 0.98 : blasterId !== 'aether_revolver' ? 0.72 : 0.48;
  const barrelH = blasterId === 'cryo_scattergun' ? 0.19 : 0.14;

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.14, barrelH, barrelLen), bodyMat);
  receiver.position.set(0, 0.22, barrelLen * 0.36);
  addInkOutline(receiver, 1.06);
  group.add(receiver);

  const energyRail = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.055, barrelLen * 0.76), glowMat);
  energyRail.position.set(0, 0.23, barrelLen * 0.4);
  group.add(energyRail);

  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 6), glowMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 0.22, barrelLen * 0.88);
  group.add(muzzle);

  return group;
}

export function createHeroRig() {
  const root = new THREE.Group();

  const tunicMat = createToonMaterial({ color: 0x1f2937 });
  const haoriMat = createToonMaterial({ color: 0xe2e8f0 });
  const armorMat = createToonMaterial({ color: 0x475569 });
  const skinMat = createToonMaterial({ color: 0xfde0c8 });
  const hairMat = createToonMaterial({ color: 0x1e1b4b });
  const scarfMat = createToonMaterial({ color: CORES.pyro.hex, emissive: CORES.pyro.hex, emissiveIntensity: 0.45 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.9 });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Articulated Legs with Greaves & Boots
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.19, 0.82, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.42, 8), tunicMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    addInkOutline(thigh, 1.07);
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.4, 8), armorMat);
    boot.position.y = -0.61;
    boot.castShadow = true;
    addInkOutline(boot, 1.07);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.32), armorMat);
    foot.position.set(0, -0.78, 0.06);
    addInkOutline(foot, 1.07);
    hip.add(thigh, boot, foot);
    return hip;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Upper Torso Pivot (allows dynamic leaning & sword swing twist!)
  const upperPivot = new THREE.Group();
  upperPivot.position.set(0, 0.85, 0);
  bodyPivot.add(upperPivot);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.34, 8), tunicMat);
  waist.position.y = 0.16;
  addInkOutline(waist, 1.06);
  upperPivot.add(waist);

  // Stylish Haori / Coat Tails
  const coatBack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.56, 8, 1, true, Math.PI * 0.55, Math.PI * 0.9), haoriMat);
  coatBack.position.set(0, -0.05, 0);
  upperPivot.add(coatBack);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 0.56, 8), haoriMat);
  chest.position.y = 0.52;
  chest.castShadow = true;
  addInkOutline(chest, 1.055);
  upperPivot.add(chest);

  const breastplate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.38), armorMat);
  breastplate.position.set(0, 0.56, 0.03);
  addInkOutline(breastplate, 1.06);
  upperPivot.add(breastplate);

  // Shoulder Pauldrons
  const pauldronGeo = new THREE.ConeGeometry(0.22, 0.36, 5);
  const pauldronL = new THREE.Mesh(pauldronGeo, armorMat);
  pauldronL.position.set(-0.44, 0.75, 0);
  pauldronL.rotation.z = 0.72;
  addInkOutline(pauldronL, 1.08);
  const pauldronR = new THREE.Mesh(pauldronGeo, armorMat);
  pauldronR.position.set(0.44, 0.75, 0);
  pauldronR.rotation.z = -0.72;
  addInkOutline(pauldronR, 1.08);
  upperPivot.add(pauldronL, pauldronR);

  // Articulated Flowing Anime Scarf (3 segments swaying in wind & sprint)
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 6, 12), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.82, 0);
  upperPivot.add(collar);

  const scarfSeg1 = new THREE.Group();
  scarfSeg1.position.set(0, 0.78, -0.24);
  const s1Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.06), scarfMat);
  s1Mesh.position.y = -0.2;
  addInkOutline(s1Mesh, 1.08);
  scarfSeg1.add(s1Mesh);

  const scarfSeg2 = new THREE.Group();
  scarfSeg2.position.set(0, -0.4, 0);
  const s2Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.055), scarfMat);
  s2Mesh.position.y = -0.2;
  addInkOutline(s2Mesh, 1.08);
  scarfSeg2.add(s2Mesh);
  scarfSeg1.add(scarfSeg2);
  upperPivot.add(scarfSeg1);

  // Sculpted Anime Head + Spiky Hair Crest + Glowing Visor
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.08, 0);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), skinMat);
  headMesh.castShadow = true;
  addInkOutline(headMesh, 1.06);
  headPivot.add(headMesh);

  const hairCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.29, 0), hairMat);
  hairCrown.position.set(0, 0.07, -0.04);
  addInkOutline(hairCrown, 1.06);
  headPivot.add(hairCrown);

  // Swept anime hair spikes
  for (let i = -1; i <= 1; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 4), hairMat);
    spike.position.set(i * 0.14, 0.22, -0.18);
    spike.rotation.set(-0.95, 0, -i * 0.35);
    addInkOutline(spike, 1.08);
    headPivot.add(spike);
  }

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.12), visorMat);
  visor.position.set(0, 0.02, 0.21);
  headPivot.add(visor);
  upperPivot.add(headPivot);

  // Articulated Arms + Weapon Mounts
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.45, 0.72, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.36, 7), tunicMat);
    upper.position.y = -0.18;
    upper.castShadow = true;
    addInkOutline(upper, 1.08);
    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.32, 7), armorMat);
    gauntlet.position.y = -0.48;
    addInkOutline(gauntlet, 1.08);
    const mount = new THREE.Group();
    mount.position.set(0, -0.64, 0.06);
    mount.rotation.x = Math.PI * 0.5;
    pivot.add(upper, gauntlet, mount);
    return { pivot, mount };
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  upperPivot.add(leftArm.pivot, rightArm.pivot);

  // Celestial Flight Wings (for Gale True Sky-Flight / Awakened jump)
  const wingsGroup = new THREE.Group();
  wingsGroup.position.set(0, 0.58, -0.26);
  wingsGroup.visible = false;
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x34d399, emissiveIntensity: 1.5, transparent: true, opacity: 0.85 });
  const leftWing = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.55, 4), wingMat);
  leftWing.rotation.z = Math.PI * 0.44;
  leftWing.position.set(-0.78, 0.14, -0.05);
  const rightWing = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.55, 4), wingMat);
  rightWing.rotation.z = -Math.PI * 0.44;
  rightWing.position.set(0.78, 0.14, -0.05);
  wingsGroup.add(leftWing, rightWing);
  upperPivot.add(wingsGroup);

  // Core Awakening Orbiting Halo
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.045, 6, 18),
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.8 })
  );
  halo.position.set(0, 1.05, -0.32);
  halo.visible = false;
  upperPivot.add(halo);

  // Timed Deflect Parry Golden Arc
  const parryShield = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 1.25, 18, 1, -Math.PI * 0.45, Math.PI * 0.9),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })
  );
  parryShield.position.set(0, 1.22, 0.72);
  parryShield.visible = false;
  root.add(parryShield);

  root.userData = {
    bodyPivot,
    upperPivot,
    leftLeg,
    rightLeg,
    leftArmPivot: leftArm.pivot,
    rightArmPivot: rightArm.pivot,
    weaponMount: rightArm.mount,
    offhandMount: leftArm.mount,
    scarfMat,
    visorMat,
    scarfSeg1,
    scarfSeg2,
    wingsGroup,
    halo,
    parryShield
  };

  return root;
}

export function createAfterimageGhost(pos, yaw, colorHex = 0x34d399) {
  const grp = new THREE.Group();
  grp.position.copy(pos);
  grp.rotation.y = yaw;
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 1.0, 8), mat);
  torso.position.y = 1.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), mat);
  head.position.y = 1.88;
  const slashStreak = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.9, 4), mat);
  slashStreak.rotation.x = Math.PI * 0.5;
  slashStreak.position.set(0.4, 1.25, 0.85);
  grp.add(torso, head, slashStreak);
  return { group: grp, mat };
}

const ENEMY_PALETTES = {
  sky_bandit: { primary: 0x991b1b, cloth: 0x27272a, accent: 0xf97316, scale: 1.0 },
  captain_vane: { primary: 0x7f1d1d, cloth: 0x18181b, accent: 0xfbbf24, scale: 1.52 },
  glacier_raider: { primary: 0x0369a1, cloth: 0x1e293b, accent: 0x7dd3fc, scale: 1.08 },
  frost_warden: { primary: 0x0c4a6e, cloth: 0x0f172a, accent: 0x38bdf8, scale: 1.72 },
  ash_marauder: { primary: 0x44403c, cloth: 0x1c1917, accent: 0xf97316, scale: 1.12 },
  ignis_colossus: { primary: 0x7c2d12, cloth: 0x1c1917, accent: 0xfbbf24, scale: 1.88 },
  void_knight: { primary: 0x312e81, cloth: 0x0f172a, accent: 0xc084fc, scale: 1.16 },
  archon_malakor: { primary: 0x1e1b4b, cloth: 0x09090b, accent: 0xe879f9, scale: 2.0 }
};

export function createEnemyRig(type, isBoss = false) {
  const pal = ENEMY_PALETTES[type] || ENEMY_PALETTES.sky_bandit;
  const s = pal.scale;
  const root = new THREE.Group();

  const bodyMat = createToonMaterial({ color: pal.primary });
  const clothMat = createToonMaterial({ color: pal.cloth });
  const accentMat = new THREE.MeshStandardMaterial({
    color: pal.accent,
    emissive: pal.accent,
    emissiveIntensity: isBoss ? 1.1 : 0.45,
    roughness: 0.35
  });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * s, 0.11 * s, 0.72 * s, 7), clothMat);
  leftLeg.position.set(-0.2 * s, 0.36 * s, 0);
  addInkOutline(leftLeg, 1.07);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.2 * s;
  bodyPivot.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38 * s, 0.27 * s, 0.86 * s, 8), bodyMat);
  torso.position.y = 1.12 * s;
  torso.castShadow = true;
  addInkOutline(torso, 1.06);
  bodyPivot.add(torso);

  const pauldronL = new THREE.Mesh(new THREE.ConeGeometry(0.24 * s, 0.46 * s, 5), accentMat);
  pauldronL.position.set(-0.48 * s, 1.52 * s, 0);
  pauldronL.rotation.z = 0.65;
  addInkOutline(pauldronL, 1.07);
  const pauldronR = pauldronL.clone();
  pauldronR.position.x = 0.48 * s;
  pauldronR.rotation.z = -0.65;
  bodyPivot.add(pauldronL, pauldronR);

  const headMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 * s, 0), clothMat);
  headMesh.position.set(0, 1.84 * s, 0);
  headMesh.castShadow = true;
  addInkOutline(headMesh, 1.06);
  bodyPivot.add(headMesh);

  const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.38 * s, 0.09 * s, 0.14 * s), accentMat);
  eyes.position.set(0, 1.86 * s, 0.24 * s);
  bodyPivot.add(eyes);

  if (isBoss) {
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.24 * s, 0), accentMat);
    crown.position.set(0, 2.38 * s, 0);
    bodyPivot.add(crown);
  }

  const weapon = new THREE.Mesh(
    new THREE.BoxGeometry(0.12 * s, 1.1 * s, 0.05 * s),
    new THREE.MeshStandardMaterial({ map: getDamascusSteelTexture('#e2e8f0', '#475569'), emissive: pal.accent, emissiveIntensity: 0.4 })
  );
  weapon.position.set(0.55 * s, 1.28 * s, 0.42 * s);
  weapon.rotation.x = Math.PI * 0.34;
  addInkOutline(weapon, 1.08);
  bodyPivot.add(weapon);

  // Cryo Frozen Crystal Block Overlay
  const iceBlock = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.32 * s, 0),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.52,
      flatShading: true
    })
  );
  iceBlock.scale.set(0.85, 1.45, 0.85);
  iceBlock.position.y = 1.18 * s;
  iceBlock.visible = false;
  root.add(iceBlock);

  // Gale Cyclone Ring Overlay
  const galeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95 * s, 0.08 * s, 5, 14),
    new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true })
  );
  galeRing.rotation.x = Math.PI / 2;
  galeRing.position.y = 1.05 * s;
  galeRing.visible = false;
  root.add(galeRing);

  // Parry Stun Halo
  const stunRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45 * s, 0.06 * s, 5, 12),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  stunRing.rotation.x = Math.PI / 2;
  stunRing.position.y = 2.45 * s;
  stunRing.visible = false;
  root.add(stunRing);

  root.userData = {
    bodyPivot,
    torso,
    headMesh,
    leftLeg,
    rightLeg,
    weapon,
    iceBlock,
    galeRing,
    stunRing,
    scale: s,
    headRadius: 0.56 * s,
    bodyMat,
    accentMat
  };

  return root;
}

export function createSkyLeviathan() {
  const group = new THREE.Group();
  const segments = [];
  const headMat = createToonMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55 });
  const segMat = createToonMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.35 });
  const finMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.55 });

  const head = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.OctahedronGeometry(2.8, 0), headMat);
  skull.scale.set(1.0, 0.85, 1.48);
  addInkOutline(skull, 1.04);
  head.add(skull);

  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.4, 5), finMat);
  hornL.position.set(-1.3, 1.85, -1.2);
  hornL.rotation.set(-0.6, 0, 0.35);
  const hornR = hornL.clone();
  hornR.position.x = 1.3;
  hornR.rotation.z = -0.35;
  head.add(hornL, hornR);

  group.add(head);
  segments.push(head);

  for (let i = 1; i < 14; i++) {
    const t = 1 - i / 15;
    const segGroup = new THREE.Group();
    const radius = Math.max(0.75, 2.35 * t);
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 0), segMat);
    addInkOutline(body, 1.04);
    segGroup.add(body);

    if (i % 2 === 1) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.45, radius * 1.45, 4), finMat);
      fin.position.y = radius * 1.1;
      segGroup.add(fin);
    }
    segGroup.position.z = -i * 2.9;
    group.add(segGroup);
    segments.push(segGroup);
  }

  group.userData = {
    segments,
    headMesh: skull,
    headRadius: 3.4
  };
  return group;
}

export function createNpcProp(type) {
  const group = new THREE.Group();
  const stone = getMossyStoneTextureSet('#7c8794');
  const wood = getWeatheredWoodTextureSet();
  const stoneMat = createToonMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.1 });
  const woodMat = createToonMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.09 });

  if (type === 'quest_board') {
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.7, 0.26), woodMat);
    postL.position.set(-1.25, 1.35, 0);
    const postR = postL.clone();
    postR.position.x = 1.25;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.8, 4), createToonMaterial({ color: 0x334155 }));
    roof.rotation.y = Math.PI * 0.25;
    roof.position.set(0, 3.0, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.55, 0.18), woodMat);
    board.position.set(0, 1.75, 0);
    const exclam = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 0),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.75 })
    );
    exclam.position.set(0, 3.75, 0);
    group.add(postL, postR, roof, board, exclam);
    group.userData.bobMesh = exclam;
  } else if (type === 'shard_altar') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 0.72, 8), stoneMat);
    base.position.y = 0.36;
    const rune = new THREE.Mesh(
      new THREE.CircleGeometry(2.7, 24),
      new THREE.MeshBasicMaterial({ map: getGlowRuneTexture('#38bdf8'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    rune.rotation.x = -Math.PI / 2;
    rune.position.y = 0.08;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.96, 0),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.65 })
    );
    crystal.position.y = 2.25;
    addInkOutline(crystal, 1.05);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.08, 6, 18),
      new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 1.45 })
    );
    ring.position.y = 2.25;
    group.add(base, rune, crystal, ring);
    group.userData.spinMesh = crystal;
    group.userData.ringMesh = ring;
  } else if (type === 'armory') {
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.2, 1.6), stoneMat);
    hearth.position.y = 0.6;
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.56, 0.66), createToonMaterial({ color: 0x64748b }));
    anvil.position.set(0, 1.46, 0.15);
    addInkOutline(anvil, 1.06);
    const ember = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xf97316, emissiveIntensity: 1.9 })
    );
    ember.position.set(0, 2.35, 0);
    const displayBlade = createBladeMesh('wind_fang_katana', true);
    displayBlade.position.set(1.15, 1.25, 0);
    displayBlade.rotation.z = -0.22;
    group.add(hearth, anvil, ember, displayBlade);
    group.userData.bobMesh = ember;
  } else if (type === 'stat_npc') {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.96, 2.35, 8), stoneMat);
    pillar.position.y = 1.18;
    const orb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 1.65 })
    );
    orb.position.y = 2.9;
    group.add(pillar, orb);
    group.userData.bobMesh = orb;
  } else if (type === 'daily_chest') {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.65, 0.35, 8), stoneMat);
    plinth.position.y = 0.18;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.85, 1.05), woodMat);
    base.position.y = 0.78;
    addInkOutline(base, 1.05);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.24, 1.12), createToonMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45 }));
    trim.position.y = 1.22;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.9 })
    );
    gem.position.y = 2.05;
    group.add(plinth, base, trim, gem);
    group.userData.bobMesh = gem;
  }

  return group;
}
