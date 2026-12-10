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

  const wrapMat = createToonMaterial({ color: 0x3f2314 }); // Wrapped dark leather tsuka
  const goldMat = createToonMaterial({ color: 0xd97706, emissive: 0xb45309, emissiveIntensity: 0.35 });

  // Starter Wind-Fang Katana matches the cover art's iconic molten-gold glowing katana!
  const isCoverGold = bladeId === 'wind_fang_katana';
  const spineHex = isCoverGold ? '#334155' : def.damascusStreak;
  const edgeColor = isCoverGold ? 0xfbbf24 : def.color;
  const edgeEmissive = isCoverGold ? 0xf59e0b : def.accent;

  const damTex = getDamascusSteelTexture(isCoverGold ? '#fef3c7' : def.damascusBase, spineHex);
  const spineMat = new THREE.MeshStandardMaterial({
    map: damTex,
    color: 0xffffff,
    emissive: edgeEmissive,
    emissiveIntensity: isAwakenedAura ? 0.72 : 0.35,
    metalness: 0.75,
    roughness: 0.22
  });
  const glowEdgeMat = new THREE.MeshStandardMaterial({
    color: edgeColor,
    emissive: edgeEmissive,
    emissiveIntensity: isAwakenedAura ? 2.1 : 1.35,
    roughness: 0.18
  });

  // Pommel + wrapped katana grip
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), goldMat);
  pommel.position.y = -0.04;
  group.add(pommel);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.38, 8), wrapMat);
  grip.position.y = 0.16;
  addInkOutline(grip, 1.09);
  group.add(grip);

  // Ornate gilded tsuba guard
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.042, 8), goldMat);
  guard.position.y = 0.36;
  guard.scale.set(1.3, 1, 0.72);
  addInkOutline(guard, 1.07);
  group.add(guard);

  const isHeavy = bladeId === 'crimson_cleaver' || bladeId === 'eclipse_greatsword';
  const isLong = bladeId === 'frostbite_nodachi' || bladeId === 'eclipse_greatsword';
  const len = isLong ? 1.72 : bladeId === 'tempest_twin_blades' ? 1.15 : 1.44;
  const w = bladeId === 'crimson_cleaver' ? 0.23 : bladeId === 'eclipse_greatsword' ? 0.21 : 0.092;
  const curve = isHeavy ? 0.07 : 0.15;

  const segs = 5;
  const segLen = len / segs;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const segW = w * (1 - t0 * 0.26);
    const zCurve = Math.pow(t1, 1.85) * curve;

    // Dark steel blade spine
    const body = new THREE.Mesh(new THREE.BoxGeometry(segW, segLen + 0.02, 0.034), spineMat);
    body.position.set(0, 0.38 + (i + 0.5) * segLen, zCurve);
    body.rotation.x = t0 * curve * 0.9;
    addInkOutline(body, 1.07);
    group.add(body);

    // Radiant molten-gold / elemental cutting edge strip along front of blade!
    const edge = new THREE.Mesh(new THREE.BoxGeometry(segW * 0.42, segLen + 0.025, 0.044), glowEdgeMat);
    edge.position.set(0, 0.38 + (i + 0.5) * segLen, zCurve + 0.024);
    edge.rotation.x = t0 * curve * 0.9;
    group.add(edge);
  }

  // Swept curved kissaki tip
  const tip = new THREE.Mesh(new THREE.ConeGeometry(w * 0.5, 0.34, 4), glowEdgeMat);
  tip.position.set(0, 0.38 + len + 0.15, curve * 1.24);
  tip.rotation.x = curve * 1.05;
  addInkOutline(tip, 1.08);
  group.add(tip);

  // Permanent Awakened Blade Aura (Sword Mastery Lv. 50+)
  if (isAwakenedAura) {
    const auraMat = new THREE.MeshBasicMaterial({
      color: edgeColor,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const aura = new THREE.Mesh(new THREE.BoxGeometry(w * 1.75, len + 0.35, 0.11), auraMat);
    aura.position.set(0, 0.38 + (len + 0.2) * 0.5, curve * 0.65);
    group.add(aura);
  }

  return group;
}

export function createSpectralBlade(colorHex = 0xfbbf24) {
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

  const gunmetalMat = createToonMaterial({ color: isGolden ? 0xb45309 : 0x263447 });
  const silverTrimMat = createToonMaterial({ color: isGolden ? 0xfbbf24 : 0x7c8ea6 });
  const glowColor = isGolden ? 0xfde047 : def.color;
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.9,
    roughness: 0.15
  });

  // Angled revolver grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.13), createToonMaterial({ color: 0x3b2314 }));
  grip.position.set(0, 0.05, -0.06);
  grip.rotation.x = 0.28;
  addInkOutline(grip, 1.07);
  group.add(grip);

  const isLong = blasterId !== 'aether_revolver';
  const barrelLen = blasterId === 'helios_railcannon' || blasterId === 'singularity_rifle' ? 0.96 : isLong ? 0.72 : 0.48;
  const barrelH = blasterId === 'cryo_scattergun' ? 0.19 : 0.15;

  // Faceted receiver body
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.135, barrelH, barrelLen), gunmetalMat);
  receiver.position.set(0, 0.21, barrelLen * 0.34);
  addInkOutline(receiver, 1.06);
  group.add(receiver);

  // Glowing Aether energy drum cylinder (matching the cyan glowing revolver in the cover art!)
  const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.18, 8), glowMat);
  cylinder.rotation.x = Math.PI * 0.5;
  cylinder.position.set(0, 0.2, 0.08);
  group.add(cylinder);

  // Glowing side energy vents along barrel
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.06, barrelLen * 0.68), glowMat);
  railL.position.set(0, 0.22, barrelLen * 0.42);
  group.add(railL);

  const topSight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, barrelLen * 0.8), silverTrimMat);
  topSight.position.set(0, 0.295, barrelLen * 0.36);
  group.add(topSight);

  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 6), glowMat);
  muzzle.rotation.x = Math.PI * 0.5;
  muzzle.position.set(0, 0.21, barrelLen * 0.88);
  group.add(muzzle);

  return group;
}

/**
 * Sky-Hunter Hero Rig modeled closely after the ShardBound 3D cover art:
 * - Faceted steel-silver armored helm with swept twin ear-fins & glowing golden visor eyes
 * - Layered gunmetal-slate breastplate, brown leather belt & cross-strap with silver buckle
 * - Split gunmetal-slate armored coat-skirts (tassets), layered steel pauldrons & forearm vambraces
 * - Dark athletic trousers with angular silver knee guards & boots
 * - Wrapped fiery orange-gold scarf with TWIN fluttering forked ribbon tails
 * - Right hand wields curved molten-gold katana; left hand/hip holds cyan Aether Revolver!
 */
export function createHeroRig() {
  const root = new THREE.Group();

  const steelLightMat = createToonMaterial({ color: 0xb8c5d6 });    // Brushed steel plates & helmet highlights
  const slateArmorMat = createToonMaterial({ color: 0x3b4d63 });    // Gunmetal blue-slate tunic & breastplate
  const darkSuitMat = createToonMaterial({ color: 0x181d27 });      // Dark charcoal undersuit & trousers
  const leatherMat = createToonMaterial({ color: 0x854d27 });       // Warm saddle-brown leather belt & pouches
  const buckleMat = createToonMaterial({ color: 0xd4dbe6 });        // Polished steel buckle & trim
  const scarfMat = createToonMaterial({ color: 0xea781c, emissive: 0xc2410c, emissiveIntensity: 0.28 });
  const eyeGlowMat = new THREE.MeshStandardMaterial({ color: 0xffe484, emissive: 0xfbbf24, emissiveIntensity: 2.1 });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Articulated Athletic Legs with Silver Diamond Knee Guards & Armored Greaves
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.18, 0.9, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.44, 7), darkSuitMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    addInkOutline(thigh, 1.07);
    hip.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.44, 0);

    // Angular silver-steel diamond knee pad (iconic from cover art!)
    const kneePad = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), steelLightMat);
    kneePad.scale.set(0.95, 1.25, 0.72);
    kneePad.position.set(0, 0.0, 0.09);
    addInkOutline(kneePad, 1.08);
    kneePivot.add(kneePad);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.42, 7), slateArmorMat);
    shin.position.y = -0.21;
    shin.castShadow = true;
    addInkOutline(shin, 1.07);
    kneePivot.add(shin);

    const shinPlate = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.06), steelLightMat);
    shinPlate.position.set(0, -0.2, 0.09);
    addInkOutline(shinPlate, 1.08);
    kneePivot.add(shinPlate);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.13, 0.34), darkSuitMat);
    boot.position.set(0, -0.41, 0.06);
    addInkOutline(boot, 1.07);
    kneePivot.add(boot);

    hip.add(kneePivot);
    return { hip, knee: kneePivot };
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg.hip, rightLeg.hip);

  // Upper Torso Pivot
  const upperPivot = new THREE.Group();
  upperPivot.position.set(0, 0.92, 0);
  bodyPivot.add(upperPivot);

  // Tapered Athletic Waist & Gunmetal-Slate Armored Tunic
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.28, 8), darkSuitMat);
  waist.position.y = 0.12;
  addInkOutline(waist, 1.06);
  upperPivot.add(waist);

  // Warm Brown Leather Utility Belt + Pouches + Silver Center Buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.305, 0.14, 8), leatherMat);
  belt.position.y = 0.1;
  addInkOutline(belt, 1.06);
  upperPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.08), buckleMat);
  buckle.position.set(0, 0.1, 0.29);
  addInkOutline(buckle, 1.08);
  upperPivot.add(buckle);

  const pouchL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.11), leatherMat);
  pouchL.position.set(-0.27, 0.09, 0.16);
  addInkOutline(pouchL, 1.08);
  const pouchR = pouchL.clone();
  pouchR.position.x = 0.27;
  upperPivot.add(pouchL, pouchR);

  // Split Gunmetal-Slate Armored Tassets / Flowing Battle Coat-Skirts (left, right, back)
  const makeTasset = (x, z, rotY, rotZ, w, h) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.055), slateArmorMat);
    t.position.set(x, -0.18, z);
    t.rotation.set(0.14, rotY, rotZ);
    addInkOutline(t, 1.07);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.05, 0.062), steelLightMat);
    trim.position.y = -h * 0.45;
    t.add(trim);
    return t;
  };
  const skirtL = makeTasset(-0.29, -0.02, 0.35, -0.18, 0.34, 0.52);
  const skirtR = makeTasset(0.29, -0.02, -0.35, 0.18, 0.34, 0.52);
  const skirtBack = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 0.56, 6, 1, true, Math.PI * 0.65, Math.PI * 0.7), slateArmorMat);
  skirtBack.position.set(0, -0.18, -0.05);
  upperPivot.add(skirtL, skirtR, skirtBack);

  // Faceted Gunmetal-Slate Breastplate with Diagonal Brown Leather Cross-Strap
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.25, 0.56, 8), slateArmorMat);
  chest.position.y = 0.5;
  chest.castShadow = true;
  addInkOutline(chest, 1.055);
  upperPivot.add(chest);

  const chestFront = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.24), steelLightMat);
  chestFront.position.set(0, 0.55, 0.14);
  chestFront.scale.set(1.0, 1.0, 0.75);
  addInkOutline(chestFront, 1.06);
  upperPivot.add(chestFront);

  const crossStrap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.38), leatherMat);
  crossStrap.position.set(0, 0.52, 0.04);
  crossStrap.rotation.z = -0.62;
  upperPivot.add(crossStrap);

  // Layered Faceted Silver-Steel Shoulder Pauldrons (matching cover art!)
  const makePauldron = (side) => {
    const grp = new THREE.Group();
    grp.position.set(side * 0.44, 0.73, 0);
    const upperPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.34), steelLightMat);
    upperPlate.rotation.z = -side * 0.34;
    addInkOutline(upperPlate, 1.07);
    const lowerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.3), slateArmorMat);
    lowerPlate.position.set(side * 0.05, -0.11, 0);
    lowerPlate.rotation.z = -side * 0.48;
    addInkOutline(lowerPlate, 1.07);
    grp.add(upperPlate, lowerPlate);
    return grp;
  };
  upperPivot.add(makePauldron(-1), makePauldron(1));

  // Wrapped Fiery Orange-Gold Scarf Collar + TWIN Dynamic Forked Ribbon Tails!
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.115, 7, 12), scarfMat);
  scarfCollar.rotation.x = Math.PI * 0.5;
  scarfCollar.position.set(0, 0.82, 0.02);
  addInkOutline(scarfCollar, 1.06);
  upperPivot.add(scarfCollar);

  const scarfWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 8), scarfMat);
  scarfWrap.position.set(0, 0.78, 0.02);
  upperPivot.add(scarfWrap);

  const makeScarfRibbon = (offsetX, offsetY, width, segLen) => {
    const rootSeg = new THREE.Group();
    rootSeg.position.set(offsetX, offsetY, -0.24);
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(width, segLen, 0.045), scarfMat);
    m1.position.y = -segLen * 0.5;
    addInkOutline(m1, 1.08);
    rootSeg.add(m1);

    const midSeg = new THREE.Group();
    midSeg.position.y = -segLen;
    const m2 = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, segLen, 0.04), scarfMat);
    m2.position.y = -segLen * 0.5;
    addInkOutline(m2, 1.08);
    midSeg.add(m2);

    const tipSeg = new THREE.Group();
    tipSeg.position.y = -segLen;
    const m3 = new THREE.Mesh(new THREE.ConeGeometry(width * 0.55, segLen * 1.1, 4), scarfMat);
    m3.rotation.x = Math.PI;
    m3.position.y = -segLen * 0.5;
    addInkOutline(m3, 1.09);
    tipSeg.add(m3);

    midSeg.add(tipSeg);
    rootSeg.add(midSeg);
    return { rootSeg, midSeg, tipSeg };
  };
  const scarfTailA = makeScarfRibbon(-0.08, 0.82, 0.24, 0.44);
  const scarfTailB = makeScarfRibbon(0.11, 0.78, 0.19, 0.38);
  upperPivot.add(scarfTailA.rootSeg, scarfTailB.rootSeg);

  // Iconic Faceted Armored Sky-Hunter Helmet (Cover Art Replica!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.12, 0);

  // Angular faceted steel helmet dome
  const helmDome = new THREE.Mesh(new THREE.DodecahedronGeometry(0.285, 0), steelLightMat);
  helmDome.scale.set(0.95, 1.08, 1.06);
  helmDome.castShadow = true;
  addInkOutline(helmDome, 1.06);
  headPivot.add(helmDome);

  // Dark gunmetal face-plate & sharp pointed chin guard
  const facePlate = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.34, 5), darkSuitMat);
  facePlate.rotation.x = Math.PI;
  facePlate.position.set(0, -0.05, 0.11);
  addInkOutline(facePlate, 1.07);
  headPivot.add(facePlate);

  // Raised central armored brow crest ridge
  const browCrest = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.22, 0.42), slateArmorMat);
  browCrest.position.set(0, 0.21, 0.02);
  browCrest.rotation.x = -0.18;
  addInkOutline(browCrest, 1.08);
  headPivot.add(browCrest);

  // Swept-back twin aerodynamic silver ear-fins / wing-horns (signature cover silhouette!)
  const makeEarFin = (side) => {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.36, 4), steelLightMat);
    fin.position.set(side * 0.25, 0.14, -0.14);
    fin.rotation.set(-1.05, side * 0.25, -side * 0.32);
    addInkOutline(fin, 1.08);
    return fin;
  };
  headPivot.add(makeEarFin(-1), makeEarFin(1));

  // Slanted Glowing Golden-Amber Anime Visor Eyes
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.07), eyeGlowMat);
  eyeL.position.set(-0.088, 0.01, 0.245);
  eyeL.rotation.set(0, -0.22, -0.22);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.07), eyeGlowMat);
  eyeR.position.set(0.088, 0.01, 0.245);
  eyeR.rotation.set(0, 0.22, 0.22);
  headPivot.add(eyeL, eyeR);

  upperPivot.add(headPivot);

  // Articulated Arms with Steel Forearm Vambraces & Elbow Joints
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.45, 0.68, 0);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.34, 7), darkSuitMat);
    upperArm.position.y = -0.17;
    upperArm.castShadow = true;
    addInkOutline(upperArm, 1.08);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.34, 0);

    // Sculpted silver-steel vambrace gauntlet
    const vambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.076, 0.32, 7), steelLightMat);
    vambrace.position.y = -0.16;
    vambrace.castShadow = true;
    addInkOutline(vambrace, 1.08);
    elbow.add(vambrace);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.12), darkSuitMat);
    hand.position.y = -0.34;
    elbow.add(hand);

    const mount = new THREE.Group();
    mount.position.set(0, -0.35, 0.06);
    mount.rotation.x = Math.PI * 0.5;
    elbow.add(mount);

    shoulder.add(elbow);
    return { shoulder, elbow, mount };
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  upperPivot.add(leftArm.shoulder, rightArm.shoulder);

  // Back Holster Mount (displays katana across back when aiming Blaster!)
  const backMount = new THREE.Group();
  backMount.position.set(0.18, 0.42, -0.26);
  backMount.rotation.set(0.15, 0, -2.55);
  upperPivot.add(backMount);

  // Celestial Flight Wings
  const wingsGroup = new THREE.Group();
  wingsGroup.position.set(0, 0.62, -0.26);
  wingsGroup.visible = false;
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.5, transparent: true, opacity: 0.85 });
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
  halo.position.set(0, 1.05, -0.34);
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
    leftLeg: leftLeg.hip,
    rightLeg: rightLeg.hip,
    leftKnee: leftLeg.knee,
    rightKnee: rightLeg.knee,
    leftArmPivot: leftArm.shoulder,
    rightArmPivot: rightArm.shoulder,
    leftElbow: leftArm.elbow,
    rightElbow: rightArm.elbow,
    weaponMount: rightArm.mount,
    offhandMount: leftArm.mount,
    backMount,
    scarfMat,
    visorMat: eyeGlowMat,
    scarfTailA,
    scarfTailB,
    wingsGroup,
    halo,
    parryShield
  };

  return root;
}

export function createAfterimageGhost(pos, yaw, colorHex = 0xfbbf24) {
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
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), mat);
  head.position.y = 1.92;
  const slashStreak = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.9, 4), mat);
  slashStreak.rotation.x = Math.PI * 0.5;
  slashStreak.position.set(0.4, 1.25, 0.85);
  grp.add(torso, head, slashStreak);
  return { group: grp, mat };
}

const ENEMY_PALETTES = {
  sky_bandit: { plate: 0x3b2228, trim: 0x991b1b, cloak: 0xb91c1c, accent: 0xf97316, scale: 1.0 },
  captain_vane: { plate: 0x271923, trim: 0xb91c1c, cloak: 0xd97706, accent: 0xfde047, scale: 1.54 },
  glacier_raider: { plate: 0x1e3a5f, trim: 0x0284c7, cloak: 0x7dd3fc, accent: 0x38bdf8, scale: 1.08 },
  frost_warden: { plate: 0x0f2544, trim: 0x38bdf8, cloak: 0xbae6fd, accent: 0x7dd3fc, scale: 1.72 },
  ash_marauder: { plate: 0x2c221e, trim: 0x7c2d12, cloak: 0xea580c, accent: 0xfb923c, scale: 1.12 },
  ignis_colossus: { plate: 0x1f1412, trim: 0xc2410c, cloak: 0xf97316, accent: 0xfde047, scale: 1.88 },
  void_knight: { plate: 0x1e1840, trim: 0x6d28d9, cloak: 0x7e22ce, accent: 0xc084fc, scale: 1.16 },
  archon_malakor: { plate: 0x130d29, trim: 0x9333ea, cloak: 0xc084fc, accent: 0xf0abfc, scale: 2.0 }
};

export function createEnemyRig(type, isBoss = false) {
  const pal = ENEMY_PALETTES[type] || ENEMY_PALETTES.sky_bandit;
  const s = pal.scale;
  const root = new THREE.Group();

  const plateMat = createToonMaterial({ color: pal.plate });
  const trimMat = createToonMaterial({ color: pal.trim });
  const cloakMat = createToonMaterial({ color: pal.cloak });
  const darkMat = createToonMaterial({ color: 0x14171f });
  const accentMat = new THREE.MeshStandardMaterial({
    color: pal.accent,
    emissive: pal.accent,
    emissiveIntensity: isBoss ? 1.55 : 0.9,
    roughness: 0.25
  });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Armored Legs & Boots
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.125 * s, 0.105 * s, 0.78 * s, 7), darkMat);
  leftLeg.position.set(-0.19 * s, 0.39 * s, 0);
  addInkOutline(leftLeg, 1.07);
  const kneeL = new THREE.Mesh(new THREE.OctahedronGeometry(0.1 * s, 0), trimMat);
  kneeL.position.set(0, 0.04 * s, 0.09 * s);
  leftLeg.add(kneeL);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.19 * s;
  bodyPivot.add(leftLeg, rightLeg);

  // Faceted Armored Chestplate & Waist Belt
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.37 * s, 0.25 * s, 0.84 * s, 8), plateMat);
  torso.position.y = 1.18 * s;
  torso.castShadow = true;
  addInkOutline(torso, 1.06);
  bodyPivot.add(torso);

  const breast = new THREE.Mesh(new THREE.BoxGeometry(0.46 * s, 0.42 * s, 0.28 * s), trimMat);
  breast.position.set(0, 1.24 * s, 0.14 * s);
  addInkOutline(breast, 1.06);
  bodyPivot.add(breast);

  // Ragged Flowing Cape / Mantle
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.62 * s, 0.92 * s, 0.06 * s), cloakMat);
  cape.position.set(0, 1.08 * s, -0.28 * s);
  cape.rotation.x = 0.22;
  addInkOutline(cape, 1.06);
  bodyPivot.add(cape);

  // Layered Horned Shoulder Pauldrons
  const pauldronL = new THREE.Mesh(new THREE.ConeGeometry(0.24 * s, 0.48 * s, 5), trimMat);
  pauldronL.position.set(-0.48 * s, 1.54 * s, 0);
  pauldronL.rotation.z = 0.7;
  addInkOutline(pauldronL, 1.07);
  const pauldronR = pauldronL.clone();
  pauldronR.position.x = 0.48 * s;
  pauldronR.rotation.z = -0.7;
  bodyPivot.add(pauldronL, pauldronR);

  // Faceted Masked Armored Helmet + Swept Horns + Glowing Visor Slits
  const headMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 * s, 0), plateMat);
  headMesh.position.set(0, 1.88 * s, 0);
  headMesh.castShadow = true;
  addInkOutline(headMesh, 1.06);
  bodyPivot.add(headMesh);

  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.08 * s, 0.38 * s, 4), isBoss ? accentMat : trimMat);
  hornL.position.set(-0.24 * s, 2.02 * s, -0.06 * s);
  hornL.rotation.set(-0.6, 0, 0.45);
  const hornR = hornL.clone();
  hornR.position.x = 0.24 * s;
  hornR.rotation.z = -0.45;
  bodyPivot.add(hornL, hornR);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.11 * s, 0.05 * s, 0.08 * s), accentMat);
  eyeL.position.set(-0.095 * s, 1.88 * s, 0.25 * s);
  eyeL.rotation.z = -0.2;
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.095 * s;
  eyeR.rotation.z = 0.2;
  bodyPivot.add(eyeL, eyeR);

  if (isBoss) {
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 * s, 0), accentMat);
    crown.position.set(0, 2.42 * s, 0);
    bodyPivot.add(crown);
  }

  // Curved Damascus Enemy Blade with Glowing Edge
  const weapon = new THREE.Group();
  weapon.position.set(0.55 * s, 1.24 * s, 0.42 * s);
  weapon.rotation.x = Math.PI * 0.34;
  const wBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.11 * s, 1.2 * s, 0.045 * s),
    new THREE.MeshStandardMaterial({ map: getDamascusSteelTexture('#e2e8f0', '#334155'), emissive: pal.accent, emissiveIntensity: 0.65 })
  );
  addInkOutline(wBlade, 1.08);
  weapon.add(wBlade);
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
  stunRing.position.y = 2.48 * s;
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
    headRadius: 0.56 * s
  };

  return root;
}

/**
 * Luminous Pearl-White & Ice-Cyan Celestial Sky-Leviathan matching the cover art dragon!
 */
export function createSkyLeviathan() {
  const group = new THREE.Group();
  const segments = [];
  const scaleMat = createToonMaterial({ color: 0xe0f7ff, emissive: 0x38bdf8, emissiveIntensity: 0.58 });
  const underMat = createToonMaterial({ color: 0xbae6fd, emissive: 0x0ea5e9, emissiveIntensity: 0.42 });
  const crestMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.75 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x7dd3fc, emissiveIntensity: 2.2 });

  const head = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.OctahedronGeometry(2.8, 0), scaleMat);
  skull.scale.set(0.95, 0.8, 1.55);
  addInkOutline(skull, 1.04);
  head.add(skull);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 2.4), crestMat);
  jaw.position.set(0, -1.0, 0.9);
  head.add(jaw);

  // Sweeping luminous dragon antlers/horns
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.48, 4.2, 5), crestMat);
    horn.position.set(side * 1.4, 2.1, -1.6);
    horn.rotation.set(-0.85, 0, -side * 0.35);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.38, 6, 6), eyeMat);
    eye.position.set(side * 1.55, 0.45, 1.6);
    head.add(horn, eye);
  }

  group.add(head);
  segments.push(head);

  for (let i = 1; i < 14; i++) {
    const t = 1 - i / 15;
    const segGroup = new THREE.Group();
    const radius = Math.max(0.75, 2.35 * t);
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 0), i % 2 === 0 ? scaleMat : underMat);
    addInkOutline(body, 1.04);
    segGroup.add(body);

    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.42, radius * 1.65, 4), crestMat);
    dorsal.position.y = radius * 1.15;
    dorsal.rotation.x = -0.35;
    segGroup.add(dorsal);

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
