import {
  BLADES,
  BLASTERS,
  CORES,
  CORE_ROLL_COST,
  STAT_RESET_COST,
  AWAKENING_COST,
  QUESTS,
  ISLANDS,
  RAID_PLATFORM,
  DAILY_REWARDS,
  ARMOR_PALETTES,
  HELM_STYLES,
  SCARF_COLORS,
  VISOR_COLORS,
  BACK_STYLES,
  ACHIEVEMENTS,
  TUTORIAL_STEPS,
  getDifficultyProfile,
  xpForLevel,
  masteryXpForLevel,
  encodeSaveCode
} from './config.js';
import {
  BLADE_ICONS,
  BLASTER_ICONS,
  STAT_ICONS,
  CORE_ICONS,
  ISLAND_ICONS,
  UI_ICONS,
  getQuestIcon
} from './icons.js';

export class GameUI {
  constructor(actions) {
    this.actions = actions;
    this.activeModal = null;
    this.calloutTimer = 0;
    this.hitMarkerTimer = 0;

    this.dmgPool = [];
    this.enemyPlatePool = [];
    this.minimapCtx = this._el('minimap-canvas')?.getContext('2d') || null;

    this._initDamagePool();
    this._initEnemyPlatePool();
    this._hydrateHudIcons();
    this._bindDom();
  }

  _el(id) {
    return document.getElementById(id);
  }

  _hydrateHudIcons() {
    this._el('btn-mute').innerHTML = UI_ICONS.soundOn;
    this._el('btn-forge').innerHTML = UI_ICONS.forge;
    this._el('btn-quests').innerHTML = UI_ICONS.quest;
    this._el('btn-altar').innerHTML = UI_ICONS.altar;
    this._el('btn-customize').innerHTML = UI_ICONS.customize;
    this._el('btn-trophies').innerHTML = `${UI_ICONS.trophy}<span id="trophy-dot" class="notif-dot" hidden></span>`;
    this._el('btn-daily').innerHTML = `${UI_ICONS.daily}<span id="daily-dot" class="notif-dot" hidden></span>`;
    this._el('btn-stats').innerHTML = `${UI_ICONS.stats}<span id="stat-pts-badge" class="count-badge" hidden>0</span>`;
    this._el('btn-travel').innerHTML = UI_ICONS.travel;
    this._el('btn-settings').innerHTML = UI_ICONS.settings;
    const flaskIcon = this._el('flask-icon');
    if (flaskIcon) flaskIcon.innerHTML = UI_ICONS.flask;
  }

  _initDamagePool() {
    const layer = this._el('damage-layer');
    for (let i = 0; i < 28; i++) {
      const span = document.createElement('span');
      span.className = 'dmg-num';
      span.hidden = true;
      layer.appendChild(span);
      this.dmgPool.push({
        el: span,
        worldPos: null,
        life: 0,
        maxLife: 0.78,
        offsetY: 0,
        offsetX: 0
      });
    }
  }

  _initEnemyPlatePool() {
    const layer = this._el('enemy-bars-layer');
    if (!layer) return;
    for (let i = 0; i < 16; i++) {
      const el = document.createElement('div');
      el.className = 'enemy-plate';
      el.hidden = true;
      el.innerHTML = `
        <div class="ep-top">
          <span class="ep-name">FOE</span>
          <span class="ep-tag">BLADE</span>
        </div>
        <div class="ep-track"><div class="ep-fill" style="width:100%"></div></div>
      `;
      layer.appendChild(el);
      this.enemyPlatePool.push({
        el,
        nameEl: el.querySelector('.ep-name'),
        tagEl: el.querySelector('.ep-tag'),
        fillEl: el.querySelector('.ep-fill')
      });
    }
  }

  _bindDom() {
    this._el('btn-mute').addEventListener('click', () => this.actions.toggleMute());
    this._el('btn-forge').addEventListener('click', () => this.openModal('armory'));
    this._el('btn-quests').addEventListener('click', () => this.openModal('quest'));
    this._el('btn-altar').addEventListener('click', () => this.openModal('altar'));
    this._el('btn-customize').addEventListener('click', () => this.openModal('customize'));
    this._el('btn-trophies').addEventListener('click', () => this.openModal('trophies'));
    this._el('btn-daily').addEventListener('click', () => this.openModal('daily'));
    this._el('btn-stats').addEventListener('click', () => this.openModal('stats'));
    this._el('btn-travel').addEventListener('click', () => this.openModal('travel'));
    this._el('btn-settings').addEventListener('click', () => this.openModal('settings'));
    this._el('btn-core-swap').addEventListener('click', () => this.actions.cycleCore());
    this._el('btn-flask')?.addEventListener('click', () => this.actions.useFlask());
    this._el('raid-banner').addEventListener('click', () => this.actions.onRaidBannerClick());
    this._el('interact-prompt').addEventListener('click', () => this.actions.interact());

    this._el('btn-tut-start')?.addEventListener('click', () => this.actions.startTutorial());
    this._el('btn-tut-dismiss')?.addEventListener('click', () => this.actions.skipTutorial());
    this._el('btn-tut-skip')?.addEventListener('click', () => this.actions.skipTutorial());

    this._el('btn-enter-landscape').addEventListener('click', async () => {
      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        } else if (document.documentElement.webkitRequestFullscreen) {
          document.documentElement.webkitRequestFullscreen();
        }
      } catch {
        // Fallback when fullscreen is restricted
      }
      try {
        await screen.orientation?.lock?.('landscape');
      } catch {
        // Orientation lock unsupported
      }
      this.actions.refreshViewportMode();
    });

    this._el('modal-close').addEventListener('click', () => this.closeModal());
    this._el('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') this.closeModal();
    });

    document.querySelectorAll('.slot-card, .loadout-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.getAttribute('data-slot'));
        this.actions.selectSlot(slot);
      });
    });

    document.querySelectorAll('.skill-box').forEach((box) => {
      box.addEventListener('click', () => {
        const sk = box.getAttribute('data-skill');
        if (sk === 'dodge') {
          this.actions.dodgeRoll();
        } else if (sk === 'z' || sk === 'x' || sk === 'c' || sk === 'f') {
          this.actions.useSkill(sk);
        }
      });
    });
  }

  setupTouchControls(touchState) {
    const joyZone = this._el('joy-zone');
    const joyBase = this._el('joy-base');
    const joyKnob = this._el('joy-knob');
    const camZone = this._el('cam-drag-zone');

    let joyId = null;
    let joyCenterX = 0;
    let joyCenterY = 0;
    const maxR = 40;

    joyZone.addEventListener('pointerdown', (e) => {
      if (joyId !== null) return;
      e.preventDefault();
      joyId = e.pointerId;
      joyZone.setPointerCapture(e.pointerId);
      joyCenterX = e.clientX;
      joyCenterY = e.clientY;
      joyBase.hidden = false;
      joyBase.style.left = `${joyCenterX}px`;
      joyBase.style.top = `${joyCenterY}px`;
      joyKnob.style.transform = 'translate(-50%, -50%)';
    });

    joyZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== joyId) return;
      const dx = e.clientX - joyCenterX;
      const dy = e.clientY - joyCenterY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxR);
      const nx = dist > 1 ? dx / dist : 0;
      const ny = dist > 1 ? dy / dist : 0;
      joyKnob.style.transform = `translate(calc(-50% + ${nx * clamped}px), calc(-50% + ${ny * clamped}px))`;
      touchState.moveX = nx * (clamped / maxR);
      touchState.moveZ = -ny * (clamped / maxR);
    });

    const resetJoy = (e) => {
      if (e.pointerId !== joyId) return;
      joyId = null;
      joyBase.hidden = true;
      touchState.moveX = 0;
      touchState.moveZ = 0;
    };
    joyZone.addEventListener('pointerup', resetJoy);
    joyZone.addEventListener('pointercancel', resetJoy);

    let camId = null;
    let lastCamX = 0;
    let lastCamY = 0;
    camZone.addEventListener('pointerdown', (e) => {
      if (e.target !== camZone || camId !== null) return;
      camId = e.pointerId;
      camZone.setPointerCapture(e.pointerId);
      lastCamX = e.clientX;
      lastCamY = e.clientY;
    });
    camZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== camId) return;
      const dx = e.clientX - lastCamX;
      const dy = e.clientY - lastCamY;
      lastCamX = e.clientX;
      lastCamY = e.clientY;
      this.actions.rotateCamera(dx * 1.4, dy * 1.2);
    });
    const endCam = (e) => {
      if (e.pointerId === camId) camId = null;
    };
    camZone.addEventListener('pointerup', endCam);
    camZone.addEventListener('pointercancel', endCam);

    document.querySelectorAll('.touch-btn').forEach((btn) => {
      const act = btn.getAttribute('data-action');
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (act === 'atk') {
          touchState.atkHeld = true;
          this.actions.primaryAttack();
        } else if (act === 'parry') {
          this.actions.secondaryAction(true);
        } else if (act === 'dodge') {
          this.actions.dodgeRoll();
        } else if (act === 'jump') {
          this.actions.jump();
        } else {
          this.actions.useSkill(act);
        }
      });
      if (act === 'atk') {
        const up = () => { touchState.atkHeld = false; };
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
      }
      if (act === 'parry') {
        const up = () => this.actions.secondaryAction(false);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
      }
    });
  }

  setViewportFlags({ isPortrait, showTouchControls, isMobileViewport }) {
    document.body.classList.toggle('is-portrait', Boolean(isPortrait));
    document.body.classList.toggle('is-touch-landscape', Boolean(showTouchControls));
    document.body.classList.toggle('is-mobile-viewport', Boolean(isMobileViewport));
    this._el('portrait-lock-overlay').hidden = !isPortrait;
    this._el('mobile-touch-ui').hidden = !showTouchControls;
  }

  showTutorialWelcome(visible) {
    const el = this._el('tutorial-welcome');
    if (el) el.hidden = !visible;
  }

  updateTutorialTracker(stepIndex) {
    const el = this._el('tutorial-tracker');
    if (!el) return;
    if (stepIndex < 0 || stepIndex >= TUTORIAL_STEPS.length) {
      el.hidden = true;
      return;
    }
    const step = TUTORIAL_STEPS[stepIndex];
    el.hidden = false;
    this._el('tut-step-title').textContent = step.title;
    this._el('tut-step-hint').textContent = step.hint;
    this._el('tut-progress-fill').style.width = `${Math.round(((stepIndex + 1) / TUTORIAL_STEPS.length) * 100)}%`;
  }

  spawnDamageNumber(worldPos, text, kind = 'normal') {
    const slot = this.dmgPool.find((d) => d.life <= 0) || this.dmgPool[0];
    slot.worldPos = worldPos.clone();
    slot.life = slot.maxLife;
    slot.offsetY = 0;
    slot.offsetX = (Math.random() - 0.5) * 24;
    slot.el.textContent = text;
    slot.el.className = `dmg-num${kind !== 'normal' ? ` is-${kind}` : ''}`;
    slot.el.hidden = false;
  }

  flashCrosshairHit(isCrit) {
    const hm = this._el('hit-marker');
    hm.className = `hit-marker is-on${isCrit ? ' is-crit' : ''}`;
    this.hitMarkerTimer = 0.14;
  }

  showCallout(title, sub, accentColor = '#ffffff') {
    const banner = this._el('callout-banner');
    this._el('callout-title').textContent = title;
    this._el('callout-title').style.color = accentColor;
    this._el('callout-sub').textContent = sub;
    banner.hidden = false;
    this.calloutTimer = 2.6;
  }

  updateFloatingElements(dt, camera, w, h, waypointWorldPos, waypointLabel, enemies = [], playerPos = null) {
    if (this.calloutTimer > 0) {
      this.calloutTimer -= dt;
      if (this.calloutTimer <= 0) this._el('callout-banner').hidden = true;
    }
    if (this.hitMarkerTimer > 0) {
      this.hitMarkerTimer -= dt;
      if (this.hitMarkerTimer <= 0) this._el('hit-marker').className = 'hit-marker';
    }

    const proj = new Vec3Project();
    for (const d of this.dmgPool) {
      if (d.life <= 0) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.el.hidden = true;
        continue;
      }
      d.offsetY += dt * 46;
      proj.copy(d.worldPos).project(camera);
      if (proj.z > 1) {
        d.el.hidden = true;
        continue;
      }
      const sx = (proj.x * 0.5 + 0.5) * w + d.offsetX;
      const sy = (-proj.y * 0.5 + 0.5) * h - d.offsetY;
      d.el.hidden = false;
      d.el.style.left = `${sx}px`;
      d.el.style.top = `${sy}px`;
      d.el.style.opacity = String(Math.min(1, d.life / (d.maxLife * 0.45)));
    }

    // Pooled Overhead Enemy HP & Archetype Nameplates
    let plateIdx = 0;
    if (playerPos && enemies.length) {
      for (const e of enemies) {
        if (plateIdx >= this.enemyPlatePool.length) break;
        if (!e.alive || e.isLeviathan) continue;
        const dist = e.mesh.position.distanceTo(playerPos);
        if (dist > (e.aggro || e.isBoss ? 44 : 30)) continue;

        const scale = e.mesh.userData.scale || 1;
        proj.set(e.mesh.position.x, e.mesh.position.y + 2.55 * scale, e.mesh.position.z).project(camera);
        if (proj.z > 1 || proj.x < -1.05 || proj.x > 1.05 || proj.y < -1.05 || proj.y > 1.05) continue;

        const sx = (proj.x * 0.5 + 0.5) * w;
        const sy = (-proj.y * 0.5 + 0.5) * h;
        const plate = this.enemyPlatePool[plateIdx++];
        plate.el.hidden = false;
        plate.el.style.left = `${sx}px`;
        plate.el.style.top = `${sy}px`;
        plate.el.className = `enemy-plate is-${e.archetype || 'skirmisher'}${e.isBoss ? ' is-boss' : ''}${e.enraged ? ' is-enraged' : ''}`;
        plate.nameEl.textContent = `${e.name} Lv.${e.level}`;
        plate.tagEl.textContent = e.enraged ? 'ENRAGED' : e.isBoss ? 'BOSS' : e.archetypeTag || 'FOE';
        plate.fillEl.style.width = `${Math.max(0, Math.min(100, (e.hp / e.maxHp) * 100))}%`;
      }
    }
    for (let i = plateIdx; i < this.enemyPlatePool.length; i++) {
      this.enemyPlatePool[i].el.hidden = true;
    }

    const wpEl = this._el('waypoint-marker');
    if (!waypointWorldPos) {
      wpEl.hidden = true;
    } else {
      proj.copy(waypointWorldPos).project(camera);
      let sx = (proj.x * 0.5 + 0.5) * w;
      let sy = (-proj.y * 0.5 + 0.5) * h;
      if (proj.z > 1) {
        sx = w - sx;
        sy = h - 44;
      }
      sx = Math.max(76, Math.min(w - 76, sx));
      sy = Math.max(84, Math.min(h - 96, sy));
      // Keep floating waypoint cleanly clear of top-left status/icon HUD and top-right quest/minimap HUD
      const sidePad = w < 900 ? 225 : 290;
      const topClearY = w < 900 ? 228 : 252;
      if ((sx < sidePad || sx > w - sidePad) && sy < topClearY) {
        sy = Math.min(h - 96, topClearY);
      }
      wpEl.hidden = false;
      wpEl.style.left = `${sx}px`;
      wpEl.style.top = `${sy}px`;
      this._el('waypoint-label').textContent = waypointLabel;
    }
  }

  updateMinimap(playerPos, camYaw, island, npcs, enemies, leviathan) {
    const ctx = this.minimapCtx;
    if (!ctx) return;
    const size = 96;
    const cx = 48;
    const cy = 48;
    const scale = 0.72; // ~60u radar radius

    ctx.clearRect(0, 0, size, size);

    // Concentric radar grid rings
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1;
    for (const r of [16, 32, 44]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Island perimeter ring relative to player
    if (island) {
      const ix = cx + (island.center.x - playerPos.x) * scale;
      const iz = cy + (island.center.z - playerPos.z) * scale;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ix, iz, island.radius * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Camera Facing Vision Cone (forward = (-sin(camYaw), -cos(camYaw)))
    const fx = -Math.sin(camYaw);
    const fz = -Math.cos(camYaw);
    const ang = Math.atan2(fz, fx);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 34, ang - 0.42, ang + 0.42);
    ctx.closePath();
    ctx.fill();

    // Haven NPCs (gold dots)
    for (const npc of npcs) {
      const dx = (npc.x - playerPos.x) * scale;
      const dz = (npc.z - playerPos.z) * scale;
      if (dx * dx + dz * dz > 43 * 43) continue;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dz, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Alive Enemies & Bosses
    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = (e.mesh.position.x - playerPos.x) * scale;
      const dz = (e.mesh.position.z - playerPos.z) * scale;
      if (dx * dx + dz * dz > 44 * 44) continue;
      ctx.fillStyle = e.isBoss ? '#f43f5e' : e.archetype === 'sniper' || e.archetype === 'pyromancer' ? '#fb923c' : '#ef4444';
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dz, e.isBoss ? 4.2 : 2.6, 0, Math.PI * 2);
      ctx.fill();
      if (e.isBoss) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    if (leviathan && leviathan.alive) {
      const dx = (leviathan.mesh.position.x - playerPos.x) * scale;
      const dz = (leviathan.mesh.position.z - playerPos.z) * scale;
      const d = Math.hypot(dx, dz) || 1;
      const clampD = Math.min(41, d);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx + (dx / d) * clampD, cy + (dz / d) * clampD, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center Player Marker
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0c101a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  updateHud({
    save,
    hp,
    maxHp,
    counterCritTimer,
    cooldowns,
    activeIsland,
    nearestNpc,
    activeBoss,
    raidState,
    isAiming,
    flaskCharges,
    maxFlaskCharges,
    styleInfo,
    hasClaimableTrophy
  }) {
    const reqXp = xpForLevel(save.level);
    this._el('hud-level').textContent = `LV. ${save.level}`;
    const titleBadge = this._el('hud-title-badge');
    if (titleBadge) {
      titleBadge.hidden = !save.equippedTitle;
      if (save.equippedTitle) titleBadge.textContent = save.equippedTitle;
    }

    this._el('hud-awakened').hidden = !save.awakened;
    this._el('hud-counter').hidden = !(counterCritTimer > 0);
    this._el('hud-gold-val').textContent = save.gold.toLocaleString();

    const buffPill = this._el('hud-starlight');
    if (save.starlightBuffRemaining > 0) {
      buffPill.hidden = false;
      const m = Math.floor(save.starlightBuffRemaining / 60);
      const s = Math.floor(save.starlightBuffRemaining % 60);
      this._el('hud-starlight-timer').textContent = `${m}:${String(s).padStart(2, '0')}`;
    } else {
      buffPill.hidden = true;
    }

    this._el('hud-hp-fill').style.width = `${Math.max(0, Math.min(100, (hp / maxHp) * 100))}%`;
    this._el('hud-hp-text').textContent = `HP ${Math.ceil(hp)} / ${maxHp}`;
    this._el('hud-xp-fill').style.width = `${Math.max(0, Math.min(100, (save.xp / reqXp) * 100))}%`;
    this._el('hud-xp-text').textContent = `XP ${save.xp} / ${reqXp}`;

    this._el('hud-blade-mast').textContent = `Lv. ${save.bladeMasteryLv}${save.bladeMasteryLv >= 50 ? ' ★' : ''}`;
    this._el('hud-blaster-mast').textContent = `Lv. ${save.blasterMasteryLv}${save.blasterMasteryLv >= 50 ? ' ★' : ''}`;

    const diff = getDifficultyProfile(save.level, activeIsland.unlockLv || 1);
    const threatEl = this._el('hud-threat-tier');
    if (threatEl) {
      threatEl.textContent = `THREAT ${diff.tier.name}`;
      threatEl.style.color = diff.tier.color;
      threatEl.style.borderColor = `${diff.tier.color}66`;
    }

    this._el('hud-free-rolls').hidden = save.freeRolls <= 0;
    this._el('hud-free-rolls-val').textContent = String(save.freeRolls);

    const todayStr = new Date().toISOString().slice(0, 10);
    const dailyDot = this._el('daily-dot');
    if (dailyDot) dailyDot.hidden = save.lastDailyDate === todayStr;

    const trophyDot = this._el('trophy-dot');
    if (trophyDot) trophyDot.hidden = !hasClaimableTrophy;

    const ptsBadge = this._el('stat-pts-badge');
    if (ptsBadge) {
      ptsBadge.hidden = save.statPoints <= 0;
      ptsBadge.textContent = String(save.statPoints);
    }

    // Aether Healing Flask Pill
    const flaskBtn = this._el('btn-flask');
    if (flaskBtn) {
      flaskBtn.classList.toggle('is-empty', flaskCharges <= 0);
      this._el('flask-count').textContent = `${flaskCharges}/${maxFlaskCharges}`;
    }

    // Stylish Combo Rank Meter (D → SSS)
    const styleBox = this._el('style-rank-box');
    if (styleBox && styleInfo) {
      if (styleInfo.hits >= 2 && styleInfo.timer > 0) {
        styleBox.hidden = false;
        const letterEl = this._el('style-rank-letter');
        letterEl.textContent = styleInfo.rank;
        letterEl.style.color = styleInfo.color;
        styleBox.style.borderColor = `${styleInfo.color}99`;
        this._el('style-rank-hits').textContent = `${styleInfo.hits} HITS`;
        this._el('style-rank-bonus').textContent = `+${Math.round(styleInfo.bonus * 100)}% GOLD/XP`;
        this._el('style-timer-fill').style.width = `${Math.max(0, Math.min(100, (styleInfo.timer / styleInfo.maxTime) * 100))}%`;
      } else {
        styleBox.hidden = true;
      }
    }

    const muteBtn = this._el('btn-mute');
    const desiredMuteState = save.settings.muted ? 'muted' : 'on';
    if (muteBtn.dataset.muteState !== desiredMuteState) {
      muteBtn.dataset.muteState = desiredMuteState;
      muteBtn.innerHTML = save.settings.muted ? UI_ICONS.soundOff : UI_ICONS.soundOn;
    }

    const raidBanner = this._el('raid-banner');
    const raidText = this._el('raid-banner-text');
    if (raidState.active) {
      raidBanner.classList.add('is-live');
      raidText.textContent = '⚡ SKY-LEVIATHAN LIVE — JOIN RAID';
    } else {
      raidBanner.classList.remove('is-live');
      const rem = Math.max(0, Math.ceil(raidState.secondsLeft));
      raidText.textContent = `SKY-LEVIATHAN RAID: ${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;
    }

    const bossBar = this._el('boss-bar');
    if (activeBoss && activeBoss.alive) {
      bossBar.hidden = false;
      this._el('boss-name').textContent = `${activeBoss.name.toUpperCase()} (LV. ${activeBoss.level})${activeBoss.enraged ? ' · ⚡ PHASE 2' : ''}`;
      this._el('boss-hp-text').textContent = `${Math.max(0, Math.ceil(activeBoss.hp))} / ${activeBoss.maxHp}`;
      this._el('boss-hp-fill').style.width = `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%`;
    } else {
      bossBar.hidden = true;
    }

    this._el('hud-island-name').textContent = activeIsland.name.toUpperCase();
    this._el('hud-island-range').textContent = activeIsland.levelRange;

    const q = QUESTS.find((item) => item.id === save.activeQuestId);
    if (q) {
      this._el('quest-title').textContent = q.title;
      const done = save.questProgress >= q.targetCount;
      this._el('quest-prog').textContent = done ? 'READY! Open Quest Board' : `${save.questProgress} / ${q.targetCount}`;
    } else {
      this._el('quest-title').textContent = 'All Bounties Complete!';
      this._el('quest-prog').textContent = 'Visit Quest Board anytime';
    }

    const blade = BLADES.find((b) => b.id === save.equippedBlade) || BLADES[0];
    const blaster = BLASTERS.find((b) => b.id === save.equippedBlaster) || BLASTERS[0];
    const core = CORES[save.equippedCore] || CORES.pyro;

    this._el('slot-blade-name').textContent = blade.name;
    this._el('slot-blaster-name').textContent = blaster.name;
    this._el('slot-core-name').textContent = core.name;
    this._el('core-swap-name').textContent = core.name;
    this._el('core-swap-dot').style.background = core.color;

    document.querySelectorAll('.slot-card, .loadout-pill').forEach((el) => {
      el.classList.toggle('is-active', Number(el.getAttribute('data-slot')) === save.equippedSlot);
    });

    const ch = this._el('crosshair');
    ch.className = `crosshair${save.equippedSlot === 2 ? ' is-blaster' : ''}${isAiming ? ' is-aiming' : ''}`;

    const slot = save.equippedSlot;
    const xBox = this._el('skill-box-x');
    const xLock = this._el('sk-x-lock');
    const cBox = this._el('skill-box-c');
    const cLock = this._el('sk-c-lock');

    if (slot === 1) {
      this._el('sk-lmb-name').textContent = blade.comboHits === 6 ? '6-Hit Flurry' : '4-Hit Combo';
      this._el('sk-rmb-name').textContent = '0.35s Deflect';
      this._el('sk-z-name').textContent = 'Crescent Gale';
      this._el('sk-x-name').textContent = 'Iaido Flash';
      this._el('sk-c-name').textContent = '1000-Cut';
      const xLocked = save.bladeMasteryLv < 10;
      const cLocked = save.bladeMasteryLv < 25;
      xBox.classList.toggle('is-locked', xLocked);
      xLock.textContent = 'M10';
      xLock.hidden = !xLocked;
      cBox.classList.toggle('is-locked', cLocked);
      cLock.textContent = 'M25';
      cLock.hidden = !cLocked;
      this._el('touch-btn-x')?.classList.toggle('is-locked', xLocked);
      this._el('touch-btn-c')?.classList.toggle('is-locked', cLocked);
    } else if (slot === 2) {
      this._el('sk-lmb-name').textContent = 'Rapid Fire';
      this._el('sk-rmb-name').textContent = 'Aim Zoom';
      this._el('sk-z-name').textContent = 'Scatter Blast';
      this._el('sk-x-name').textContent = 'Rail-Shot';
      this._el('sk-c-name').textContent = core.skills.c.name;
      const xLocked = save.blasterMasteryLv < 15;
      xBox.classList.toggle('is-locked', xLocked);
      xLock.textContent = 'M15';
      xLock.hidden = !xLocked;
      cBox.classList.remove('is-locked');
      cLock.hidden = true;
      this._el('touch-btn-x')?.classList.toggle('is-locked', xLocked);
      this._el('touch-btn-c')?.classList.remove('is-locked');
    } else {
      this._el('sk-lmb-name').textContent = 'Aether Bolt';
      this._el('sk-rmb-name').textContent = 'Guard Pulse';
      this._el('sk-z-name').textContent = core.skills.z.name;
      this._el('sk-x-name').textContent = core.skills.x.name;
      this._el('sk-c-name').textContent = core.skills.c.name;
      xBox.classList.remove('is-locked');
      xLock.hidden = true;
      cBox.classList.remove('is-locked');
      cLock.hidden = true;
      this._el('touch-btn-x')?.classList.remove('is-locked');
      this._el('touch-btn-c')?.classList.remove('is-locked');
    }
    this._el('sk-f-name').textContent = core.skills.f.name;

    for (const k of ['rmb', 'dodge', 'z', 'x', 'c', 'f']) {
      let rem = cooldowns[k] || 0;
      if (k === 'z' || k === 'x') {
        rem = cooldowns[`s${slot}_${k}`] || 0;
      } else if (k === 'c') {
        rem = slot === 1 ? (cooldowns.s1_c || 0) : (cooldowns.s3_c || 0);
      }
      const el = this._el(`cd-${k}`);
      if (el) {
        el.classList.toggle('is-cooling', rem > 0.05);
        el.textContent = rem > 0.05 ? rem.toFixed(1) : '';
      }
      const tel = this._el(`tcd-${k}`);
      if (tel) {
        tel.classList.toggle('is-cooling', rem > 0.05);
        tel.textContent = rem > 0.05 ? rem.toFixed(1) : '';
      }
    }

    const prompt = this._el('interact-prompt');
    if (nearestNpc) {
      prompt.hidden = false;
      this._el('interact-label').textContent = nearestNpc.label;
    } else {
      prompt.hidden = true;
    }
  }

  openModal(name) {
    this.activeModal = name;
    this.actions.onModalToggle(true, name);
    const bd = this._el('modal-backdrop');
    bd.classList.toggle('is-customize-dock', name === 'customize');
    bd.hidden = false;
    this.renderActiveModal();
  }

  closeModal() {
    this.activeModal = null;
    const bd = this._el('modal-backdrop');
    bd.classList.remove('is-customize-dock');
    bd.hidden = true;
    this.actions.onModalToggle(false, null);
  }

  renderActiveModal() {
    if (!this.activeModal) return;
    const save = this.actions.getSave();
    const headIcon = this._el('modal-head-icon');
    const kicker = this._el('modal-kicker');
    const title = this._el('modal-title');
    const body = this._el('modal-body');

    if (this.activeModal === 'customize') {
      headIcon.innerHTML = UI_ICONS.customize;
      kicker.textContent = 'SKY-TAILOR WARDROBE // LIVE 3D PREVIEW';
      title.textContent = 'Customize Sky-Hunter';
      const ap = save.appearance || {};
      body.innerHTML = `
        <div class="customize-tip-banner">
          <span>Every change updates your 3D warrior in real time and saves automatically!</span>
          <button id="btn-rand-look" type="button" class="ui-btn ui-btn-primary">🎲 Randomize</button>
        </div>

        <div class="section-heading"><span>Armor Plate Palette</span></div>
        <div class="swatch-grid">
          ${ARMOR_PALETTES.map((p) => `
            <button type="button" class="swatch-btn ${ap.armorPalette === p.id ? 'is-selected' : ''}" data-ap-key="armorPalette" data-ap-val="${p.id}">
              <span class="swatch-dot" style="background:${p.swatch}"></span>
              <span>${p.name}</span>
            </button>
          `).join('')}
        </div>

        <div class="section-heading"><span>3D Helmet Crest Style</span></div>
        <div class="ui-grid-2">
          ${HELM_STYLES.map((h) => `
            <button type="button" class="swatch-btn ${ap.helmStyle === h.id ? 'is-selected' : ''}" style="flex-direction:column;align-items:flex-start;gap:3px" data-ap-key="helmStyle" data-ap-val="${h.id}">
              <strong>${h.name}</strong>
              <span style="font-size:0.66rem;color:#94a3b8;font-weight:500">${h.desc}</span>
            </button>
          `).join('')}
        </div>

        <div class="section-heading"><span>Scarf / Cloak Color</span></div>
        <div class="swatch-grid">
          ${SCARF_COLORS.map((s) => `
            <button type="button" class="swatch-btn ${ap.scarfColor === s.id ? 'is-selected' : ''}" data-ap-key="scarfColor" data-ap-val="${s.id}">
              <span class="swatch-dot" style="background:${s.css}"></span>
              <span>${s.name}</span>
            </button>
          `).join('')}
        </div>

        <div class="section-heading"><span>Glowing Visor Eyes</span></div>
        <div class="swatch-grid">
          ${VISOR_COLORS.map((v) => `
            <button type="button" class="swatch-btn ${ap.visorColor === v.id ? 'is-selected' : ''}" data-ap-key="visorColor" data-ap-val="${v.id}">
              <span class="swatch-dot" style="background:${v.css};box-shadow:0 0 8px ${v.css}"></span>
              <span>${v.name}</span>
            </button>
          `).join('')}
        </div>

        <div class="section-heading"><span>Back Accessory</span></div>
        <div class="ui-grid-2">
          ${BACK_STYLES.map((b) => `
            <button type="button" class="swatch-btn ${ap.backStyle === b.id ? 'is-selected' : ''}" style="flex-direction:column;align-items:flex-start;gap:3px" data-ap-key="backStyle" data-ap-val="${b.id}">
              <strong>${b.name}</strong>
              <span style="font-size:0.66rem;color:#94a3b8;font-weight:500">${b.desc}</span>
            </button>
          `).join('')}
        </div>
      `;

      body.querySelectorAll('[data-ap-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.actions.setAppearance(btn.getAttribute('data-ap-key'), btn.getAttribute('data-ap-val'));
          this.renderActiveModal();
        });
      });
      body.querySelector('#btn-rand-look')?.addEventListener('click', () => {
        this.actions.randomizeAppearance();
        this.renderActiveModal();
      });
    } else if (this.activeModal === 'trophies') {
      headIcon.innerHTML = UI_ICONS.trophy;
      kicker.textContent = 'SKY-HUNTER MILESTONES // EQUIPPABLE TITLES';
      title.textContent = 'Achievements & Hunter Titles';
      body.innerHTML = `
        <div class="ui-card">
          <div class="ui-row">
            <div>
              <strong>Equipped Hunter Title: <span style="color:#d8b4fe">${save.equippedTitle || 'None'}</span></strong>
              <div style="font-size:0.74rem;color:#94a3b8">Claim milestones to unlock Gold, Free Shard Altar Rolls, and permanent HUD Title Badges.</div>
            </div>
            ${save.equippedTitle ? '<button id="btn-clear-title" type="button" class="ui-btn">Clear Title</button>' : ''}
          </div>
        </div>
        <div class="ui-grid-2">
          ${ACHIEVEMENTS.map((ach) => {
            const cur = this.actions.getAchievementProgress(ach);
            const pct = Math.min(100, Math.round((cur / ach.goal) * 100));
            const done = cur >= ach.goal;
            const claimed = save.claimedAchievements.includes(ach.id);
            const isEquipped = save.equippedTitle === ach.badge;
            return `
              <div class="ui-card" style="border-color:${claimed ? '#34d399' : done ? '#fbbf24' : 'rgba(82,104,138,0.42)'}">
                <div class="ui-row">
                  <strong style="color:${claimed ? '#6ee7b7' : '#fde68a'}">${ach.title}</strong>
                  <span class="pill-tag">${ach.badge}</span>
                </div>
                <p style="margin:0;font-size:0.73rem;color:#94a3b8">${ach.desc}</p>
                <div class="trophy-prog-track"><div class="trophy-prog-fill" style="width:${pct}%"></div></div>
                <div class="ui-row" style="margin-top:3px">
                  <span class="reward-inline">${UI_ICONS.goldCoin} +${ach.gold}G${ach.rolls > 0 ? ` · +${ach.rolls} Roll` : ''} (${Math.min(cur, ach.goal)}/${ach.goal})</span>
                  ${
                    claimed
                      ? isEquipped
                        ? '<span class="pill-tag">Title Active ✓</span>'
                        : `<button type="button" class="ui-btn" data-eq-title="${ach.badge}">Equip Title</button>`
                      : done
                      ? `<button type="button" class="ui-btn ui-btn-primary" data-claim-ach="${ach.id}">Claim</button>`
                      : '<span class="pill-tag">In Progress</span>'
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      body.querySelector('#btn-clear-title')?.addEventListener('click', () => {
        this.actions.equipTitle('');
        this.renderActiveModal();
      });
      body.querySelectorAll('[data-claim-ach]').forEach((b) =>
        b.addEventListener('click', () => { this.actions.claimAchievement(b.getAttribute('data-claim-ach')); this.renderActiveModal(); })
      );
      body.querySelectorAll('[data-eq-title]').forEach((b) =>
        b.addEventListener('click', () => { this.actions.equipTitle(b.getAttribute('data-eq-title')); this.renderActiveModal(); })
      );
    } else if (this.activeModal === 'quest') {
      headIcon.innerHTML = UI_ICONS.quest;
      kicker.textContent = 'HAVEN SPIRE // BOUNTY BOARD';
      title.textContent = 'Quest Board (!)';
      body.innerHTML = QUESTS.map((q) => {
        const isDone = save.completedQuests.includes(q.id);
        const isActive = save.activeQuestId === q.id;
        const canClaim = isActive && save.questProgress >= q.targetCount;
        const qIcon = getQuestIcon(q);
        return `
          <div class="ui-card">
            <div class="item-card-top">
              <div class="icon-tile" style="background:${qIcon.bg};border-color:${qIcon.border}">
                ${qIcon.svg}
              </div>
              <div class="item-card-meta">
                <div class="ui-row">
                  <strong>${q.title}</strong>
                  <span class="pill-tag">${isDone ? 'Completed' : isActive ? `${Math.min(save.questProgress, q.targetCount)}/${q.targetCount}` : 'Available'}</span>
                </div>
                <p style="margin:0;font-size:0.78rem;color:#94a3b8">${q.desc}</p>
              </div>
            </div>
            <div class="ui-row" style="margin-top:4px">
              <span class="reward-inline">
                ${UI_ICONS.goldCoin} +${q.rewardGold}G &nbsp;·&nbsp; ${UI_ICONS.xpSpark} +${q.rewardXp} XP
              </span>
              ${
                isDone
                  ? '<span class="pill-tag">Claimed ✓</span>'
                  : canClaim
                  ? `<button type="button" class="ui-btn ui-btn-primary" data-qclaim="${q.id}">Claim Reward</button>`
                  : isActive
                  ? '<span class="pill-tag">Tracking</span>'
                  : `<button type="button" class="ui-btn" data-qaccept="${q.id}">Track Quest</button>`
              }
            </div>
          </div>
        `;
      }).join('');
      body.querySelectorAll('[data-qaccept]').forEach((b) =>
        b.addEventListener('click', () => { this.actions.acceptQuest(b.getAttribute('data-qaccept')); this.renderActiveModal(); })
      );
      body.querySelectorAll('[data-qclaim]').forEach((b) =>
        b.addEventListener('click', () => { this.actions.claimQuest(b.getAttribute('data-qclaim')); this.renderActiveModal(); })
      );
    } else if (this.activeModal === 'altar') {
      headIcon.innerHTML = UI_ICONS.altar;
      kicker.textContent = 'SHARD ALTAR // ELEMENTAL GACHA';
      title.textContent = 'Bound Aether Cores';
      const canRoll = save.freeRolls > 0 || save.gold >= CORE_ROLL_COST;
      const canAwaken = save.level >= 100 && !save.awakened && save.gold >= AWAKENING_COST;
      body.innerHTML = `
        <div class="gacha-stage">
          <div style="font-size:0.78rem;color:#94a3b8;margin-bottom:6px">
            Drop Rates: Pyro 45% · Cryo 28% · Volt 17% · Gale 8% · <span style="color:#c084fc;font-weight:700">Void Mythic 2%</span>
          </div>
          <div id="gacha-result" style="font-size:1.1rem;font-weight:900;margin:8px 0;color:#ffffff">
            Equipped: <span style="color:${CORES[save.equippedCore].color}">${CORES[save.equippedCore].name}</span>
          </div>
          <button id="btn-roll-core" type="button" class="ui-btn ui-btn-primary" ${canRoll ? '' : 'disabled'}>
            ${save.freeRolls > 0 ? `Use Free Altar Roll (${save.freeRolls} left)` : `Roll Shard Altar (${CORE_ROLL_COST} Gold)`}
          </button>
        </div>

        <div class="ui-grid-2">
          ${Object.values(CORES).map((c) => {
            const owned = save.unlockedCores.includes(c.id);
            const eq = save.equippedCore === c.id;
            return `
              <div class="ui-card" style="border-color:${eq ? c.color : 'var(--border)'}">
                <div class="item-card-top">
                  <div class="icon-tile" style="border-color:${c.color}66;background:${c.color}18">
                    ${CORE_ICONS[c.id] || ''}
                  </div>
                  <div class="item-card-meta">
                    <div class="ui-row">
                      <strong style="color:${c.color}">${c.name}</strong>
                      <span class="pill-tag">${c.rarity}</span>
                    </div>
                    <p style="margin:0;font-size:0.73rem;color:#94a3b8">${c.desc}</p>
                  </div>
                </div>
                <div style="font-family:var(--font-mono);font-size:0.65rem;color:#cbd5e1">
                  Z: ${c.skills.z.name} · X: ${c.skills.x.name} · C: ${c.skills.c.name} · F: ${c.skills.f.name}
                </div>
                <div style="margin-top:4px">
                  ${
                    eq
                      ? '<span class="pill-tag">Equipped</span>'
                      : owned
                      ? `<button type="button" class="ui-btn" data-equip-core="${c.id}">Equip Core</button>`
                      : '<span class="pill-tag">Locked (Roll Altar)</span>'
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="ui-card" style="border-color:#f59e0b">
          <div class="item-card-top">
            <div class="icon-tile icon-tile-sm" style="border-color:#f59e0b88;background:rgba(245,158,11,0.14)">
              ${STAT_ICONS.mastery}
            </div>
            <div class="item-card-meta">
              <div class="ui-row">
                <strong style="color:#fbbf24">Core Awakening (Lv. 100 Prestige)</strong>
                <span class="pill-tag">${save.awakened ? 'Awakened ✓' : `Lv. ${save.level}/100`}</span>
              </div>
              <p style="margin:0;font-size:0.76rem;color:#94a3b8">
                Unlocks at Lv. 100. Permanently grants +35% Aether Core damage &amp; a radiant orbital halo.
              </p>
            </div>
          </div>
          ${
            save.awakened
              ? '<span class="pill-tag">Active (+35% Core Power)</span>'
              : `<button id="btn-awaken" type="button" class="ui-btn ui-btn-primary" ${canAwaken ? '' : 'disabled'}>Awaken Core (${AWAKENING_COST} Gold)</button>`
          }
        </div>
      `;
      body.querySelector('#btn-roll-core')?.addEventListener('click', () => {
        const res = this.actions.rollShardAltar();
        if (res) {
          this.renderActiveModal();
          const el = body.querySelector('#gacha-result');
          if (el) {
            el.innerHTML = `${res.isNew ? 'NEW UNLOCK! ' : 'Duplicate Bonus (+100G): '}<span style="color:${res.core.color}">${res.core.name} (${res.core.rarity})</span>`;
          }
        }
      });
      body.querySelectorAll('[data-equip-core]').forEach((b) =>
        b.addEventListener('click', () => { this.actions.equipCore(b.getAttribute('data-equip-core')); this.renderActiveModal(); })
      );
      body.querySelector('#btn-awaken')?.addEventListener('click', () => { this.actions.awakenCore(); this.renderActiveModal(); });
    } else if (this.activeModal === 'armory') {
      headIcon.innerHTML = UI_ICONS.forge;
      kicker.textContent = 'HAVEN SPIRE FORGE // SWORD MASTERY';
      title.textContent = `Forgeable Blades & Blasters (${save.gold.toLocaleString()}G)`;
      body.innerHTML = `
        <div class="ui-card" style="border-color:#34d399">
          <div class="item-card-top">
            <div class="icon-tile icon-tile-sm" style="border-color:#34d39988;background:rgba(52,211,153,0.14)">
              ${STAT_ICONS.mastery}
            </div>
            <div class="item-card-meta">
              <strong style="color:#6ee7b7">Sword Mastery Lv. ${save.bladeMasteryLv} (${save.bladeMasteryXp}/${masteryXpForLevel(save.bladeMasteryLv)} XP)</strong>
              <div style="font-family:var(--font-mono);font-size:0.67rem;color:#cbd5e1">
                Lv. 1: [Z] Crescent Gale ✓ · Lv. 10: [X] Iaido Flash-Step ${save.bladeMasteryLv >= 10 ? '✓' : '🔒'} · Lv. 25: [C] Thousand-Cut Domain ${save.bladeMasteryLv >= 25 ? '✓' : '🔒'} · Lv. 50+: Awakened Blade Aura ${save.bladeMasteryLv >= 50 ? '★' : '🔒'}
              </div>
            </div>
          </div>
        </div>

        <div class="section-heading">${STAT_ICONS.blade}<span>5 Forgeable Damascus Blades (Unlock with Gold)</span></div>
        <div class="ui-grid-2">
          ${BLADES.map((w) => {
            const owned = save.unlockedBlades.includes(w.id);
            const eq = save.equippedBlade === w.id;
            const hex = `#${w.color.toString(16).padStart(6, '0')}`;
            return `
              <div class="ui-card" style="border-color:${eq ? '#fde047' : 'var(--border)'}">
                <div class="item-card-top">
                  <div class="icon-tile" style="border-color:${hex}66;background:${hex}16">
                    ${BLADE_ICONS[w.id] || ''}
                  </div>
                  <div class="item-card-meta">
                    <div class="ui-row">
                      <strong style="color:${hex}">${w.name}</strong>
                      <span class="pill-tag">${w.damage} DMG · ${w.comboHits}-Hit</span>
                    </div>
                    <p style="margin:0;font-size:0.73rem;color:#94a3b8">${w.desc}</p>
                  </div>
                </div>
                <div style="margin-top:4px">
                  ${
                    eq
                      ? '<span class="pill-tag">Equipped ✓</span>'
                      : owned
                      ? `<button type="button" class="ui-btn" data-eq-blade="${w.id}">Equip Blade</button>`
                      : `<button type="button" class="ui-btn ui-btn-primary" data-buy-blade="${w.id}" ${save.gold >= w.cost ? '' : 'disabled'}>Forge (${w.cost.toLocaleString()}G)</button>`
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="section-heading" style="margin-top:6px">${STAT_ICONS.blaster}<span>Secondary Aether Blasters (Mastery Lv. ${save.blasterMasteryLv})</span></div>
        <div class="ui-grid-2">
          ${BLASTERS.map((w) => {
            const owned = save.unlockedBlasters.includes(w.id);
            const eq = save.equippedBlaster === w.id;
            const bossDone = !w.reqBoss || save.defeatedBosses.includes(w.reqBoss);
            const hex = `#${w.color.toString(16).padStart(6, '0')}`;
            return `
              <div class="ui-card" style="border-color:${eq ? '#38bdf8' : 'var(--border)'}">
                <div class="item-card-top">
                  <div class="icon-tile" style="border-color:${hex}66;background:${hex}16">
                    ${BLASTER_ICONS[w.id] || ''}
                  </div>
                  <div class="item-card-meta">
                    <div class="ui-row">
                      <strong>${w.name}</strong>
                      <span class="pill-tag">${w.damage}${w.pellets > 1 ? `x${w.pellets}` : ''} DMG</span>
                    </div>
                    <p style="margin:0;font-size:0.73rem;color:#94a3b8">${w.desc}</p>
                  </div>
                </div>
                <div style="margin-top:4px">
                  ${
                    eq
                      ? '<span class="pill-tag">Equipped ✓</span>'
                      : owned
                      ? `<button type="button" class="ui-btn" data-eq-blaster="${w.id}">Equip</button>`
                      : `<button type="button" class="ui-btn ui-btn-primary" data-buy-blaster="${w.id}" ${bossDone && save.gold >= w.cost ? '' : 'disabled'}>${bossDone ? `Forge (${w.cost}G)` : 'Defeat Island Boss'}</button>`
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      body.querySelectorAll('[data-eq-blade]').forEach((b) =>
        b.addEventListener('click', () => { this.actions.equipBlade(b.getAttribute('data-eq-blade')); this.renderActiveModal(); })
      );
      body.querySelectorAll('[data-buy-blade]').forEach((b) =>
        b.addEventListener('click', () => { this.actions.buyBlade(b.getAttribute('data-buy-blade')); this.renderActiveModal(); })
      );
      body.querySelectorAll('[data-eq-blaster]').forEach((b) =>
        b.addEventListener('click', () => { this.actions.equipBlaster(b.getAttribute('data-eq-blaster')); this.renderActiveModal(); })
      );
      body.querySelectorAll('[data-buy-blaster]').forEach((b) =>
        b.addEventListener('click', () => { this.actions.buyBlaster(b.getAttribute('data-buy-blaster')); this.renderActiveModal(); })
      );
    } else if (this.activeModal === 'stats') {
      headIcon.innerHTML = UI_ICONS.stats;
      kicker.textContent = 'CHARACTER ATTRIBUTES // STAT RESET';
      title.textContent = `Stat Allocation (${save.statPoints} Pts)`;
      const statDefs = [
        { key: 'blade', label: 'Blade Mastery Power', desc: '+10% melee sword & technique damage per point.', accent: '#34d399' },
        { key: 'blaster', label: 'Blaster Precision', desc: '+10% firearm & headshot damage per point.', accent: '#38bdf8' },
        { key: 'aether', label: 'Aether Resonance', desc: '+12% Elemental Core skill damage per point.', accent: '#c084fc' },
        { key: 'vitality', label: 'Sky-Hunter Vitality', desc: '+28 Max HP & faster plaza regen per point.', accent: '#f87171' }
      ];
      body.innerHTML = `
        <div class="ui-grid-2">
          ${statDefs.map((s) => `
            <div class="ui-card">
              <div class="item-card-top">
                <div class="icon-tile" style="border-color:${s.accent}66;background:${s.accent}18">
                  ${STAT_ICONS[s.key]}
                </div>
                <div class="item-card-meta">
                  <div class="ui-row">
                    <strong>${s.label}</strong>
                    <span class="pill-tag" style="color:${s.accent};border-color:${s.accent}66">${save.stats[s.key]}</span>
                  </div>
                  <p style="margin:0;font-size:0.74rem;color:#94a3b8">${s.desc}</p>
                </div>
              </div>
              <div class="stat-btn-row">
                <button type="button" class="ui-btn ui-btn-primary" data-add-stat="${s.key}" data-add-amt="1" ${save.statPoints > 0 ? '' : 'disabled'}>+1 Point</button>
                <button type="button" class="ui-btn" data-add-stat="${s.key}" data-add-amt="5" ${save.statPoints >= 5 ? '' : 'disabled'}>+5</button>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="ui-card">
          <div class="ui-row">
            <div class="item-card-top">
              <div class="icon-tile icon-tile-sm" style="border-color:#f59e0b66;background:rgba(245,158,11,0.14)">
                ${STAT_ICONS.mastery}
              </div>
              <div>
                <strong>Mastery Progress</strong>
                <div style="font-size:0.75rem;color:#94a3b8">
                  Sword: Lv. ${save.bladeMasteryLv} (${save.bladeMasteryXp}/${masteryXpForLevel(save.bladeMasteryLv)}) ·
                  Blaster: Lv. ${save.blasterMasteryLv} (${save.blasterMasteryXp}/${masteryXpForLevel(save.blasterMasteryLv)})
                </div>
              </div>
            </div>
            <button id="btn-reset-stats" type="button" class="ui-btn" style="display:inline-flex;align-items:center;gap:6px" ${save.gold >= STAT_RESET_COST ? '' : 'disabled'}>
              <span style="width:14px;height:14px;display:inline-block">${STAT_ICONS.reset}</span>
              Reset Stats (${STAT_RESET_COST}G)
            </button>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-add-stat]').forEach((b) =>
        b.addEventListener('click', () => {
          this.actions.allocateStat(b.getAttribute('data-add-stat'), Number(b.getAttribute('data-add-amt') || 1));
          this.renderActiveModal();
        })
      );
      body.querySelector('#btn-reset-stats')?.addEventListener('click', () => { this.actions.resetStats(); this.renderActiveModal(); });
    } else if (this.activeModal === 'daily') {
      headIcon.innerHTML = UI_ICONS.daily;
      kicker.textContent = '7-DAY STREAK // DAILY SUPPLY CHEST';
      title.textContent = 'Daily Login Rewards';
      const todayStr = new Date().toISOString().slice(0, 10);
      const claimedToday = save.lastDailyDate === todayStr;
      const nextDay = claimedToday ? save.dailyStreak : (save.dailyStreak % 7) + 1;
      body.innerHTML = `
        <p style="margin:0;font-size:0.8rem;color:#94a3b8">
          Claim escalating Gold, XP, and Free Shard Altar Rolls (Day 3 &amp; Day 7) every day!
        </p>
        <div class="daily-grid">
          ${DAILY_REWARDS.map((d) => {
            const isClaimed = claimedToday ? d.day <= save.dailyStreak : d.day < nextDay;
            const isToday = !claimedToday && d.day === nextDay;
            return `
              <div class="daily-card ${isToday ? 'is-today' : ''} ${isClaimed ? 'is-claimed' : ''}">
                <div class="daily-icon-wrap">${d.rolls > 0 ? STAT_ICONS.aether : UI_ICONS.chest}</div>
                <span style="font-family:var(--font-mono);font-size:0.68rem;color:#fbbf24">DAY ${d.day}</span>
                <strong style="font-size:0.76rem">${d.label}</strong>
                <span class="pill-tag">${isClaimed ? 'Claimed ✓' : isToday ? 'Ready!' : 'Locked'}</span>
              </div>
            `;
          }).join('')}
        </div>
        <button id="btn-claim-daily" type="button" class="ui-btn ui-btn-primary" ${claimedToday ? 'disabled' : ''}>
          ${claimedToday ? `Day ${save.dailyStreak} Claimed Today ✓` : `Claim Day ${nextDay} Reward`}
        </button>
      `;
      body.querySelector('#btn-claim-daily')?.addEventListener('click', () => { this.actions.claimDaily(); this.renderActiveModal(); });
    } else if (this.activeModal === 'travel') {
      headIcon.innerHTML = UI_ICONS.travel;
      kicker.textContent = 'SKY CHARTS // FAST TRAVEL';
      title.textContent = 'Floating Sky Islands & World Raid';
      const raidLive = this.actions.isRaidLive();
      body.innerHTML = `
        <div class="ui-grid-2">
          ${ISLANDS.map((isl) => {
            const unlocked = save.level >= isl.unlockLv;
            return `
              <div class="ui-card">
                <div class="item-card-top">
                  <div class="icon-tile icon-tile-sm">${ISLAND_ICONS[isl.id] || ''}</div>
                  <div class="item-card-meta">
                    <div class="ui-row">
                      <strong>${isl.name}</strong>
                      <span class="pill-tag">${isl.levelRange}</span>
                    </div>
                    <p style="margin:0;font-size:0.73rem;color:#94a3b8">Boss: ${isl.boss.name} (Lv. ${isl.boss.level})</p>
                  </div>
                </div>
                <button type="button" class="ui-btn ${unlocked ? 'ui-btn-primary' : ''}" data-warp="${isl.id}" ${unlocked ? '' : 'disabled'}>
                  ${unlocked ? `Warp to ${isl.name}` : `Requires Lv. ${isl.unlockLv}`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
        <div class="ui-card" style="border-color:#38bdf8">
          <div class="item-card-top">
            <div class="icon-tile icon-tile-sm" style="border-color:#38bdf866;background:rgba(56,189,248,0.14)">${ISLAND_ICONS.raid_ring}</div>
            <div class="item-card-meta">
              <div class="ui-row">
                <strong style="color:#38bdf8">${RAID_PLATFORM.name} (15-Min Raid)</strong>
                <span class="pill-tag">${raidLive ? 'LEVIATHAN LIVE' : 'STANDBY'}</span>
              </div>
              <p style="margin:0;font-size:0.75rem;color:#94a3b8">
                Every 15 minutes the Sky-Leviathan emerges above the central sky-sea, dropping bonus Gold and a +15% Damage Starlight Shard!
              </p>
            </div>
          </div>
          <button type="button" class="ui-btn ui-btn-primary" data-warp="raid_ring">Warp to Raid Ring</button>
        </div>
      `;
      body.querySelectorAll('[data-warp]').forEach((b) =>
        b.addEventListener('click', () => { this.actions.warpToIsland(b.getAttribute('data-warp')); this.closeModal(); })
      );
    } else if (this.activeModal === 'settings') {
      headIcon.innerHTML = UI_ICONS.settings;
      kicker.textContent = 'SYSTEM // PORTABLE SAVE CODE';
      title.textContent = 'Settings & Save Data';
      const saveCode = encodeSaveCode(save);
      body.innerHTML = `
        <div class="ui-card">
          <div class="ui-row">
            <strong>Audio, Camera &amp; Training</strong>
            <button id="set-mute-btn" type="button" class="ui-btn">${save.settings.muted ? 'Audio: Muted' : 'Audio: On'}</button>
          </div>
          <label style="font-size:0.76rem;color:#94a3b8;display:flex;align-items:center;justify-content:space-between;gap:12px">
            <span>Camera Sensitivity (${save.settings.sensitivity.toFixed(1)}x)</span>
            <input id="set-sens" type="range" min="0.4" max="2.2" step="0.1" value="${save.settings.sensitivity}" />
          </label>
          <div class="ui-row">
            <span style="font-size:0.76rem;color:#94a3b8">Mouse Look Mode</span>
            <button id="set-plock-btn" type="button" class="ui-btn">${save.settings.pointerLock ? 'Click-to-Lock + Drag' : 'Click-and-Drag Only'}</button>
          </div>
          <div class="ui-row">
            <span style="font-size:0.76rem;color:#94a3b8">Graphics Quality</span>
            <button id="set-quality-btn" type="button" class="ui-btn">${save.settings.quality === 'performance' ? 'Performance' : 'High (Cel Bloom + Shadows)'}</button>
          </div>
          <div class="ui-row">
            <span style="font-size:0.76rem;color:#94a3b8">Guided Combat Training</span>
            <button id="set-replay-tut" type="button" class="ui-btn ui-btn-primary">Replay Tutorial</button>
          </div>
        </div>

        <div class="ui-card">
          <strong>Portable Save Code (Backup / Transfer)</strong>
          <textarea id="save-code-box" class="code-textarea" spellcheck="false">${saveCode}</textarea>
          <div class="ui-row">
            <button id="btn-copy-save" type="button" class="ui-btn ui-btn-primary">Copy Save Code</button>
            <button id="btn-import-save" type="button" class="ui-btn">Import Code Above</button>
            <span id="save-msg" style="font-size:0.74rem;color:#34d399"></span>
          </div>
        </div>
      `;
      body.querySelector('#set-mute-btn').addEventListener('click', () => { this.actions.toggleMute(); this.renderActiveModal(); });
      body.querySelector('#set-sens').addEventListener('input', (e) => this.actions.setSensitivity(Number(e.target.value)));
      body.querySelector('#set-plock-btn').addEventListener('click', () => { this.actions.togglePointerLock(); this.renderActiveModal(); });
      body.querySelector('#set-quality-btn').addEventListener('click', () => { this.actions.toggleQuality(); this.renderActiveModal(); });
      body.querySelector('#set-replay-tut').addEventListener('click', () => { this.closeModal(); this.actions.replayTutorial(); });
      body.querySelector('#btn-copy-save').addEventListener('click', async () => {
        const box = body.querySelector('#save-code-box');
        box.select();
        try {
          await navigator.clipboard.writeText(box.value);
          body.querySelector('#save-msg').textContent = 'Copied to clipboard ✓';
        } catch {
          body.querySelector('#save-msg').textContent = 'Selected! Press Ctrl+C to copy.';
        }
      });
      body.querySelector('#btn-import-save').addEventListener('click', () => {
        const box = body.querySelector('#save-code-box');
        try {
          this.actions.importSaveCode(box.value);
          this.renderActiveModal();
          const msgEl = body.querySelector('#save-msg');
          if (msgEl) {
            msgEl.textContent = 'Save Imported ✓';
            msgEl.style.color = '#34d399';
          }
          this.showCallout('SAVE IMPORTED', 'Progress, Blades, Cores & Wardrobe restored!', '#34d399');
        } catch (err) {
          const msgEl = body.querySelector('#save-msg');
          if (msgEl) {
            msgEl.textContent = err.message;
            msgEl.style.color = '#ef4444';
          }
        }
      });
    }
  }
}

class Vec3Project {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.z = 0;
  }
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  copy(v) {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }
  project(camera) {
    const e = camera.matrixWorldInverse.elements;
    const x = this.x, y = this.y, z = this.z;
    const vx = e[0] * x + e[4] * y + e[8] * z + e[12];
    const vy = e[1] * x + e[5] * y + e[9] * z + e[13];
    const vz = e[2] * x + e[6] * y + e[10] * z + e[14];
    const p = camera.projectionMatrix.elements;
    const w = p[3] * vx + p[7] * vy + p[11] * vz + p[15] || 1;
    this.x = (p[0] * vx + p[4] * vy + p[8] * vz + p[12]) / w;
    this.y = (p[1] * vx + p[5] * vy + p[9] * vz + p[13]) / w;
    this.z = (p[2] * vx + p[6] * vy + p[10] * vz + p[14]) / w;
    return this;
  }
}
