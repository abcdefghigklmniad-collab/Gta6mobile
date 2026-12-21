import * as THREE from 'three';
import type { BuildingDef, CharacterId, VehicleKind } from './types';
import { CHARACTERS } from './worldData';
import type { ProceduralTextures } from './textures';

export interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  body: THREE.Group;
  shadow: THREE.Mesh;
}

export interface VehicleRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  chassis: THREE.Group;
  brakeMat: THREE.MeshStandardMaterial;
  headMat: THREE.MeshStandardMaterial;
  sirenRed?: THREE.MeshStandardMaterial;
  sirenBlue?: THREE.MeshStandardMaterial;
  shadow: THREE.Mesh;
}

export function createCharacterModel(
  who: CharacterId,
  textures: ProceduralTextures
): CharacterRig {
  const profile = CHARACTERS[who];
  const group = new THREE.Group();

  const body = new THREE.Group();
  group.add(body);

  const skinMat = new THREE.MeshStandardMaterial({
    color: profile.skinColor,
    roughness: 0.72,
    metalness: 0.0,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: profile.jacketColor,
    roughness: 0.55,
    metalness: 0.08,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: profile.pantsColor,
    roughness: 0.85,
    metalness: 0.0,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xf4f4f6,
    roughness: 0.45,
    metalness: 0.1,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: profile.hairColor,
    roughness: 0.78,
    metalness: 0.05,
  });

  // Legs (pivot at hip y = 0.85)
  const legGeo = new THREE.CapsuleGeometry(0.12, 0.48, 3, 7);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.15, 0.46, 0);
  leftLeg.castShadow = true;
  const shoeGeo = new THREE.BoxGeometry(0.26, 0.14, 0.34);
  const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
  lShoe.position.set(0, -0.38, 0.05);
  leftLeg.add(lShoe);
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.15, 0.46, 0);
  rightLeg.castShadow = true;
  const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rShoe.position.set(0, -0.38, 0.05);
  rightLeg.add(rShoe);
  body.add(rightLeg);

  // Torso jacket
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.66, 0.3), jacketMat);
  torso.position.set(0, 1.15, 0);
  torso.castShadow = true;
  body.add(torso);

  // Undershirt collar accent
  const collar = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.12, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 })
  );
  collar.position.set(0, 1.44, 0.02);
  body.add(collar);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.40, 3, 7);
  const leftArm = new THREE.Mesh(armGeo, who === 'lucia' ? jacketMat : skinMat);
  leftArm.position.set(-0.39, 1.16, 0);
  leftArm.castShadow = true;
  body.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, who === 'lucia' ? jacketMat : skinMat);
  rightArm.position.set(0.39, 1.16, 0);
  rightArm.castShadow = true;
  body.add(rightArm);

  // Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.16, 8), skinMat);
  neck.position.set(0, 1.49, 0);
  body.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 12, 10), skinMat);
  head.scale.set(0.92, 1.08, 0.92);
  head.position.set(0, 1.72, 0);
  head.castShadow = true;
  body.add(head);

  // Subtle facial features keep the low-poly characters readable at phone scale.
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x24201e, roughness: 0.6 });
  for (const eyeX of [-0.075, 0.075]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), eyeMat);
    eye.position.set(eyeX, 1.75, 0.184);
    body.add(eye);
  }
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.075, 0.31), new THREE.MeshStandardMaterial({ color: 0x272727, roughness: 0.7 }));
  belt.position.set(0, 0.82, 0);
  body.add(belt);

  // Face details: keep the eyes unobstructed and use small, natural features.
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 7, 6),
    skinMat
  );
  nose.scale.set(0.82, 1.0, 0.8);
  nose.position.set(0, 1.705, 0.197);
  body.add(nose);

  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.014, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x704b43, roughness: 0.9 })
  );
  mouth.position.set(0, 1.645, 0.185);
  body.add(mouth);

  if (who === 'lucia') {
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 7), hairMat);
    hairTop.scale.set(1.04, 0.64, 1.02);
    hairTop.position.set(0, 1.89, -0.015);
    body.add(hairTop);
    const pony = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.16), hairMat);
    pony.position.set(0, 1.66, -0.25);
    pony.rotation.x = 0.25;
    body.add(pony);
  } else {
    // Jason tactical cap backwards/brim
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.225, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
    cap.position.set(0, 1.92, 0);
    body.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.2), capMat);
    brim.position.set(0, 1.87, 0.26);
    body.add(brim);
  }

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.4),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  return { group, leftLeg, rightLeg, leftArm, rightArm, body, shadow };
}

export function createVehicleModel(
  kind: VehicleKind,
  colorHex: number,
  textures: ProceduralTextures
): VehicleRig {
  const group = new THREE.Group();
  const chassis = new THREE.Group();
  group.add(chassis);

  const isPickup = kind === 'pickup';
  const isConvertible = kind === 'convertible';
  const isPolice = kind === 'police';

  const bodyLen = isPickup ? 4.8 : 4.4;
  const bodyW = isPickup ? 2.15 : 2.02;
  const bodyH = isPickup ? 0.78 : 0.62;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: isPolice ? 0x141926 : colorHex,
    metalness: 0.65,
    roughness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d24,
    roughness: 0.75,
    metalness: 0.2,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.95,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c2b3e,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1,
    transparent: true,
    opacity: 0.76,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff8df,
    emissive: 0xffe4a8,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0xef4444,
    emissiveIntensity: 0.6,
    roughness: 0.25,
  });

  // Lower hull / body
  const lower = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW, bodyH, bodyLen),
    paintMat
  );
  lower.position.set(0, 0.42 + bodyH * 0.5, 0);
  lower.castShadow = true;
  lower.receiveShadow = true;
  chassis.add(lower);

  // Police white doors accent stripe
  if (isPolice) {
    const whiteDoor = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW + 0.03, bodyH * 0.9, 1.9),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.25 })
    );
    whiteDoor.position.set(0, 0.42 + bodyH * 0.5, 0.05);
    chassis.add(whiteDoor);
  }

  // Front hood splitter / bumper
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.08, 0.22, 0.28), trimMat);
  bumper.position.set(0, 0.46, bodyLen * 0.5);
  chassis.add(bumper);

  // Rear bumper + dual exhaust tips
  const rBumper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.08, 0.24, 0.24), trimMat);
  rBumper.position.set(0, 0.46, -bodyLen * 0.5);
  chassis.add(rBumper);

  const exhaustGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8);
  exhaustGeo.rotateX(Math.PI / 2);
  const exL = new THREE.Mesh(exhaustGeo, chromeMat);
  exL.position.set(-0.56, 0.34, -bodyLen * 0.5 - 0.06);
  const exR = exL.clone();
  exR.position.x = 0.56;
  chassis.add(exL, exR);

  // Cabin / greenhouse
  if (isConvertible) {
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.84, 0.46, 0.14), glassMat);
    windshield.position.set(0, 1.24, 0.62);
    windshield.rotation.x = -0.38;
    chassis.add(windshield);
    // Open cockpit interior
    const interior = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW * 0.8, 0.28, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x3f2424, roughness: 0.85 })
    );
    interior.position.set(0, 1.05, -0.2);
    chassis.add(interior);
    // Roll bar / headrest humps
    const hump = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.72, 0.24, 0.35), trimMat);
    hump.position.set(0, 1.12, -1.05);
    chassis.add(hump);
  } else if (isPickup) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.88, 0.66, 1.75), paintMat);
    cab.position.set(0, 1.5, 0.38);
    cab.castShadow = true;
    chassis.add(cab);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.8, 0.44, 0.08), glassMat);
    wind.position.set(0, 1.48, 1.26);
    chassis.add(wind);
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW * 0.82, 0.12, 1.85),
      trimMat
    );
    bed.position.set(0, 1.21, -1.36);
    chassis.add(bed);
  } else {
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.84, 0.52, 2.05), paintMat);
    cabin.position.set(0, 1.28, -0.15);
    cabin.castShadow = true;
    chassis.add(cabin);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.76, 0.38, 2.09), glassMat);
    wind.position.set(0, 1.27, -0.15);
    chassis.add(wind);
    // Sport rear spoiler on coupe
    if (kind === 'coupe') {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.92, 0.08, 0.36), trimMat);
      wing.position.set(0, 1.22, -bodyLen * 0.44);
      chassis.add(wing);
    }
  }

  // Headlights (front +Z) & Taillights (rear -Z)
  const headGeo = new THREE.BoxGeometry(0.46, 0.16, 0.08);
  const hl = new THREE.Mesh(headGeo, headMat);
  hl.position.set(-0.62, 0.78, bodyLen * 0.5 + 0.01);
  const hr = hl.clone();
  hr.position.x = 0.62;
  chassis.add(hl, hr);

  const tailGeo = new THREE.BoxGeometry(0.56, 0.14, 0.08);
  const tl = new THREE.Mesh(tailGeo, brakeMat);
  tl.position.set(-0.56, 0.82, -bodyLen * 0.5 - 0.01);
  const tr = tl.clone();
  tr.position.x = 0.56;
  chassis.add(tl, tr);

  // Police lightbar
  let sirenRed: THREE.MeshStandardMaterial | undefined;
  let sirenBlue: THREE.MeshStandardMaterial | undefined;
  if (isPolice) {
    sirenRed = new THREE.MeshStandardMaterial({
      color: 0xff2244,
      emissive: 0xff1133,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    sirenBlue = new THREE.MeshStandardMaterial({
      color: 0x2288ff,
      emissive: 0x1166ff,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.24), trimMat);
    barBase.position.set(0, 1.58, -0.05);
    const barR = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.2), sirenRed);
    barR.position.set(-0.3, 1.64, -0.05);
    const barB = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.2), sirenBlue);
    barB.position.set(0.3, 1.64, -0.05);
    chassis.add(barBase, barR, barB);
  }

  // 4 Wheels with metallic rims
  const wheels: THREE.Mesh[] = [];
  const wheelR = isPickup ? 0.44 : 0.37;
  const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.3, 14);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.9 });
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.56, wheelR * 0.56, 0.33, 8);
  rimGeo.rotateZ(Math.PI / 2);

  const wPos = [
    [-bodyW * 0.5, wheelR, bodyLen * 0.31],
    [bodyW * 0.5, wheelR, bodyLen * 0.31],
    [-bodyW * 0.5, wheelR, -bodyLen * 0.31],
    [bodyW * 0.5, wheelR, -bodyLen * 0.31],
  ];
  for (const [wx, wy, wz] of wPos) {
    const w = new THREE.Mesh(tireGeo, tireMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    w.add(rim);
    group.add(w);
    wheels.push(w);
  }

  // Contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(bodyW * 1.45, bodyLen * 1.32),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  group.add(shadow);

  return { group, wheels, chassis, brakeMat, headMat, sirenRed, sirenBlue, shadow };
}

export function createBuildingModel(
  b: BuildingDef,
  textures: ProceduralTextures,
  neonMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  if (b.rotY) g.rotation.y = b.rotY;

  const neonMat = new THREE.MeshStandardMaterial({
    color: b.accent,
    emissive: b.accent,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  neonMats.push(neonMat);

  if (b.style === 'artdeco') {
    const facadeMat = new THREE.MeshStandardMaterial({
      color: b.color,
      map: textures.artDecoFacade,
      roughness: 0.62,
      metalness: 0.05,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), facadeMat);
    base.position.y = b.h * 0.5;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    // Stepped Art Deco crown
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.68, 3.6, b.d * 0.7),
      new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.55 })
    );
    crown.position.y = b.h + 1.8;
    g.add(crown);

    // Glowing neon trim strip wrapping the roofline & vertical corner spine
    const trim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.5, 0.55, b.d + 0.5), neonMat);
    trim.position.y = b.h - 0.6;
    g.add(trim);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.65, b.h * 0.78, 0.65), neonMat);
    spine.position.set(b.w * 0.5 + 0.15, b.h * 0.56, 0);
    g.add(spine);
    // Entry awning
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.4, b.d * 0.52),
      new THREE.MeshStandardMaterial({ color: b.accent, roughness: 0.45 })
    );
    awning.position.set(b.w * 0.5 + 1.2, 3.4, 0);
    g.add(awning);
  } else if (b.style === 'skyscraper') {
    const glassMat = new THREE.MeshStandardMaterial({
      color: b.color,
      map: textures.windowGlass,
      roughness: 0.22,
      metalness: 0.62,
    });
    const main = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), glassMat);
    main.position.y = b.h * 0.5;
    main.castShadow = true;
    main.receiveShadow = true;
    g.add(main);
    // Setback mechanical penthouse
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.62, b.h * 0.14, b.d * 0.62),
      new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.45, metalness: 0.55 })
    );
    top.position.y = b.h + b.h * 0.07;
    g.add(top);
    const ring = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.4, 0.6, b.d + 0.4), neonMat);
    ring.position.y = b.h - 0.5;
    g.add(ring);
  } else if (b.style === 'warehouse') {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, b.d),
      new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.78, metalness: 0.2 })
    );
    wall.position.y = b.h * 0.5;
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(b.w + 0.3, 1.1, b.d + 0.3),
      new THREE.MeshStandardMaterial({ color: b.accent, roughness: 0.5 })
    );
    stripe.position.y = b.h - 1.4;
    g.add(stripe);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(b.w + 0.6, 0.6, b.d + 0.6),
      new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.85 })
    );
    roof.position.y = b.h + 0.3;
    g.add(roof);
  } else if (b.style === 'container') {
    const cont = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, b.d),
      new THREE.MeshStandardMaterial({
        color: b.color,
        map: textures.container,
        roughness: 0.58,
        metalness: 0.35,
      })
    );
    cont.position.y = b.h * 0.5;
    cont.castShadow = true;
    cont.receiveShadow = true;
    g.add(cont);
  } else if (b.style === 'lighthouse') {
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 3.6, b.h, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
    );
    tower.position.y = b.h * 0.5;
    tower.castShadow = true;
    g.add(tower);
    for (let i = 0; i < 3; i++) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(2.35 + (2 - i) * 0.38, 2.55 + (2 - i) * 0.38, 3.4, 16),
        new THREE.MeshStandardMaterial({ color: b.accent, roughness: 0.55 })
      );
      band.position.y = 6 + i * 8;
      g.add(band);
    }
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.1, 3.0, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfff5c0,
        emissive: 0xffd56a,
        emissiveIntensity: 2.2,
      })
    );
    lantern.position.y = b.h + 1.5;
    g.add(lantern);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(2.7, 2.6, 12),
      new THREE.MeshStandardMaterial({ color: b.accent, roughness: 0.45 })
    );
    cap.position.y = b.h + 4.3;
    g.add(cap);
  } else if (b.style === 'lifeguard') {
    const stilted = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.78, 2.6, b.d * 0.78),
      new THREE.MeshStandardMaterial({ color: 0x8b6a48, roughness: 0.85 })
    );
    stilted.position.y = 1.3;
    g.add(stilted);
    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, 2.8, b.d),
      new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.5 })
    );
    booth.position.y = 4.0;
    booth.castShadow = true;
    g.add(booth);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(b.w * 0.82, 1.4, 4),
      new THREE.MeshStandardMaterial({ color: b.accent, roughness: 0.5 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 6.1;
    g.add(roof);
  } else if (b.style === 'barn') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h * 0.72, b.d),
      new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.8 })
    );
    body.position.y = b.h * 0.36;
    body.castShadow = true;
    g.add(body);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.72, b.h * 0.42, 4),
      new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.7 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = b.h * 0.72 + b.h * 0.2;
    g.add(roof);
  } else if (b.style === 'silo') {
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(b.w * 0.5, b.w * 0.5, b.h * 0.84, 14),
      new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.38, metalness: 0.65 })
    );
    cyl.position.y = b.h * 0.42;
    cyl.castShadow = true;
    g.add(cyl);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(b.w * 0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.75 })
    );
    dome.position.y = b.h * 0.84;
    g.add(dome);
  } else {
    // Coastal bungalow
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h * 0.7, b.d),
      new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.72 })
    );
    walls.position.y = b.h * 0.35;
    walls.castShadow = true;
    g.add(walls);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.74, b.h * 0.48, 4),
      new THREE.MeshStandardMaterial({ color: b.accent, roughness: 0.6 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = b.h * 0.7 + b.h * 0.2;
    g.add(roof);
  }

  return g;
}

export function createPalmTree(scale = 1, lean = 0.08): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a6d4b, roughness: 0.92 });
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x3b8c4e,
    roughness: 0.74,
    side: THREE.DoubleSide,
  });

  const trunk1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 4.5, 7), trunkMat);
  trunk1.position.set(0, 2.25, 0);
  trunk1.rotation.z = lean;
  trunk1.castShadow = true;
  g.add(trunk1);

  const trunk2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 4.2, 7), trunkMat);
  trunk2.position.set(-Math.sin(lean) * 4.2, 6.2, 0);
  trunk2.rotation.z = lean * 1.6;
  trunk2.castShadow = true;
  g.add(trunk2);

  const crown = new THREE.Group();
  crown.position.set(-Math.sin(lean) * 7.8, 8.15, 0);
  g.add(crown);

  const frondGeo = new THREE.BoxGeometry(0.9, 0.12, 4.4);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.y = angle;
    const f = new THREE.Mesh(frondGeo, frondMat);
    f.position.set(0, -0.35, 2.1);
    f.rotation.x = 0.36;
    pivot.add(f);
    crown.add(pivot);
  }

  g.scale.setScalar(scale);
  return g;
}

export function createCypressTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.55, 5, 7),
    new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.94 })
  );
  trunk.position.y = 2.5;
  trunk.castShadow = true;
  g.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2d5e3b, roughness: 0.85 });
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.8, 5.2, 7), foliageMat);
  c1.position.y = 6.2;
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.5, 7), foliageMat);
  c2.position.y = 8.9;
  g.add(c1, c2);

  g.scale.setScalar(scale);
  return g;
}

export function createCashPickup(): THREE.Group {
  const g = new THREE.Group();
  const caseMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.78, 0.38),
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.4,
    })
  );
  caseMesh.position.y = 1.2;
  g.add(caseMesh);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.45, 24),
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ring);

  return g;
}

export function createBeacon(colorHex = 0xffbe3b): THREE.Group {
  const g = new THREE.Group();
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.6, 56, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  pillar.position.y = 28;
  g.add(pillar);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(3.8, 5.2, 32),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.16;
  g.add(ring);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.2, 0),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    })
  );
  gem.position.y = 4.2;
  g.add(gem);
  return g;
}
