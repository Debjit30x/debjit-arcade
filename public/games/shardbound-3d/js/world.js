import * as THREE from 'three';
import { ISLANDS, BRIDGES, RAID_PLATFORM } from './config.js';
import {
  createToonMaterial,
  addInkOutline,
  getTerrainTextureSet,
  getMossyStoneTextureSet,
  getEngravedPlazaTextureSet,
  getWeatheredWoodTextureSet,
  getCliffStrataTextureSet,
  getGlowRuneTexture,
  getSoftParticleTexture
} from './textures.js';
import { createNpcProp } from './models.js';

export function sampleIslandHeight(isl, wx, wz) {
  const lx = wx - isl.center.x;
  const lz = wz - isl.center.z;
  const r = Math.hypot(lx, lz);
  let y = isl.center.y;

  // Keep Haven Spire plaza & spawn flat and clean
  if (isl.safePlaza) {
    const dp = Math.hypot(lx - isl.safePlaza.x, lz - isl.safePlaza.z);
    if (dp < isl.safePlaza.radius) return y + 0.18;
  }

  // Keep Boss sanctum slightly raised & crisp
  const db = Math.hypot(wx - isl.boss.x, wz - isl.boss.z);
  if (db < 8.5) return y + 0.32;

  // Keep bridge entry corridors smooth
  if (Math.abs(lx) < 6.5 || Math.abs(lz) < 6.5) {
    const edgeBlend = Math.max(0, 1 - Math.abs(r - isl.radius) / 14);
    const gentle = Math.sin(lx * 0.09) * Math.cos(lz * 0.09) * 0.35 * (1 - edgeBlend);
    return y + gentle;
  }

  // Smooth rolling stylized hills across outer meadows, flattening near cliff edge
  const edgeFade = Math.max(0, Math.min(1, (isl.radius - 3.5 - r) / 10));
  const undulation =
    (Math.sin(lx * 0.11 + isl.radius) * Math.cos(lz * 0.11) * 0.65 +
      Math.sin((lx + lz) * 0.07) * 0.35) *
    edgeFade;
  return y + undulation;
}

function buildSculptedIslandTop(isl) {
  const rings = 12;
  const segs = 44;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Center vertex
  const cY = sampleIslandHeight(isl, isl.center.x, isl.center.z) - isl.center.y;
  positions.push(0, cY, 0);
  uvs.push(0.5, 0.5);

  for (let ri = 1; ri <= rings; ri++) {
    const rad = (ri / rings) * isl.radius;
    for (let si = 0; si < segs; si++) {
      const a = (si / segs) * Math.PI * 2;
      const lx = Math.cos(a) * rad;
      const lz = Math.sin(a) * rad;
      const ly = sampleIslandHeight(isl, isl.center.x + lx, isl.center.z + lz) - isl.center.y;
      positions.push(lx, ly, lz);
      uvs.push(0.5 + (lx / (isl.radius * 2)), 0.5 + (lz / (isl.radius * 2)));
    }
  }

  for (let si = 0; si < segs; si++) {
    const next = (si + 1) % segs;
    indices.push(0, 1 + next, 1 + si);
  }
  for (let ri = 1; ri < rings; ri++) {
    const rowA = 1 + (ri - 1) * segs;
    const rowB = 1 + ri * segs;
    for (let si = 0; si < segs; si++) {
      const next = (si + 1) % segs;
      indices.push(rowA + si, rowA + next, rowB + next);
      indices.push(rowA + si, rowB + next, rowB + si);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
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
    this.runeDiscs = [];
    this.grassUniforms = { uTime: { value: 0 } };
    this.petals = null;
    this.waypointMesh = null;

    this.targetTop = new THREE.Color(ISLANDS[0].skyTop);
    this.targetMid = new THREE.Color(ISLANDS[0].skyMid);
    this.targetHorizon = new THREE.Color(ISLANDS[0].skyHorizon);
    this.targetFog = new THREE.Color(ISLANDS[0].fogColor);

    this._buildLightingAndSky();
    this._buildCloudSea();
    this._buildFloatingPetals();
    this._buildIslands();
    this._buildBridges();
    this._buildRaidPlatform();
    this._buildNpcs();
    this._buildWaypointBeacon();
  }

  _buildLightingAndSky() {
    this.hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x475569, 0.95);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff5e4, 1.5);
    this.dirLight.position.set(28, 52, 24);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 4;
    this.dirLight.shadow.camera.far = 150;
    const d = 42;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0012;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.scene.fog = new THREE.FogExp2(ISLANDS[0].fogColor, 0.0034);

    // Custom 3-stop Anime Gradient Sky Dome with glowing stylized sun disc
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(ISLANDS[0].skyTop) },
        midColor: { value: new THREE.Color(ISLANDS[0].skyMid) },
        horizonColor: { value: new THREE.Color(ISLANDS[0].skyHorizon) },
        sunDir: { value: new THREE.Vector3(0.42, 0.34, -0.84).normalize() }
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        varying vec3 vDir;
        void main() {
          float y = clamp(vDir.y, -0.25, 1.0);
          vec3 col = mix(horizonColor, midColor, smoothstep(-0.05, 0.34, y));
          col = mix(col, topColor, smoothstep(0.28, 0.88, y));
          float sunDot = max(dot(normalize(vDir), sunDir), 0.0);
          col += vec3(1.0, 0.88, 0.65) * pow(sunDot, 22.0) * 0.48;
          col += vec3(1.0, 0.96, 0.86) * smoothstep(0.9965, 0.9985, sunDot) * 0.95;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(360, 24, 16), this.skyMat));
  }

  _buildCloudSea() {
    const cloudMat = createToonMaterial({ color: 0xfff8f1, emissive: 0xdbeafe, emissiveIntensity: 0.14 });
    for (let i = 0; i < 48; i++) {
      const grp = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let j = 0; j < puffs; j++) {
        const rad = 7 + ((i * 5 + j * 7) % 10);
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), cloudMat);
        m.scale.set(1.55, 0.42, 1.15);
        m.position.set((j - 1) * rad * 0.82, (j % 2) * 1.4, (j % 2 - 0.5) * 4.5);
        grp.add(m);
      }
      const angle = (i / 48) * Math.PI * 2;
      const dist = 34 + (i * 31) % 210;
      const isUpper = i % 5 === 0;
      grp.position.set(
        Math.cos(angle) * dist,
        isUpper ? 36 + (i % 4) * 8 : -26 - (i % 5) * 4.5,
        Math.sin(angle) * dist - 30
      );
      grp.userData.speed = (isUpper ? 1.8 : 1.1) + (i % 4) * 0.35;
      this.scene.add(grp);
      this.clouds.push(grp);
    }
  }

  _buildFloatingPetals() {
    const count = 260;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [new THREE.Color(0xffd6a5), new THREE.Color(0xfbcfe8), new THREE.Color(0xbae6fd), new THREE.Color(0xfde68a)];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 180;
      positions[i * 3 + 1] = Math.random() * 34 + 1;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 180 - 25;
      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.72,
      map: getSoftParticleTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.petals = new THREE.Points(geo, mat);
    this.scene.add(this.petals);
  }

  _buildToriiArch(x, y, z, rotY = 0, accentHex = 0xdc2626, scale = 1.0) {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;
    grp.scale.setScalar(scale);

    const wood = getWeatheredWoodTextureSet();
    const pillarMat = createToonMaterial({ color: accentHex, map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.08 });
    const stone = getMossyStoneTextureSet('#64748b');
    const stoneMat = createToonMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.1 });
    const darkMat = createToonMaterial({ color: 0x1e293b });

    const baseL = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.9, 8), stoneMat);
    baseL.position.set(-4.2, 0.45, 0);
    const baseR = baseL.clone();
    baseR.position.x = 4.2;

    const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 7.2, 8), pillarMat);
    colL.position.set(-4.2, 4.0, 0);
    colL.castShadow = true;
    const colR = colL.clone();
    colR.position.x = 4.2;

    const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 0.7), pillarMat);
    lowerBeam.position.set(0, 6.2, 0);
    const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.72, 1.05), darkMat);
    upperBeam.position.set(0, 7.6, 0);
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.35, 1.15), pillarMat);
    topCap.position.set(0, 7.2, 0);
    const centerPlaque = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 0.35), createToonMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.9 }));
    centerPlaque.position.set(0, 6.85, 0);

    addInkOutline(colL, 1.04);
    addInkOutline(colR, 1.04);
    addInkOutline(upperBeam, 1.03);

    grp.add(baseL, baseR, colL, colR, lowerBeam, upperBeam, topCap, centerPlaque);
    this.scene.add(grp);
    return grp;
  }

  _buildLantern(x, y, z, glowHex = 0xffb347) {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    const stone = getMossyStoneTextureSet('#7c8794');
    const stoneMat = createToonMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.08 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6), stoneMat);
    post.position.y = 1.1;
    const lanternCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      new THREE.MeshStandardMaterial({ color: glowHex, emissive: glowHex, emissiveIntensity: 1.75, roughness: 0.2 })
    );
    lanternCore.position.y = 2.48;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.55, 6), stoneMat);
    roof.position.y = 2.95;
    grp.add(post, lanternCore, roof);
    this.scene.add(grp);
  }

  _addGlowingRunePad(x, y, z, radius, colorStr) {
    const tex = getGlowRuneTexture(colorStr);
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 32),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y + 0.08, z);
    this.scene.add(mesh);
    this.runeDiscs.push(mesh);
    return mesh;
  }

  _buildSwayingGrassForIsland(isl) {
    const count = 300;
    const bladeGeo = new THREE.ConeGeometry(0.16, 0.92, 3);
    bladeGeo.translate(0, 0.46, 0);

    const grassMat = createToonMaterial({ color: isl.grassColor });
    grassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.grassUniforms.uTime;
      shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float sway = sin(uTime * 2.4 + instanceMatrix[3][0] * 0.35 + instanceMatrix[3][2] * 0.35) * 0.22 * (position.y);
         transformed.x += sway;
         transformed.z += sway * 0.55;`
      );
    };

    const inst = new THREE.InstancedMesh(bladeGeo, grassMat, count);
    const dummy = new THREE.Object3D();
    let placed = 0;
    for (let attempt = 0; attempt < count * 4 && placed < count; attempt++) {
      const ang = ((attempt * 137.5) % 360) * (Math.PI / 180);
      const rad = 4 + Math.sqrt((attempt % count) / count) * (isl.radius - 6.5);
      const wx = isl.center.x + Math.cos(ang) * rad;
      const wz = isl.center.z + Math.sin(ang) * rad;
      if (isl.safePlaza && Math.hypot(wx - isl.center.x - isl.safePlaza.x, wz - isl.center.z - isl.safePlaza.z) < isl.safePlaza.radius + 1.2) {
        continue;
      }
      if (Math.hypot(wx - isl.boss.x, wz - isl.boss.z) < 8.5) continue;

      const wy = sampleIslandHeight(isl, wx, wz);
      dummy.position.set(wx, wy - 0.04, wz);
      dummy.rotation.set(0, ang * 2.3, 0);
      const s = 0.72 + (placed % 7) * 0.12;
      dummy.scale.set(s, s * (0.85 + (placed % 4) * 0.14), s);
      dummy.updateMatrix();
      inst.setMatrixAt(placed++, dummy.matrix);
    }
    inst.count = placed;
    inst.instanceMatrix.needsUpdate = true;
    this.scene.add(inst);
  }

  _buildIslands() {
    const plazaTex = getEngravedPlazaTextureSet();
    const stoneTex = getMossyStoneTextureSet('#7d8a96');

    for (const isl of ISLANDS) {
      const grp = new THREE.Group();
      grp.position.set(isl.center.x, isl.center.y, isl.center.z);

      const terrainTex = getTerrainTextureSet(isl.id);
      const topMat = createToonMaterial({
        map: terrainTex.map,
        bumpMap: terrainTex.bumpMap,
        bumpScale: 0.14
      });
      const topMesh = new THREE.Mesh(buildSculptedIslandTop(isl), topMat);
      topMesh.receiveShadow = true;
      grp.add(topMesh);

      // Cliff rim wall & sculpted rocky underside with cliff strata texture
      const cliffTex = getCliffStrataTextureSet(isl.rockHex, isl.veinHex);
      const cliffMat = createToonMaterial({
        map: cliffTex.map,
        bumpMap: cliffTex.bumpMap,
        bumpScale: 0.22
      });
      const rimBand = new THREE.Mesh(new THREE.CylinderGeometry(isl.radius + 0.2, isl.radius * 0.94, 4.6, 24), cliffMat);
      rimBand.position.y = -2.35;
      grp.add(rimBand);

      const underCone = new THREE.Mesh(new THREE.ConeGeometry(isl.radius * 0.93, isl.radius * 0.88, 12), cliffMat);
      underCone.rotation.x = Math.PI;
      underCone.position.y = -4.6 - isl.radius * 0.44;
      grp.add(underCone);

      // Orbiting floating rock fragments below rim
      for (let k = 0; k < 6; k++) {
        const ka = (k / 6) * Math.PI * 2 + 0.5;
        const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6 + (k % 3) * 1.1, 0), cliffMat);
        chunk.position.set(Math.cos(ka) * (isl.radius + 5.5), -9 - (k % 3) * 4, Math.sin(ka) * (isl.radius + 5.5));
        grp.add(chunk);
      }

      // Engraved Haven Plaza + Sanctum Teleportation Runes
      if (isl.safePlaza) {
        const plaza = new THREE.Mesh(
          new THREE.CylinderGeometry(isl.safePlaza.radius, isl.safePlaza.radius + 0.65, 0.36, 28),
          createToonMaterial({ map: plazaTex.map, bumpMap: plazaTex.bumpMap, bumpScale: 0.1 })
        );
        plaza.position.set(isl.safePlaza.x, 0.02, isl.safePlaza.z);
        plaza.receiveShadow = true;
        grp.add(plaza);
      }

      this.scene.add(grp);

      // Swaying grass tufts
      this._buildSwayingGrassForIsland(isl);

      // Spawn & Boss Teleportation Runes
      const spawnY = sampleIslandHeight(isl, isl.spawn.x, isl.spawn.z);
      this._addGlowingRunePad(isl.spawn.x, spawnY, isl.spawn.z, 3.2, isl.veinHex);
      const bossY = sampleIslandHeight(isl, isl.boss.x, isl.boss.z);
      this._addGlowingRunePad(isl.boss.x, bossY, isl.boss.z, 6.8, isl.veinHex);

      // Haven Spire landmark Torii Gate & glowing lanterns lining the main path
      if (isl.id === 'haven') {
        const gateY = sampleIslandHeight(isl, 0, -7);
        this._buildToriiArch(0, gateY, -7, 0, 0xdc2626, 1.05);
        this._buildLantern(-6.2, sampleIslandHeight(isl, -6.2, -5.5), -5.5, 0xffb347);
        this._buildLantern(6.2, sampleIslandHeight(isl, 6.2, -5.5), -5.5, 0xffb347);
        this._buildLantern(-6.5, sampleIslandHeight(isl, -6.5, 11), 11, 0x38bdf8);
        this._buildLantern(6.5, sampleIslandHeight(isl, 6.5, 11), 11, 0x38bdf8);
      } else {
        const archColor = isl.id === 'frostpeak' ? 0x0284c7 : isl.id === 'cinder' ? 0xea580c : 0x7e22ce;
        this._buildToriiArch(isl.spawn.x, spawnY, isl.spawn.z, isl.id === 'cinder' ? 0 : Math.PI * 0.5, archColor, 0.92);
      }

      // Stylized rim ruins, trees, crystals, and stone arches
      const propMat = createToonMaterial({ map: stoneTex.map, bumpMap: stoneTex.bumpMap, bumpScale: 0.12 });
      const woodTex = getWeatheredWoodTextureSet();
      const trunkMat = createToonMaterial({ map: woodTex.map });
      const foliageMat = createToonMaterial({ color: 0x34a853 });
      const blossomMat = createToonMaterial({ color: 0xf9a8d4 });

      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + 0.22;
        const r = isl.radius - 5.2;
        const wx = isl.center.x + Math.cos(a) * r;
        const wz = isl.center.z + Math.sin(a) * r;
        if (Math.abs(wx - isl.center.x) < 8 || Math.abs(wz - isl.center.z) < 8) continue;
        const wy = sampleIslandHeight(isl, wx, wz);

        if (isl.id === 'haven') {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 2.8, 6), trunkMat);
          trunk.position.set(wx, wy + 1.4, wz);
          const crown = new THREE.Mesh(
            new THREE.DodecahedronGeometry(2.15, 0),
            i % 3 === 0 ? blossomMat : foliageMat
          );
          crown.position.set(wx, wy + 3.8, wz);
          crown.scale.set(1.2, 0.95, 1.2);
          crown.castShadow = true;
          addInkOutline(crown, 1.04);
          this.scene.add(trunk, crown);
        } else if (isl.id === 'frostpeak') {
          const crystal = new THREE.Mesh(
            new THREE.ConeGeometry(1.3, 5.2, 5),
            createToonMaterial({ color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 0.55 })
          );
          crystal.position.set(wx, wy + 2.4, wz);
          crystal.castShadow = true;
          addInkOutline(crystal, 1.04);
          this.scene.add(crystal);
        } else if (isl.id === 'cinder') {
          const spire = new THREE.Mesh(
            new THREE.ConeGeometry(1.5, 4.8, 5),
            createToonMaterial({ color: 0x292524, emissive: 0xff5a1f, emissiveIntensity: 0.45 })
          );
          spire.position.set(wx, wy + 2.3, wz);
          spire.castShadow = true;
          this.scene.add(spire);
        } else {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5.6, 1.5), propMat);
          pillar.position.set(wx, wy + 2.8, wz);
          pillar.castShadow = true;
          const orb = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.55, 0),
            new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 1.5 })
          );
          orb.position.set(wx, wy + 6.4, wz);
          this.scene.add(pillar, orb);
        }
      }
    }
  }

  _buildBridges() {
    const wood = getWeatheredWoodTextureSet();
    const stone = getMossyStoneTextureSet('#64748b');

    for (const br of BRIDGES) {
      const p1 = new THREE.Vector3(br.x1, br.y1, br.z1);
      const p2 = new THREE.Vector3(br.x2, br.y2, br.z2);
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      const len = p1.distanceTo(p2);

      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.copy(mid);
      bridgeGroup.lookAt(p2);

      const deckMat = createToonMaterial({
        map: wood.map,
        bumpMap: wood.bumpMap,
        bumpScale: 0.1,
        emissive: br.color,
        emissiveIntensity: 0.25
      });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(br.halfWidth * 2, 0.72, len), deckMat);
      deck.position.y = -0.35;
      deck.receiveShadow = true;
      bridgeGroup.add(deck);

      // Glowing Sky-Gate Stone Arch on Haven entrance
      const gateLocalZ = -len * 0.5 + 1.5;
      const archMat = createToonMaterial({ map: stone.map, emissive: br.color, emissiveIntensity: 0.35 });
      const pL = new THREE.Mesh(new THREE.BoxGeometry(1.0, 6.8, 1.0), archMat);
      pL.position.set(-br.halfWidth, 3.3, gateLocalZ);
      const pR = pL.clone();
      pR.position.x = br.halfWidth;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(br.halfWidth * 2 + 2.0, 1.0, 1.2), archMat);
      lintel.position.set(0, 6.8, gateLocalZ);

      const barrier = new THREE.Mesh(
        new THREE.PlaneGeometry(br.halfWidth * 1.9, 5.8),
        new THREE.MeshBasicMaterial({ color: br.color, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
      );
      barrier.position.set(0, 3.0, gateLocalZ);

      bridgeGroup.add(pL, pR, lintel, barrier);
      this.scene.add(bridgeGroup);
      this.gates.push({ bridge: br, barrier, deckMat });
    }
  }

  _buildRaidPlatform() {
    const grp = new THREE.Group();
    grp.position.set(RAID_PLATFORM.center.x, RAID_PLATFORM.center.y, RAID_PLATFORM.center.z);
    const plazaTex = getEngravedPlazaTextureSet();
    const cliffTex = getCliffStrataTextureSet('#334155', '#38bdf8');

    const disk = new THREE.Mesh(
      new THREE.CylinderGeometry(RAID_PLATFORM.radius, RAID_PLATFORM.radius * 0.9, 2.8, 20),
      createToonMaterial({ map: plazaTex.map, bumpMap: plazaTex.bumpMap, bumpScale: 0.1 })
    );
    disk.position.y = -1.4;
    disk.receiveShadow = true;
    grp.add(disk);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(RAID_PLATFORM.radius - 0.5, 0.55, 6, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.4 })
    );
    ring.rotation.x = Math.PI / 2;
    grp.add(ring);

    const under = new THREE.Mesh(new THREE.ConeGeometry(RAID_PLATFORM.radius * 0.85, 16, 10), createToonMaterial({ map: cliffTex.map }));
    under.rotation.x = Math.PI;
    under.position.y = -10.5;
    grp.add(under);

    this.scene.add(grp);
    this._addGlowingRunePad(RAID_PLATFORM.center.x, RAID_PLATFORM.center.y, RAID_PLATFORM.center.z, 9.5, '#38bdf8');
  }

  _buildNpcs() {
    const haven = ISLANDS[0];
    const defs = [
      { id: 'armory', label: 'Haven Spire Forge (5 Blades)', type: 'armory', x: -10.5, z: -1.5 },
      { id: 'quest', label: 'Quest Board (!)', type: 'quest_board', x: -8.5, z: 5.5 },
      { id: 'customize', label: 'Sky-Tailor Mirror (Customize)', type: 'wardrobe', x: -6.8, z: 11.0 },
      { id: 'altar', label: 'Shard Altar (Core Gacha)', type: 'shard_altar', x: 10.5, z: -1.5 },
      { id: 'daily', label: 'Daily Supply Chest', type: 'daily_chest', x: 8.5, z: 5.5 },
      { id: 'stats', label: 'Stat Reset Sage', type: 'stat_npc', x: 0, z: 12.2 }
    ];

    for (const d of defs) {
      const y = sampleIslandHeight(haven, d.x, d.z);
      const mesh = createNpcProp(d.type);
      mesh.position.set(d.x, y, d.z);
      mesh.lookAt(0, y, 4);
      this.scene.add(mesh);
      this.npcs.push({ ...d, y, mesh });
    }
  }

  _buildWaypointBeacon() {
    const grp = new THREE.Group();
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 0),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.8 })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.08, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.4 })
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
      const d = Math.hypot(npc.x - px, npc.y - py, npc.z - pz);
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

  _checkBridge(x, z, playerLevel) {
    for (const br of BRIDGES) {
      const vx = br.x2 - br.x1;
      const vz = br.z2 - br.z1;
      const lenSq = vx * vx + vz * vz;
      const t = ((x - br.x1) * vx + (z - br.z1) * vz) / lenSq;
      if (t >= -0.05 && t <= 1.05) {
        const clampedT = Math.max(0, Math.min(1, t));
        const projX = br.x1 + vx * clampedT;
        const projZ = br.z1 + vz * clampedT;
        const perp = Math.hypot(x - projX, z - projZ);
        if (perp <= br.halfWidth - 0.35) {
          if (playerLevel < br.unlockLv && clampedT > 0.06) {
            return { onBridge: false, blockedByGateLv: br.unlockLv };
          }
          return {
            onBridge: true,
            y: br.y1 + (br.y2 - br.y1) * clampedT,
            islandId: clampedT > 0.5 ? br.targetIsland : 'haven',
            blockedByGateLv: 0
          };
        }
      }
    }
    return { onBridge: false, blockedByGateLv: 0 };
  }

  getGroundInfo(x, z, playerLevel) {
    for (const isl of ISLANDS) {
      const dist = Math.hypot(x - isl.center.x, z - isl.center.z);
      if (dist <= isl.radius - 0.2) {
        const isSafePlaza = Boolean(
          isl.safePlaza &&
            Math.hypot(x - isl.center.x - isl.safePlaza.x, z - isl.center.z - isl.safePlaza.z) <= isl.safePlaza.radius
        );
        return {
          walkable: true,
          y: sampleIslandHeight(isl, x, z),
          islandId: isl.id,
          isSafePlaza,
          blockedByGateLv: 0
        };
      }
    }

    const raidDist = Math.hypot(x - RAID_PLATFORM.center.x, z - RAID_PLATFORM.center.z);
    if (raidDist <= RAID_PLATFORM.radius - 0.4) {
      return {
        walkable: true,
        y: RAID_PLATFORM.center.y,
        islandId: RAID_PLATFORM.id,
        isSafePlaza: false,
        blockedByGateLv: 0
      };
    }

    const br = this._checkBridge(x, z, playerLevel);
    if (br.onBridge) {
      return {
        walkable: true,
        y: br.y,
        islandId: br.islandId,
        isSafePlaza: false,
        blockedByGateLv: 0
      };
    }

    return {
      walkable: false,
      y: -999,
      islandId: null,
      isSafePlaza: false,
      blockedByGateLv: br.blockedByGateLv || 0
    };
  }

  // Enforces strict radial cliff-edge collision bounds on every island unless crossing an unlocked bridge or flying
  resolveHorizontalMove(curX, curZ, nextX, nextZ, playerLevel, isFlying) {
    if (isFlying) {
      return { x: nextX, z: nextZ, blockedByGateLv: 0 };
    }

    const targetGround = this.getGroundInfo(nextX, nextZ, playerLevel);
    if (targetGround.blockedByGateLv > 0) {
      return { x: curX, z: curZ, blockedByGateLv: targetGround.blockedByGateLv };
    }
    if (targetGround.walkable) {
      return { x: nextX, z: nextZ, blockedByGateLv: 0 };
    }

    // Clamp cleanly to radial cliff perimeter of whichever island/platform the player is currently on!
    for (const isl of ISLANDS) {
      const curD = Math.hypot(curX - isl.center.x, curZ - isl.center.z);
      if (curD <= isl.radius + 1.5) {
        const dx = nextX - isl.center.x;
        const dz = nextZ - isl.center.z;
        const d = Math.hypot(dx, dz) || 1;
        const maxR = isl.radius - 1.35;
        return {
          x: isl.center.x + (dx / d) * maxR,
          z: isl.center.z + (dz / d) * maxR,
          blockedByGateLv: 0
        };
      }
    }

    const raidCur = Math.hypot(curX - RAID_PLATFORM.center.x, curZ - RAID_PLATFORM.center.z);
    if (raidCur <= RAID_PLATFORM.radius + 1.5) {
      const dx = nextX - RAID_PLATFORM.center.x;
      const dz = nextZ - RAID_PLATFORM.center.z;
      const d = Math.hypot(dx, dz) || 1;
      const maxR = RAID_PLATFORM.radius - 1.35;
      return {
        x: RAID_PLATFORM.center.x + (dx / d) * maxR,
        z: RAID_PLATFORM.center.z + (dz / d) * maxR,
        blockedByGateLv: 0
      };
    }

    return { x: curX, z: curZ, blockedByGateLv: 0 };
  }

  update(dt, elapsed, playerPos, playerLevel, currentIslandId) {
    this.grassUniforms.uTime.value = elapsed;

    this.dirLight.position.set(playerPos.x + 28, playerPos.y + 52, playerPos.z + 22);
    this.dirLight.target.position.copy(playerPos);

    const isl = ISLANDS.find((i) => i.id === currentIslandId) || ISLANDS[0];
    this.targetTop.setHex(isl.skyTop);
    this.targetMid.setHex(isl.skyMid);
    this.targetHorizon.setHex(isl.skyHorizon);
    this.targetFog.setHex(isl.fogColor);

    const lerpAmt = Math.min(1, dt * 2.5);
    this.skyMat.uniforms.topColor.value.lerp(this.targetTop, lerpAmt);
    this.skyMat.uniforms.midColor.value.lerp(this.targetMid, lerpAmt);
    this.skyMat.uniforms.horizonColor.value.lerp(this.targetHorizon, lerpAmt);
    this.scene.fog.color.lerp(this.targetFog, lerpAmt);

    for (const g of this.gates) {
      const unlocked = playerLevel >= g.bridge.unlockLv;
      g.barrier.visible = !unlocked;
      g.deckMat.emissiveIntensity = unlocked ? 0.55 : 0.12;
    }

    for (const c of this.clouds) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 230) c.position.x = -230;
    }

    for (const r of this.runeDiscs) {
      r.rotation.z += dt * 0.42;
    }

    if (this.petals) {
      const attr = this.petals.geometry.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        let px = attr.getX(i) + Math.sin(elapsed * 0.6 + i) * dt * 0.7;
        let py = attr.getY(i) - dt * 0.65;
        let pz = attr.getZ(i) + Math.cos(elapsed * 0.5 + i) * dt * 0.5;
        if (py < 0.5) py = 32;
        attr.setXYZ(i, px, py, pz);
      }
      attr.needsUpdate = true;
    }

    for (const npc of this.npcs) {
      if (npc.mesh.userData.bobMesh) {
        npc.mesh.userData.bobMesh.rotation.y += dt * 1.9;
        npc.mesh.userData.bobMesh.position.y += Math.sin(elapsed * 3.2 + npc.x) * dt * 0.25;
      }
      if (npc.mesh.userData.spinMesh) {
        npc.mesh.userData.spinMesh.rotation.y += dt * 1.5;
        npc.mesh.userData.spinMesh.rotation.x += dt * 0.7;
      }
      if (npc.mesh.userData.ringMesh) {
        npc.mesh.userData.ringMesh.rotation.z += dt * 2.0;
      }
    }

    if (this.waypointMesh && this.waypointMesh.visible) {
      this.waypointMesh.rotation.y += dt * 2.8;
      this.waypointMesh.position.y += Math.sin(elapsed * 4.5) * dt * 0.45;
    }
  }
}
