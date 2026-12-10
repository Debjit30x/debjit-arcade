import * as THREE from 'three';
import { ISLANDS, BRIDGES, RAID_PLATFORM } from './config.js';
import { createNpcProp } from './models.js';

function flatMat(color, emissive = 0x000000, emissiveIntensity = 0, metalness = 0.1, roughness = 0.78) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    metalness,
    roughness,
    flatShading: true
  });
}

export class SkyWorld {
  constructor(scene) {
    this.scene = scene;
    this.skyMat = null;
    this.hemiLight = null;
    this.dirLight = null;
    this.clouds = [];
    this.npcs = [];
    this.gates = [];
    this.waypointMesh = null;
    this.targetTopColor = new THREE.Color(ISLANDS[0].skyTop);
    this.targetBotColor = new THREE.Color(ISLANDS[0].skyHorizon);
    this.targetFogColor = new THREE.Color(ISLANDS[0].fogColor);

    this._buildLightingAndSky();
    this._buildCloudSea();
    this._buildIslands();
    this._buildBridges();
    this._buildRaidPlatform();
    this._buildNpcs();
    this._buildWaypointBeacon();
  }

  _buildLightingAndSky() {
    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.92);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
    this.dirLight.position.set(28, 48, 22);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 4;
    this.dirLight.shadow.camera.far = 140;
    const d = 38;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0012;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.scene.fog = new THREE.FogExp2(ISLANDS[0].fogColor, 0.0042);

    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(ISLANDS[0].skyTop) },
        bottomColor: { value: new THREE.Color(ISLANDS[0].skyHorizon) }
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vPos;
        void main() {
          float h = clamp(normalize(vPos).y * 0.85 + 0.25, 0.0, 1.0);
          gl_FragColor = vec4(mix(bottomColor, topColor, pow(h, 0.72)), 1.0);
        }
      `
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(340, 20, 14), this.skyMat);
    this.scene.add(skyDome);
  }

  _buildCloudSea() {
    const cloudMat = flatMat(0xf8fafc, 0x94a3b8, 0.12, 0.0, 0.9);
    for (let i = 0; i < 42; i++) {
      const grp = new THREE.Group();
      const puffs = 2 + (i % 3);
      for (let j = 0; j < puffs; j++) {
        const rx = 8 + (i * 3 + j * 5) % 10;
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rx, 0), cloudMat);
        m.scale.set(1.5, 0.38, 1.15);
        m.position.set((j - 1) * rx * 0.9, (j % 2) * 1.2, (j % 2 - 0.5) * 4);
        grp.add(m);
      }
      const angle = (i / 42) * Math.PI * 2;
      const dist = 30 + (i * 29) % 190;
      grp.position.set(
        Math.cos(angle) * dist,
        -28 - (i % 5) * 4,
        Math.sin(angle) * dist - 30
      );
      grp.userData.speed = 1.4 + (i % 4) * 0.5;
      grp.userData.baseZ = grp.position.z;
      this.scene.add(grp);
      this.clouds.push(grp);
    }
  }

  _buildIslands() {
    for (const isl of ISLANDS) {
      const grp = new THREE.Group();
      grp.position.set(isl.center.x, isl.center.y, isl.center.z);

      // Top grassy/biome plateau
      const topMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(isl.radius, isl.radius * 0.96, 3.2, 12),
        flatMat(isl.topColor, 0x000000, 0, 0.08, 0.8)
      );
      topMesh.position.y = -1.6;
      topMesh.receiveShadow = true;
      grp.add(topMesh);

      // Rim border
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(isl.radius - 0.5, 0.65, 5, 16),
        flatMat(isl.rimColor, 0x000000, 0, 0.2, 0.6)
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.05;
      grp.add(rim);

      // Tapered floating underside rock cone
      const underCone = new THREE.Mesh(
        new THREE.ConeGeometry(isl.radius * 0.92, isl.radius * 0.85, 9),
        flatMat(isl.rockColor, 0x000000, 0, 0.1, 0.88)
      );
      underCone.rotation.x = Math.PI;
      underCone.position.y = -3.2 - isl.radius * 0.42;
      grp.add(underCone);

      // Safe stone plaza on Haven Spire
      if (isl.safePlaza) {
        const plaza = new THREE.Mesh(
          new THREE.CylinderGeometry(isl.safePlaza.radius, isl.safePlaza.radius + 0.5, 0.3, 12),
          flatMat(0x334155, 0x0f172a, 0.15, 0.25, 0.6)
        );
        plaza.position.set(isl.safePlaza.x, 0.02, isl.safePlaza.z);
        plaza.receiveShadow = true;
        grp.add(plaza);
      }

      // Boss arena circle indicator
      const bossLocalX = isl.boss.x - isl.center.x;
      const bossLocalZ = isl.boss.z - isl.center.z;
      const bossPad = new THREE.Mesh(
        new THREE.RingGeometry(6.8, 7.6, 16),
        new THREE.MeshBasicMaterial({ color: isl.rimColor, side: THREE.DoubleSide })
      );
      bossPad.rotation.x = -Math.PI / 2;
      bossPad.position.set(bossLocalX, 0.08, bossLocalZ);
      grp.add(bossPad);

      // Decorative low-poly biome props around outer rim
      const propCount = 12;
      for (let i = 0; i < propCount; i++) {
        const a = (i / propCount) * Math.PI * 2 + 0.35;
        const r = isl.radius - 5.5;
        const px = Math.cos(a) * r;
        const pz = Math.sin(a) * r;
        // Skip bridge entry corridors
        if (Math.abs(px) < 8 || Math.abs(pz) < 8) continue;

        if (isl.id === 'haven') {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 2.2, 5), flatMat(0x78350f));
          trunk.position.set(px, 1.1, pz);
          const crown = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.6, 6), flatMat(0x16a34a));
          crown.position.set(px, 3.3, pz);
          crown.castShadow = true;
          grp.add(trunk, crown);
        } else if (isl.id === 'frostpeak') {
          const crystal = new THREE.Mesh(
            new THREE.ConeGeometry(1.2, 4.4, 5),
            flatMat(0x7dd3fc, 0x0284c7, 0.45, 0.3, 0.25)
          );
          crystal.position.set(px, 2.1, pz);
          crystal.castShadow = true;
          grp.add(crystal);
        } else if (isl.id === 'cinder') {
          const spike = new THREE.Mesh(
            new THREE.ConeGeometry(1.4, 4.2, 5),
            flatMat(0x1c1917, 0xf97316, 0.4, 0.2, 0.7)
          );
          spike.position.set(px, 2.0, pz);
          spike.castShadow = true;
          grp.add(spike);
        } else {
          const obelisk = new THREE.Mesh(
            new THREE.BoxGeometry(1.4, 5.2, 1.4),
            flatMat(0x0f172a, 0xa855f7, 0.55, 0.5, 0.3)
          );
          obelisk.position.set(px, 2.6, pz);
          obelisk.castShadow = true;
          grp.add(obelisk);
        }
      }

      this.scene.add(grp);
    }
  }

  _buildBridges() {
    for (const br of BRIDGES) {
      const p1 = new THREE.Vector3(br.x1, br.y1, br.z1);
      const p2 = new THREE.Vector3(br.x2, br.y2, br.z2);
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      const len = p1.distanceTo(p2);

      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.copy(mid);
      bridgeGroup.lookAt(p2);

      const deckMat = flatMat(0x1e293b, br.color, 0.38, 0.4, 0.4);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(br.halfWidth * 2, 0.65, len), deckMat);
      deck.position.y = -0.32;
      deck.receiveShadow = true;
      bridgeGroup.add(deck);

      // Glowing Sky-Gate arch on Haven side
      const gateLocalZ = -len * 0.5 + 1.5;
      const pillarMat = flatMat(0x0f172a, br.color, 0.65);
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.2, 0.85), pillarMat);
      pL.position.set(-br.halfWidth, 3.0, gateLocalZ);
      const pR = pL.clone();
      pR.position.x = br.halfWidth;
      const archTop = new THREE.Mesh(new THREE.BoxGeometry(br.halfWidth * 2 + 1.4, 0.9, 1.0), pillarMat);
      archTop.position.set(0, 6.1, gateLocalZ);

      const barrierMat = new THREE.MeshBasicMaterial({
        color: br.color,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide
      });
      const barrier = new THREE.Mesh(new THREE.PlaneGeometry(br.halfWidth * 1.9, 5.5), barrierMat);
      barrier.position.set(0, 2.8, gateLocalZ);

      bridgeGroup.add(pL, pR, archTop, barrier);
      this.scene.add(bridgeGroup);
      this.gates.push({ bridge: br, barrier, deckMat });
    }
  }

  _buildRaidPlatform() {
    const grp = new THREE.Group();
    grp.position.set(RAID_PLATFORM.center.x, RAID_PLATFORM.center.y, RAID_PLATFORM.center.z);

    const disk = new THREE.Mesh(
      new THREE.CylinderGeometry(RAID_PLATFORM.radius, RAID_PLATFORM.radius * 0.9, 2.6, 12),
      flatMat(0x1e293b, 0x0ea5e9, 0.2, 0.4, 0.45)
    );
    disk.position.y = -1.3;
    disk.receiveShadow = true;
    grp.add(disk);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(RAID_PLATFORM.radius - 0.5, 0.55, 6, 18),
      flatMat(0x38bdf8, 0x0284c7, 0.8)
    );
    ring.rotation.x = Math.PI / 2;
    grp.add(ring);

    const under = new THREE.Mesh(
      new THREE.ConeGeometry(RAID_PLATFORM.radius * 0.8, 16, 8),
      flatMat(0x334155)
    );
    under.rotation.x = Math.PI;
    under.position.y = -10.5;
    grp.add(under);

    this.scene.add(grp);
  }

  _buildNpcs() {
    const defs = [
      { id: 'quest', label: 'Open Quest Board (!)', type: 'quest_board', x: -10, y: 0, z: -8 },
      { id: 'altar', label: 'Shard Altar (Core Gacha)', type: 'shard_altar', x: 0, y: 0, z: -14 },
      { id: 'armory', label: 'Armory & Blacksmith', type: 'armory', x: 10, y: 0, z: -8 },
      { id: 'stats', label: 'Stat Reset Sage', type: 'stat_npc', x: -13, y: 0, z: 1 },
      { id: 'daily', label: 'Daily Supply Chest', type: 'daily_chest', x: 13, y: 0, z: 1 }
    ];

    for (const d of defs) {
      const mesh = createNpcProp(d.type);
      mesh.position.set(d.x, d.y, d.z);
      // Orient slightly inward toward plaza center
      mesh.lookAt(0, d.y, 0);
      this.scene.add(mesh);
      this.npcs.push({ ...d, mesh });
    }
  }

  _buildWaypointBeacon() {
    const grp = new THREE.Group();
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 0),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.08, 6, 14),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    ring.rotation.x = Math.PI / 2;
    grp.add(diamond, ring);
    this.scene.add(grp);
    this.waypointMesh = grp;
  }

  setWaypoint(pos) {
    if (!this.waypointMesh) return;
    if (!pos) {
      this.waypointMesh.visible = false;
      return;
    }
    this.waypointMesh.visible = true;
    this.waypointMesh.position.set(pos.x, pos.y + 3.4, pos.z);
  }

  getNearestNpc(px, py, pz) {
    let best = null;
    let bestDist = 4.6;
    for (const npc of this.npcs) {
      const dx = npc.x - px;
      const dy = npc.y - py;
      const dz = npc.z - pz;
      const d = Math.hypot(dx, dy, dz);
      if (d < bestDist) {
        bestDist = d;
        best = npc;
      }
    }
    return best;
  }

  getIslandById(id) {
    return ISLANDS.find((i) => i.id === id) || ISLANDS[0];
  }

  getGroundInfo(x, z, playerLevel) {
    // 1. Check floating islands
    for (const isl of ISLANDS) {
      const dist = Math.hypot(x - isl.center.x, z - isl.center.z);
      if (dist <= isl.radius + 0.4) {
        const isSafePlaza = Boolean(
          isl.safePlaza &&
            Math.hypot(x - isl.safePlaza.x, z - isl.safePlaza.z) <= isl.safePlaza.radius
        );
        return {
          walkable: true,
          y: isl.center.y,
          islandId: isl.id,
          isSafePlaza,
          blockedByGateLv: 0
        };
      }
    }

    // 2. Check Raid Ring platform
    const raidDist = Math.hypot(x - RAID_PLATFORM.center.x, z - RAID_PLATFORM.center.z);
    if (raidDist <= RAID_PLATFORM.radius + 0.4) {
      return {
        walkable: true,
        y: RAID_PLATFORM.center.y,
        islandId: RAID_PLATFORM.id,
        isSafePlaza: false,
        blockedByGateLv: 0
      };
    }

    // 3. Check Sky-Gate Bridges
    for (const br of BRIDGES) {
      const vx = br.x2 - br.x1;
      const vz = br.z2 - br.z1;
      const lenSq = vx * vx + vz * vz;
      const t = ((x - br.x1) * vx + (z - br.z1) * vz) / lenSq;
      if (t >= -0.04 && t <= 1.04) {
        const clampedT = Math.max(0, Math.min(1, t));
        const projX = br.x1 + vx * clampedT;
        const projZ = br.z1 + vz * clampedT;
        const perp = Math.hypot(x - projX, z - projZ);
        if (perp <= br.halfWidth + 0.25) {
          if (playerLevel < br.unlockLv && clampedT > 0.06) {
            return {
              walkable: false,
              y: -999,
              islandId: 'haven',
              isSafePlaza: false,
              blockedByGateLv: br.unlockLv
            };
          }
          return {
            walkable: true,
            y: br.y1 + (br.y2 - br.y1) * clampedT,
            islandId: clampedT > 0.5 ? br.targetIsland : 'haven',
            isSafePlaza: false,
            blockedByGateLv: 0
          };
        }
      }
    }

    return {
      walkable: false,
      y: -999,
      islandId: null,
      isSafePlaza: false,
      blockedByGateLv: 0
    };
  }

  update(dt, elapsed, playerPos, playerLevel, currentIslandId) {
    // Update shadow camera to follow player
    this.dirLight.position.set(playerPos.x + 26, playerPos.y + 46, playerPos.z + 20);
    this.dirLight.target.position.copy(playerPos);

    // Smooth biome atmosphere interpolation
    const isl = ISLANDS.find((i) => i.id === currentIslandId) || ISLANDS[0];
    this.targetTopColor.setHex(isl.skyTop);
    this.targetBotColor.setHex(isl.skyHorizon);
    this.targetFogColor.setHex(isl.fogColor);

    const lerpAmt = Math.min(1, dt * 2.5);
    this.skyMat.uniforms.topColor.value.lerp(this.targetTopColor, lerpAmt);
    this.skyMat.uniforms.bottomColor.value.lerp(this.targetBotColor, lerpAmt);
    this.scene.fog.color.lerp(this.targetFogColor, lerpAmt);

    // Update sky-gate barrier visibility based on player level
    for (const g of this.gates) {
      const unlocked = playerLevel >= g.bridge.unlockLv;
      g.barrier.visible = !unlocked;
      g.deckMat.emissiveIntensity = unlocked ? 0.48 : 0.12;
    }

    // Drift clouds gently
    for (const c of this.clouds) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 220) c.position.x = -220;
    }

    // Animate NPC props
    for (const npc of this.npcs) {
      if (npc.mesh.userData.bobMesh) {
        npc.mesh.userData.bobMesh.rotation.y += dt * 1.8;
        npc.mesh.userData.bobMesh.position.y += Math.sin(elapsed * 3.2 + npc.x) * dt * 0.25;
      }
      if (npc.mesh.userData.spinMesh) {
        npc.mesh.userData.spinMesh.rotation.y += dt * 1.4;
        npc.mesh.userData.spinMesh.rotation.x += dt * 0.6;
      }
      if (npc.mesh.userData.ringMesh) {
        npc.mesh.userData.ringMesh.rotation.z += dt * 1.9;
      }
    }

    if (this.waypointMesh && this.waypointMesh.visible) {
      this.waypointMesh.rotation.y += dt * 2.5;
      this.waypointMesh.position.y += Math.sin(elapsed * 4.5) * dt * 0.45;
    }
  }
}
