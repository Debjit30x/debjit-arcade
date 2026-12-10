import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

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
  migrateSave,
  decodeSaveCode
} from './config.js';
import { SoundEngine } from './audio.js';
import { createHeroRig, createBladeMesh, createBlasterMesh } from './models.js';
import { SkyWorld, sampleIslandHeight } from './world.js';
import { CombatSystem } from './combat.js';
import { GameUI } from './ui.js';

const RAID_INTERVAL_MS = 15 * 60 * 1000;

const PREVENT_GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'ShiftLeft', 'ShiftRight'
]);

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return getDefaultSave();
    return migrateSave(JSON.parse(raw));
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
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 480);

    this.composer = null;
    this.bloomPass = null;
    this._initPostProcessing();

    this.world = new SkyWorld(this.scene);

    const spawnY = sampleIslandHeight(ISLANDS[0], ISLANDS[0].spawn.x, ISLANDS[0].spawn.z);
    // Player spawns on Haven Spire Plaza facing -Z (through the crimson Torii Gate toward Sky-Bandits!)
    this.player = {
      pos: new THREE.Vector3(ISLANDS[0].spawn.x, spawnY, ISLANDS[0].spawn.z),
      vel: new THREE.Vector3(0, 0, 0),
      yaw: Math.PI, // Facing -Z (sin(PI)=0, cos(PI)=-1)
      grounded: true,
      jumpsLeft: 2,
      isFlying: false,
      parryTimer: 0,
      counterCritTimer: 0,
      invulnTimer: 0,
      flinchTimer: 0,
      swingAnim: 0,
      swingStage: 0,
      comboStep: 0,
      comboResetTimer: 0,
      fireCooldown: 0,
      hp: this.getMaxHp(),
      lastSafePos: new THREE.Vector3(ISLANDS[0].spawn.x, spawnY, ISLANDS[0].spawn.z),
      rig: createHeroRig()
    };
    this.scene.add(this.player.rig);
    this._syncPlayerVisuals();

    // Camera yaw = 0 looks along forward = (-sin(0), 0, -cos(0)) = (0, 0, -1) straight through Torii Gate!
    this.camYaw = 0;
    this.camPitch = 0.24;
    this.isAiming = false;
    this.keys = new Set();
    this.mouseDownL = false;
    this.mouseDrag = { active: false, button: -1, movedDist: 0, lastX: 0, lastY: 0 };
    this.touchState = { moveX: 0, moveZ: 0, atkHeld: false };

    this.cooldowns = { rmb: 0, z: 0, x: 0, c: 0, f: 0 };
    this.currentIslandId = 'haven';
    this.lastGateToastTime = 0;
    this.elapsed = 0;
    this.saveDirtyTimer = 0;
    this.embeddedMobile = false;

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
      refreshViewportMode: () => this._updateViewportUi(),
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
      allocateStat: (k, amt) => this.allocateStat(k, amt),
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
        } else if (!isOpen) {
          this.canvas.focus?.();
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
    if (window.self !== window.top) document.body.classList.add('is-embedded');
    this._updateViewportUi();
    this._applyQuality();
    this._bindEvents();

    // Ensure keyboard focus starts ready on desktop
    this.canvas.focus?.();

    window.__shardbound = {
      getState: () => ({
        level: this.save.level,
        gold: this.save.gold,
        slot: this.save.equippedSlot,
        core: this.save.equippedCore,
        blade: this.save.equippedBlade,
        bladeMasteryLv: this.save.bladeMasteryLv,
        island: this.currentIslandId,
        camYaw: +this.camYaw.toFixed(3),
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

  _initPostProcessing() {
    try {
      const composer = new EffectComposer(this.renderer);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.46, // Subtle vibrant bloom for glowing sword trails, runes & lanterns
        0.34,
        0.82  // High threshold so cel-shaded terrain stays crisp and never washes out
      );
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloom;
    } catch {
      this.composer = null;
      this.bloomPass = null;
    }
  }

  _updateViewportUi() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isPortrait = h > w;
    const isCoarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const params = new URLSearchParams(window.location.search);
    const isMobileViewport = this.embeddedMobile || params.get('device') === 'mobile' || isCoarse || Math.min(w, h) <= 500;
    // STRICT RULE: only render mobile joystick & touch action arc when pointer: coarse AND landscape!
    const showTouchControls = isCoarse && !isPortrait;

    this.ui.setViewportFlags({ isPortrait, showTouchControls, isMobileViewport });
  }

  _applyQuality() {
    const perf = this.save.settings.quality === 'performance';
    this.renderer.shadowMap.enabled = !perf;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, perf ? 1.15 : 1.75));
    if (this.bloomPass) {
      this.bloomPass.enabled = !perf;
    }
  }

  getMaxHp() {
    return 120 + (this.save.level - 1) * 18 + (this.save.stats.vitality - 1) * 28;
  }

  persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch {
      // Ignore storage restrictions
    }
  }

  _syncPlayerVisuals() {
    const u = this.player.rig.userData;
    const core = CORES[this.save.equippedCore] || CORES.pyro;
    // Preserve iconic fiery orange-gold scarf on Pyro starter; shift richly for rolled Cores!
    const scarfHex = this.save.equippedCore === 'pyro' ? 0xea781c : core.hex;
    u.scarfMat.color.setHex(scarfHex);
    u.scarfMat.emissive.setHex(scarfHex);
    u.scarfMat.emissiveIntensity = 0.28;
    // Keep iconic glowing golden-amber visor eyes matching the cover art (prismatic on Awakened!)
    u.visorMat.color.setHex(this.save.awakened ? 0x7dd3fc : 0xffe484);
    u.visorMat.emissive.setHex(this.save.awakened ? 0x38bdf8 : 0xfbbf24);
    u.halo.visible = Boolean(this.save.awakened);

    while (u.weaponMount.children.length) u.weaponMount.remove(u.weaponMount.children[0]);
    while (u.offhandMount.children.length) u.offhandMount.remove(u.offhandMount.children[0]);
    while (u.backMount.children.length) u.backMount.remove(u.backMount.children[0]);

    const isAwakenedBlade = this.save.bladeMasteryLv >= 50;
    const isGoldenBlaster = this.save.blasterMasteryLv >= 50;

    if (this.save.equippedSlot === 1) {
      // Cover-art dual-wield silhouette: curved molten katana in right hand + glowing cyan Aether Revolver in left!
      u.weaponMount.add(createBladeMesh(this.save.equippedBlade, isAwakenedBlade));
      if (this.save.equippedBlade === 'tempest_twin_blades') {
        u.offhandMount.add(createBladeMesh('tempest_twin_blades', isAwakenedBlade));
      } else {
        u.offhandMount.add(createBlasterMesh(this.save.equippedBlaster, isGoldenBlaster));
      }
    } else if (this.save.equippedSlot === 2) {
      u.weaponMount.add(createBlasterMesh(this.save.equippedBlaster, isGoldenBlaster));
      u.backMount.add(createBladeMesh(this.save.equippedBlade, isAwakenedBlade));
    } else {
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: core.hex, emissive: core.hex, emissiveIntensity: 1.8 })
      );
      u.weaponMount.add(orb);
      u.backMount.add(createBladeMesh(this.save.equippedBlade, isAwakenedBlade));
    }
  }

  _bindEvents() {
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      if (this.composer) this.composer.setSize(w, h);
      this._updateViewportUi();
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    document.addEventListener('fullscreenchange', onResize);

    window.addEventListener('message', (ev) => {
      if (ev.data && ev.data.type === 'ZEROFRAME_VIEWPORT') {
        this.embeddedMobile = ev.data.device === 'mobile';
        this._updateViewportUi();
      }
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDownL = false;
      this.mouseDrag.active = false;
      this.isAiming = false;
    });

    window.addEventListener('keydown', (e) => {
      const activeTag = document.activeElement?.tagName;
      const typingInField = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

      if (e.code === 'Escape') {
        if (this.ui.activeModal) this.ui.closeModal();
        return;
      }
      if (typingInField || this.ui.activeModal) return;

      this.audio.unlock();
      if (PREVENT_GAME_KEYS.has(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);

      if (e.code === 'Digit1') this.selectSlot(1);
      else if (e.code === 'Digit2') this.selectSlot(2);
      else if (e.code === 'Digit3') this.selectSlot(3);
      else if (e.code === 'Space') this.triggerJump();
      else if (e.code === 'KeyZ') this.useSkill('z');
      else if (e.code === 'KeyX') this.useSkill('x');
      else if (e.code === 'KeyC') this.useSkill('c');
      else if (e.code === 'KeyF') this.useSkill('f');
      else if (e.code === 'KeyQ') this.cycleCore();
      else if (e.code === 'KeyE') this.interactNearest();
      else if (e.code === 'KeyM') this.toggleMute();
    }, { passive: false });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Supports BOTH Click-to-Lock Mouse Camera AND Click-and-Drag Mouse Orbit seamlessly!
    this.canvas.addEventListener('mousedown', (e) => {
      this.audio.unlock();
      this.canvas.focus?.();
      if (this.ui.activeModal) return;

      const isCoarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      if (e.button === 0 && this.save.settings.pointerLock && document.pointerLockElement !== this.canvas && !isCoarse) {
        try {
          const p = this.canvas.requestPointerLock?.();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch {
          // Graceful fallback to click-and-drag orbit
        }
      }

      this.mouseDrag.active = true;
      this.mouseDrag.button = e.button;
      this.mouseDrag.movedDist = 0;
      this.mouseDrag.lastX = e.clientX;
      this.mouseDrag.lastY = e.clientY;

      if (e.button === 0) {
        this.mouseDownL = true;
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
        this.mouseDrag.movedDist += Math.hypot(dx, dy);
        this._rotateCamera(dx, dy);
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        if (
          this.mouseDrag.active &&
          this.mouseDrag.button === 0 &&
          this.mouseDrag.movedDist < 6 &&
          document.pointerLockElement !== this.canvas &&
          this.save.equippedSlot !== 2
        ) {
          this.primaryAttack();
        }
        this.mouseDownL = false;
      } else if (e.button === 2) {
        this.secondaryAction(false);
      }
      if (this.mouseDrag.button === e.button) {
        this.mouseDrag.active = false;
        this.mouseDrag.button = -1;
      }
    });
  }

  _rotateCamera(dx, dy) {
    const sens = 0.0044 * (this.save.settings.sensitivity || 1);
    // Rightward mouse move turns camera clockwise around Y -> decreases camYaw so forward=(-sin, 0, -cos) turns +X!
    this.camYaw -= dx * sens;
    this.camPitch = Math.max(-0.36, Math.min(1.08, this.camPitch + dy * sens));
  }

  _getCameraForwardYaw() {
    // Facing direction matching forward = (-sin(camYaw), 0, -cos(camYaw)) in local +Z model coordinates
    return Math.atan2(-Math.sin(this.camYaw), -Math.cos(this.camYaw));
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
      this.player.vel.y = 10.5;
      return;
    }
    if (this.player.grounded) {
      this.player.vel.y = 12.2;
      this.player.grounded = false;
      this.player.jumpsLeft = 1;
      this.audio.playJump(false);
    } else if (this.player.jumpsLeft > 0) {
      this.player.vel.y = 11.4;
      this.player.jumpsLeft--;
      this.audio.playJump(true);
      this.combat.spawnParticles(this.player.pos, CORES[this.save.equippedCore].hex, 12, 5.5, 0.85);
    }
  }

  primaryAttack() {
    if (this.ui.activeModal) return;
    if (this.player.fireCooldown > 0) return;

    // Face camera forward vector for responsive combat aim
    this.player.yaw = this._getCameraForwardYaw();
    this.player.rig.rotation.y = this.player.yaw;
    this.player.rig.updateMatrixWorld(true);

    if (this.save.equippedSlot === 1) {
      const blade = BLADES.find((b) => b.id === this.save.equippedBlade) || BLADES[0];
      const step = this.player.comboStep;
      this.combat.performBladeCombo(this.player, this.save, step);
      this.player.swingStage = step === blade.comboHits - 1 ? 3 : step % 3;
      this.player.comboStep = (step + 1) % blade.comboHits;
      this.player.comboResetTimer = 1.35;
      this.player.swingAnim = 0.28;
      this.player.fireCooldown = 0.25 / blade.speed;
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
      this.player.yaw = this._getCameraForwardYaw();
      if (this.save.equippedSlot === 1) {
        this.combat.performParry(this.player);
      } else {
        this.combat.performCoreAttack(this.player, this.camera, this.save, true);
      }
      this.cooldowns.rmb = 1.5;
    }
  }

  useSkill(key) {
    if (this.ui.activeModal) return;
    if ((this.cooldowns[key] || 0) > 0) return;

    this.player.yaw = this._getCameraForwardYaw();
    const slot = this.save.equippedSlot;
    const core = CORES[this.save.equippedCore] || CORES.pyro;

    if (key === 'f' || slot === 3) {
      const ok = this.combat.performCoreSkill(key, this.player, this.camera, this.save);
      if (ok) this.cooldowns[key] = core.skills[key].cd;
      return;
    }

    if (slot === 1) {
      if (key === 'z') {
        this.combat.performBladeSkillZ(this.player, this.save);
        this.player.swingAnim = 0.26;
        this.player.swingStage = 1;
        this.cooldowns.z = 3.8;
      } else if (key === 'x') {
        if (this.save.bladeMasteryLv < 10) {
          this.ui.showCallout('IAIDO FLASH-STEP LOCKED', 'Reach Sword Mastery Lv. 10 to unlock [X]!', '#fca5a5');
          return;
        }
        this.combat.performBladeSkillX(this.player, this.save);
        this.player.swingAnim = 0.3;
        this.player.swingStage = 2;
        this.cooldowns.x = 7.0;
      } else if (key === 'c') {
        if (this.save.bladeMasteryLv < 25) {
          this.ui.showCallout('THOUSAND-CUT DOMAIN LOCKED', 'Reach Sword Mastery Lv. 25 to unlock [C]!', '#fca5a5');
          return;
        }
        this.combat.performBladeSkillC(this.player, this.save);
        this.cooldowns.c = 13.5;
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
      } else if (key === 'c') {
        const ok = this.combat.performCoreSkill('c', this.player, this.camera, this.save);
        if (ok) this.cooldowns.c = core.skills.c.cd;
      }
    }
  }

  interactNearest() {
    const npc = this.world.getNearestNpc(this.player.pos.x, this.player.pos.y, this.player.pos.z);
    if (npc) this.ui.openModal(npc.id);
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
    const y = sampleIslandHeight(isl, isl.spawn.x, isl.spawn.z);
    this.player.pos.set(isl.spawn.x, y, isl.spawn.z);
    this.player.vel.set(0, 0, 0);
    this.player.isFlying = false;
    this.camYaw = 0;
    this.player.yaw = Math.PI;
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
        if (this.save.bladeMasteryLv === 10) {
          this.ui.showCallout('SWORD MASTERY LV. 10!', 'Unlocked [X] Iaido Flash-Step!', '#34d399');
        } else if (this.save.bladeMasteryLv === 25) {
          this.ui.showCallout('SWORD MASTERY LV. 25!', 'Unlocked [C] Thousand-Cut Domain!', '#38bdf8');
        } else if (this.save.bladeMasteryLv === 50) {
          this._syncPlayerVisuals();
          this.ui.showCallout('SWORD MASTERY LV. 50!', 'Unlocked Awakened Blade Aura & Extended Trails!', '#fbbf24');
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
      if (this.save.questProgress >= q.targetCount) this.claimQuest(q.id);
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
        isl ? `Unlocked: ${isl.boss.unlockText}` : `+${enemy.gold}G`,
        '#fbbf24'
      );
    }

    const q = QUESTS.find((item) => item.id === this.save.activeQuestId);
    if (q && q.targetType === enemy.type && this.save.questProgress < q.targetCount) {
      this.save.questProgress++;
      if (this.save.questProgress >= q.targetCount) this.claimQuest(q.id);
    }
    this.persist();
  }

  onPlayerHit(dmg) {
    this.player.hp -= dmg;
    this.player.invulnTimer = 0.55;
    this.player.flinchTimer = 0.22;
    this.combat.triggerHitStop(0.02, 0.25);
    this.ui.spawnDamageNumber(this.player.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), `-${dmg}`, 'crit');
    if (this.player.hp <= 0) {
      this.player.hp = this.getMaxHp();
      const isl = this.world.getIslandById(this.currentIslandId);
      const sy = sampleIslandHeight(isl, isl.spawn.x, isl.spawn.z);
      this.player.pos.set(isl.spawn.x, sy, isl.spawn.z);
      this.player.vel.set(0, 0, 0);
      this.ui.showCallout('SHARD REVIVAL', 'Restored at island teleport rune.', '#ef4444');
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
    if (this.save.freeRolls > 0) this.save.freeRolls--;
    else if (this.save.gold >= CORE_ROLL_COST) this.save.gold -= CORE_ROLL_COST;
    else return null;

    const r = Math.random() * 100;
    let picked = 'pyro';
    if (r < 2) picked = 'void';
    else if (r < 10) picked = 'gale';
    else if (r < 27) picked = 'volt';
    else if (r < 55) picked = 'cryo';

    const core = CORES[picked];
    const isNew = !this.save.unlockedCores.includes(picked);
    if (isNew) this.save.unlockedCores.push(picked);
    else this.save.gold += 100;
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
    if (kind === 'blaster' && w.reqBoss && !this.save.defeatedBosses.includes(w.reqBoss)) return;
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

  allocateStat(key, amount = 1) {
    const spend = Math.min(amount, this.save.statPoints);
    if (spend <= 0) return;
    this.save.statPoints -= spend;
    this.save.stats[key] += spend;
    if (key === 'vitality') this.player.hp += 28 * spend;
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
    const dayIdx = this.save.dailyStreak % 7;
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

    // 1. Cooldowns & Timers
    for (const k of Object.keys(this.cooldowns)) {
      if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    }
    if (this.player.fireCooldown > 0) this.player.fireCooldown -= dt;
    if (this.player.parryTimer > 0) {
      this.player.parryTimer -= dt;
      if (this.player.parryTimer <= 0) this.player.rig.userData.parryShield.visible = false;
    }
    if (this.player.counterCritTimer > 0) this.player.counterCritTimer = Math.max(0, this.player.counterCritTimer - dt);
    if (this.player.invulnTimer > 0) this.player.invulnTimer -= dt;
    if (this.player.flinchTimer > 0) this.player.flinchTimer = Math.max(0, this.player.flinchTimer - dt);
    if (this.player.comboResetTimer > 0) {
      this.player.comboResetTimer -= dt;
      if (this.player.comboResetTimer <= 0) this.player.comboStep = 0;
    }
    if (this.save.starlightBuffRemaining > 0) {
      this.save.starlightBuffRemaining = Math.max(0, this.save.starlightBuffRemaining - dt);
    }

    if ((this.mouseDownL || this.touchState.atkHeld) && this.save.equippedSlot === 2 && !this.ui.activeModal) {
      this.primaryAttack();
    }

    // 2. 15-Minute Sky-Leviathan Raid Schedule
    const msLeft = this.save.nextLeviathanEpoch - Date.now();
    if (msLeft <= 0 && !this.combat.leviathan) {
      this.combat.spawnLeviathan(this.save.level);
    }

    // 3. Camera-Relative WASD / Arrow Movement with Strict Radial Island Cliff Colliders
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

    // Exact camera-relative horizontal basis:
    // forward = (-Math.sin(camYaw), 0, -Math.cos(camYaw))
    // right   = ( Math.cos(camYaw), 0, -Math.sin(camYaw))
    const fwdX = -Math.sin(this.camYaw);
    const fwdZ = -Math.cos(this.camYaw);
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);

    const isSprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const moveSpeed = this.player.isFlying ? 20.5 : isSprinting ? 17.0 : 13.8;
    const wishX = (fwdX * inZ + rightX * inX) * moveSpeed;
    const wishZ = (fwdZ * inZ + rightZ * inX) * moveSpeed;

    const resolved = this.world.resolveHorizontalMove(
      this.player.pos.x,
      this.player.pos.z,
      this.player.pos.x + wishX * dt,
      this.player.pos.z + wishZ * dt,
      this.save.level,
      this.player.isFlying
    );

    if (resolved.blockedByGateLv > 0 && this.elapsed - this.lastGateToastTime > 2.0) {
      this.lastGateToastTime = this.elapsed;
      this.ui.showCallout('SKY-GATE SEALED', `Reach Level ${resolved.blockedByGateLv} to cross!`, '#fbbf24');
    }
    this.player.pos.x = resolved.x;
    this.player.pos.z = resolved.z;

    if (len > 0.08 && !this.isAiming && this.player.swingAnim <= 0) {
      const targetYaw = Math.atan2(wishX, wishZ);
      this.player.yaw = lerpAngle(this.player.yaw, targetYaw, dt * 15);
    } else if (this.isAiming || this.save.equippedSlot === 2) {
      this.player.yaw = lerpAngle(this.player.yaw, this._getCameraForwardYaw(), dt * 18);
    }

    if (this.player.isFlying) {
      if (this.keys.has('Space')) this.player.vel.y = 11.5;
      else if (this.keys.has('ShiftLeft')) this.player.vel.y = -10.5;
      else this.player.vel.y *= 0.85;
      this.player.pos.y += this.player.vel.y * dt;
      if (this.save.equippedCore !== 'gale') this.player.isFlying = false;
    } else {
      this.player.vel.y -= 29 * dt;
      this.player.pos.y += this.player.vel.y * dt;
    }

    const gCur = this.world.getGroundInfo(this.player.pos.x, this.player.pos.z, this.save.level);
    if (gCur.walkable) {
      if (gCur.islandId && gCur.islandId !== 'raid_ring') {
        this.currentIslandId = gCur.islandId;
      }
      if (this.player.pos.y <= gCur.y + 0.06 && this.player.vel.y <= 0) {
        this.player.pos.y = gCur.y;
        this.player.vel.y = 0;
        this.player.grounded = true;
        this.player.jumpsLeft = 2;
        this.player.isFlying = false;
        this.player.lastSafePos.copy(this.player.pos);
      } else if (this.player.pos.y > gCur.y + 0.16) {
        this.player.grounded = false;
      }
    } else {
      this.player.grounded = false;
      if (this.player.pos.y < -20) {
        this.player.pos.copy(this.player.lastSafePos);
        this.player.pos.y += 1.2;
        this.player.vel.set(0, 0, 0);
        this.player.isFlying = false;
      }
    }

    if (gCur.isSafePlaza && this.player.hp < this.getMaxHp()) {
      this.player.hp = Math.min(this.getMaxHp(), this.player.hp + (16 + this.save.stats.vitality * 2) * dt);
    }

    // 4. Procedural Anime Warrior Animations (Breathing, Sprint Lean, Scarf Flow, 4-Stage Sword Swings, Flinch)
    const rig = this.player.rig;
    rig.position.copy(this.player.pos);
    rig.rotation.y = this.player.yaw;
    const u = rig.userData;
    u.wingsGroup.visible = this.player.isFlying || (this.save.awakened && !this.player.grounded);
    u.halo.rotation.z += dt * 1.4;

    const moving = len > 0.08;
    const idleBreath = Math.sin(this.elapsed * 3.0) * 0.03;

    if (this.player.flinchTimer > 0) {
      u.upperPivot.rotation.x = -0.3;
    } else if (!this.player.grounded) {
      u.upperPivot.rotation.x = 0.24;
      u.leftLeg.rotation.x = -0.52;
      u.rightLeg.rotation.x = 0.45;
      u.leftKnee.rotation.x = 0.72;
      u.rightKnee.rotation.x = 0.55;
    } else if (moving) {
      const freq = isSprinting ? 15.5 : 12.2;
      const phase = this.elapsed * freq;
      const stride = Math.sin(phase) * 0.72;
      u.leftLeg.rotation.x = stride;
      u.rightLeg.rotation.x = -stride;
      u.leftKnee.rotation.x = Math.max(0.08, -Math.cos(phase) * 0.65);
      u.rightKnee.rotation.x = Math.max(0.08, Math.cos(phase) * 0.65);
      u.upperPivot.rotation.x = isSprinting ? 0.28 : 0.16;
      u.bodyPivot.position.y = Math.abs(Math.cos(phase)) * 0.08;
    } else {
      // Heroic athletic stance matching the cover art
      u.leftLeg.rotation.x *= 0.8;
      u.rightLeg.rotation.x *= 0.8;
      u.leftKnee.rotation.x = 0.12;
      u.rightKnee.rotation.x = 0.12;
      u.upperPivot.rotation.x = 0.06 + idleBreath;
      u.bodyPivot.position.y = idleBreath;
    }

    // Twin forked billowing fiery orange scarf ribbons (matching cover art!)
    const windBase = moving ? (isSprinting ? 1.3 : 0.95) : 0.55;
    u.scarfTailA.rootSeg.rotation.set(windBase + Math.sin(this.elapsed * 7.2) * 0.18, 0.18, -0.22);
    u.scarfTailA.midSeg.rotation.x = 0.28 + Math.cos(this.elapsed * 8.4 - 0.7) * 0.28;
    u.scarfTailA.tipSeg.rotation.x = 0.22 + Math.sin(this.elapsed * 9.5 - 1.4) * 0.34;

    u.scarfTailB.rootSeg.rotation.set(windBase * 0.9 + Math.cos(this.elapsed * 6.8 + 0.6) * 0.2, -0.22, 0.26);
    u.scarfTailB.midSeg.rotation.x = 0.24 + Math.sin(this.elapsed * 8.0) * 0.3;
    u.scarfTailB.tipSeg.rotation.x = 0.18 + Math.cos(this.elapsed * 9.0 - 1.1) * 0.36;

    // Directional Sword Swing / Parry / Blaster Aim Arm Animation
    if (this.player.parryTimer > 0) {
      u.rightArmPivot.rotation.set(-1.1, 0.45, -0.5);
      u.rightElbow.rotation.x = -0.55;
      u.upperPivot.rotation.y = -0.35;
    } else if (this.player.swingAnim > 0) {
      this.player.swingAnim -= dt;
      const t = 1 - Math.max(0, this.player.swingAnim / 0.28);
      u.rightElbow.rotation.x = -0.25;
      if (this.player.swingStage === 0) {
        u.upperPivot.rotation.y = (0.5 - t) * 1.4;
        u.rightArmPivot.rotation.set(-1.25, (t - 0.5) * 2.2, -0.8);
      } else if (this.player.swingStage === 1) {
        u.upperPivot.rotation.y = (t - 0.5) * 1.2;
        u.rightArmPivot.rotation.set(-0.3 - t * 2.1, -0.2, 0.35);
      } else if (this.player.swingStage === 2) {
        u.upperPivot.rotation.y = t * Math.PI * 2;
        u.rightArmPivot.rotation.set(-1.45, 0.8, -1.1);
      } else {
        u.upperPivot.rotation.y = 0;
        u.rightArmPivot.rotation.set(-2.6 + t * 2.4, 0, 0);
      }
      u.leftArmPivot.rotation.set(-0.6, 0.2, 0.25);
      u.leftElbow.rotation.x = -0.45;
    } else if (this.save.equippedSlot === 2) {
      u.upperPivot.rotation.y = 0;
      u.rightArmPivot.rotation.set(-Math.PI * 0.48, 0, 0);
      u.rightElbow.rotation.x = -0.15;
      u.leftArmPivot.rotation.set(-0.4, 0.3, 0);
      u.leftElbow.rotation.x = -0.5;
    } else {
      // Heroic cover-art dual-ready stance (katana angled low-right, cyan revolver poised left!)
      u.upperPivot.rotation.y *= 0.82;
      const swingArm = moving ? Math.sin(this.elapsed * 12.2) * 0.45 : 0;
      u.rightArmPivot.rotation.set(0.22 - swingArm, 0, -0.22);
      u.rightElbow.rotation.x = -0.35;
      u.leftArmPivot.rotation.set(-0.48 + swingArm * 0.5, 0.16, 0.22);
      u.leftElbow.rotation.x = -0.52;
    }

    // 5. Update World & Combat
    this.world.update(dt, this.elapsed, this.player.pos, this.save.level, this.currentIslandId);
    this.combat.update(dt, this.elapsed, this.player, this.save, gCur.isSafePlaza);

    // 6. Smooth Third-Person Orbit Camera matching forward = (-sin(camYaw), 0, -cos(camYaw))
    const lookDir = new THREE.Vector3(
      -Math.sin(this.camYaw) * Math.cos(this.camPitch),
      -Math.sin(this.camPitch),
      -Math.cos(this.camYaw) * Math.cos(this.camPitch)
    ).normalize();
    const rightVec = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));

    const shoulder = this.save.equippedSlot === 2 ? (this.isAiming ? 0.96 : 0.78) : 0.28;
    const camDist = this.save.equippedSlot === 2 ? (this.isAiming ? 3.8 : 5.4) : 7.4;
    const pivot = this.player.pos.clone().add(new THREE.Vector3(0, 1.85, 0)).addScaledVector(rightVec, shoulder);

    const targetCamPos = pivot.clone().addScaledVector(lookDir, -camDist);
    if (targetCamPos.y < this.player.pos.y + 0.7) targetCamPos.y = this.player.pos.y + 0.7;

    if (this.combat.shakeTimer > 0) {
      const s = this.combat.shakeAmp * (this.combat.shakeTimer / 0.2);
      targetCamPos.x += (Math.random() - 0.5) * s;
      targetCamPos.y += (Math.random() - 0.5) * s;
    }

    this.camera.position.lerp(targetCamPos, Math.min(1, dt * 18));
    this.camera.lookAt(pivot.clone().addScaledVector(lookDir, 24));

    // 7. Waypoint & Active Boss
    const activeQuest = QUESTS.find((q) => q.id === this.save.activeQuestId);
    const wpTarget = this.combat.getNearestQuestTarget(this.player.pos, activeQuest);
    let wpWorld = null;
    let wpLabel = '';
    if (wpTarget) {
      wpWorld = wpTarget.mesh.position.clone().add(new THREE.Vector3(0, 3.2, 0));
      wpLabel = `${wpTarget.name.toUpperCase()} · ${Math.round(this.player.pos.distanceTo(wpTarget.mesh.position))}m`;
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

    // 8. Render via EffectComposer + Selective Bloom (or fallback)
    if (this.composer && this.bloomPass && this.bloomPass.enabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    const activeIsland = this.world.getIslandById(this.currentIslandId);
    const nearestNpc = this.world.getNearestNpc(this.player.pos.x, this.player.pos.y, this.player.pos.z);
    this.ui.updateHud({
      save: this.save,
      hp: this.player.hp,
      maxHp: this.getMaxHp(),
      counterCritTimer: this.player.counterCritTimer,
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
