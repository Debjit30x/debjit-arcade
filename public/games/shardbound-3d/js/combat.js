import * as THREE from 'three';
import {
  ISLANDS,
  BLADES,
  BLASTERS,
  CORES,
  RAID_PLATFORM,
  ENEMY_ARCHETYPES,
  getDifficultyProfile
} from './config.js';
import {
  createEnemyRig,
  createSkyLeviathan,
  createAfterimageGhost,
  createSpectralBlade,
  createLootOrbMesh
} from './models.js';
import { getGlowRuneTexture } from './textures.js';
import { sampleIslandHeight } from './world.js';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _ray = new THREE.Ray();
const _sphere = new THREE.Sphere();

function createCurvedRibbonGeometry(innerR, outerR, arcSpan, segments = 20) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = -arcSpan * 0.5 + t * arcSpan;
    const taper = Math.sin(t * Math.PI);
    const curInner = outerR - (outerR - innerR) * (0.2 + 0.8 * taper);
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    positions.push(sin * curInner, 0, cos * curInner);
    positions.push(sin * outerR, 0, cos * outerR);
    uvs.push(t, 0, t, 1);

    if (i < segments) {
      const b = i * 2;
      indices.push(b, b + 1, b + 3, b, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export class CombatSystem {
  constructor(scene, world, audio, callbacks, initialPlayerLevel = 1) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.cb = callbacks;
    this.playerLevel = Math.max(1, initialPlayerLevel);

    this.enemies = [];
    this.leviathan = null;
    this.projectiles = [];
    this.hazards = [];
    this.lootDrops = [];
    this.effects = [];
    this.particles = [];
    this.domainState = null;

    this.hitStopTimer = 0;
    this.slowMoTimer = 0;
    this.shakeTimer = 0;
    this.shakeAmp = 0;

    this._initPools();
    this._spawnWorldEnemies();
  }

  _initPools() {
    const pGeo = new THREE.OctahedronGeometry(0.18, 0);
    for (let i = 0; i < 160; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({ mesh, mat, vel: new THREE.Vector3(), life: 0, maxLife: 0.4 });
    }
  }

  _applyDifficultyScaling(enemy, playerLevel, resetHpToFull = false) {
    const arch = ENEMY_ARCHETYPES[enemy.archetype] || ENEMY_ARCHETYPES.skirmisher;
    const diff = getDifficultyProfile(playerLevel, enemy.islandUnlockLv);
    const ratio = enemy.maxHp > 0 ? Math.max(0.05, Math.min(1, enemy.hp / enemy.maxHp)) : 1;

    enemy.level = enemy.isBoss
      ? Math.max(enemy.baseLevel, Math.floor(diff.effectiveLv + 4))
      : Math.max(enemy.baseLevel, diff.effectiveLv);
    enemy.maxHp = Math.round(enemy.baseMaxHp * arch.hpMult * diff.hpScale);
    enemy.dmg = Math.round(enemy.baseDmg * arch.dmgMult * diff.dmgScale);
    enemy.gold = Math.round(enemy.baseGold * diff.rewardScale);
    enemy.xp = Math.round(enemy.baseXp * diff.rewardScale);
    enemy.speedScale = diff.speedScale;
    enemy.hp = resetHpToFull || !enemy.aggro ? enemy.maxHp : Math.max(1, Math.round(enemy.maxHp * ratio));
  }

  rescaleEnemiesForLevel(playerLevel) {
    this.playerLevel = Math.max(1, playerLevel);
    for (const enemy of this.enemies) {
      this._applyDifficultyScaling(enemy, this.playerLevel, !enemy.alive);
    }
  }

  _spawnWorldEnemies() {
    for (const isl of ISLANDS) {
      isl.mobSpawns.forEach((sp, idx) => {
        const y = sampleIslandHeight(isl, sp.x, sp.z);
        const archetype = sp.archetype || 'skirmisher';
        this.enemies.push(
          this._createEnemyEntity({
            id: `${isl.mobType}_${idx}`,
            type: isl.mobType,
            archetype,
            name: sp.label || isl.mobLabel,
            baseLevel: isl.mobLevel,
            baseMaxHp: isl.mobHp,
            baseDmg: isl.mobDmg,
            baseGold: isl.mobGold,
            baseXp: isl.mobXp,
            islandId: isl.id,
            islandUnlockLv: isl.unlockLv,
            homeX: sp.x,
            homeY: y,
            homeZ: sp.z,
            isBoss: false,
            respawnDelay: 6.5
          })
        );
      });

      const bossY = sampleIslandHeight(isl, isl.boss.x, isl.boss.z);
      this.enemies.push(
        this._createEnemyEntity({
          id: isl.boss.id,
          type: isl.boss.id,
          archetype: isl.boss.archetype || 'void_reaver',
          name: isl.boss.name,
          baseLevel: isl.boss.level,
          baseMaxHp: isl.boss.hp,
          baseDmg: isl.boss.dmg,
          baseGold: isl.boss.gold,
          baseXp: isl.boss.xp,
          islandId: isl.id,
          islandUnlockLv: isl.unlockLv,
          homeX: isl.boss.x,
          homeY: bossY,
          homeZ: isl.boss.z,
          isBoss: true,
          respawnDelay: 18
        })
      );
    }
  }

  _createEnemyEntity(cfg) {
    const arch = ENEMY_ARCHETYPES[cfg.archetype] || ENEMY_ARCHETYPES.skirmisher;
    const mesh = createEnemyRig(cfg.type, cfg.isBoss, cfg.archetype);
    mesh.position.set(cfg.homeX, cfg.homeY, cfg.homeZ);
    if (cfg.islandId === 'haven') {
      mesh.rotation.y = 0;
    }
    this.scene.add(mesh);

    const entity = {
      ...cfg,
      archetypeTag: arch.tag,
      level: cfg.baseLevel,
      maxHp: cfg.baseMaxHp,
      hp: cfg.baseMaxHp,
      dmg: cfg.baseDmg,
      gold: cfg.baseGold,
      xp: cfg.baseXp,
      speedScale: 1.0,
      mesh,
      vel: new THREE.Vector3(),
      alive: true,
      enraged: false,
      respawnTimer: 0,
      atkCooldown: 0.9 + Math.random() * 0.8,
      specialCd: 2.2 + Math.random() * 1.5,
      windupTimer: 0,
      snipeChargeTimer: 0,
      snipeLaser: null,
      snipeTarget: new THREE.Vector3(),
      stunTimer: 0,
      chillTimer: 0,
      frozenTimer: 0,
      galeTimer: 0,
      burnTimer: 0,
      burnDmg: 0,
      flinchTimer: 0,
      aggro: false
    };
    this._applyDifficultyScaling(entity, this.playerLevel, true);
    return entity;
  }

  spawnLeviathan(playerLevel) {
    if (this.leviathan && this.leviathan.alive) return this.leviathan;
    const mesh = createSkyLeviathan();
    const cx = RAID_PLATFORM.center.x;
    const cy = RAID_PLATFORM.center.y + 7;
    const cz = RAID_PLATFORM.center.z;
    mesh.position.set(cx, cy, cz);
    this.scene.add(mesh);

    const scaledHp = Math.floor(3800 + playerLevel * 220);
    this.leviathan = {
      id: 'sky_leviathan',
      type: 'sky_leviathan',
      archetype: 'void_reaver',
      archetypeTag: 'RAID',
      name: 'Sky-Leviathan (World Raid)',
      level: Math.max(15, playerLevel + 6),
      hp: scaledHp,
      maxHp: scaledHp,
      dmg: 24 + Math.floor(playerLevel * 0.95),
      gold: 1750 + playerLevel * 32,
      xp: 1350 + playerLevel * 45,
      mesh,
      alive: true,
      enraged: false,
      isBoss: true,
      isLeviathan: true,
      orbitAngle: 0,
      atkCooldown: 2.0,
      lifeTimer: 240,
      chillTimer: 0,
      frozenTimer: 0,
      galeTimer: 0,
      stunTimer: 0,
      burnTimer: 0,
      burnDmg: 0,
      flinchTimer: 0,
      vel: new THREE.Vector3()
    };
    this.audio.playLeviathanHorn();
    this.cb.onCallout('⚡ SKY-LEVIATHAN AWAKENS!', 'Click the Raid Banner to warp to the Sky-Sea Raid Ring!', '#38bdf8');
    return this.leviathan;
  }

  despawnLeviathan() {
    if (!this.leviathan) return;
    this.scene.remove(this.leviathan.mesh);
    this.leviathan = null;
  }

  getActiveTargets() {
    const list = this.enemies.filter((e) => e.alive);
    if (this.leviathan && this.leviathan.alive) list.push(this.leviathan);
    return list;
  }

  getNearestQuestTarget(playerPos, activeQuest) {
    const alive = this.enemies.filter((e) => e.alive);
    let pool = [];
    if (activeQuest) {
      if (activeQuest.targetType === 'parry_count') {
        pool = alive.filter((e) => e.islandId === 'haven' && !e.isBoss);
      } else {
        pool = alive.filter((e) => e.type === activeQuest.targetType);
      }
    }
    if (!pool.length) pool = alive.filter((e) => !e.isBoss);
    let best = null;
    let bestD = Infinity;
    for (const e of pool) {
      const d = playerPos.distanceTo(e.mesh.position);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  spawnParticles(pos, colorHex, count = 12, speed = 8.0, scale = 1.0) {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.life > 0) continue;
      p.mesh.visible = true;
      p.mesh.position.copy(pos);
      p.mesh.scale.setScalar(scale);
      p.mat.color.setHex(colorHex);
      p.mat.opacity = 1;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.35) * Math.PI;
      const spd = speed * (0.45 + Math.random() * 0.75);
      p.vel.set(
        Math.cos(theta) * Math.cos(phi) * spd,
        Math.abs(Math.sin(phi)) * spd + 1.8,
        Math.sin(theta) * Math.cos(phi) * spd
      );
      p.maxLife = 0.28 + Math.random() * 0.24;
      p.life = p.maxLife;
      if (++spawned >= count) break;
    }
  }

  _spawnLootDrops(enemy) {
    const basePos = enemy.mesh.position.clone().add(new THREE.Vector3(0, 0.9, 0));
    const goldOrbs = enemy.isBoss ? 5 : 2;
    const bonusPerOrb = Math.max(12, Math.round(enemy.gold * (enemy.isBoss ? 0.14 : 0.22)));

    const pushDrop = (kind, value) => {
      if (this.lootDrops.length > 36) {
        const old = this.lootDrops.shift();
        this.scene.remove(old.mesh);
      }
      const mesh = createLootOrbMesh(kind);
      mesh.position.copy(basePos);
      this.scene.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.6 + Math.random() * 3.2;
      this.lootDrops.push({
        kind,
        value,
        mesh,
        vel: new THREE.Vector3(Math.cos(ang) * spd, 5.5 + Math.random() * 2.5, Math.sin(ang) * spd),
        life: 24.0
      });
    };

    for (let i = 0; i < goldOrbs; i++) pushDrop('gold', bonusPerOrb);
    if (enemy.isBoss || Math.random() < 0.38) pushDrop('heal', 0.22);
    if (enemy.isBoss || Math.random() < 0.28) pushDrop('cooldown', 2.0);
  }

  _spawnGroundHazard(pos, radius, dmg, colorHex = 0xef4444, delay = 0.85) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.14, pos.z);

    const outerRingMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.88, radius, 28), outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;

    const fillMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const fillDisk = new THREE.Mesh(new THREE.CircleGeometry(radius, 28), fillMat);
    fillDisk.rotation.x = -Math.PI / 2;
    fillDisk.scale.setScalar(0.08);

    grp.add(outerRing, fillDisk);
    this.scene.add(grp);

    this.hazards.push({
      mesh: grp,
      fillDisk,
      pos: pos.clone(),
      radius,
      dmg,
      colorHex,
      timer: delay,
      maxDelay: delay
    });
  }

  _spawnCurvedRibbon(origin, yaw, radius, colorHex, stage = 0, isAwakened = false) {
    const mult = isAwakened ? 1.42 : 1.0;
    const outer = radius * mult;
    const inner = outer * (isAwakened ? 0.34 : 0.48);
    const arcSpan = stage === 2 ? Math.PI * 1.75 : Math.PI * 1.15;

    const grp = new THREE.Group();
    grp.position.set(origin.x, origin.y + 1.25, origin.z);
    grp.rotation.order = 'YXZ';
    grp.rotation.y = yaw;

    if (stage === 0) grp.rotation.z = 0.14;
    else if (stage === 1) grp.rotation.z = -0.68;
    else if (stage === 2) grp.rotation.z = 0.04;
    else {
      grp.rotation.z = Math.PI * 0.5;
      grp.position.y += 0.35;
    }

    const matOuter = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const ribbon = new THREE.Mesh(createCurvedRibbonGeometry(inner, outer, arcSpan, 22), matOuter);
    const matCore = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const coreRibbon = new THREE.Mesh(createCurvedRibbonGeometry(outer * 0.72, outer * 0.94, arcSpan * 0.88, 18), matCore);
    grp.add(ribbon, coreRibbon);
    this.scene.add(grp);

    this.effects.push({
      mesh: grp,
      materials: [matOuter, matCore],
      life: 0.24,
      maxLife: 0.24,
      spinSpeed: stage === 2 ? 12 : stage === 0 ? -5.5 : 5.5,
      grow: 0.38
    });
  }

  _spawnShockwaveDecal(origin, colorStr, maxRadius = 6.2, duration = 0.55) {
    const mat = new THREE.MeshBasicMaterial({
      map: getGlowRuneTexture(colorStr),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(origin.x, origin.y + 0.12, origin.z);
    this.scene.add(mesh);
    this.effects.push({ mesh, materials: [mat], life: duration, maxLife: duration, targetScale: maxRadius });
  }

  _spawnRingWave(origin, colorHex, maxRadius = 6.5, duration = 0.38) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 6, 20), mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(origin.x, origin.y + 0.7, origin.z);
    this.scene.add(mesh);
    this.effects.push({ mesh, materials: [mat], life: duration, maxLife: duration, targetScale: maxRadius });
  }

  _spawnBeam(start, end, colorHex, radius = 0.08, life = 0.18) {
    const dist = Math.max(0.2, start.distanceTo(end));
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, dist, 6), mat);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(_v3.set(0, 1, 0), _v2.copy(end).sub(start).normalize());
    this.scene.add(mesh);
    this.effects.push({ mesh, materials: [mat], life, maxLife: life, fadeOnly: true });
  }

  _spawnProjectile({ pos, vel, radius, colorHex, owner, dmg, element = null, piercing = false, crescent = false, life = 2.0 }) {
    let mesh;
    if (crescent) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      mesh = new THREE.Mesh(createCurvedRibbonGeometry(radius * 0.45, radius * 1.65, Math.PI * 0.95, 16), mat);
      mesh.rotation.y = Math.atan2(vel.x, vel.z);
    } else {
      mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(radius, 0),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
    }
    mesh.position.copy(pos);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      vel: vel.clone(),
      radius,
      colorHex,
      owner,
      dmg,
      element,
      piercing,
      crescent,
      life,
      hitIds: new Set()
    });
  }

  _clearSniperLaser(enemy) {
    if (enemy.snipeLaser) {
      this.scene.remove(enemy.snipeLaser);
      enemy.snipeLaser = null;
    }
    enemy.snipeChargeTimer = 0;
  }

  triggerHitStop(dur = 0.045, shake = 0.24, slowMo = 0) {
    this.hitStopTimer = Math.max(this.hitStopTimer, dur);
    this.slowMoTimer = Math.max(this.slowMoTimer, slowMo);
    this.shakeTimer = Math.max(this.shakeTimer, 0.2);
    this.shakeAmp = Math.max(this.shakeAmp, shake);
  }

  _getDamageMult(save, kind) {
    let mult = 1;
    if (kind === 'blade') {
      mult += (save.stats.blade - 1) * 0.1 + (save.bladeMasteryLv - 1) * 0.025;
      if (save.bladeMasteryLv >= 50) mult *= 1.25;
    }
    if (kind === 'blaster') mult += (save.stats.blaster - 1) * 0.1 + (save.blasterMasteryLv - 1) * 0.025;
    if (kind === 'aether') mult += (save.stats.aether - 1) * 0.12 + (save.awakened ? 0.35 : 0);
    if (save.starlightBuffRemaining > 0) mult *= 1.15;
    return mult;
  }

  damageEnemy(enemy, rawDmg, opts = {}) {
    if (!enemy || !enemy.alive) return 0;
    const {
      isCrit = false,
      element = null,
      knockback = null,
      tag = null,
      hitPos = null,
      stagger = 0,
      chill = 0,
      attackerPos = null,
      guardBreak = false,
      fromBurn = false
    } = opts;

    let dmg = rawDmg;
    let blocked = false;

    // Tactical Shield Brute Frontal Block! Flank behind, parry-stun, or use Heavy/Skill/Crimson Cleaver to break!
    if (
      enemy.archetype === 'shield_brute' &&
      !guardBreak &&
      !fromBurn &&
      enemy.stunTimer <= 0 &&
      enemy.frozenTimer <= 0 &&
      attackerPos
    ) {
      const eFwd = _v1.set(Math.sin(enemy.mesh.rotation.y), 0, Math.cos(enemy.mesh.rotation.y));
      const toAttacker = _v2.copy(attackerPos).sub(enemy.mesh.position).setY(0).normalize();
      if (eFwd.dot(toAttacker) > 0.25) {
        dmg *= 0.48;
        blocked = true;
      }
    }

    const finalDmg = Math.max(1, Math.round(dmg));
    enemy.hp -= finalDmg;
    enemy.aggro = true;
    enemy.flinchTimer = blocked ? 0.06 : 0.16;

    const worldPos = hitPos
      ? hitPos.clone()
      : enemy.mesh.position.clone().add(new THREE.Vector3(0, (enemy.mesh.userData.scale || 1.6) * 1.5, 0));

    if (blocked) {
      this.audio.playShieldBlock();
      this.cb.onDamageNumber(worldPos, `SHIELD ${finalDmg}`, 'blocked');
      this.spawnParticles(worldPos, 0x38bdf8, 10, 6.5, 0.85);
    } else {
      this.cb.onDamageNumber(worldPos, isCrit ? `${finalDmg}!` : `${finalDmg}`, tag || (isCrit ? 'crit' : 'normal'));
      this.spawnParticles(worldPos, isCrit ? 0xfde047 : 0xffffff, isCrit ? 16 : 8, 7.5, isCrit ? 1.15 : 0.85);
      this.audio.playHit(isCrit);
      if (!fromBurn) this.cb.onComboHit?.(isCrit);
    }

    if (stagger > 0 && !enemy.isLeviathan && !blocked) {
      enemy.stunTimer = Math.max(enemy.stunTimer, enemy.isBoss ? stagger * 0.35 : stagger);
      this._clearSniperLaser(enemy);
    }
    if (chill > 0) {
      enemy.chillTimer = Math.max(enemy.chillTimer, chill);
    }
    if (knockback && !enemy.isLeviathan) {
      const kbMult = blocked ? 0.2 : enemy.isBoss ? 0.26 : 1.0;
      enemy.vel.addScaledVector(knockback, kbMult);
    }

    // Boss Phase 2 Enrage at <= 50% HP!
    if (enemy.isBoss && !enemy.enraged && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
      enemy.enraged = true;
      if (enemy.mesh.userData.enrageAura) {
        enemy.mesh.userData.enrageAura.visible = true;
      }
      this.audio.playBossEnrage();
      this.triggerHitStop(0.06, 0.5, 0.12);
      this._spawnRingWave(enemy.mesh.position, 0xef4444, 10.5, 0.55);
      this.spawnParticles(enemy.mesh.position.clone().add(new THREE.Vector3(0, 2, 0)), 0xef4444, 30, 11, 1.35);
      this.cb.onCallout(
        `⚠ ${enemy.name.toUpperCase()} ENRAGED!`,
        'Phase 2 Active — Faster Combos & Ground Hazards!',
        '#f87171'
      );
    }

    // Elemental Statuses & Resonance Combos
    if (element === 'cryo') {
      enemy.frozenTimer = Math.max(enemy.frozenTimer, opts.freezeDur || 4.0);
      this._clearSniperLaser(enemy);
    } else if (element === 'gale') {
      enemy.galeTimer = Math.max(enemy.galeTimer, opts.galeDur || 4.5);
    } else if (element === 'volt' && (enemy.frozenTimer > 0 || enemy.chillTimer > 0)) {
      enemy.frozenTimer = 0;
      enemy.chillTimer = 0;
      const shatterDmg = Math.round(finalDmg * 2.15 + 95);
      this._triggerResonanceExplosion(enemy.mesh.position, 8.5, shatterDmg, 0x38bdf8, '⚡ OVERLOAD SHATTER!', 'Cryo + Volt Resonance');
    } else if (element === 'pyro' && enemy.galeTimer > 0) {
      enemy.galeTimer = 0;
      const fireDmg = Math.round(finalDmg * 1.95 + 85);
      enemy.burnTimer = 4.0;
      enemy.burnDmg = Math.max(enemy.burnDmg, Math.round(fireDmg * 0.2));
      this._triggerResonanceExplosion(enemy.mesh.position, 9.0, fireDmg, 0xff6b35, '🔥 FIRESTORM!', 'Gale + Pyro Resonance');
    }

    if (enemy.hp <= 0) {
      this._handleEnemyDeath(enemy);
    }
    return finalDmg;
  }

  _triggerResonanceExplosion(center, radius, dmg, colorHex, title, sub) {
    this.audio.playResonance();
    this.triggerHitStop(0.07, 0.55, 0.14);
    this._spawnRingWave(center, colorHex, radius, 0.48);
    this._spawnShockwaveDecal(center, `#${colorHex.toString(16).padStart(6, '0')}`, radius, 0.65);
    this.spawnParticles(center.clone().add(new THREE.Vector3(0, 1.5, 0)), colorHex, 28, 12.5, 1.35);
    this.cb.onCallout(title, sub, `#${colorHex.toString(16).padStart(6, '0')}`);
    this.cb.onResonanceTriggered?.();

    for (const target of this.getActiveTargets()) {
      if (target.mesh.position.distanceTo(center) <= radius + (target.isLeviathan ? 5 : 1.5)) {
        target.hp -= dmg;
        this.cb.onDamageNumber(
          target.mesh.position.clone().add(new THREE.Vector3(0, 2.2, 0)),
          `${dmg} RESONANCE!`,
          'resonance'
        );
        if (target.hp <= 0) this._handleEnemyDeath(target);
      }
    }
  }

  _handleEnemyDeath(enemy) {
    if (!enemy.alive) return;
    enemy.alive = false;
    enemy.hp = 0;
    enemy.enraged = false;
    if (enemy.mesh.userData.enrageAura) enemy.mesh.userData.enrageAura.visible = false;
    this._clearSniperLaser(enemy);
    enemy.respawnTimer = enemy.respawnDelay || 8;
    enemy.mesh.visible = false;
    this.spawnParticles(enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xfbbf24, 24, 10, 1.25);

    this._spawnLootDrops(enemy);

    if (enemy.isLeviathan) {
      this.scene.remove(enemy.mesh);
      this.leviathan = null;
    }
    this.cb.onEnemyDefeated(enemy);
  }

  /* ========================================================================
     SWORD MASTERY COMBAT ([1] BLADE) + [2] BLASTER + [3] AETHER CORE
     ======================================================================== */

  performBladeCombo(player, save, comboStep) {
    const blade = BLADES.find((b) => b.id === save.equippedBlade) || BLADES[0];
    const isAwakened = save.bladeMasteryLv >= 50;
    const isFinisher = comboStep === blade.comboHits - 1;
    const visualStage = isFinisher ? 3 : comboStep % 3;

    const hasCounterCrit = player.counterCritTimer > 0;
    if (hasCounterCrit) player.counterCritTimer = 0;

    let dmgBase = blade.damage * this._getDamageMult(save, 'blade');
    if (isFinisher) dmgBase *= 1.65;
    if (hasCounterCrit) dmgBase *= 2.0;

    this.audio.playSlash(visualStage);
    this._spawnCurvedRibbon(player.pos, player.yaw, blade.range, blade.color, visualStage, isAwakened);

    const fwd = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));

    if (isFinisher) {
      const slamCenter = player.pos.clone().addScaledVector(fwd, 2.6);
      this._spawnShockwaveDecal(slamCenter, `#${blade.color.toString(16).padStart(6, '0')}`, blade.range * 1.25, 0.6);
      this._spawnRingWave(slamCenter, blade.color, blade.range * 1.15, 0.35);
      this.spawnParticles(slamCenter.clone().add(new THREE.Vector3(0, 0.5, 0)), blade.color, 18, 9.5, 1.1);
    }

    if (blade.effect === 'eclipse_wave') {
      this._spawnProjectile({
        pos: player.pos.clone().add(new THREE.Vector3(0, 1.25, 0)).addScaledVector(fwd, 1.4),
        vel: fwd.clone().multiplyScalar(28),
        radius: 0.9,
        colorHex: 0xc084fc,
        owner: 'player',
        dmg: dmgBase * 0.72,
        element: 'void',
        piercing: true,
        crescent: true,
        life: 0.95
      });
    }

    const elem = blade.effect === 'volt_flurry' ? 'volt' : null;
    const reachMult = isAwakened ? 1.18 : 1.0;
    const breaksGuard = isFinisher || hasCounterCrit || blade.effect === 'stagger';
    let hitAny = false;

    for (const enemy of this.getActiveTargets()) {
      const toE = _v1.copy(enemy.mesh.position).sub(player.pos);
      const dist = toE.length();
      const maxR = (isFinisher ? blade.range * 1.32 : blade.range) * reachMult + (enemy.isLeviathan ? 6.0 : enemy.isBoss ? 1.6 : 0.9);
      if (dist <= maxR) {
        toE.y = 0;
        toE.normalize();
        if (visualStage === 2 || isFinisher || toE.dot(fwd) > -0.2 || dist < 2.4) {
          this.damageEnemy(enemy, dmgBase, {
            isCrit: isFinisher || hasCounterCrit,
            tag: hasCounterCrit ? 'parry' : isFinisher ? 'crit' : 'normal',
            element: elem,
            chill: blade.effect === 'chill' ? 4.0 : 0,
            stagger: blade.effect === 'stagger' ? 0.85 : isFinisher ? 0.5 : 0,
            knockback: fwd.clone().multiplyScalar(isFinisher ? 7.5 : 2.6),
            attackerPos: player.pos,
            guardBreak: breaksGuard
          });
          hitAny = true;
        }
      }
    }

    if (hitAny) {
      this.triggerHitStop(isFinisher || hasCounterCrit ? 0.055 : 0.026, isFinisher ? 0.34 : 0.14);
      this.cb.onWeaponHit('blade', isFinisher ? 26 : 16);
    }
  }

  performBladeSkillZ(player, save) {
    const blade = BLADES.find((b) => b.id === save.equippedBlade) || BLADES[0];
    const isAwakened = save.bladeMasteryLv >= 50;
    const fwd = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    const dmg = blade.damage * 2.05 * this._getDamageMult(save, 'blade');
    this.audio.playSlash(2);
    this._spawnProjectile({
      pos: player.pos.clone().add(new THREE.Vector3(0, 1.25, 0)).addScaledVector(fwd, 1.2),
      vel: fwd.multiplyScalar(32),
      radius: isAwakened ? 1.25 : 0.95,
      colorHex: blade.color,
      owner: 'player',
      dmg,
      element: 'gale',
      piercing: true,
      crescent: true,
      life: 1.25
    });
    this.cb.onWeaponHit('blade', 24);
  }

  performBladeSkillX(player, save) {
    const blade = BLADES.find((b) => b.id === save.equippedBlade) || BLADES[0];
    const fwd = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    const start = player.pos.clone();

    const steps = 6;
    let curX = start.x;
    let curZ = start.z;
    for (let i = 0; i < steps; i++) {
      const next = this.world.resolveHorizontalMove(curX, curZ, curX + fwd.x * 1.9, curZ + fwd.z * 1.9, save.level, player.isFlying);
      curX = next.x;
      curZ = next.z;
    }
    player.pos.x = curX;
    player.pos.z = curZ;
    const gEnd = this.world.getGroundInfo(curX, curZ, save.level);
    if (gEnd.walkable) player.pos.y = gEnd.y;

    for (let i = 0; i < 3; i++) {
      const frac = i / 3;
      const gp = start.clone().lerp(player.pos, frac);
      const ghost = createAfterimageGhost(gp, player.yaw, blade.color);
      this.scene.add(ghost.group);
      this.effects.push({ mesh: ghost.group, materials: [ghost.mat], life: 0.48 - i * 0.06, maxLife: 0.48, fadeOnly: true });
    }

    const dmg = blade.damage * 3.1 * this._getDamageMult(save, 'blade');
    this.audio.playIaidoFlash();
    this._spawnBeam(start.clone().add(new THREE.Vector3(0, 1.2, 0)), player.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), blade.color, 0.28, 0.34);
    this._spawnCurvedRibbon(player.pos, player.yaw, blade.range * 1.35, blade.color, 2, true);

    const segDir = player.pos.clone().sub(start);
    const segLen = Math.max(0.5, segDir.length());
    segDir.divideScalar(segLen);

    let hits = 0;
    for (const enemy of this.getActiveTargets()) {
      const toE = enemy.mesh.position.clone().sub(start);
      const proj = Math.max(0, Math.min(segLen, toE.dot(segDir)));
      const closest = start.clone().addScaledVector(segDir, proj);
      if (enemy.mesh.position.distanceTo(closest) <= 4.2 + (enemy.isLeviathan ? 4 : 0)) {
        this.damageEnemy(enemy, dmg, { isCrit: true, stagger: 0.9, guardBreak: true, knockback: fwd.clone().multiplyScalar(6) });
        hits++;
      }
    }
    if (hits > 0) {
      this.triggerHitStop(0.065, 0.45, 0.12);
      this.cb.onWeaponHit('blade', 34);
    }
  }

  performBladeSkillC(player, save) {
    if (this.domainState) {
      this.scene.remove(this.domainState.group);
    }
    const blade = BLADES.find((b) => b.id === save.equippedBlade) || BLADES[0];
    const group = new THREE.Group();
    const blades = [];
    for (let i = 0; i < 8; i++) {
      const sb = createSpectralBlade(blade.color);
      const a = (i / 8) * Math.PI * 2;
      sb.position.set(Math.cos(a) * 5.2, 1.45, Math.sin(a) * 5.2);
      sb.rotation.y = -a;
      group.add(sb);
      blades.push(sb);
    }
    const floorRune = new THREE.Mesh(
      new THREE.CircleGeometry(7.2, 32),
      new THREE.MeshBasicMaterial({
        map: getGlowRuneTexture(`#${blade.color.toString(16).padStart(6, '0')}`),
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    floorRune.rotation.x = -Math.PI / 2;
    floorRune.position.y = 0.14;
    group.add(floorRune);
    group.position.copy(player.pos);
    this.scene.add(group);

    this.audio.playDomainHum();
    this.cb.onCallout('⚔ THOUSAND-CUT DOMAIN!', '8 Spectral Blades slicing all foes in range!', `#${blade.color.toString(16).padStart(6, '0')}`);

    this.domainState = {
      group,
      blades,
      floorRune,
      colorHex: blade.color,
      life: 5.5,
      tickTimer: 0.05,
      dmgPerTick: blade.damage * 0.78 * this._getDamageMult(save, 'blade')
    };
  }

  performParry(player) {
    player.parryTimer = 0.35;
    player.rig.userData.parryShield.visible = true;
    this.audio.playParryClang(false);

    let deflected = false;
    for (const enemy of this.getActiveTargets()) {
      if (enemy.windupTimer > 0 && enemy.windupTimer <= 0.44 && enemy.mesh.position.distanceTo(player.pos) <= 6.2) {
        enemy.windupTimer = 0;
        enemy.stunTimer = 2.8;
        enemy.mesh.userData.weapon.rotation.x = Math.PI * 0.34;
        if (enemy.mesh.userData.offhand && enemy.archetype === 'assassin') {
          enemy.mesh.userData.offhand.rotation.x = Math.PI * 0.34;
        }
        this._clearSniperLaser(enemy);
        deflected = true;
        this.cb.onDamageNumber(enemy.mesh.position.clone().add(new THREE.Vector3(0, 2.5, 0)), 'DEFLECT!', 'parry');
      }
    }
    for (const proj of this.projectiles) {
      if (proj.owner === 'enemy' && proj.mesh.position.distanceTo(player.pos.clone().add(new THREE.Vector3(0, 1.15, 0))) <= 5.0) {
        proj.owner = 'player';
        proj.vel.negate().multiplyScalar(1.8);
        proj.dmg = Math.round(proj.dmg * 2.5);
        proj.mesh.material.color.setHex(0xfde047);
        proj.life = 2.2;
        deflected = true;
      }
    }
    if (deflected) {
      this._triggerPerfectDeflect(player);
    }
  }

  _triggerPerfectDeflect(player) {
    player.counterCritTimer = 4.0;
    this.audio.playParryClang(true);
    this.triggerHitStop(0.05, 0.38, 0.22);
    this._spawnRingWave(player.pos, 0xfde047, 5.5, 0.32);
    this.spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xfde047, 22, 11, 1.2);
    this.cb.onCallout('✦ PERFECT DEFLECT!', '2x Counter-Crit Ready!', '#fde047');
    this.cb.onParrySuccess();
  }

  performBlasterShot(player, camera, save) {
    const blaster = BLASTERS.find((b) => b.id === save.equippedBlaster) || BLASTERS[0];
    const isGolden = save.blasterMasteryLv >= 50;
    const beamColor = isGolden ? 0xfbbf24 : blaster.color;
    const dmgBase = blaster.damage * this._getDamageMult(save, 'blaster');

    this.audio.playShot(blaster.id);

    const muzzlePos = new THREE.Vector3();
    player.rig.userData.weaponMount.getWorldPosition(muzzlePos);

    let hitAny = false;
    let critAny = false;

    for (let i = 0; i < blaster.pellets; i++) {
      const ndc = new THREE.Vector2(
        (Math.random() - 0.5) * blaster.spread * 2,
        (Math.random() - 0.5) * blaster.spread * 2
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(ndc, camera);
      _ray.copy(raycaster.ray);

      let bestEnemy = null;
      let bestDist = 78;
      let bestPoint = _ray.origin.clone().addScaledVector(_ray.direction, 68);
      let isHeadshot = false;

      for (const enemy of this.getActiveTargets()) {
        const s = enemy.mesh.userData.scale || 1;
        const headWorld = new THREE.Vector3();
        enemy.mesh.userData.headMesh.getWorldPosition(headWorld);
        const headRadius = enemy.mesh.userData.headRadius || 0.56 * s;

        _sphere.set(headWorld, headRadius);
        const hitHead = _ray.intersectSphere(_sphere, _v1);
        if (hitHead) {
          const d = _ray.origin.distanceTo(hitHead);
          if (d < bestDist) {
            bestDist = d;
            bestEnemy = enemy;
            bestPoint = hitHead.clone();
            isHeadshot = true;
            continue;
          }
        }

        const bodyCenter = enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.05 * s, 0));
        _sphere.set(bodyCenter, enemy.isLeviathan ? 4.2 : 0.88 * s);
        const hitBody = _ray.intersectSphere(_sphere, _v2);
        if (hitBody) {
          const d = _ray.origin.distanceTo(hitBody);
          if (d < bestDist) {
            bestDist = d;
            bestEnemy = enemy;
            bestPoint = hitBody.clone();
            isHeadshot = false;
          }
        }
      }

      this._spawnBeam(muzzlePos, bestPoint, beamColor, isGolden ? 0.075 : 0.055, 0.14);

      if (bestEnemy) {
        const mult = isHeadshot ? 1.5 : 1.0;
        const elem = blaster.id === 'cryo_scattergun' ? 'cryo' : blaster.id === 'helios_railcannon' ? 'pyro' : null;
        this.damageEnemy(bestEnemy, dmgBase * mult, {
          isCrit: isHeadshot,
          element: elem,
          hitPos: bestPoint,
          attackerPos: player.pos,
          guardBreak: isHeadshot || blaster.id === 'helios_railcannon' || blaster.id === 'singularity_rifle',
          knockback: _ray.direction.clone().setY(0).normalize().multiplyScalar(blaster.id === 'cryo_scattergun' ? 4.5 : 1.5)
        });
        hitAny = true;
        if (isHeadshot) critAny = true;
      }
    }

    if (hitAny) {
      this.cb.onCrosshairHit(critAny);
      this.cb.onWeaponHit('blaster', critAny ? 24 : 15);
    }
    return blaster.fireRate;
  }

  performBlasterSkillZ(player, camera, save) {
    const blaster = BLASTERS.find((b) => b.id === save.equippedBlaster) || BLASTERS[0];
    const colorHex = save.blasterMasteryLv >= 50 ? 0xfbbf24 : blaster.color;
    const fwd = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    fwd.y = 0;
    fwd.normalize();

    const dmg = blaster.damage * 2.35 * this._getDamageMult(save, 'blaster');
    this.audio.playShot('cryo_scattergun');
    this._spawnCurvedRibbon(player.pos, Math.atan2(fwd.x, fwd.z), 6.2, colorHex, 0, false);

    let hits = 0;
    for (const enemy of this.getActiveTargets()) {
      const toE = _v1.copy(enemy.mesh.position).sub(player.pos);
      const dist = toE.length();
      if (dist <= 9.2) {
        toE.y = 0;
        toE.normalize();
        if (toE.dot(fwd) > 0.2 || dist < 2.6) {
          this.damageEnemy(enemy, dmg, { isCrit: true, guardBreak: true, knockback: toE.clone().multiplyScalar(11) });
          hits++;
        }
      }
    }
    if (hits > 0) {
      this.triggerHitStop(0.05, 0.35);
      this.cb.onWeaponHit('blaster', 28);
    }
  }

  performBlasterSkillX(player, camera, save) {
    const blaster = BLASTERS.find((b) => b.id === save.equippedBlaster) || BLASTERS[0];
    const colorHex = save.blasterMasteryLv >= 50 ? 0xfbbf24 : 0x38bdf8;
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    _ray.copy(raycaster.ray);

    const muzzlePos = new THREE.Vector3();
    player.rig.userData.weaponMount.getWorldPosition(muzzlePos);
    const farEnd = _ray.origin.clone().addScaledVector(_ray.direction, 75);

    this.audio.playShot('helios_railcannon');
    this._spawnBeam(muzzlePos, farEnd, colorHex, 0.24, 0.3);
    this.triggerHitStop(0.045, 0.34);

    const dmg = blaster.damage * 3.85 * this._getDamageMult(save, 'blaster');
    let hits = 0;
    for (const enemy of this.getActiveTargets()) {
      const s = enemy.mesh.userData.scale || 1;
      const center = enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.15 * s, 0));
      if (_ray.distanceToPoint(center) <= (enemy.isLeviathan ? 5.0 : 1.55 * s)) {
        this.damageEnemy(enemy, dmg, { isCrit: true, guardBreak: true, hitPos: center });
        hits++;
      }
    }
    if (hits > 0) {
      this.cb.onCrosshairHit(true);
      this.cb.onWeaponHit('blaster', 36);
    }
  }

  performCoreAttack(player, camera, save, isGuard = false) {
    const core = CORES[save.equippedCore] || CORES.pyro;
    const mult = this._getDamageMult(save, 'aether');
    if (isGuard) {
      player.parryTimer = 0.35;
      player.rig.userData.parryShield.visible = true;
      this.audio.playElement(core.id, false);
      this._spawnRingWave(player.pos, core.hex, 5.4, 0.34);
      for (const enemy of this.getActiveTargets()) {
        if (enemy.mesh.position.distanceTo(player.pos) <= 5.5) {
          this.damageEnemy(enemy, 34 * mult, {
            element: core.id,
            guardBreak: true,
            knockback: enemy.mesh.position.clone().sub(player.pos).setY(0).normalize().multiplyScalar(7)
          });
        }
      }
      return;
    }

    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    this.audio.playElement(core.id, false);
    this._spawnProjectile({
      pos: player.pos.clone().add(new THREE.Vector3(0, 1.35, 0)),
      vel: dir.multiplyScalar(34),
      radius: 0.44,
      colorHex: core.hex,
      owner: 'player',
      dmg: 40 * mult,
      element: core.id,
      life: 1.6
    });
  }

  performCoreSkill(slotKey, player, camera, save) {
    const core = CORES[save.equippedCore] || CORES.pyro;
    const mult = this._getDamageMult(save, 'aether');
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    const flatFwd = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));

    if (slotKey === 'f') {
      this.audio.playDash();
      this.spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1, 0)), core.hex, 18, 8.5, 1.15);
      if (core.id === 'gale') {
        player.isFlying = !player.isFlying;
        if (player.isFlying) {
          player.vel.y = 8.5;
          this.cb.onCallout('TRUE SKY-FLIGHT ACTIVE', 'Space Ascend · W/S Fly · Press F to Land', core.color);
        }
        return true;
      }
      const dashDist = core.id === 'volt' || core.id === 'void' ? 11.0 : 8.5;
      const start = player.pos.clone();
      let nx = start.x;
      let nz = start.z;
      for (let i = 0; i < 4; i++) {
        const res = this.world.resolveHorizontalMove(nx, nz, nx + flatFwd.x * (dashDist / 4), nz + flatFwd.z * (dashDist / 4), save.level, player.isFlying);
        nx = res.x;
        nz = res.z;
      }
      player.pos.x = nx;
      player.pos.z = nz;
      const g = this.world.getGroundInfo(nx, nz, save.level);
      if (g.walkable) player.pos.y = Math.max(player.pos.y, g.y + 0.3);
      this._spawnBeam(start.add(new THREE.Vector3(0, 1.1, 0)), player.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), core.hex, 0.24, 0.24);
      return true;
    }

    this.audio.playElement(core.id, slotKey !== 'z');
    if (slotKey === 'z') {
      const count = core.id === 'pyro' ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) * 0.5) * 0.14;
        const v = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread).multiplyScalar(32);
        this._spawnProjectile({
          pos: player.pos.clone().add(new THREE.Vector3(0, 1.35, 0)),
          vel: v,
          radius: core.id === 'void' ? 0.65 : 0.46,
          colorHex: core.hex,
          owner: 'player',
          dmg: (count > 1 ? 38 : 80) * mult,
          element: core.id,
          life: 1.8
        });
      }
      return true;
    }

    if (slotKey === 'x') {
      const center = player.pos.clone().addScaledVector(flatFwd, 5.5);
      this._spawnRingWave(center, core.hex, 8.8, 0.45);
      this._spawnShockwaveDecal(center, core.color, 8.8, 0.6);
      this.spawnParticles(center.clone().add(new THREE.Vector3(0, 1.2, 0)), core.hex, 26, 10.5, 1.25);

      const dmg = 98 * mult;
      for (const enemy of this.getActiveTargets()) {
        if (enemy.mesh.position.distanceTo(center) <= 9.2 + (enemy.isLeviathan ? 4 : 0)) {
          if ((core.id === 'gale' || core.id === 'void') && !enemy.isLeviathan) {
            const pullVec = center.clone().sub(enemy.mesh.position).setY(0);
            enemy.mesh.position.addScaledVector(pullVec, 0.72);
          }
          this.damageEnemy(enemy, dmg, {
            isCrit: true,
            guardBreak: true,
            element: core.id,
            freezeDur: core.id === 'cryo' ? 5.0 : 0,
            galeDur: core.id === 'gale' ? 5.5 : 0
          });
        }
      }
      this.triggerHitStop(0.055, 0.4);
      return true;
    }

    if (slotKey === 'c') {
      const center = player.pos.clone().addScaledVector(flatFwd, 7.0);
      this._spawnRingWave(center, core.hex, 12.0, 0.58);
      this._spawnShockwaveDecal(center, core.color, 12.0, 0.72);
      this.spawnParticles(center.clone().add(new THREE.Vector3(0, 2.2, 0)), core.hex, 36, 13.5, 1.5);

      if (core.id === 'volt') {
        this._spawnBeam(center.clone().add(new THREE.Vector3(0, 28, 0)), center, 0xfde047, 0.55, 0.36);
      }

      const dmg = 160 * mult;
      for (const enemy of this.getActiveTargets()) {
        if (enemy.mesh.position.distanceTo(center) <= 12.2 + (enemy.isLeviathan ? 5 : 0)) {
          this.damageEnemy(enemy, dmg, {
            isCrit: true,
            guardBreak: true,
            element: core.id,
            freezeDur: core.id === 'cryo' ? 4.5 : 0,
            galeDur: core.id === 'gale' ? 5.0 : 0
          });
        }
      }
      this.triggerHitStop(0.07, 0.55);
      return true;
    }

    return false;
  }

  /* ========================================================================
     TACTICAL ENEMY AI HELPER
     ======================================================================== */

  _fireEnemyVolley(enemy, playerPos, count = 1, speed = 18, colorHex = 0xef4444, dmgMult = 0.88) {
    const pPos = enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.5 * (enemy.mesh.userData.scale || 1), 0));
    const baseDir = playerPos.clone().add(new THREE.Vector3(0, 1.15, 0)).sub(pPos).normalize();
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) * 0.5) * 0.22;
      const v = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread).multiplyScalar(speed);
      this._spawnProjectile({
        pos: pPos,
        vel: v,
        radius: enemy.isBoss ? 0.46 : 0.32,
        colorHex,
        owner: 'enemy',
        dmg: Math.round(enemy.dmg * dmgMult),
        life: 2.5
      });
    }
  }

  /* ========================================================================
     UPDATE LOOP
     ======================================================================== */

  update(rawDt, elapsed, player, save, isPlayerInSafePlaza) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDt;
      return;
    }

    let dt = rawDt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      dt = rawDt * 0.28;
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
    }

    // Thousand-Cut Domain orbiting spectral blades
    if (this.domainState) {
      const dom = this.domainState;
      dom.life -= dt;
      dom.group.position.copy(player.pos);
      dom.group.rotation.y += dt * 7.2;
      dom.floorRune.rotation.z -= dt * 2.5;
      dom.tickTimer -= dt;
      if (dom.tickTimer <= 0) {
        dom.tickTimer = 0.42;
        let hitCount = 0;
        for (const enemy of this.getActiveTargets()) {
          if (enemy.mesh.position.distanceTo(player.pos) <= 7.8 + (enemy.isLeviathan ? 4 : 0)) {
            this.damageEnemy(enemy, dom.dmgPerTick, { isCrit: true, guardBreak: true });
            hitCount++;
          }
        }
        if (hitCount > 0) this.cb.onWeaponHit('blade', 12);
      }
      if (dom.life <= 0) {
        this.scene.remove(dom.group);
        this.domainState = null;
      }
    }

    // Particles
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 18 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mat.opacity = p.life / p.maxLife;
    }

    // Temporary VFX
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.life -= dt;
      if (fx.life <= 0) {
        this.scene.remove(fx.mesh);
        this.effects.splice(i, 1);
        continue;
      }
      const prog = 1 - fx.life / fx.maxLife;
      if (fx.targetScale) fx.mesh.scale.setScalar(0.5 + prog * fx.targetScale);
      else if (fx.grow) fx.mesh.scale.setScalar(1 + prog * fx.grow);
      if (fx.spinSpeed) fx.mesh.rotation.y += fx.spinSpeed * dt;
      if (fx.materials) {
        for (const m of fx.materials) m.opacity = Math.max(0, 1 - prog);
      }
    }

    // Telegraphed Ground AOE Hazards (Pyromancers & Phase 2 Bosses — dodgeable via Shift Dodge-Roll / Jump!)
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const hz = this.hazards[i];
      hz.timer -= dt;
      const prog = 1 - Math.max(0, hz.timer / hz.maxDelay);
      hz.fillDisk.scale.setScalar(Math.max(0.08, prog));
      if (hz.timer <= 0) {
        this.scene.remove(hz.mesh);
        this.hazards.splice(i, 1);

        // Detonate pillar VFX!
        this._spawnRingWave(hz.pos, hz.colorHex, hz.radius, 0.36);
        this._spawnBeam(hz.pos.clone(), hz.pos.clone().add(new THREE.Vector3(0, 7.5, 0)), hz.colorHex, hz.radius * 0.24, 0.26);
        this.spawnParticles(hz.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), hz.colorHex, 20, 9.5, 1.15);
        this.audio.playElement('pyro', true);

        const flatD = Math.hypot(player.pos.x - hz.pos.x, player.pos.z - hz.pos.z);
        const hDiff = Math.abs(player.pos.y - hz.pos.y);
        if (flatD <= hz.radius && hDiff < 2.8 && !isPlayerInSafePlaza) {
          if (player.parryTimer > 0) {
            this._triggerPerfectDeflect(player);
          } else if (player.invulnTimer <= 0) {
            this.cb.onPlayerHit(hz.dmg);
          }
        }
      }
    }

    // Physical 3D Bouncing Loot Drops with Magnetic Pickup!
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const drop = this.lootDrops[i];
      drop.life -= dt;
      if (drop.life <= 0) {
        this.scene.remove(drop.mesh);
        this.lootDrops.splice(i, 1);
        continue;
      }

      drop.mesh.rotation.y += dt * 3.8;
      const toP = _v1.copy(player.pos).add(new THREE.Vector3(0, 1.0, 0)).sub(drop.mesh.position);
      const dist = toP.length();

      if (dist < 6.4) {
        // Magnetic pull into the player!
        toP.normalize();
        drop.mesh.position.addScaledVector(toP, Math.min(dist, dt * 19.5));
        if (dist < 1.2) {
          this.scene.remove(drop.mesh);
          this.lootDrops.splice(i, 1);
          this.audio.playLootPickup(drop.kind);
          this.cb.onLootCollected?.(drop);
          continue;
        }
      } else {
        drop.vel.y -= 21 * dt;
        drop.mesh.position.addScaledVector(drop.vel, dt);
        const g = this.world.getGroundInfo(drop.mesh.position.x, drop.mesh.position.z, 999);
        const floorY = g.walkable ? g.y + 0.35 : drop.mesh.position.y;
        if (g.walkable && drop.mesh.position.y <= floorY) {
          drop.mesh.position.y = floorY;
          drop.vel.y = Math.abs(drop.vel.y) > 1.8 ? -drop.vel.y * 0.42 : 0;
          drop.vel.x *= 0.65;
          drop.vel.z *= 0.65;
        }
      }
    }

    // Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.mesh.position.addScaledVector(pr.vel, dt);
      if (!pr.crescent) pr.mesh.rotation.y += dt * 10;

      let remove = pr.life <= 0;
      if (!remove && pr.owner === 'player') {
        for (const enemy of this.getActiveTargets()) {
          if (pr.hitIds.has(enemy.id)) continue;
          const s = enemy.mesh.userData.scale || 1;
          const center = enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.1 * s, 0));
          const hitRad = pr.radius + (enemy.isLeviathan ? 4.4 : 1.0 * s);
          if (pr.mesh.position.distanceTo(center) <= hitRad) {
            pr.hitIds.add(enemy.id);
            this.damageEnemy(enemy, pr.dmg, {
              element: pr.element,
              hitPos: pr.mesh.position,
              guardBreak: pr.piercing || pr.crescent
            });
            if (!pr.piercing) {
              remove = true;
              break;
            }
          }
        }
      } else if (!remove && pr.owner === 'enemy') {
        const pCenter = player.pos.clone().add(new THREE.Vector3(0, 1.15, 0));
        if (pr.mesh.position.distanceTo(pCenter) <= pr.radius + 0.95) {
          if (player.parryTimer > 0) {
            pr.owner = 'player';
            pr.vel.negate().multiplyScalar(1.8);
            pr.dmg = Math.round(pr.dmg * 2.5);
            pr.mesh.material.color.setHex(0xfde047);
            pr.life = 2.1;
            this.cb.onDamageNumber(pCenter, 'DEFLECT!', 'parry');
            this._triggerPerfectDeflect(player);
          } else if (player.invulnTimer <= 0 && !isPlayerInSafePlaza) {
            this.cb.onPlayerHit(pr.dmg);
            remove = true;
          }
        }
      }

      if (remove) {
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update World Enemies (8 Tactical Combat Archetypes + Multi-Phase Bosses)
    for (const enemy of this.enemies) {
      if (!enemy.alive) {
        enemy.respawnTimer -= dt;
        if (enemy.respawnTimer <= 0) {
          enemy.alive = true;
          enemy.enraged = false;
          if (enemy.mesh.userData.enrageAura) enemy.mesh.userData.enrageAura.visible = false;
          this._applyDifficultyScaling(enemy, this.playerLevel, true);
          enemy.aggro = false;
          enemy.chillTimer = 0;
          enemy.frozenTimer = 0;
          enemy.galeTimer = 0;
          enemy.stunTimer = 0;
          enemy.burnTimer = 0;
          enemy.mesh.position.set(enemy.homeX, enemy.homeY, enemy.homeZ);
          enemy.mesh.visible = true;
        }
        continue;
      }

      const arch = ENEMY_ARCHETYPES[enemy.archetype] || ENEMY_ARCHETYPES.skirmisher;
      const enrageRate = enemy.enraged ? 1.32 : 1.0;

      enemy.mesh.userData.iceBlock.visible = enemy.frozenTimer > 0;
      enemy.mesh.userData.galeRing.visible = enemy.galeTimer > 0;
      enemy.mesh.userData.stunRing.visible = enemy.stunTimer > 0;
      if (enemy.enraged && enemy.mesh.userData.enrageAura) {
        enemy.mesh.userData.enrageAura.rotation.z += dt * 4.5;
      }

      if (enemy.flinchTimer > 0) {
        enemy.flinchTimer -= dt;
        enemy.mesh.userData.bodyPivot.rotation.x = -0.25 * (enemy.flinchTimer / 0.16);
      } else {
        enemy.mesh.userData.bodyPivot.rotation.x = 0;
      }

      if (enemy.chillTimer > 0) enemy.chillTimer -= dt;
      if (enemy.galeTimer > 0) {
        enemy.galeTimer -= dt;
        enemy.mesh.userData.galeRing.rotation.z += dt * 8;
      }
      if (enemy.burnTimer > 0) {
        enemy.burnTimer -= dt;
        if (Math.random() < dt * 10) {
          this.damageEnemy(enemy, enemy.burnDmg * 0.25, { tag: 'normal', fromBurn: true });
        }
      }

      if (enemy.vel.lengthSq() > 0.02) {
        const res = this.world.resolveHorizontalMove(
          enemy.mesh.position.x,
          enemy.mesh.position.z,
          enemy.mesh.position.x + enemy.vel.x * dt,
          enemy.mesh.position.z + enemy.vel.z * dt,
          999,
          false
        );
        enemy.mesh.position.x = res.x;
        enemy.mesh.position.z = res.z;
        const g = this.world.getGroundInfo(res.x, res.z, 999);
        if (g.walkable) enemy.mesh.position.y = g.y;
        enemy.vel.multiplyScalar(Math.max(0, 1 - dt * 8));
      }

      if (enemy.frozenTimer > 0) {
        enemy.frozenTimer -= dt;
        continue;
      }
      if (enemy.stunTimer > 0) {
        enemy.stunTimer -= dt;
        enemy.mesh.userData.stunRing.rotation.z += dt * 7;
        continue;
      }

      const distToPlayer = enemy.mesh.position.distanceTo(player.pos);
      const aggroRange = enemy.isBoss ? 24 : arch.kiteDist ? 22 : 17;
      if (!isPlayerInSafePlaza && distToPlayer <= aggroRange) {
        enemy.aggro = true;
      } else if (isPlayerInSafePlaza || distToPlayer > 33) {
        enemy.aggro = false;
        this._clearSniperLaser(enemy);
      }

      if (!enemy.aggro) {
        const dHome = Math.hypot(enemy.homeX - enemy.mesh.position.x, enemy.homeZ - enemy.mesh.position.z);
        if (dHome > 1.2) {
          const dir = _v1.set(enemy.homeX - enemy.mesh.position.x, 0, enemy.homeZ - enemy.mesh.position.z).normalize();
          enemy.mesh.position.addScaledVector(dir, dt * 4.5);
          const gh = this.world.getGroundInfo(enemy.mesh.position.x, enemy.mesh.position.z, 999);
          if (gh.walkable) enemy.mesh.position.y = gh.y;
          enemy.mesh.rotation.y = Math.atan2(dir.x, dir.z);
        }
        continue;
      }

      const dirToP = _v1.set(player.pos.x - enemy.mesh.position.x, 0, player.pos.z - enemy.mesh.position.z);
      const flatDist = dirToP.length();
      if (flatDist > 0.01) dirToP.divideScalar(flatDist);
      enemy.mesh.rotation.y = Math.atan2(dirToP.x, dirToP.z);

      const speedFactor = (enemy.chillTimer > 0 ? 0.55 : 1.0) * (enemy.speedScale || 1.0) * enrageRate;

      // Sniper Active Laser Sight Charge-Up!
      if (enemy.snipeChargeTimer > 0) {
        enemy.snipeChargeTimer -= dt;
        const startP = enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.42 * (enemy.mesh.userData.scale || 1), 0));
        enemy.snipeTarget.copy(player.pos).add(new THREE.Vector3(0, 1.15, 0));
        if (!enemy.snipeLaser) {
          const lMat = new THREE.MeshBasicMaterial({
            color: 0xef4444,
            transparent: true,
            opacity: 0.78,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          });
          enemy.snipeLaser = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), lMat);
          this.scene.add(enemy.snipeLaser);
        }
        const beamDist = Math.max(0.5, startP.distanceTo(enemy.snipeTarget));
        enemy.snipeLaser.scale.set(1, beamDist, 1);
        enemy.snipeLaser.position.copy(startP).add(enemy.snipeTarget).multiplyScalar(0.5);
        enemy.snipeLaser.quaternion.setFromUnitVectors(_v3.set(0, 1, 0), _v2.copy(enemy.snipeTarget).sub(startP).normalize());

        if (enemy.snipeChargeTimer <= 0) {
          this._clearSniperLaser(enemy);
          this.audio.playShot('helios_railcannon');
          this._fireEnemyVolley(enemy, player.pos, 1, 26, 0xf43f5e, 1.12);
          enemy.atkCooldown = arch.atkCd / speedFactor;
        }
        continue;
      }

      // Movement logic: Ranged archetypes kite at kiteDist; melee archetypes close in!
      let moveDirX = 0;
      let moveDirZ = 0;
      if (arch.kiteDist) {
        if (flatDist > arch.kiteDist + 2.5) {
          moveDirX = dirToP.x;
          moveDirZ = dirToP.z;
        } else if (flatDist < arch.kiteDist - 2.8) {
          // Backpedal away from player!
          moveDirX = -dirToP.x * 0.82;
          moveDirZ = -dirToP.z * 0.82;
        }
      } else {
        const desiredRange = enemy.isBoss ? 4.3 : Math.max(2.6, arch.range - 0.5);
        if (flatDist > desiredRange) {
          moveDirX = dirToP.x;
          moveDirZ = dirToP.z;
        }
      }

      if (moveDirX !== 0 || moveDirZ !== 0) {
        const moveSpd = arch.speed * speedFactor;
        const nextX = enemy.mesh.position.x + moveDirX * moveSpd * dt;
        const nextZ = enemy.mesh.position.z + moveDirZ * moveSpd * dt;
        const gCheck = this.world.getGroundInfo(nextX, nextZ, 999);
        if (gCheck.walkable && !gCheck.isSafePlaza) {
          enemy.mesh.position.x = nextX;
          enemy.mesh.position.z = nextZ;
          enemy.mesh.position.y = gCheck.y;
          const walkBob = Math.sin(elapsed * 9.5) * 0.48;
          enemy.mesh.userData.leftLeg.rotation.x = walkBob;
          enemy.mesh.userData.rightLeg.rotation.x = -walkBob;
        }
      }

      // Archetype Special Movement Skills (Assassin Shadow Blink / Berserker Leap Slam)
      enemy.specialCd -= dt;
      if (enemy.specialCd <= 0 && enemy.windupTimer <= 0) {
        if (enemy.archetype === 'assassin' && flatDist > 5.0 && flatDist < 17) {
          enemy.specialCd = (arch.dashCd || 4.2) / enrageRate;
          this.spawnParticles(enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xc084fc, 12, 6, 0.9);
          const blinkX = player.pos.x - dirToP.x * 2.3;
          const blinkZ = player.pos.z - dirToP.z * 2.3;
          const gb = this.world.getGroundInfo(blinkX, blinkZ, 999);
          if (gb.walkable && !gb.isSafePlaza) {
            enemy.mesh.position.set(blinkX, gb.y, blinkZ);
            this.spawnParticles(enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xf97316, 14, 7, 1.0);
            enemy.windupTimer = 0.34;
          }
        } else if (enemy.archetype === 'berserker' && flatDist > 4.2 && flatDist < 14) {
          enemy.specialCd = (arch.leapCd || 5.0) / enrageRate;
          const leapX = enemy.mesh.position.x + dirToP.x * Math.min(flatDist - 1.5, 6.2);
          const leapZ = enemy.mesh.position.z + dirToP.z * Math.min(flatDist - 1.5, 6.2);
          const gl = this.world.getGroundInfo(leapX, leapZ, 999);
          if (gl.walkable && !gl.isSafePlaza) {
            enemy.mesh.position.set(leapX, gl.y, leapZ);
            this._spawnRingWave(enemy.mesh.position, 0xf97316, 5.2, 0.42);
            this.spawnParticles(enemy.mesh.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xf97316, 18, 9, 1.1);
            this.audio.playElement('pyro', false);
            if (enemy.mesh.position.distanceTo(player.pos) <= 5.2) {
              if (player.parryTimer > 0) {
                enemy.stunTimer = 2.6;
                this._triggerPerfectDeflect(player);
              } else if (player.invulnTimer <= 0) {
                this.cb.onPlayerHit(Math.round(enemy.dmg * 1.18));
              }
            }
          }
        }
      }

      // Melee Windup & Strike Resolution
      if (enemy.windupTimer > 0) {
        enemy.windupTimer -= dt;
        enemy.mesh.userData.weapon.rotation.x = -0.92;
        if (enemy.mesh.userData.offhand && enemy.archetype === 'assassin') {
          enemy.mesh.userData.offhand.rotation.x = -0.92;
        }
        if (enemy.windupTimer <= 0) {
          enemy.mesh.userData.weapon.rotation.x = Math.PI * 0.34;
          if (enemy.mesh.userData.offhand && enemy.archetype === 'assassin') {
            enemy.mesh.userData.offhand.rotation.x = Math.PI * 0.34;
          }
          const strikeRange = enemy.isBoss ? 5.8 : arch.range + 0.9;
          if (flatDist <= strikeRange) {
            if (player.parryTimer > 0) {
              enemy.stunTimer = 2.8;
              this.cb.onDamageNumber(player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), 'DEFLECT STUN!', 'parry');
              this._triggerPerfectDeflect(player);
            } else if (player.invulnTimer <= 0) {
              this.cb.onPlayerHit(enemy.dmg);
            }
          }
          enemy.atkCooldown = (arch.atkCd / speedFactor) * (enemy.isBoss ? 0.85 : 1.0);
        }
      } else {
        enemy.atkCooldown -= dt;
        if (enemy.atkCooldown <= 0) {
          if (enemy.archetype === 'sniper' && flatDist <= arch.range) {
            enemy.snipeChargeTimer = 0.65 / enrageRate;
            this.audio.playSniperCharge();
          } else if (enemy.archetype === 'pyromancer' && flatDist <= arch.range) {
            const hazColor = enemy.islandId === 'frostpeak' ? 0x38bdf8 : enemy.islandId === 'eclipse' ? 0xc084fc : 0xf97316;
            const gHaz = this.world.getGroundInfo(player.pos.x, player.pos.z, 999);
            this._spawnGroundHazard(
              new THREE.Vector3(player.pos.x, gHaz.walkable ? gHaz.y : player.pos.y, player.pos.z),
              arch.aoeRadius || 4.2,
              enemy.dmg,
              hazColor,
              0.88 / enrageRate
            );
            enemy.atkCooldown = arch.atkCd / speedFactor;
          } else if (flatDist <= (enemy.isBoss ? 5.2 : arch.range + 0.4)) {
            enemy.windupTimer = (enemy.archetype === 'assassin' ? 0.32 : 0.44) / enrageRate;
          } else if (flatDist <= 24 && (enemy.isBoss || enemy.archetype === 'void_reaver')) {
            if (enemy.isBoss && enemy.enraged) {
              // Phase 2 Enraged Boss alternates 3-orb radial fan volley + telegraphed ground hazard!
              this._fireEnemyVolley(enemy, player.pos, 3, 20, 0xf43f5e, 0.9);
              const gHaz = this.world.getGroundInfo(player.pos.x, player.pos.z, 999);
              this._spawnGroundHazard(
                new THREE.Vector3(player.pos.x, gHaz.walkable ? gHaz.y : player.pos.y, player.pos.z),
                4.6,
                Math.round(enemy.dmg * 1.1),
                0xef4444,
                0.85
              );
              enemy.atkCooldown = 1.9 / enrageRate;
            } else {
              const volleyCount = enemy.archetype === 'void_reaver' ? 3 : 1;
              this._fireEnemyVolley(enemy, player.pos, volleyCount, 18, 0xc084fc, 0.85);
              enemy.atkCooldown = (enemy.isBoss ? 2.0 : 2.5) / enrageRate;
            }
          }
        }
      }
    }

    // Sky-Leviathan World Raid Boss
    if (this.leviathan && this.leviathan.alive) {
      const lev = this.leviathan;
      lev.lifeTimer -= dt;
      if (lev.lifeTimer <= 0) {
        this.despawnLeviathan();
        this.cb.onLeviathanTimeout();
        return;
      }

      const levRate = lev.enraged ? 1.35 : 1.0;
      lev.orbitAngle += dt * 0.38 * levRate;
      const cx = RAID_PLATFORM.center.x;
      const cy = RAID_PLATFORM.center.y + 8 + Math.sin(elapsed * 1.4) * 2.5;
      const cz = RAID_PLATFORM.center.z;
      lev.mesh.position.set(cx + Math.cos(lev.orbitAngle) * 20, cy, cz + Math.sin(lev.orbitAngle) * 20);
      lev.mesh.rotation.y = -lev.orbitAngle;

      const segs = lev.mesh.userData.segments;
      for (let i = 1; i < segs.length; i++) {
        segs[i].position.x = Math.sin(elapsed * 3.8 - i * 0.45) * (0.45 + i * 0.12);
        segs[i].position.y = Math.cos(elapsed * 2.9 - i * 0.4) * 0.45;
      }

      lev.atkCooldown -= dt;
      if (lev.atkCooldown <= 0 && lev.mesh.position.distanceTo(player.pos) < 58) {
        lev.atkCooldown = 2.2 / levRate;
        this._fireEnemyVolley(lev, player.pos, lev.enraged ? 3 : 1, 19, 0x38bdf8, 1.0);
        if (lev.enraged) {
          this._spawnGroundHazard(
            new THREE.Vector3(player.pos.x, RAID_PLATFORM.center.y, player.pos.z),
            4.8,
            lev.dmg,
            0x38bdf8,
            0.9
          );
        }
      }
    }
  }
}
