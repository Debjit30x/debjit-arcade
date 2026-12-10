import * as THREE from 'three';
import { ISLANDS, BLADES, BLASTERS, CORES, RAID_PLATFORM } from './config.js';
import { createEnemyRig, createSkyLeviathan } from './models.js';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _ray = new THREE.Ray();
const _sphere = new THREE.Sphere();

export class CombatSystem {
  constructor(scene, world, audio, callbacks) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.cb = callbacks;

    this.enemies = [];
    this.leviathan = null;
    this.projectiles = [];
    this.effects = [];
    this.particles = [];
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.shakeAmp = 0;

    this._initPools();
    this._spawnWorldEnemies();
  }

  _initPools() {
    const pGeo = new THREE.OctahedronGeometry(0.18, 0);
    for (let i = 0; i < 120; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({ mesh, mat, vel: new THREE.Vector3(), life: 0, maxLife: 0.4 });
    }
  }

  _spawnWorldEnemies() {
    for (const isl of ISLANDS) {
      isl.mobSpawns.forEach((sp, idx) => {
        this.enemies.push(
          this._createEnemyEntity({
            id: `${isl.mobType}_${idx}`,
            type: isl.mobType,
            name: isl.mobLabel,
            level: isl.mobLevel,
            maxHp: isl.mobHp,
            dmg: isl.mobDmg,
            gold: isl.mobGold,
            xp: isl.mobXp,
            islandId: isl.id,
            homeX: sp.x,
            homeY: isl.center.y,
            homeZ: sp.z,
            isBoss: false,
            respawnDelay: 6.5
          })
        );
      });

      this.enemies.push(
        this._createEnemyEntity({
          id: isl.boss.id,
          type: isl.boss.id,
          name: isl.boss.name,
          level: isl.boss.level,
          maxHp: isl.boss.hp,
          dmg: isl.boss.dmg,
          gold: isl.boss.gold,
          xp: isl.boss.xp,
          islandId: isl.id,
          homeX: isl.boss.x,
          homeY: isl.center.y,
          homeZ: isl.boss.z,
          isBoss: true,
          respawnDelay: 18
        })
      );
    }
  }

  _createEnemyEntity(cfg) {
    const mesh = createEnemyRig(cfg.type, cfg.isBoss);
    mesh.position.set(cfg.homeX, cfg.homeY, cfg.homeZ);
    // On Haven Spire, have initial 3 Sky-Bandits face player spawn!
    if (cfg.islandId === 'haven' && !cfg.isBoss) {
      mesh.rotation.y = Math.PI;
    }
    this.scene.add(mesh);
    return {
      ...cfg,
      hp: cfg.maxHp,
      mesh,
      vel: new THREE.Vector3(),
      alive: true,
      respawnTimer: 0,
      atkCooldown: 0.8 + Math.random() * 0.8,
      windupTimer: 0,
      stunTimer: 0,
      frozenTimer: 0,
      galeTimer: 0,
      burnTimer: 0,
      burnDmg: 0,
      aggro: false
    };
  }

  spawnLeviathan(playerLevel) {
    if (this.leviathan && this.leviathan.alive) return this.leviathan;
    const mesh = createSkyLeviathan();
    const cx = RAID_PLATFORM.center.x;
    const cy = RAID_PLATFORM.center.y + 7;
    const cz = RAID_PLATFORM.center.z;
    mesh.position.set(cx, cy, cz);
    this.scene.add(mesh);

    const scaledHp = Math.floor(3500 + playerLevel * 180);
    this.leviathan = {
      id: 'sky_leviathan',
      type: 'sky_leviathan',
      name: 'Sky-Leviathan (World Raid)',
      level: Math.max(15, playerLevel + 5),
      hp: scaledHp,
      maxHp: scaledHp,
      dmg: 22 + Math.floor(playerLevel * 0.85),
      gold: 1600 + playerLevel * 25,
      xp: 1200 + playerLevel * 40,
      mesh,
      alive: true,
      isBoss: true,
      isLeviathan: true,
      orbitAngle: 0,
      atkCooldown: 2.2,
      lifeTimer: 240,
      frozenTimer: 0,
      galeTimer: 0,
      stunTimer: 0,
      burnTimer: 0,
      burnDmg: 0,
      vel: new THREE.Vector3()
    };
    this.audio.playLeviathanHorn();
    this.cb.onCallout('⚡ SKY-LEVIATHAN AWAKENS!', 'Click the Raid Banner or head to Sky-Sea Raid Ring!', '#38bdf8');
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
    if (!pool.length) {
      pool = alive.filter((e) => !e.isBoss);
    }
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

  spawnParticles(pos, colorHex, count = 12, speed = 7.5, scale = 1.0) {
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
      p.vel.set(Math.cos(theta) * Math.cos(phi) * spd, Math.abs(Math.sin(phi)) * spd + 1.5, Math.sin(theta) * Math.cos(phi) * spd);
      p.maxLife = 0.28 + Math.random() * 0.24;
      p.life = p.maxLife;
      if (++spawned >= count) break;
    }
  }

  _spawnSlashArc(origin, yaw, radius, colorHex, tilt = 0) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.55, radius, 12, 1, -Math.PI * 0.45, Math.PI * 0.9),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    mesh.position.set(origin.x, origin.y + 1.15, origin.z);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = yaw - Math.PI * 0.5;
    mesh.rotation.x = Math.PI * 0.5 + tilt;
    this.scene.add(mesh);
    this.effects.push({ mesh, life: 0.19, maxLife: 0.19, grow: 2.2 });
  }

  _spawnRingWave(origin, colorHex, maxRadius = 6.5, duration = 0.36) {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.14, 6, 18),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 })
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(origin.x, origin.y + 0.6, origin.z);
    this.scene.add(mesh);
    this.effects.push({ mesh, life: duration, maxLife: duration, targetScale: maxRadius });
  }

  _spawnBeam(start, end, colorHex, radius = 0.08, life = 0.16) {
    const dist = Math.max(0.2, start.distanceTo(end));
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, dist, 6),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 })
    );
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(_v3.set(0, 1, 0), _v2.copy(end).sub(start).normalize());
    this.scene.add(mesh);
    this.effects.push({ mesh, life, maxLife: life, fadeOnly: true });
  }

  _spawnProjectile({ pos, vel, radius, colorHex, owner, dmg, element = null, piercing = false, gravityPull = false, life = 2.2 }) {
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(radius, 0),
      new THREE.MeshBasicMaterial({ color: colorHex })
    );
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
      gravityPull,
      life,
      hitIds: new Set()
    });
  }

  triggerHitStop(dur = 0.045, shake = 0.24) {
    this.hitStopTimer = Math.max(this.hitStopTimer, dur);
    this.shakeTimer = Math.max(this.shakeTimer, 0.18);
    this.shakeAmp = Math.max(this.shakeAmp, shake);
  }

  _getDamageMult(save, kind) {
    let mult = 1;
    if (kind === 'blade') mult += (save.stats.blade - 1) * 0.1 + (save.bladeMasteryLv - 1) * 0.025;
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
      hitPos = null
    } = opts;

    let finalDmg = Math.max(1, Math.round(rawDmg));
    enemy.hp -= finalDmg;
    enemy.aggro = true;

    const worldPos = hitPos
      ? hitPos.clone()
      : enemy.mesh.position.clone().add(new THREE.Vector3(0, (enemy.mesh.userData.scale || 1.6) * 1.5, 0));

    this.cb.onDamageNumber(worldPos, isCrit ? `${finalDmg}!` : `${finalDmg}`, tag || (isCrit ? 'crit' : 'normal'));
    this.spawnParticles(worldPos, isCrit ? 0xfbbf24 : 0xffffff, isCrit ? 14 : 7, 6.5, isCrit ? 1.1 : 0.8);
    this.audio.playHit(isCrit);

    if (knockback && !enemy.isLeviathan) {
      enemy.vel.addScaledVector(knockback, enemy.isBoss ? 0.28 : 1.0);
    }

    // Apply Elemental Statuses & Check Resonance Combos
    if (element === 'cryo') {
      enemy.frozenTimer = Math.max(enemy.frozenTimer, opts.freezeDur || 4.0);
    } else if (element === 'gale') {
      enemy.galeTimer = Math.max(enemy.galeTimer, opts.galeDur || 4.5);
    } else if (element === 'volt' && enemy.frozenTimer > 0) {
      // RESONANCE: Cryo Frozen + Volt -> OVERLOAD SHATTER!
      enemy.frozenTimer = 0;
      const shatterDmg = Math.round(finalDmg * 2.15 + 95);
      this._triggerResonanceExplosion(enemy.mesh.position, 8.5, shatterDmg, 0x38bdf8, '⚡ OVERLOAD SHATTER!', 'Cryo + Volt Resonance');
    } else if (element === 'pyro' && enemy.galeTimer > 0) {
      // RESONANCE: Gale Vortex + Pyro -> FIRESTORM!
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
    this.triggerHitStop(0.075, 0.55);
    this._spawnRingWave(center, colorHex, radius, 0.48);
    this.spawnParticles(center.clone().add(new THREE.Vector3(0, 1.5, 0)), colorHex, 26, 12, 1.35);
    this.cb.onCallout(title, sub, `#${colorHex.toString(16).padStart(6, '0')}`);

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
    enemy.respawnTimer = enemy.respawnDelay || 8;
    enemy.mesh.visible = false;
    this.spawnParticles(enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xfbbf24, 22, 9.5, 1.25);

    if (enemy.isLeviathan) {
      this.scene.remove(enemy.mesh);
      this.leviathan = null;
    }
    this.cb.onEnemyDefeated(enemy);
  }

  /* ========================================================================
     PLAYER ACTIONS: [1] BLADE, [2] BLASTER, [3] AETHER CORE + [F] MOBILITY
     ======================================================================== */

  performBladeCombo(player, save, comboStep) {
    const blade = BLADES.find((b) => b.id === save.equippedBlade) || BLADES[0];
    const isGolden = save.bladeMasteryLv >= 50;
    const arcColor = isGolden ? 0xfbbf24 : blade.color;
    const dmgBase = blade.damage * this._getDamageMult(save, 'blade') * (comboStep === 3 ? 1.55 : 1.0);
    const elem = blade.id === 'solar_odachi' ? 'pyro' : blade.id === 'glacier_claymore' ? 'cryo' : null;

    this.audio.playSlash(comboStep);
    this._spawnSlashArc(player.pos, player.yaw, blade.range, arcColor, (comboStep % 2 === 0 ? 1 : -1) * 0.25);

    const fwd = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    let hitAny = false;
    for (const enemy of this.getActiveTargets()) {
      const toE = _v1.copy(enemy.mesh.position).sub(player.pos);
      const dist = toE.length();
      const maxR = blade.range + (enemy.isLeviathan ? 6.0 : enemy.isBoss ? 1.6 : 0.8);
      if (dist <= maxR) {
        toE.y = 0;
        toE.normalize();
        if (toE.dot(fwd) > -0.15 || dist < 2.2) {
          this.damageEnemy(enemy, dmgBase, {
            isCrit: comboStep === 3,
            element: elem,
            knockback: fwd.clone().multiplyScalar(comboStep === 3 ? 6 : 2.5)
          });
          hitAny = true;
        }
      }
    }
    if (hitAny) {
      this.triggerHitStop(comboStep === 3 ? 0.05 : 0.028, comboStep === 3 ? 0.28 : 0.14);
      this.cb.onWeaponHit('blade', 18);
    }
  }

  performBladeSkillZ(player, save) {
    // Crescent Wave
    const blade = BLADES.find((b) => b.id === save.equippedBlade) || BLADES[0];
    const colorHex = save.bladeMasteryLv >= 50 ? 0xfbbf24 : blade.color;
    const fwd = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    const dmg = blade.damage * 1.9 * this._getDamageMult(save, 'blade');
    this.audio.playSlash(3);
    this._spawnProjectile({
      pos: player.pos.clone().add(new THREE.Vector3(0, 1.2, 0)).addScaledVector(fwd, 1.0),
      vel: fwd.multiplyScalar(28),
      radius: 0.72,
      colorHex,
      owner: 'player',
      dmg,
      element: blade.id === 'solar_odachi' ? 'pyro' : null,
      piercing: true,
      life: 1.2
    });
    this.cb.onWeaponHit('blade', 24);
  }

  performBladeSkillX(player, save) {
    // Blink Lunge (Unlocks at Blade Mastery Lv. 15)
    const blade = BLADES.find((b) => b.id === save.equippedBlade) || BLADES[0];
    const colorHex = save.bladeMasteryLv >= 50 ? 0xfbbf24 : blade.color;
    const fwd = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    const start = player.pos.clone();

    player.pos.addScaledVector(fwd, 9.5);
    const ground = this.world.getGroundInfo(player.pos.x, player.pos.z, save.level);
    if (ground.walkable) {
      player.pos.y = Math.max(player.pos.y, ground.y);
    } else {
      player.pos.copy(start).addScaledVector(fwd, 3.0);
    }

    const dmg = blade.damage * 2.85 * this._getDamageMult(save, 'blade');
    this.audio.playSlash(3);
    this._spawnBeam(start.clone().add(new THREE.Vector3(0, 1.1, 0)), player.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), colorHex, 0.32, 0.25);
    this._spawnRingWave(player.pos, colorHex, 6.2, 0.35);

    let hits = 0;
    for (const enemy of this.getActiveTargets()) {
      if (enemy.mesh.position.distanceTo(player.pos) <= 7.0 || enemy.mesh.position.distanceTo(start) <= 5.0) {
        this.damageEnemy(enemy, dmg, { isCrit: true, knockback: fwd.clone().multiplyScalar(7) });
        hits++;
      }
    }
    if (hits > 0) {
      this.triggerHitStop(0.06, 0.42);
      this.cb.onWeaponHit('blade', 32);
    }
  }

  performParry(player) {
    player.parryTimer = 0.55;
    player.rig.userData.parryShield.visible = true;
    this.audio.playParryClang();

    // Instant close-range parry check against enemies mid-windup
    let deflected = false;
    for (const enemy of this.getActiveTargets()) {
      if (enemy.windupTimer > 0 && enemy.mesh.position.distanceTo(player.pos) <= 5.5) {
        enemy.windupTimer = 0;
        enemy.stunTimer = 2.4;
        deflected = true;
        this.cb.onDamageNumber(enemy.mesh.position.clone().add(new THREE.Vector3(0, 2.5, 0)), 'PARRIED!', 'parry');
      }
    }
    // Check incoming projectiles right around player
    for (const proj of this.projectiles) {
      if (proj.owner === 'enemy' && proj.mesh.position.distanceTo(player.pos.clone().add(new THREE.Vector3(0, 1.1, 0))) <= 4.2) {
        proj.owner = 'player';
        proj.vel.negate().multiplyScalar(1.65);
        proj.dmg = Math.round(proj.dmg * 2.4);
        proj.mesh.material.color.setHex(0xfde047);
        proj.life = 2.2;
        deflected = true;
      }
    }
    if (deflected) {
      this.triggerHitStop(0.055, 0.32);
      this.cb.onParrySuccess();
    }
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
        _sphere.set(bodyCenter, (enemy.isLeviathan ? 4.2 : 0.85 * s));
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

      this._spawnBeam(muzzlePos, bestPoint, beamColor, isGolden ? 0.075 : 0.05, 0.12);

      if (bestEnemy) {
        const mult = isHeadshot ? 1.5 : 1.0;
        const elem = blaster.id === 'cryo_scattergun' ? 'cryo' : blaster.id === 'helios_railcannon' ? 'pyro' : null;
        this.damageEnemy(bestEnemy, dmgBase * mult, {
          isCrit: isHeadshot,
          element: elem,
          hitPos: bestPoint,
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
    // Scatter Blast (close-range knockback burst)
    const blaster = BLASTERS.find((b) => b.id === save.equippedBlaster) || BLASTERS[0];
    const colorHex = save.blasterMasteryLv >= 50 ? 0xfbbf24 : blaster.color;
    const fwd = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    fwd.y = 0;
    fwd.normalize();

    const dmg = blaster.damage * 2.3 * this._getDamageMult(save, 'blaster');
    this.audio.playShot('cryo_scattergun');
    this._spawnSlashArc(player.pos, Math.atan2(fwd.x, fwd.z), 6.5, colorHex, 0);

    let hits = 0;
    for (const enemy of this.getActiveTargets()) {
      const toE = _v1.copy(enemy.mesh.position).sub(player.pos);
      const dist = toE.length();
      if (dist <= 9.2) {
        toE.y = 0;
        toE.normalize();
        if (toE.dot(fwd) > 0.2 || dist < 2.6) {
          this.damageEnemy(enemy, dmg, {
            isCrit: true,
            knockback: toE.clone().multiplyScalar(11)
          });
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
    // Piercing Rail-Shot (Unlocks at Blaster Mastery Lv. 15)
    const blaster = BLASTERS.find((b) => b.id === save.equippedBlaster) || BLASTERS[0];
    const colorHex = save.blasterMasteryLv >= 50 ? 0xfbbf24 : 0x38bdf8;
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    _ray.copy(raycaster.ray);

    const muzzlePos = new THREE.Vector3();
    player.rig.userData.weaponMount.getWorldPosition(muzzlePos);
    const farEnd = _ray.origin.clone().addScaledVector(_ray.direction, 75);

    this.audio.playShot('helios_railcannon');
    this._spawnBeam(muzzlePos, farEnd, colorHex, 0.24, 0.28);
    this.triggerHitStop(0.045, 0.34);

    const dmg = blaster.damage * 3.8 * this._getDamageMult(save, 'blaster');
    let hits = 0;
    for (const enemy of this.getActiveTargets()) {
      const s = enemy.mesh.userData.scale || 1;
      const center = enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.15 * s, 0));
      const dToRay = _ray.distanceToPoint(center);
      if (dToRay <= (enemy.isLeviathan ? 5.0 : 1.55 * s)) {
        this.damageEnemy(enemy, dmg, { isCrit: true, hitPos: center });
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
      // RMB in Core slot: Elemental Pulse Guard & Parry
      player.parryTimer = 0.5;
      player.rig.userData.parryShield.visible = true;
      this.audio.playElement(core.id, false);
      this._spawnRingWave(player.pos, core.hex, 5.2, 0.32);
      for (const enemy of this.getActiveTargets()) {
        if (enemy.mesh.position.distanceTo(player.pos) <= 5.4) {
          this.damageEnemy(enemy, 32 * mult, {
            element: core.id,
            knockback: enemy.mesh.position.clone().sub(player.pos).setY(0).normalize().multiplyScalar(7)
          });
        }
      }
      return;
    }

    // LMB in Core slot: Elemental Bolt
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    this.audio.playElement(core.id, false);
    this._spawnProjectile({
      pos: player.pos.clone().add(new THREE.Vector3(0, 1.35, 0)),
      vel: dir.multiplyScalar(34),
      radius: 0.42,
      colorHex: core.hex,
      owner: 'player',
      dmg: 38 * mult,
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
      // Core Mobility / Flight Skill
      this.audio.playDash();
      this.spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1, 0)), core.hex, 16, 8, 1.1);
      if (core.id === 'gale') {
        // True Sky-Flight toggle!
        player.isFlying = !player.isFlying;
        if (player.isFlying) {
          player.vel.y = 8;
          this.cb.onCallout('TRUE SKY-FLIGHT ACTIVE', 'Space Ascend · W/S Fly · Press F to Land', core.color);
        }
        return true;
      }
      const dashDist = core.id === 'volt' || core.id === 'void' ? 11.5 : 8.5;
      const start = player.pos.clone();
      player.pos.addScaledVector(flatFwd, dashDist);
      const g = this.world.getGroundInfo(player.pos.x, player.pos.z, save.level);
      if (g.walkable) {
        player.pos.y = Math.max(player.pos.y, g.y + 0.35);
      } else if (core.id === 'pyro') {
        player.vel.y = 9.5;
      } else {
        player.pos.copy(start).addScaledVector(flatFwd, 3.0);
      }
      this._spawnBeam(start.add(new THREE.Vector3(0, 1, 0)), player.pos.clone().add(new THREE.Vector3(0, 1, 0)), core.hex, 0.25, 0.22);
      return true;
    }

    // Z / X / C Core Abilities
    this.audio.playElement(core.id, slotKey !== 'z');
    if (slotKey === 'z') {
      const count = core.id === 'pyro' ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) * 0.5) * 0.14;
        const v = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread).multiplyScalar(32);
        this._spawnProjectile({
          pos: player.pos.clone().add(new THREE.Vector3(0, 1.35, 0)),
          vel: v,
          radius: core.id === 'void' ? 0.65 : 0.45,
          colorHex: core.hex,
          owner: 'player',
          dmg: (count > 1 ? 36 : 78) * mult,
          element: core.id,
          gravityPull: core.id === 'void',
          life: 1.8
        });
      }
      return true;
    }

    if (slotKey === 'x') {
      const center = player.pos.clone().addScaledVector(flatFwd, 5.5);
      this._spawnRingWave(center, core.hex, 8.8, 0.45);
      this.spawnParticles(center.clone().add(new THREE.Vector3(0, 1.2, 0)), core.hex, 24, 10, 1.25);

      const dmg = 95 * mult;
      for (const enemy of this.getActiveTargets()) {
        if (enemy.mesh.position.distanceTo(center) <= 9.2 + (enemy.isLeviathan ? 4 : 0)) {
          if ((core.id === 'gale' || core.id === 'void') && !enemy.isLeviathan) {
            // Pull enemies tightly together into vortex center!
            const pullVec = center.clone().sub(enemy.mesh.position).setY(0);
            enemy.mesh.position.addScaledVector(pullVec, 0.72);
          }
          this.damageEnemy(enemy, dmg, {
            isCrit: true,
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
      this.spawnParticles(center.clone().add(new THREE.Vector3(0, 2.2, 0)), core.hex, 34, 13, 1.5);

      if (core.id === 'volt') {
        const sky = center.clone().add(new THREE.Vector3(0, 28, 0));
        this._spawnBeam(sky, center, 0xfde047, 0.55, 0.35);
      }

      const dmg = 155 * mult;
      for (const enemy of this.getActiveTargets()) {
        if (enemy.mesh.position.distanceTo(center) <= 12.2 + (enemy.isLeviathan ? 5 : 0)) {
          this.damageEnemy(enemy, dmg, {
            isCrit: true,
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
     UPDATE LOOP (ENEMY AI, LEVIATHAN RAID, PROJECTILES, EFFECTS)
     ======================================================================== */

  update(dt, elapsed, player, save, isPlayerInSafePlaza) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Update particles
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

    // Update temporary VFX meshes
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.life -= dt;
      if (fx.life <= 0) {
        this.scene.remove(fx.mesh);
        this.effects.splice(i, 1);
        continue;
      }
      const prog = 1 - fx.life / fx.maxLife;
      if (fx.targetScale) {
        fx.mesh.scale.setScalar(0.5 + prog * fx.targetScale);
      } else if (fx.grow) {
        fx.mesh.scale.setScalar(1 + prog * 0.45);
      }
      fx.mesh.material.opacity = 1 - prog;
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.mesh.position.addScaledVector(pr.vel, dt);
      pr.mesh.rotation.y += dt * 10;

      let remove = pr.life <= 0;

      if (!remove && pr.owner === 'player') {
        for (const enemy of this.getActiveTargets()) {
          if (pr.hitIds.has(enemy.id)) continue;
          const s = enemy.mesh.userData.scale || 1;
          const center = enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.1 * s, 0));
          const hitRad = pr.radius + (enemy.isLeviathan ? 4.4 : 0.95 * s);
          if (pr.mesh.position.distanceTo(center) <= hitRad) {
            pr.hitIds.add(enemy.id);
            this.damageEnemy(enemy, pr.dmg, {
              element: pr.element,
              hitPos: pr.mesh.position
            });
            if (!pr.piercing) {
              remove = true;
              break;
            }
          }
        }
      } else if (!remove && pr.owner === 'enemy') {
        const pCenter = player.pos.clone().add(new THREE.Vector3(0, 1.1, 0));
        if (pr.mesh.position.distanceTo(pCenter) <= pr.radius + 0.9) {
          if (player.parryTimer > 0) {
            // Parry deflects projectile right back!
            pr.owner = 'player';
            pr.vel.negate().multiplyScalar(1.7);
            pr.dmg = Math.round(pr.dmg * 2.4);
            pr.mesh.material.color.setHex(0xfde047);
            pr.life = 2.0;
            this.audio.playParryClang();
            this.triggerHitStop(0.05, 0.3);
            this.cb.onDamageNumber(pCenter, 'DEFLECT!', 'parry');
            this.cb.onParrySuccess();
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

    // Update World Enemies
    for (const enemy of this.enemies) {
      if (!enemy.alive) {
        enemy.respawnTimer -= dt;
        if (enemy.respawnTimer <= 0) {
          enemy.alive = true;
          enemy.hp = enemy.maxHp;
          enemy.aggro = false;
          enemy.frozenTimer = 0;
          enemy.galeTimer = 0;
          enemy.stunTimer = 0;
          enemy.burnTimer = 0;
          enemy.mesh.position.set(enemy.homeX, enemy.homeY, enemy.homeZ);
          enemy.mesh.visible = true;
        }
        continue;
      }

      // Status overlays & burn DoT
      enemy.mesh.userData.iceBlock.visible = enemy.frozenTimer > 0;
      enemy.mesh.userData.galeRing.visible = enemy.galeTimer > 0;
      enemy.mesh.userData.stunRing.visible = enemy.stunTimer > 0;

      if (enemy.galeTimer > 0) {
        enemy.galeTimer -= dt;
        enemy.mesh.userData.galeRing.rotation.z += dt * 8;
      }
      if (enemy.burnTimer > 0) {
        enemy.burnTimer -= dt;
        if (Math.random() < dt * 10) {
          this.damageEnemy(enemy, enemy.burnDmg * 0.25, { tag: 'normal' });
        }
      }

      // Knockback physics
      if (enemy.vel.lengthSq() > 0.02) {
        enemy.mesh.position.addScaledVector(enemy.vel, dt);
        enemy.vel.multiplyScalar(Math.max(0, 1 - dt * 8));
        const g = this.world.getGroundInfo(enemy.mesh.position.x, enemy.mesh.position.z, 999);
        if (!g.walkable) {
          enemy.mesh.position.set(enemy.homeX, enemy.homeY, enemy.homeZ);
          enemy.vel.set(0, 0, 0);
        }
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
      const aggroRange = enemy.isBoss ? 22 : 16;
      if (!isPlayerInSafePlaza && distToPlayer <= aggroRange) {
        enemy.aggro = true;
      } else if (isPlayerInSafePlaza || distToPlayer > 30) {
        enemy.aggro = false;
      }

      if (!enemy.aggro) {
        // Gentle return home if displaced
        const dHome = Math.hypot(enemy.homeX - enemy.mesh.position.x, enemy.homeZ - enemy.mesh.position.z);
        if (dHome > 1.2) {
          const dir = _v1.set(enemy.homeX - enemy.mesh.position.x, 0, enemy.homeZ - enemy.mesh.position.z).normalize();
          enemy.mesh.position.addScaledVector(dir, dt * 4.5);
          enemy.mesh.rotation.y = Math.atan2(dir.x, dir.z);
        }
        continue;
      }

      const dirToP = _v1.set(player.pos.x - enemy.mesh.position.x, 0, player.pos.z - enemy.mesh.position.z);
      const flatDist = dirToP.length();
      if (flatDist > 0.01) dirToP.divideScalar(flatDist);
      enemy.mesh.rotation.y = Math.atan2(dirToP.x, dirToP.z);

      const desiredRange = enemy.isBoss ? 4.2 : 2.8;
      if (flatDist > desiredRange) {
        const moveSpd = enemy.isBoss ? 4.4 : 4.8;
        const nextX = enemy.mesh.position.x + dirToP.x * moveSpd * dt;
        const nextZ = enemy.mesh.position.z + dirToP.z * moveSpd * dt;
        const gCheck = this.world.getGroundInfo(nextX, nextZ, 999);
        if (gCheck.walkable && !gCheck.isSafePlaza) {
          enemy.mesh.position.x = nextX;
          enemy.mesh.position.z = nextZ;
          enemy.mesh.position.y = gCheck.y;
          const walkBob = Math.sin(elapsed * 9) * 0.45;
          enemy.mesh.userData.leftLeg.rotation.x = walkBob;
          enemy.mesh.userData.rightLeg.rotation.x = -walkBob;
        }
      }

      // Windup & Attack
      if (enemy.windupTimer > 0) {
        enemy.windupTimer -= dt;
        enemy.mesh.userData.weapon.rotation.x = -0.8;
        if (enemy.windupTimer <= 0) {
          enemy.mesh.userData.weapon.rotation.x = Math.PI * 0.32;
          if (flatDist <= (enemy.isBoss ? 5.6 : 4.0)) {
            if (player.parryTimer > 0) {
              enemy.stunTimer = 2.4;
              this.audio.playParryClang();
              this.triggerHitStop(0.055, 0.35);
              this.cb.onDamageNumber(player.pos.clone().add(new THREE.Vector3(0, 2, 0)), 'PARRY STUN!', 'parry');
              this.cb.onParrySuccess();
            } else if (player.invulnTimer <= 0) {
              this.cb.onPlayerHit(enemy.dmg);
            }
          }
          enemy.atkCooldown = enemy.isBoss ? 1.55 : 1.75;
        }
      } else {
        enemy.atkCooldown -= dt;
        if (enemy.atkCooldown <= 0) {
          if (flatDist <= (enemy.isBoss ? 5.0 : 3.4)) {
            enemy.windupTimer = 0.42;
          } else if (flatDist <= 22 && (enemy.isBoss || enemy.type !== 'sky_bandit')) {
            const pPos = enemy.mesh.position.clone().add(new THREE.Vector3(0, 1.5 * (enemy.mesh.userData.scale || 1), 0));
            const pTarget = player.pos.clone().add(new THREE.Vector3(0, 1.1, 0));
            const shotVel = pTarget.sub(pPos).normalize().multiplyScalar(17);
            this._spawnProjectile({
              pos: pPos,
              vel: shotVel,
              radius: enemy.isBoss ? 0.45 : 0.3,
              colorHex: 0xef4444,
              owner: 'enemy',
              dmg: Math.round(enemy.dmg * 0.85),
              life: 2.4
            });
            enemy.atkCooldown = enemy.isBoss ? 2.1 : 2.6;
          }
        }
      }
    }

    // Update Sky-Leviathan Raid Boss
    if (this.leviathan && this.leviathan.alive) {
      const lev = this.leviathan;
      lev.lifeTimer -= dt;
      if (lev.lifeTimer <= 0) {
        this.despawnLeviathan();
        this.cb.onLeviathanTimeout();
        return;
      }

      lev.orbitAngle += dt * 0.38;
      const cx = RAID_PLATFORM.center.x;
      const cy = RAID_PLATFORM.center.y + 8 + Math.sin(elapsed * 1.4) * 2.5;
      const cz = RAID_PLATFORM.center.z;
      const rx = cx + Math.cos(lev.orbitAngle) * 20;
      const rz = cz + Math.sin(lev.orbitAngle) * 20;

      lev.mesh.position.set(rx, cy, rz);
      lev.mesh.rotation.y = -lev.orbitAngle;

      // Undulate tail segments
      const segs = lev.mesh.userData.segments;
      for (let i = 1; i < segs.length; i++) {
        segs[i].position.x = Math.sin(elapsed * 3.8 - i * 0.45) * (0.45 + i * 0.12);
        segs[i].position.y = Math.cos(elapsed * 2.9 - i * 0.4) * 0.45;
      }

      lev.atkCooldown -= dt;
      if (lev.atkCooldown <= 0 && lev.mesh.position.distanceTo(player.pos) < 58) {
        lev.atkCooldown = 2.4;
        const pPos = lev.mesh.position.clone();
        const shotVel = player.pos.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(pPos).normalize().multiplyScalar(18);
        this._spawnProjectile({
          pos: pPos,
          vel: shotVel,
          radius: 0.72,
          colorHex: 0x38bdf8,
          owner: 'enemy',
          dmg: lev.dmg,
          life: 3.4
        });
      }
    }
  }
}
