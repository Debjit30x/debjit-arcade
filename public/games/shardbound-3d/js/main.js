import * as THREE from 'three';
import {
  SAVE_KEY,
  ISLANDS,
  BLADES,
  BLASTERS,
  CORES,
  CORE_ROLL_COST,
  STAT_RESET_COST,
  AWAKENING_COST,
  QUESTS,
  RAID_PLATFORM,
  DAILY_REWARDS,
  xpForLevel,
  masteryXpForLevel,
  getDefaultSave,
  decodeSaveCode
} from './config.js';
import { SoundEngine } from './audio.js';
import { createHeroRig, createBladeMesh, createBlasterMesh } from './models.js';
import { SkyWorld } from './world.js';
import { CombatSystem } from './combat.js';
import { GameUI } from './ui.js';

const RAID_INTERVAL_MS = 15 * 60 * 1000;

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return getDefaultSave();
    const parsed = JSON.parse(raw);
    return {
      ...getDefaultSave(),
      ...parsed,
      stats: { ...getDefaultSave().stats, ...(parsed.stats || {}) },
      settings: { ...getDefaultSave().settings, ...(parsed.settings || {}) }
    };
  } catch {
    return getDefaultSave();
  }
}

class ShardBoundGame {
  constructor() {
    this.save = loadSave();
    if (!this.save.nextLeviathanEpoch || this.save.nextLeviathanEpoch < Date.now() - 240000) {
      this.save.nextLeviathanEpoch = Date.now() + RAID_INTERVAL_MS;
    }

    this.audio = new SoundEngine();
    this.audio.setMuted(this.save.settings.muted);

    this.canvas = document.getElementById('game-canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 460);

    this.world = new SkyWorld(this.scene);

    // Player state
    this.player = {
      pos: new THREE.Vector3(0, 0, 4),
      vel: new THREE.Vector3(0, 0, 0),
      yaw: 0,
      grounded: true,
      jumpsLeft: 2,
      isFlying: false,
      parryTimer: 0,
      invulnTimer: 0,
      swingAnim: 0,
      comboStep: 0,
      comboResetTimer: 0,
      fireCooldown: 0,
      hp: this.getMaxHp(),
      lastSafePos: new THREE.Vector3(0, 0, 4),
      rig: createHeroRig()
    };
    this.scene.add(this.player.rig);
    this._syncPlayerVisuals();

    // Camera state facing +Z toward the 3 Haven Spire Sky-Bandits on spawn
    this.camYaw = 0;
    this.camPitch = 0.25;
    this.isAiming = false;
    this.keys = new Set();
    this.mouseDownL = false;
    this.mouseDrag = { active: false, moved: false, lastX: 0, lastY: 0 };
    this.touchState = { moveX: 0, moveZ: 0, atkHeld: false };

    this.cooldowns = { rmb: 0, z: 0, x: 0, c: 0, f: 0 };
    this.currentIslandId = 'haven';
    this.lastGateToastTime = 0;
    this.elapsed = 0;
    this.saveDirtyTimer = 0;

    this.ui = new GameUI({
      getSave: () => this.save,
      toggleMute: () => this.toggleMute(),
      selectSlot: (s) => this.selectSlot(s),
      cycleCore: () => this.cycleCore(),
      useSkill: (k) => this.useSkill(k),
      primaryAttack: () => this.primaryAttack(),
      secondaryAction: (down) => this.secondaryAction(down),
      jump: () => this.triggerJump(),
      rotateCamera: (dx, dy) => this._rotateCamera(dx, dy),
      interact: () => this.interactNearest(),
      onRaidBannerClick: () => this.handleRaidBannerClick(),
      isRaidLive: () => Boolean(this.combat.leviathan && this.combat.leviathan.alive),
      warpToIsland: (id) => this.warpToIsland(id),
      acceptQuest: (id) => { this.save.activeQuestId = id; this.save.questProgress = 0; this.persist(); },
      claimQuest: (id) => this.claimQuest(id),
      rollShardAltar: () => this.rollShardAltar(),
      equipCore: (id) => { this.save.equippedCore = id; this._syncPlayerVisuals(); this.persist(); },
      awakenCore: () => this.awakenCore(),
      equipBlade: (id) => { this.save.equippedBlade = id; this._syncPlayerVisuals(); this.persist(); },
      buyBlade: (id) => this.buyWeapon('blade', id),
      equipBlaster: (id) => { this.save.equippedBlaster = id; this._syncPlayerVisuals(); this.persist(); },
      buyBlaster: (id) => this.buyWeapon('blaster', id),
      allocateStat: (k) => this.allocateStat(k),
      resetStats: () => this.resetStats(),
      claimDaily: () => this.claimDaily(),
      setSensitivity: (v) => { this.save.settings.sensitivity = v; this.persist(); },
      togglePointerLock: () => { this.save.settings.pointerLock = !this.save.settings.pointerLock; this.persist(); },
      toggleQuality: () => {
        this.save.settings.quality = this.save.settings.quality === 'performance' ? 'high' : 'performance';
        this._applyQuality();
        this.persist();
      },
      importSaveCode: (c) => this.importSaveCode(c),
      onModalToggle: (isOpen) => {
        if (isOpen && document.pointerLockElement) {
          document.exitPointerLock?.();
        }
      }
    });

    this.combat = new CombatSystem(this.scene, this.world, this.audio, {
      onDamageNumber: (pos, text, kind) => this.ui.spawnDamageNumber(pos, text, kind),
      onCrosshairHit: (isCrit) => this.ui.flashCrosshairHit(isCrit),
      onCallout: (t, s, c) => this.ui.showCallout(t, s, c),
      onWeaponHit: (kind, xpGain) => this.grantMasteryXp(kind, xpGain),
      onParrySuccess: () => this.onParrySuccess(),
      onEnemyDefeated: (enemy) => this.onEnemyDefeated(enemy),
      onPlayerHit: (dmg) => this.onPlayerHit(dmg),
      onLeviathanTimeout: () => {
        this.save.nextLeviathanEpoch = Date.now() + RAID_INTERVAL_MS;
        this.persist();
      }
    });

    this.ui.setupTouchControls(this.touchState);
    this._detectEmbeddedAndTouch();
    this._applyQuality();
    this._bindEvents();

    // Expose read/test helper for verification
    window.__shardbound = {
      getState: () => ({
        level: this.save.level,
        gold: this.save.gold,
        slot: this.save.equippedSlot,
        core: this.save.equippedCore,
        blade: this.save.equippedBlade,
        blaster: this.save.equippedBlaster,
        island: this.currentIslandId,
        hp: this.player.hp,
        maxHp: this.getMaxHp(),
        pos: { x: +this.player.pos.x.toFixed(2), y: +this.player.pos.y.toFixed(2), z: +this.player.pos.z.toFixed(2) },
        enemiesAlive: this.combat.enemies.filter((e) => e.alive).length,
        raidLive: Boolean(this.combat.leviathan && this.combat.leviathan.alive)
      }),
      triggerRaidNow: () => this.combat.spawnLeviathan(this.save.level),
      openModal: (name) => this.ui.openModal(name),
      closeModal: () => this.ui.closeModal()
    };

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _detectEmbeddedAndTouch() {
    if (window.self !== window.top) {
      document.body.classList.add('is-embedded');
    }
    const params = new URLSearchParams(window.location.search);
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    const isNarrowLand = Math.min(window.innerWidth, window.innerHeight) <= 500;
    const isTouch = params.get('device') === 'mobile' || coarse || isNarrowLand;
    this.ui.setTouchUiMode(isTouch);
  }

  _applyQuality() {
    const perf = this.save.settings.quality === 'performance';
    this.renderer.shadowMap.enabled = !perf;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, perf ? 1.1 : 1.75));
  }

  getMaxHp() {
    return 120 + (this.save.level - 1) * 18 + (this.save.stats.vitality - 1) * 28;
  }

  persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch {
      // Ignore storage quota restrictions
    }
  }

  _syncPlayerVisuals() {
    const u = this.player.rig.userData;
    const core = CORES[this.save.equippedCore] || CORES.pyro;
    u.scarfMat.color.setHex(core.hex);
    u.scarfMat.emissive.setHex(core.hex);
    u.visorMat.color.setHex(core.hex);
    u.visorMat.emissive.setHex(core.hex);
    u.halo.visible = Boolean(this.save.awakened);

    // Clear mounts
    while (u.weaponMount.children.length) u.weaponMount.remove(u.weaponMount.children[0]);
    while (u.offhandMount.children.length) u.offhandMount.remove(u.offhandMount.children[0]);

    if (this.save.equippedSlot === 1) {
      const mesh = createBladeMesh(this.save.equippedBlade, this.save.bladeMasteryLv >= 50);
      u.weaponMount.add(mesh);
      if (this.save.equippedBlade === 'twin_viper') {
        u.offhandMount.add(createBladeMesh('twin_viper', this.save.bladeMasteryLv >= 50));
      }
    } else if (this.save.equippedSlot === 2) {
      u.weaponMount.add(createBlasterMesh(this.save.equippedBlaster, this.save.blasterMasteryLv >= 50));
    } else {
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshBasicMaterial({ color: core.hex })
      );
      u.weaponMount.add(orb);
    }
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this._detectEmbeddedAndTouch();
    });

    window.addEventListener('message', (ev) => {
      if (ev.data && ev.data.type === 'ZEROFRAME_VIEWPORT') {
        const isNarrowLand = Math.min(window.innerWidth, window.innerHeight) <= 500;
        this.ui.setTouchUiMode(ev.data.device === 'mobile' || Boolean(ev.data.isTouch) || isNarrowLand);
      }
    });

    window.addEventListener('keydown', (e) => {
      this.audio.unlock();
      if (e.key === 'Escape') {
        if (this.ui.activeModal) this.ui.closeModal();
        return;
      }
      if (this.ui.activeModal) return;

      const code = e.code;
      this.keys.add(code);

      if (code === 'Digit1') this.selectSlot(1);
      else if (code === 'Digit2') this.selectSlot(2);
      else if (code === 'Digit3') this.selectSlot(3);
      else if (code === 'Space') {
        e.preventDefault();
        this.triggerJump();
      } else if (code === 'KeyZ') this.useSkill('z');
      else if (code === 'KeyX') this.useSkill('x');
      else if (code === 'KeyC') this.useSkill('c');
      else if (code === 'KeyF') this.useSkill('f');
      else if (code === 'KeyQ') this.cycleCore();
      else if (code === 'KeyE') this.interactNearest();
      else if (code === 'KeyM') this.toggleMute();
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('mousedown', (e) => {
      this.audio.unlock();
      if (this.ui.activeModal) return;

      if (this.save.settings.pointerLock && document.pointerLockElement !== this.canvas && !document.body.classList.contains('is-touch')) {
        try {
          this.canvas.requestPointerLock?.();
        } catch {
          // Pointer lock optional
        }
      }

      if (e.button === 0) {
        this.mouseDownL = true;
        this.mouseDrag.active = true;
        this.mouseDrag.moved = false;
        this.mouseDrag.lastX = e.clientX;
        this.mouseDrag.lastY = e.clientY;
        if (document.pointerLockElement === this.canvas || this.save.equippedSlot === 2) {
          this.primaryAttack();
        }
      } else if (e.button === 2) {
        this.secondaryAction(true);
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (this.ui.activeModal) return;
      if (document.pointerLockElement === this.canvas) {
        this._rotateCamera(e.movementX, e.movementY);
      } else if (this.mouseDrag.active) {
        const dx = e.clientX - this.mouseDrag.lastX;
        const dy = e.clientY - this.mouseDrag.lastY;
        this.mouseDrag.lastX = e.clientX;
        this.mouseDrag.lastY = e.clientY;
        if (Math.hypot(dx, dy) > 2) this.mouseDrag.moved = true;
        this._rotateCamera(dx, dy);
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        if (this.mouseDrag.active && !this.mouseDrag.moved && document.pointerLockElement !== this.canvas && this.save.equippedSlot !== 2) {
          this.primaryAttack();
        }
        this.mouseDownL = false;
        this.mouseDrag.active = false;
      } else if (e.button === 2) {
        this.secondaryAction(false);
      }
    });
  }

  _rotateCamera(dx, dy) {
    const sens = 0.0042 * (this.save.settings.sensitivity || 1);
    this.camYaw -= dx * sens;
    this.camPitch = Math.max(-0.42, Math.min(1.12, this.camPitch + dy * sens));
  }

  toggleMute() {
    this.save.settings.muted = !this.save.settings.muted;
    this.audio.setMuted(this.save.settings.muted);
    this.persist();
  }

  selectSlot(slot) {
    if (slot < 1 || slot > 3) return;
    this.save.equippedSlot = slot;
    this.isAiming = false;
    this._syncPlayerVisuals();
    this.persist();
  }

  cycleCore() {
    const list = this.save.unlockedCores;
    if (list.length <= 1) {
      this.ui.showCallout('UNLOCK MORE CORES', 'Roll the Shard Altar on Haven Plaza for Cryo, Volt, Gale & Void!', '#fbbf24');
      return;
    }
    const idx = list.indexOf(this.save.equippedCore);
    const next = list[(idx + 1) % list.length];
    this.save.equippedCore = next;
    this._syncPlayerVisuals();
    this.ui.showCallout(CORES[next].name.toUpperCase(), CORES[next].desc, CORES[next].color);
    this.persist();
  }

  triggerJump() {
    if (this.player.isFlying) {
      this.player.vel.y = 10;
      return;
    }
    if (this.player.grounded) {
      this.player.vel.y = 11.8;
      this.player.grounded = false;
      this.player.jumpsLeft = 1;
      this.audio.playJump(false);
    } else if (this.player.jumpsLeft > 0) {
      this.player.vel.y = 11.2;
      this.player.jumpsLeft--;
      this.audio.playJump(true);
      this.combat.spawnParticles(this.player.pos, CORES[this.save.equippedCore].hex, 10, 5, 0.8);
    }
  }

  primaryAttack() {
    if (this.ui.activeModal) return;
    if (this.player.fireCooldown > 0) return;

    // Align player forward with camera direction during attacks
    this.player.yaw = this.camYaw;
    this.player.rig.rotation.y = this.player.yaw;
    this.player.rig.updateMatrixWorld(true);

    if (this.save.equippedSlot === 1) {
      const blade = BLADES.find((b) => b.id === this.save.equippedBlade) || BLADES[0];
      this.combat.performBladeCombo(this.player, this.save, this.player.comboStep);
      this.player.comboStep = (this.player.comboStep + 1) % 4;
      this.player.comboResetTimer = 1.25;
      this.player.swingAnim = 0.24;
      this.player.fireCooldown = 0.24 / blade.speed;
    } else if (this.save.equippedSlot === 2) {
      const rate = this.combat.performBlasterShot(this.player, this.camera, this.save);
      this.player.swingAnim = 0.14;
      this.player.fireCooldown = rate;
    } else {
      this.combat.performCoreAttack(this.player, this.camera, this.save, false);
      this.player.swingAnim = 0.2;
      this.player.fireCooldown = 0.34;
    }
  }

  secondaryAction(isDown) {
    if (this.ui.activeModal) return;
    if (this.save.equippedSlot === 2) {
      this.isAiming = isDown;
      return;
    }
    if (isDown && this.cooldowns.rmb <= 0) {
      this.player.yaw = this.camYaw;
      if (this.save.equippedSlot === 1) {
        this.combat.performParry(this.player);
      } else {
        this.combat.performCoreAttack(this.player, this.camera, this.save, true);
      }
      this.cooldowns.rmb = 2.0;
    }
  }

  useSkill(key) {
    if (this.ui.activeModal) return;
    if ((this.cooldowns[key] || 0) > 0) return;

    this.player.yaw = this.camYaw;
    const slot = this.save.equippedSlot;
    const core = CORES[this.save.equippedCore] || CORES.pyro;

    if (key === 'f' || key === 'c' || slot === 3) {
      const ok = this.combat.performCoreSkill(key, this.player, this.camera, this.save);
      if (ok) this.cooldowns[key] = core.skills[key].cd;
      return;
    }

    if (slot === 1) {
      if (key === 'z') {
        this.combat.performBladeSkillZ(this.player, this.save);
        this.cooldowns.z = 4.2;
      } else if (key === 'x') {
        if (this.save.bladeMasteryLv < 15) {
          this.ui.showCallout('BLINK LUNGE LOCKED', 'Reach Blade Mastery Lv. 15 to unlock [X]!', '#fca5a5');
          return;
        }
        this.combat.performBladeSkillX(this.player, this.save);
        this.cooldowns.x = 7.5;
      }
    } else if (slot === 2) {
      if (key === 'z') {
        this.combat.performBlasterSkillZ(this.player, this.camera, this.save);
        this.cooldowns.z = 4.5;
      } else if (key === 'x') {
        if (this.save.blasterMasteryLv < 15) {
          this.ui.showCallout('RAIL-SHOT LOCKED', 'Reach Blaster Mastery Lv. 15 to unlock [X]!', '#fca5a5');
          return;
        }
        this.combat.performBlasterSkillX(this.player, this.camera, this.save);
        this.cooldowns.x = 8.0;
      }
    }
  }

  interactNearest() {
    const npc = this.world.getNearestNpc(this.player.pos.x, this.player.pos.y, this.player.pos.z);
    if (npc) {
      this.ui.openModal(npc.id);
    }
  }

  handleRaidBannerClick() {
    if (this.combat.leviathan && this.combat.leviathan.alive) {
      this.warpToIsland('raid_ring');
    } else {
      this.ui.openModal('travel');
    }
  }

  warpToIsland(id) {
    if (id === 'raid_ring') {
      this.player.pos.set(RAID_PLATFORM.spawn.x, RAID_PLATFORM.spawn.y, RAID_PLATFORM.spawn.z);
      this.player.vel.set(0, 0, 0);
      this.player.isFlying = false;
      return;
    }
    const isl = ISLANDS.find((i) => i.id === id);
    if (!isl || this.save.level < isl.unlockLv) return;
    this.player.pos.set(isl.spawn.x, isl.spawn.y, isl.spawn.z);
    this.player.vel.set(0, 0, 0);
    this.player.isFlying = false;
    this.camYaw = 0;
    this.player.yaw = 0;
  }

  grantXp(amount) {
    this.save.xp += amount;
    let leveled = false;
    while (this.save.xp >= xpForLevel(this.save.level)) {
      this.save.xp -= xpForLevel(this.save.level);
      this.save.level++;
      this.save.statPoints += 3;
      leveled = true;
    }
    if (leveled) {
      this.player.hp = this.getMaxHp();
      this.audio.playLevelUp();
      this.combat.spawnParticles(this.player.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xfbbf24, 28, 10, 1.3);
      const islUnlock = ISLANDS.find((i) => i.unlockLv === this.save.level);
      this.ui.showCallout(
        `LEVEL UP! LV. ${this.save.level}`,
        islUnlock ? `${islUnlock.name} Sky-Gate Unlocked! (+3 Stat Points)` : '+3 Stat Points Earned!',
        '#fbbf24'
      );
    }
  }

  grantMasteryXp(kind, amount) {
    if (kind === 'blade') {
      this.save.bladeMasteryXp += amount;
      while (this.save.bladeMasteryXp >= masteryXpForLevel(this.save.bladeMasteryLv)) {
        this.save.bladeMasteryXp -= masteryXpForLevel(this.save.bladeMasteryLv);
        this.save.bladeMasteryLv++;
        if (this.save.bladeMasteryLv === 15) {
          this.ui.showCallout('BLADE MASTERY LV. 15!', 'Unlocked [X] Blink Lunge!', '#fbbf24');
        } else if (this.save.bladeMasteryLv === 50) {
          this._syncPlayerVisuals();
          this.ui.showCallout('BLADE MASTERY LV. 50!', 'Unlocked Golden Blade Trails!', '#fbbf24');
        }
      }
    } else if (kind === 'blaster') {
      this.save.blasterMasteryXp += amount;
      while (this.save.blasterMasteryXp >= masteryXpForLevel(this.save.blasterMasteryLv)) {
        this.save.blasterMasteryXp -= masteryXpForLevel(this.save.blasterMasteryLv);
        this.save.blasterMasteryLv++;
        if (this.save.blasterMasteryLv === 15) {
          this.ui.showCallout('BLASTER MASTERY LV. 15!', 'Unlocked [X] Piercing Rail-Shot!', '#38bdf8');
        } else if (this.save.blasterMasteryLv === 50) {
          this._syncPlayerVisuals();
          this.ui.showCallout('BLASTER MASTERY LV. 50!', 'Unlocked Golden Blaster Tracers!', '#fbbf24');
        }
      }
    }
  }

  onParrySuccess() {
    const q = QUESTS.find((item) => item.id === this.save.activeQuestId);
    if (q && q.targetType === 'parry_count' && this.save.questProgress < q.targetCount) {
      this.save.questProgress++;
      if (this.save.questProgress >= q.targetCount) {
        this.claimQuest(q.id);
      }
    }
  }

  onEnemyDefeated(enemy) {
    this.save.gold += enemy.gold;
    this.audio.playGold();
    this.grantXp(enemy.xp);

    if (enemy.isLeviathan) {
      this.save.starlightBuffRemaining = 600;
      this.save.nextLeviathanEpoch = Date.now() + RAID_INTERVAL_MS;
      this.ui.showCallout('★ SKY-LEVIATHAN SLAIN!', `+${enemy.gold}G + Starlight Shard (+15% DMG Buff)!`, '#38bdf8');
    } else if (enemy.isBoss) {
      if (!this.save.defeatedBosses.includes(enemy.id)) {
        this.save.defeatedBosses.push(enemy.id);
      }
      const isl = ISLANDS.find((i) => i.boss.id === enemy.id);
      this.ui.showCallout(
        `${enemy.name.toUpperCase()} DEFEATED!`,
        isl ? `Armory Blueprints Unlocked: ${isl.boss.unlockText}` : `+${enemy.gold}G`,
        '#fbbf24'
      );
    }

    const q = QUESTS.find((item) => item.id === this.save.activeQuestId);
    if (q && q.targetType === enemy.type && this.save.questProgress < q.targetCount) {
      this.save.questProgress++;
      if (this.save.questProgress >= q.targetCount) {
        this.claimQuest(q.id);
      }
    }
    this.persist();
  }

  onPlayerHit(dmg) {
    this.player.hp -= dmg;
    this.player.invulnTimer = 0.55;
    this.combat.triggerHitStop(0.02, 0.25);
    this.ui.spawnDamageNumber(this.player.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), `-${dmg}`, 'crit');
    if (this.player.hp <= 0) {
      this.player.hp = this.getMaxHp();
      const isl = this.world.getIslandById(this.currentIslandId);
      this.player.pos.set(isl.spawn.x, isl.spawn.y, isl.spawn.z);
      this.player.vel.set(0, 0, 0);
      this.ui.showCallout('SHARD REVIVAL', 'Restored on safe island point.', '#ef4444');
    }
  }

  claimQuest(questId) {
    const q = QUESTS.find((item) => item.id === questId);
    if (!q || this.save.completedQuests.includes(q.id)) return;
    this.save.completedQuests.push(q.id);
    this.save.gold += q.rewardGold;
    this.audio.playGold();
    this.grantXp(q.rewardXp);
    this.ui.showCallout('QUEST COMPLETE!', `${q.title} · +${q.rewardGold}G +${q.rewardXp} XP`, '#4ade80');

    const next = QUESTS.find((item) => !this.save.completedQuests.includes(item.id));
    this.save.activeQuestId = next ? next.id : null;
    this.save.questProgress = 0;
    this.persist();
  }

  rollShardAltar() {
    if (this.save.freeRolls > 0) {
      this.save.freeRolls--;
    } else if (this.save.gold >= CORE_ROLL_COST) {
      this.save.gold -= CORE_ROLL_COST;
    } else {
      return null;
    }

    const r = Math.random() * 100;
    let picked = 'pyro';
    if (r < 2) picked = 'void';
    else if (r < 10) picked = 'gale';
    else if (r < 27) picked = 'volt';
    else if (r < 55) picked = 'cryo';

    const core = CORES[picked];
    const isNew = !this.save.unlockedCores.includes(picked);
    if (isNew) {
      this.save.unlockedCores.push(picked);
    } else {
      this.save.gold += 100;
    }
    this.save.equippedCore = picked;
    this._syncPlayerVisuals();
    this.audio.playGachaReveal(picked === 'void');
    this.persist();
    return { core, isNew };
  }

  awakenCore() {
    if (this.save.level < 100 || this.save.awakened || this.save.gold < AWAKENING_COST) return;
    this.save.gold -= AWAKENING_COST;
    this.save.awakened = true;
    this._syncPlayerVisuals();
    this.audio.playLevelUp();
    this.ui.showCallout('★ CORE AWAKENED!', '+35% Elemental Power & Prismatic Halo!', '#fbbf24');
    this.persist();
  }

  buyWeapon(kind, id) {
    const list = kind === 'blade' ? BLADES : BLASTERS;
    const w = list.find((item) => item.id === id);
    if (!w || this.save.gold < w.cost) return;
    if (w.reqBoss && !this.save.defeatedBosses.includes(w.reqBoss)) return;
    this.save.gold -= w.cost;
    if (kind === 'blade') {
      if (!this.save.unlockedBlades.includes(id)) this.save.unlockedBlades.push(id);
      this.save.equippedBlade = id;
    } else {
      if (!this.save.unlockedBlasters.includes(id)) this.save.unlockedBlasters.push(id);
      this.save.equippedBlaster = id;
    }
    this.audio.playGold();
    this._syncPlayerVisuals();
    this.persist();
  }

  allocateStat(key) {
    if (this.save.statPoints <= 0) return;
    this.save.statPoints--;
    this.save.stats[key]++;
    if (key === 'vitality') this.player.hp += 28;
    this.persist();
  }

  resetStats() {
    if (this.save.gold < STAT_RESET_COST) return;
    this.save.gold -= STAT_RESET_COST;
    const total =
      (this.save.stats.blade - 1) +
      (this.save.stats.blaster - 1) +
      (this.save.stats.aether - 1) +
      (this.save.stats.vitality - 1);
    this.save.stats = { blade: 1, blaster: 1, aether: 1, vitality: 1 };
    this.save.statPoints += total;
    this.player.hp = Math.min(this.player.hp, this.getMaxHp());
    this.persist();
  }

  claimDaily() {
    const todayStr = new Date().toISOString().slice(0, 10);
    if (this.save.lastDailyDate === todayStr) return;
    const dayIdx = (this.save.dailyStreak % 7);
    const rew = DAILY_REWARDS[dayIdx];
    this.save.dailyStreak = dayIdx + 1;
    this.save.lastDailyDate = todayStr;
    this.save.gold += rew.gold;
    this.save.freeRolls += rew.rolls;
    if (rew.shardSec > 0) {
      this.save.starlightBuffRemaining = Math.max(this.save.starlightBuffRemaining, rew.shardSec);
    }
    this.grantXp(rew.xp);
    this.audio.playLevelUp();
    this.ui.showCallout(`DAY ${rew.day} SUPPLY CLAIMED!`, rew.label, '#fbbf24');
    this.persist();
  }

  importSaveCode(codeStr) {
    const imported = decodeSaveCode(codeStr);
    this.save = imported;
    this.audio.setMuted(this.save.settings.muted);
    this.player.hp = this.getMaxHp();
    this._syncPlayerVisuals();
    this.persist();
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    // 1. Cooldowns & Buff Timers
    for (const k of Object.keys(this.cooldowns)) {
      if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    }
    if (this.player.fireCooldown > 0) this.player.fireCooldown -= dt;
    if (this.player.parryTimer > 0) {
      this.player.parryTimer -= dt;
      if (this.player.parryTimer <= 0) this.player.rig.userData.parryShield.visible = false;
    }
    if (this.player.invulnTimer > 0) this.player.invulnTimer -= dt;
    if (this.player.comboResetTimer > 0) {
      this.player.comboResetTimer -= dt;
      if (this.player.comboResetTimer <= 0) this.player.comboStep = 0;
    }
    if (this.save.starlightBuffRemaining > 0) {
      this.save.starlightBuffRemaining = Math.max(0, this.save.starlightBuffRemaining - dt);
    }

    // Rapid fire while holding attack in Blaster slot
    if ((this.mouseDownL || this.touchState.atkHeld) && this.save.equippedSlot === 2 && !this.ui.activeModal) {
      this.primaryAttack();
    }

    // 2. 15-Minute Sky-Leviathan Raid Schedule
    const msLeft = this.save.nextLeviathanEpoch - Date.now();
    if (msLeft <= 0 && !this.combat.leviathan) {
      this.combat.spawnLeviathan(this.save.level);
    }

    // 3. Player Movement & Physics
    let inX = 0;
    let inZ = 0;
    if (!this.ui.activeModal) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    }
    inX += this.touchState.moveX;
    inZ += this.touchState.moveZ;

    const len = Math.hypot(inX, inZ);
    if (len > 1) {
      inX /= len;
      inZ /= len;
    }

    const fwdX = Math.sin(this.camYaw);
    const fwdZ = Math.cos(this.camYaw);
    const rightX = -Math.cos(this.camYaw);
    const rightZ = Math.sin(this.camYaw);

    const moveSpeed = this.player.isFlying ? 19.5 : 13.5;
    const wishX = (fwdX * inZ + rightX * inX) * moveSpeed;
    const wishZ = (fwdZ * inZ + rightZ * inX) * moveSpeed;

    const nextX = this.player.pos.x + wishX * dt;
    const nextZ = this.player.pos.z + wishZ * dt;

    if (len > 0.08 && !this.isAiming && this.player.swingAnim <= 0) {
      this.player.yaw = Math.atan2(wishX, wishZ);
    } else if (this.isAiming || this.save.equippedSlot === 2) {
      this.player.yaw = this.camYaw;
    }

    const gNext = this.world.getGroundInfo(nextX, nextZ, this.save.level);
    if (gNext.blockedByGateLv > 0) {
      if (this.elapsed - this.lastGateToastTime > 2.0) {
        this.lastGateToastTime = this.elapsed;
        this.ui.showCallout(`SKY-GATE SEALED`, `Reach Level ${gNext.blockedByGateLv} to cross!`, '#fbbf24');
      }
    } else {
      this.player.pos.x = nextX;
      this.player.pos.z = nextZ;
    }

    if (this.player.isFlying) {
      if (this.keys.has('Space')) this.player.vel.y = 11;
      else if (this.keys.has('ShiftLeft')) this.player.vel.y = -10;
      else this.player.vel.y *= 0.85;
      this.player.pos.y += this.player.vel.y * dt;
      if (this.save.equippedCore !== 'gale') this.player.isFlying = false;
    } else {
      this.player.vel.y -= 28 * dt;
      this.player.pos.y += this.player.vel.y * dt;
    }

    const gCur = this.world.getGroundInfo(this.player.pos.x, this.player.pos.z, this.save.level);
    if (gCur.walkable) {
      if (gCur.islandId && gCur.islandId !== 'raid_ring') {
        this.currentIslandId = gCur.islandId;
      }
      if (this.player.pos.y <= gCur.y && this.player.vel.y <= 0) {
        this.player.pos.y = gCur.y;
        this.player.vel.y = 0;
        this.player.grounded = true;
        this.player.jumpsLeft = 2;
        this.player.isFlying = false;
        this.player.lastSafePos.copy(this.player.pos);
      } else if (this.player.pos.y > gCur.y + 0.15) {
        this.player.grounded = false;
      }
    } else {
      this.player.grounded = false;
      if (this.player.pos.y < -22) {
        // Safe respawn onto last grounded spot if falling into clouds
        this.player.pos.copy(this.player.lastSafePos);
        this.player.pos.y += 1.5;
        this.player.vel.set(0, 0, 0);
        this.player.isFlying = false;
      }
    }

    // Passive HP regen inside Haven Safe Plaza
    if (gCur.isSafePlaza && this.player.hp < this.getMaxHp()) {
      this.player.hp = Math.min(this.getMaxHp(), this.player.hp + (14 + this.save.stats.vitality * 2) * dt);
    }

    // 4. Animate Hero Rig
    const rig = this.player.rig;
    rig.position.copy(this.player.pos);
    rig.rotation.y = this.player.yaw;
    const u = rig.userData;
    u.wingsGroup.visible = this.player.isFlying || (this.save.awakened && !this.player.grounded);
    u.halo.rotation.z += dt * 1.4;

    if (len > 0.08 && this.player.grounded) {
      const stride = Math.sin(this.elapsed * 12) * 0.6;
      u.leftLeg.rotation.x = stride;
      u.rightLeg.rotation.x = -stride;
    } else {
      u.leftLeg.rotation.x *= 0.8;
      u.rightLeg.rotation.x *= 0.8;
    }

    if (this.player.swingAnim > 0) {
      this.player.swingAnim -= dt;
      u.rightArmPivot.rotation.x = -Math.PI * 0.72 + Math.sin(this.player.swingAnim * 22) * 0.65;
    } else if (this.save.equippedSlot === 2) {
      u.rightArmPivot.rotation.x = -Math.PI * 0.48;
    } else {
      u.rightArmPivot.rotation.x = 0.12;
    }

    // 5. Update World & Combat
    this.world.update(dt, this.elapsed, this.player.pos, this.save.level, this.currentIslandId);
    this.combat.update(dt, this.elapsed, this.player, this.save, gCur.isSafePlaza);

    // 6. Third-Person Camera (with over-the-shoulder Blaster aim & shake)
    const lookDir = new THREE.Vector3(
      Math.sin(this.camYaw) * Math.cos(this.camPitch),
      -Math.sin(this.camPitch),
      Math.cos(this.camYaw) * Math.cos(this.camPitch)
    ).normalize();
    const rightVec = new THREE.Vector3(-Math.cos(this.camYaw), 0, Math.sin(this.camYaw));

    const shoulder = this.save.equippedSlot === 2 ? (this.isAiming ? 0.95 : 0.78) : 0.25;
    const camDist = this.save.equippedSlot === 2 ? (this.isAiming ? 3.8 : 5.4) : 7.2;
    const pivot = this.player.pos.clone().add(new THREE.Vector3(0, 1.85, 0)).addScaledVector(rightVec, shoulder);

    const targetCamPos = pivot.clone().addScaledVector(lookDir, -camDist);
    if (targetCamPos.y < this.player.pos.y + 0.65) targetCamPos.y = this.player.pos.y + 0.65;

    if (this.combat.shakeTimer > 0) {
      const s = this.combat.shakeAmp * (this.combat.shakeTimer / 0.18);
      targetCamPos.x += (Math.random() - 0.5) * s;
      targetCamPos.y += (Math.random() - 0.5) * s;
    }

    this.camera.position.lerp(targetCamPos, Math.min(1, dt * 18));
    this.camera.lookAt(pivot.clone().addScaledVector(lookDir, 24));

    // 7. Waypoint & Active Boss Selection
    const activeQuest = QUESTS.find((q) => q.id === this.save.activeQuestId);
    const wpTarget = this.combat.getNearestQuestTarget(this.player.pos, activeQuest);
    let wpWorld = null;
    let wpLabel = '';
    if (wpTarget) {
      wpWorld = wpTarget.mesh.position.clone().add(new THREE.Vector3(0, 3.2, 0));
      const d = Math.round(this.player.pos.distanceTo(wpTarget.mesh.position));
      wpLabel = `${wpTarget.name.toUpperCase()} · ${d}m`;
      this.world.setWaypoint(wpTarget.mesh.position);
    } else {
      this.world.setWaypoint(null);
    }

    let activeBoss = null;
    if (this.combat.leviathan && this.combat.leviathan.alive && this.combat.leviathan.mesh.position.distanceTo(this.player.pos) < 75) {
      activeBoss = this.combat.leviathan;
    } else {
      activeBoss = this.combat.enemies.find((e) => e.alive && e.isBoss && (e.aggro || e.mesh.position.distanceTo(this.player.pos) < 24)) || null;
    }

    // 8. Render & HUD Sync
    this.renderer.render(this.scene, this.camera);

    const activeIsland = this.world.getIslandById(this.currentIslandId);
    const nearestNpc = this.world.getNearestNpc(this.player.pos.x, this.player.pos.y, this.player.pos.z);
    this.ui.updateHud({
      save: this.save,
      hp: this.player.hp,
      maxHp: this.getMaxHp(),
      cooldowns: this.cooldowns,
      activeIsland,
      nearestNpc,
      activeBoss,
      raidState: {
        active: Boolean(this.combat.leviathan && this.combat.leviathan.alive),
        secondsLeft: Math.max(0, msLeft / 1000)
      },
      isAiming: this.isAiming
    });
    this.ui.updateFloatingElements(dt, this.camera, window.innerWidth, window.innerHeight, wpWorld, wpLabel);

    this.saveDirtyTimer += dt;
    if (this.saveDirtyTimer > 5) {
      this.saveDirtyTimer = 0;
      this.persist();
    }
  }
}

new ShardBoundGame();
