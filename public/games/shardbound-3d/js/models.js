import * as THREE from 'three';
import { BLADES, BLASTERS, CORES } from './config.js';

function flatMat(color, emissive = 0x000000, emissiveIntensity = 0, metalness = 0.25, roughness = 0.55) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    metalness,
    roughness,
    flatShading: true
  });
}

export function createBladeMesh(bladeId, isGoldenTrail = false) {
  const def = BLADES.find((b) => b.id === bladeId) || BLADES[0];
  const group = new THREE.Group();

  const hiltMat = flatMat(0x27272a, 0x000000, 0, 0.6, 0.4);
  const goldMat = flatMat(0xfbbf24, 0xf59e0b, 0.65, 0.8, 0.2);
  const edgeColor = isGoldenTrail ? 0xfbbf24 : def.color;
  const edgeEmissive = isGoldenTrail ? 0xf59e0b : def.accent;
  const bladeMat = flatMat(edgeColor, edgeEmissive, isGoldenTrail ? 0.75 : 0.35, 0.7, 0.25);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.34, 6), hiltMat);
  grip.position.y = 0.14;
  group.add(grip);

  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.06, 0.14),
    isGoldenTrail ? goldMat : flatMat(def.accent, def.accent, 0.3)
  );
  guard.position.y = 0.33;
  group.add(guard);

  if (bladeId === 'eclipse_scythe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.9, 6), hiltMat);
    shaft.position.y = 1.02;
    group.add(shaft);
    const scytheBlade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 4), bladeMat);
    scytheBlade.rotation.z = -Math.PI * 0.62;
    scytheBlade.position.set(0.42, 1.78, 0);
    group.add(scytheBlade);
  } else if (bladeId === 'glacier_claymore' || bladeId === 'solar_odachi') {
    const len = bladeId === 'solar_odachi' ? 1.55 : 1.35;
    const width = bladeId === 'glacier_claymore' ? 0.2 : 0.13;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(width, len, 0.05), bladeMat);
    blade.position.y = 0.36 + len * 0.5;
    group.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(width * 0.68, 0.26, 4), bladeMat);
    tip.position.y = 0.36 + len + 0.12;
    group.add(tip);
  } else {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.15, 0.038), bladeMat);
    blade.position.y = 0.92;
    group.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.22, 4), bladeMat);
    tip.position.y = 1.58;
    group.add(tip);
  }

  return group;
}

export function createBlasterMesh(blasterId, isGoldenTrail = false) {
  const def = BLASTERS.find((b) => b.id === blasterId) || BLASTERS[0];
  const group = new THREE.Group();

  const bodyMat = flatMat(isGoldenTrail ? 0xf59e0b : 0x1e293b, isGoldenTrail ? 0x78350f : 0x000000, isGoldenTrail ? 0.35 : 0, 0.7, 0.35);
  const glowMat = flatMat(isGoldenTrail ? 0xfde047 : def.color, isGoldenTrail ? 0xf59e0b : def.color, 0.85, 0.3, 0.2);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.13), bodyMat);
  grip.position.set(0, 0.06, -0.05);
  grip.rotation.x = 0.24;
  group.add(grip);

  const isLong = blasterId !== 'aether_revolver';
  const barrelLen = blasterId === 'helios_railcannon' || blasterId === 'singularity_rifle' ? 0.95 : isLong ? 0.68 : 0.44;
  const barrelH = blasterId === 'cryo_scattergun' ? 0.18 : 0.13;

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.13, barrelH, barrelLen), bodyMat);
  receiver.position.set(0, 0.2, barrelLen * 0.35);
  group.add(receiver);

  const coreStrip = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.05, barrelLen * 0.72), glowMat);
  coreStrip.position.set(0, 0.21, barrelLen * 0.38);
  group.add(coreStrip);

  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 6), glowMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 0.2, barrelLen * 0.85);
  group.add(muzzle);

  return group;
}

export function createHeroRig() {
  const root = new THREE.Group();

  const armorMat = flatMat(0x1e293b, 0x000000, 0, 0.45, 0.45);
  const trimMat = flatMat(0x94a3b8, 0x000000, 0, 0.7, 0.3);
  const scarfMat = flatMat(CORES.pyro.hex, CORES.pyro.hex, 0.45, 0.1, 0.6);
  const visorMat = flatMat(0x38bdf8, 0x38bdf8, 1.0, 0.2, 0.2);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Legs
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.26), armorMat);
  leftLeg.position.set(-0.18, 0.36, 0);
  leftLeg.castShadow = true;
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.26), armorMat);
  rightLeg.position.set(0.18, 0.36, 0);
  rightLeg.castShadow = true;
  bodyPivot.add(rightLeg);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.84, 0.4), armorMat);
  torso.position.set(0, 1.14, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.44), trimMat);
  chestPlate.position.set(0, 1.24, 0.02);
  bodyPivot.add(chestPlate);

  // Flowing elemental scarf
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 6, 10), scarfMat);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.set(0, 1.56, 0);
  bodyPivot.add(scarfCollar);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.07), scarfMat);
  scarfTail.position.set(0, 1.25, -0.34);
  scarfTail.rotation.x = 0.42;
  bodyPivot.add(scarfTail);

  // Head + Visor
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), armorMat);
  head.position.set(0, 1.88, 0);
  head.castShadow = true;
  bodyPivot.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.16), visorMat);
  visor.position.set(0, 1.89, 0.23);
  bodyPivot.add(visor);

  // Arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.46, 1.44, 0);
  const leftArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.64, 0.22), armorMat);
  leftArmMesh.position.y = -0.26;
  leftArmMesh.castShadow = true;
  leftArmPivot.add(leftArmMesh);
  const offhandMount = new THREE.Group();
  offhandMount.position.set(0, -0.52, 0.06);
  offhandMount.rotation.x = Math.PI / 2;
  leftArmPivot.add(offhandMount);
  bodyPivot.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.46, 1.44, 0);
  const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.64, 0.22), armorMat);
  rightArmMesh.position.y = -0.26;
  rightArmMesh.castShadow = true;
  rightArmPivot.add(rightArmMesh);
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.52, 0.06);
  weaponMount.rotation.x = Math.PI / 2;
  rightArmPivot.add(weaponMount);
  bodyPivot.add(rightArmPivot);

  // Flight Wings (visible during Gale True Sky-Flight / Awakened jump)
  const wingsGroup = new THREE.Group();
  wingsGroup.position.set(0, 1.35, -0.25);
  wingsGroup.visible = false;
  const wingMat = flatMat(0x34d399, 0x34d399, 0.85, 0.2, 0.3);
  const leftWing = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 4), wingMat);
  leftWing.rotation.z = Math.PI * 0.42;
  leftWing.position.set(-0.68, 0.12, -0.05);
  const rightWing = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 4), wingMat);
  rightWing.rotation.z = -Math.PI * 0.42;
  rightWing.position.set(0.68, 0.12, -0.05);
  wingsGroup.add(leftWing, rightWing);
  bodyPivot.add(wingsGroup);

  // Core Awakening Halo
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.04, 6, 16),
    flatMat(0xfbbf24, 0xf59e0b, 0.9, 0.8, 0.2)
  );
  halo.position.set(0, 1.78, -0.26);
  halo.visible = false;
  bodyPivot.add(halo);

  // Parry Shield Dome
  const parryShield = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.25, 1),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      wireframe: true,
      transparent: true,
      opacity: 0.72
    })
  );
  parryShield.position.set(0, 1.1, 0.25);
  parryShield.visible = false;
  root.add(parryShield);

  root.userData = {
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArmPivot,
    rightArmPivot,
    weaponMount,
    offhandMount,
    scarfMat,
    visorMat,
    scarfTail,
    wingsGroup,
    wingMat,
    halo,
    parryShield
  };

  return root;
}

const ENEMY_PALETTES = {
  sky_bandit: { primary: 0xb91c1c, accent: 0xf97316, scale: 1.0, hasGun: false },
  captain_vane: { primary: 0x7f1d1d, accent: 0xfbbf24, scale: 1.55, hasGun: true },
  glacier_raider: { primary: 0x0369a1, accent: 0x7dd3fc, scale: 1.08, hasGun: true },
  frost_warden: { primary: 0x0c4a6e, accent: 0x38bdf8, scale: 1.72, hasGun: false },
  ash_marauder: { primary: 0x44403c, accent: 0xf97316, scale: 1.12, hasGun: true },
  ignis_colossus: { primary: 0x7c2d12, accent: 0xfbbf24, scale: 1.9, hasGun: false },
  void_knight: { primary: 0x312e81, accent: 0xc084fc, scale: 1.16, hasGun: true },
  archon_malakor: { primary: 0x1e1b4b, accent: 0xe879f9, scale: 2.0, hasGun: true }
};

export function createEnemyRig(type, isBoss = false) {
  const pal = ENEMY_PALETTES[type] || ENEMY_PALETTES.sky_bandit;
  const s = pal.scale;
  const root = new THREE.Group();

  const bodyMat = flatMat(pal.primary, 0x000000, 0, 0.35, 0.5);
  const accentMat = flatMat(pal.accent, pal.accent, isBoss ? 0.5 : 0.2, 0.5, 0.35);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.75 * s, 0.9 * s, 0.45 * s), bodyMat);
  torso.position.y = 1.15 * s;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const shoulderL = new THREE.Mesh(new THREE.ConeGeometry(0.24 * s, 0.42 * s, 4), accentMat);
  shoulderL.position.set(-0.5 * s, 1.56 * s, 0);
  shoulderL.rotation.z = 0.55;
  bodyPivot.add(shoulderL);

  const shoulderR = shoulderL.clone();
  shoulderR.position.x = 0.5 * s;
  shoulderR.rotation.z = -0.55;
  bodyPivot.add(shoulderR);

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24 * s, 0.68 * s, 0.25 * s), bodyMat);
  leftLeg.position.set(-0.2 * s, 0.34 * s, 0);
  bodyPivot.add(leftLeg);

  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.2 * s;
  bodyPivot.add(rightLeg);

  const headMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34 * s, 0), accentMat);
  headMesh.position.set(0, 1.88 * s, 0);
  headMesh.castShadow = true;
  bodyPivot.add(headMesh);

  if (isBoss) {
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 * s, 0), flatMat(0xfbbf24, 0xf59e0b, 0.7));
    crown.position.set(0, 2.38 * s, 0);
    bodyPivot.add(crown);
  }

  const weapon = new THREE.Mesh(
    new THREE.BoxGeometry(0.14 * s, 0.95 * s, 0.14 * s),
    flatMat(0xe2e8f0, pal.accent, 0.45)
  );
  weapon.position.set(0.55 * s, 1.28 * s, 0.35 * s);
  weapon.rotation.x = Math.PI * 0.32;
  bodyPivot.add(weapon);

  // Cryo Frozen Crystal Block Overlay
  const iceBlock = new THREE.Mesh(
    new THREE.BoxGeometry(1.35 * s, 2.25 * s, 1.35 * s),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.48,
      flatShading: true
    })
  );
  iceBlock.position.y = 1.15 * s;
  iceBlock.visible = false;
  root.add(iceBlock);

  // Gale Cyclone Ring Overlay
  const galeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95 * s, 0.08 * s, 5, 12),
    new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true })
  );
  galeRing.rotation.x = Math.PI / 2;
  galeRing.position.y = 1.0 * s;
  galeRing.visible = false;
  root.add(galeRing);

  // Parry Stun Ring
  const stunRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45 * s, 0.05 * s, 5, 10),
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
  const headMat = flatMat(0x38bdf8, 0x0284c7, 0.65, 0.5, 0.3);
  const segMat = flatMat(0x0ea5e9, 0x0369a1, 0.45, 0.4, 0.35);
  const finMat = flatMat(0xfde047, 0xf59e0b, 0.8, 0.5, 0.25);

  const head = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.OctahedronGeometry(2.8, 0), headMat);
  skull.scale.set(1.0, 0.85, 1.45);
  head.add(skull);

  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.2, 4), finMat);
  hornL.position.set(-1.3, 1.8, -1.2);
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
    segGroup.add(body);

    if (i % 2 === 1) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.45, radius * 1.4, 4), finMat);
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

  if (type === 'quest_board') {
    const postMat = flatMat(0x78350f, 0x000000, 0, 0.2, 0.7);
    const boardMat = flatMat(0x1e293b, 0x0f172a, 0.2);
    const goldMat = flatMat(0xfbbf24, 0xf59e0b, 0.85);
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.4, 0.24), postMat);
    postL.position.set(-1.1, 1.2, 0);
    const postR = postL.clone();
    postR.position.x = 1.1;
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 0.18), boardMat);
    board.position.set(0, 1.65, 0);
    const exclam = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), goldMat);
    exclam.position.set(0, 3.0, 0);
    group.add(postL, postR, board, exclam);
    group.userData.bobMesh = exclam;
  } else if (type === 'shard_altar') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.0, 0.65, 6), flatMat(0x334155));
    base.position.y = 0.32;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 0),
      flatMat(0x38bdf8, 0x0ea5e9, 0.85, 0.4, 0.2)
    );
    crystal.position.y = 2.0;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.25, 0.08, 6, 16),
      flatMat(0xc084fc, 0xa855f7, 0.7)
    );
    ring.position.y = 2.0;
    group.add(base, crystal, ring);
    group.userData.spinMesh = crystal;
    group.userData.ringMesh = ring;
  } else if (type === 'armory') {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 1.4), flatMat(0x3f3f46));
    stone.position.y = 0.5;
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.65), flatMat(0x94a3b8, 0x000000, 0, 0.8, 0.3));
    anvil.position.y = 1.28;
    const forgeGlow = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 0),
      flatMat(0xf97316, 0xea580c, 0.9)
    );
    forgeGlow.position.set(0, 2.15, 0);
    group.add(stone, anvil, forgeGlow);
    group.userData.bobMesh = forgeGlow;
  } else if (type === 'stat_npc') {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.9, 2.2, 6), flatMat(0x1e293b));
    pillar.position.y = 1.1;
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), flatMat(0x34d399, 0x10b981, 0.85));
    orb.position.y = 2.75;
    group.add(pillar, orb);
    group.userData.bobMesh = orb;
  } else if (type === 'daily_chest') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 1.05), flatMat(0x78350f));
    base.position.y = 0.42;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.22, 1.12), flatMat(0xfbbf24, 0xf59e0b, 0.5));
    trim.position.y = 0.88;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), flatMat(0xfde047, 0xf59e0b, 0.95));
    gem.position.y = 1.65;
    group.add(base, trim, gem);
    group.userData.bobMesh = gem;
  }

  return group;
}
