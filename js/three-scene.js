'use strict';

window.App = window.App || {};

window.App.ThreeSceneManager = (function () {
  const PALETTE = {
    milkTea: 0xf5ebdd,
    darkCocoa: 0x49372f,
    deepCocoa: 0x241914,
    caramel: 0xa87955,
    burntOrange: 0xd88b61,
    champagne: 0xe8c9a5,
    warmWhite: 0xfffdf8
  };

  let renderer = null;
  let scene = null;
  let camera = null;
  let ambientLight = null;
  let hemiLight = null;
  let dirLight = null;
  let accentLight = null;
  let particleField = null;

  let activeSceneIndex = 0;
  let scrollProgressInScene = 0;
  let rafId = null;
  let isDisposed = false;
  let webglAvailable = true;

  const clock = typeof THREE !== 'undefined' ? new THREE.Clock() : null;
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

  const cameraGoalPos = typeof THREE !== 'undefined' ? new THREE.Vector3(0, 3.2, 13) : null;
  const cameraGoalLook = typeof THREE !== 'undefined' ? new THREE.Vector3(0, 1.2, 0) : null;
  const cameraCurrentLook = typeof THREE !== 'undefined' ? new THREE.Vector3(0, 1.2, 0) : null;

  const sceneGroups = [];
  const sceneStates = {
    s2Dissolved: false,
    s3Mode: 'split', // 'split' | 'A' | 'B' | 'merge'
    s4Zone: 0,
    s5Branch: 0,
    s6Pillar: 0,
    s7Side: 'A',
    s8Angle: 0
  };

  const textures = {};
  const sceneRefs = {
    s2Books: [],
    s3WorldA: null,
    s3WorldB: null,
    s3Bridge: null,
    s4Zones: [],
    s5Islands: [],
    s6Core: null,
    s6Rings: [],
    s6Monoliths: [],
    s7Beam: null,
    s7PanA: null,
    s7PanB: null,
    s8Needle: null,
    s9Sun: null
  };

  const SCENE_THEMES = [
    { fog: 0x241813, fogDensity: 0.029, dirColor: 0xffc699, dirIntensity: 1.55, accentColor: 0xd88b61, accentIntensity: 2.1, camPos: [0, 3.3, 13.8], lookAt: [0, 1.15, -4] },
    { fog: 0x211612, fogDensity: 0.04, dirColor: 0xe8c9a5, dirIntensity: 1.15, accentColor: 0xd88b61, accentIntensity: 2.3, camPos: [0, 2.6, 9.4], lookAt: [0, 1.35, 0] },
    { fog: 0xefe2d0, fogDensity: 0.021, dirColor: 0xfff3e2, dirIntensity: 1.45, accentColor: 0xa87955, accentIntensity: 1.4, camPos: [0, 3.8, 12.6], lookAt: [0, 1.2, 0] },
    { fog: 0xf4eadb, fogDensity: 0.019, dirColor: 0xfff8ec, dirIntensity: 1.55, accentColor: 0xd88b61, accentIntensity: 1.5, camPos: [-1.4, 4.1, 11.6], lookAt: [-0.8, 1.35, 0] },
    { fog: 0xf0e3d0, fogDensity: 0.017, dirColor: 0xfff5e6, dirIntensity: 1.6, accentColor: 0xd88b61, accentIntensity: 1.8, camPos: [7.6, 7.2, 8.8], lookAt: [-2.2, 0.6, -2.2] },
    { fog: 0x1e1410, fogDensity: 0.036, dirColor: 0xe8c9a5, dirIntensity: 1.15, accentColor: 0xd88b61, accentIntensity: 2.1, camPos: [-0.6, 2.4, 10.6], lookAt: [1.4, 1.3, -1.6] },
    { fog: 0xf2e6d5, fogDensity: 0.021, dirColor: 0xfff6e9, dirIntensity: 1.45, accentColor: 0xd88b61, accentIntensity: 1.5, camPos: [0, 3.0, 10.8], lookAt: [0, 1.45, 0] },
    { fog: 0xf5ebdd, fogDensity: 0.019, dirColor: 0xfff9ef, dirIntensity: 1.5, accentColor: 0xa87955, accentIntensity: 1.5, camPos: [0, 5.4, 9.2], lookAt: [0, 0.55, 0] },
    { fog: 0x281a14, fogDensity: 0.023, dirColor: 0xffcf9f, dirIntensity: 1.75, accentColor: 0xd88b61, accentIntensity: 2.4, camPos: [0, 6.2, 13.2], lookAt: [0, 1.6, -9] }
  ];

  function createGrainTexture(baseHex, accentHex, seedOffset) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 1800; i++) {
      const x = (Math.sin(i * 12.9898 + seedOffset) * 43758.5453) % 1;
      const y = (Math.sin(i * 78.233 + seedOffset) * 43758.5453) % 1;
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = 0.08 + (i % 5) * 0.02;
      ctx.fillRect(Math.abs(x) * 256, Math.abs(y) * 256, 2 + (i % 3), 1 + (i % 2));
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function initTextures() {
    textures.stone = createGrainTexture('#F5EBDD', '#A87955', 1);
    textures.cocoa = createGrainTexture('#49372F', '#241914', 2);
    textures.caramel = createGrainTexture('#A87955', '#E8C9A5', 3);
  }

  function makeMat(color, opts = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.6,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.14,
      map: opts.map || null,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0,
      transparent: !!opts.transparent,
      opacity: opts.opacity !== undefined ? opts.opacity : 1
    });
  }

  function createToothedGear(radius, teethCount, color) {
    const gear = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, radius * 0.22, 10, 24),
      makeMat(color, { metalness: 0.45, roughness: 0.35 })
    );
    ring.castShadow = true;
    gear.add(ring);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.32, radius * 0.32, radius * 0.34, 14),
      makeMat(PALETTE.champagne, { metalness: 0.5, roughness: 0.3 })
    );
    hub.rotation.x = Math.PI / 2;
    gear.add(hub);

    for (let i = 0; i < teethCount; i++) {
      const a = (i / teethCount) * Math.PI * 2;
      const tooth = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 0.24, radius * 0.28, radius * 0.3),
        makeMat(color, { metalness: 0.4, roughness: 0.4 })
      );
      tooth.position.set(Math.cos(a) * (radius * 1.18), Math.sin(a) * (radius * 1.18), 0);
      tooth.rotation.z = a;
      tooth.castShadow = true;
      gear.add(tooth);
    }
    return gear;
  }

  function buildScene01() {
    const group = new THREE.Group();

    // Ground strictly below roads (-0.06) to prevent Z-fighting
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      makeMat(PALETTE.deepCocoa, { roughness: 0.94, map: textures.cocoa })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.06;
    ground.receiveShadow = true;
    group.add(ground);

    // Distant silhouette mountain ridges framing sunset
    const ridgeSpecs = [
      [-16, -28, 9, 4.5], [-6, -31, 10, 5.6], [7, -30, 11, 5.2], [17, -27, 9, 4.1]
    ];
    ridgeSpecs.forEach(([x, z, r, h]) => {
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(r, h, 7),
        makeMat(0x2d1e17, { roughness: 0.95 })
      );
      hill.position.set(x, h * 0.42, z);
      group.add(hill);
    });

    // Main straight road ending cleanly at z = -1.5
    const mainRoad = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 0.08, 15.5),
      makeMat(PALETTE.darkCocoa, { roughness: 0.72 })
    );
    mainRoad.position.set(0, 0.0, 6.25);
    mainRoad.receiveShadow = true;
    group.add(mainRoad);

    // Road side curbs
    [-1.45, 1.45].forEach((cx) => {
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.14, 15.5),
        makeMat(PALETTE.caramel, { roughness: 0.6 })
      );
      curb.position.set(cx, 0.03, 6.25);
      group.add(curb);
    });

    // Center lane dash strips strictly above mainRoad (y = 0.055)
    for (let i = 0; i < 6; i++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.03, 1.05),
        makeMat(PALETTE.champagne, { emissive: PALETTE.burntOrange, emissiveIntensity: 0.6 })
      );
      strip.position.set(0, 0.055, 12.2 - i * 2.3);
      group.add(strip);
    }

    // Octagonal Junction Plaza covering the split cleanly (no seam Z-fighting)
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.55, 0.12, 8),
      makeMat(PALETTE.caramel, { roughness: 0.58 })
    );
    plaza.position.set(0, 0.02, -1.8);
    plaza.receiveShadow = true;
    group.add(plaza);

    // Directional Milestone Obelisk at the fork center
    const obelisk = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 1.35, 4),
      makeMat(PALETTE.champagne, { emissive: PALETTE.burntOrange, emissiveIntensity: 0.25 })
    );
    obelisk.position.set(0, 0.75, -1.8);
    obelisk.castShadow = true;
    group.add(obelisk);

    // Three diverging branches starting AFTER the plaza, each at slightly distinct Y to eliminate overlap flicker
    const branchAngles = [-0.52, 0, 0.52];
    const branchColors = [PALETTE.caramel, PALETTE.burntOrange, PALETTE.champagne];
    const branchYOffsets = [0.01, 0.03, 0.02];

    branchAngles.forEach((angle, idx) => {
      const roadPivot = new THREE.Group();
      roadPivot.position.set(0, branchYOffsets[idx], -1.8);
      roadPivot.rotation.y = angle;

      const branchMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.48, 0.08, 22),
        makeMat(branchColors[idx], {
          roughness: 0.55,
          emissive: branchColors[idx],
          emissiveIntensity: 0.16
        })
      );
      branchMesh.position.set(0, 0, -12.6);
      branchMesh.receiveShadow = true;
      roadPivot.add(branchMesh);

      for (let p = 1; p <= 4; p++) {
        const lanternPost = new THREE.Group();
        lanternPost.position.set(idx === 0 ? -0.92 : 0.92, 0, -2.5 - p * 4.4);
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.08, 1.05, 8),
          makeMat(PALETTE.darkCocoa)
        );
        shaft.position.y = 0.52;
        const lamp = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 10, 10),
          makeMat(PALETTE.warmWhite, { emissive: PALETTE.burntOrange, emissiveIntensity: 0.8 })
        );
        lamp.position.y = 1.1;
        lanternPost.add(shaft, lamp);
        roadPivot.add(lanternPost);
      }
      group.add(roadPivot);
    });

    // Sunset orb & double volumetric halo rings
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(3.6, 32, 32),
      new THREE.MeshBasicMaterial({ color: PALETTE.burntOrange })
    );
    sun.position.set(0, 3.8, -32);
    group.add(sun);

    const halo1 = new THREE.Mesh(
      new THREE.RingGeometry(4.0, 5.6, 48),
      new THREE.MeshBasicMaterial({ color: PALETTE.champagne, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
    );
    halo1.position.copy(sun.position);
    group.add(halo1);

    const halo2 = new THREE.Mesh(
      new THREE.RingGeometry(6.0, 8.2, 48),
      new THREE.MeshBasicMaterial({ color: PALETTE.burntOrange, transparent: true, opacity: 0.12, side: THREE.DoubleSide })
    );
    halo2.position.copy(sun.position);
    group.add(halo2);

    return group;
  }

  function buildScene02() {
    const group = new THREE.Group();

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(7.8, 8.5, 0.35, 48),
      makeMat(PALETTE.deepCocoa, { roughness: 0.85 })
    );
    floor.position.y = -0.18;
    floor.receiveShadow = true;
    group.add(floor);

    // Sculpted student figure with stepped plinth & school backpack
    const student = new THREE.Group();
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.25, 24), makeMat(PALETTE.darkCocoa));
    step1.position.y = 0.12;
    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.94, 0.28, 24), makeMat(PALETTE.caramel));
    step2.position.y = 0.38;
    student.add(step1, step2);

    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.9, 14), makeMat(PALETTE.darkCocoa));
    legs.position.y = 0.95;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.95, 16), makeMat(PALETTE.milkTea));
    torso.position.y = 1.78;
    torso.castShadow = true;
    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.26, 0.38), makeMat(PALETTE.milkTea));
    shoulders.position.y = 2.15;
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.28), makeMat(PALETTE.burntOrange));
    backpack.position.set(0, 1.82, -0.32);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 20), makeMat(PALETTE.champagne));
    head.position.y = 2.58;
    head.castShadow = true;

    student.add(legs, torso, shoulders, backpack, head);
    group.add(student);

    // Detailed multi-part 3D Books & Exam Documents orbiting
    sceneRefs.s2Books = [];
    const coverColors = [PALETTE.darkCocoa, PALETTE.caramel, PALETTE.burntOrange, PALETTE.champagne];
    for (let i = 0; i < 16; i++) {
      const isDoc = i % 3 === 0;
      const item = new THREE.Group();
      const matOpts = { roughness: 0.55, transparent: true, opacity: 0.95 };

      if (isDoc) {
        const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.9, 0.035), makeMat(PALETTE.warmWhite, matOpts));
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.042), makeMat(PALETTE.burntOrange, matOpts));
        stripe.position.y = 0.22;
        item.add(sheet, stripe);
      } else {
        const cover = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.92, 0.2), makeMat(coverColors[i % coverColors.length], matOpts));
        const pages = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.84, 0.14), makeMat(PALETTE.warmWhite, matOpts));
        pages.position.x = 0.04;
        item.add(cover, pages);
      }

      const angle = (i / 16) * Math.PI * 2;
      const radius = 2.6 + (i % 3) * 0.72;
      const height = 0.9 + (i % 4) * 0.56;
      item.userData = { baseAngle: angle, baseRadius: radius, baseY: height, speed: 0.22 + (i % 3) * 0.06 };
      item.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
      item.rotation.set((i % 3) * 0.24, -angle, 0.14);
      group.add(item);
      sceneRefs.s2Books.push(item);
    }

    return group;
  }

  function buildScene03() {
    const group = new THREE.Group();

    const basePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 30),
      makeMat(PALETTE.milkTea, { roughness: 0.9, map: textures.stone })
    );
    basePlane.rotation.x = -Math.PI / 2;
    basePlane.receiveShadow = true;
    group.add(basePlane);

    // WORLD A: Classical University Pavilion + Lectern
    const worldA = new THREE.Group();
    worldA.position.set(-3.2, 0, 0);

    const aStep1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, 4.4), makeMat(PALETTE.champagne));
    aStep1.position.y = 0.12;
    const aStep2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 3.8), makeMat(PALETTE.warmWhite));
    aStep2.position.y = 0.35;
    aStep1.receiveShadow = true;
    aStep2.receiveShadow = true;
    worldA.add(aStep1, aStep2);

    for (let x of [-1.35, -0.45, 0.45, 1.35]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 2.35, 12), makeMat(PALETTE.warmWhite));
      col.position.set(x, 1.62, -1.1);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), makeMat(PALETTE.champagne));
      cap.position.set(x, 2.84, -1.1);
      worldA.add(col, cap);
    }

    const architrave = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.24, 0.75), makeMat(PALETTE.caramel));
    architrave.position.set(0, 3.02, -1.1);
    const pediment = new THREE.Mesh(new THREE.ConeGeometry(2.25, 0.95, 4), makeMat(PALETTE.caramel));
    pediment.rotation.y = Math.PI / 4;
    pediment.position.set(0, 3.6, -1.1);
    pediment.castShadow = true;
    worldA.add(architrave, pediment);

    // Open Book Stack
    for (let b = 0; b < 3; b++) {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(1.35 - b * 0.16, 0.22, 0.95 - b * 0.1),
        makeMat(b === 1 ? PALETTE.burntOrange : PALETTE.darkCocoa)
      );
      book.position.set(0.2, 0.58 + b * 0.24, 0.65);
      book.rotation.y = b * 0.2;
      book.castShadow = true;
      worldA.add(book);
    }

    sceneRefs.s3WorldA = worldA;
    group.add(worldA);

    // WORLD B: Detailed Maker Workshop + Interlocking Toothed Gears
    const worldB = new THREE.Group();
    worldB.position.set(3.2, 0, 0);

    const bPlinth = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.44, 4.4), makeMat(PALETTE.darkCocoa));
    bPlinth.position.y = 0.22;
    bPlinth.receiveShadow = true;
    worldB.add(bPlinth);

    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.88, 1.25), makeMat(PALETTE.caramel));
    bench.position.set(0, 0.88, 0.45);
    bench.castShadow = true;
    const toolBlock = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.5), makeMat(PALETTE.champagne));
    toolBlock.position.set(-0.55, 1.5, 0.45);
    worldB.add(bench, toolBlock);

    const gear1 = createToothedGear(0.72, 10, PALETTE.burntOrange);
    gear1.position.set(-0.45, 2.1, -0.85);
    gear1.userData.spin = 1;
    const gear2 = createToothedGear(0.48, 8, PALETTE.champagne);
    gear2.position.set(0.68, 1.72, -0.85);
    gear2.userData.spin = -1.35;
    worldB.add(gear1, gear2);

    const gantryL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 0.22), makeMat(PALETTE.champagne, { metalness: 0.3 }));
    gantryL.position.set(-1.45, 1.78, -0.85);
    const gantryR = gantryL.clone();
    gantryR.position.x = 1.45;
    const gantryTop = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.22, 0.36), makeMat(PALETTE.burntOrange));
    gantryTop.position.set(0, 3.15, -0.85);
    worldB.add(gantryL, gantryR, gantryTop);

    sceneRefs.s3WorldB = worldB;
    group.add(worldB);

    // Merge Bridge (glowing unified arch connecting World A & World B when merged)
    const bridgeGroup = new THREE.Group();
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.22, 1.4),
      makeMat(PALETTE.burntOrange, { emissive: PALETTE.burntOrange, emissiveIntensity: 0.35 })
    );
    bridgeDeck.position.set(0, 0.38, 0);
    const bridgeArch = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.1, 10, 28, Math.PI),
      makeMat(PALETTE.champagne, { emissive: PALETTE.burntOrange, emissiveIntensity: 0.4 })
    );
    bridgeArch.position.set(0, 0.45, 0);
    bridgeGroup.add(bridgeDeck, bridgeArch);
    bridgeGroup.scale.set(0.01, 0.01, 0.01);
    bridgeGroup.visible = false;
    sceneRefs.s3Bridge = bridgeGroup;
    group.add(bridgeGroup);

    return group;
  }

  function buildScene04() {
    const group = new THREE.Group();

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(15, 48),
      makeMat(PALETTE.milkTea, { roughness: 0.85, map: textures.stone })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    // Grand University Rotunda with Ribbed Dome
    const rotundaBase = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.8, 0.42, 32), makeMat(PALETTE.champagne));
    rotundaBase.position.set(-1.6, 0.21, -1.6);
    group.add(rotundaBase);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.78, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      makeMat(PALETTE.caramel, { roughness: 0.45, metalness: 0.15 })
    );
    dome.position.set(-1.6, 2.55, -1.6);
    dome.castShadow = true;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 8), makeMat(PALETTE.burntOrange));
    finial.position.set(-1.6, 4.55, -1.6);
    group.add(dome, finial);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 2.15, 12), makeMat(PALETTE.warmWhite));
      col.position.set(-1.6 + Math.cos(a) * 1.65, 1.48, -1.6 + Math.sin(a) * 1.65);
      col.castShadow = true;
      group.add(col);
    }

    // 4 Detailed Zone Monuments
    sceneRefs.s4Zones = [];
    const zoneOffsets = [[-4.2, 1.4], [-2.1, 2.9], [0.4, 2.3], [-0.5, -0.2]];
    zoneOffsets.forEach((pos, idx) => {
      const zGroup = new THREE.Group();
      zGroup.position.set(pos[0], 0, pos[1]);

      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 0.36, 16), makeMat(PALETTE.darkCocoa));
      plinth.position.y = 0.18;
      zGroup.add(plinth);

      const sculptureGroup = new THREE.Group();
      sculptureGroup.position.y = 1.08;

      if (idx === 0) {
        // Knowledge: Stacked Book Volumes
        for (let b = 0; b < 3; b++) {
          const bk = new THREE.Mesh(new THREE.BoxGeometry(0.85 - b * 0.12, 0.22, 0.62), makeMat(b === 1 ? PALETTE.burntOrange : PALETTE.caramel));
          bk.position.y = -0.25 + b * 0.26;
          bk.rotation.y = b * 0.32;
          bk.castShadow = true;
          sculptureGroup.add(bk);
        }
      } else if (idx === 1) {
        // Thinking: Octahedron Prism + Gyro Ring
        const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), makeMat(PALETTE.burntOrange, { metalness: 0.25 }));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.05, 8, 28), makeMat(PALETTE.champagne));
        ring.rotation.x = Math.PI / 3;
        sculptureGroup.add(prism, ring);
      } else if (idx === 2) {
        // Career: Gateway Arch + Glowing Sphere
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.12, 10, 24, Math.PI), makeMat(PALETTE.champagne));
        arch.position.y = -0.2;
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), makeMat(PALETTE.burntOrange, { emissive: PALETTE.burntOrange, emissiveIntensity: 0.45 }));
        orb.position.y = 0.12;
        sculptureGroup.add(arch, orb);
      } else {
        // Environment: Layered Architectural Canopy
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 8), makeMat(PALETTE.darkCocoa));
        trunk.position.y = -0.2;
        const crown1 = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.65, 7), makeMat(PALETTE.caramel));
        crown1.position.y = 0.22;
        const crown2 = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.52, 7), makeMat(PALETTE.burntOrange));
        crown2.position.y = 0.56;
        sculptureGroup.add(trunk, crown1, crown2);
      }

      zGroup.add(sculptureGroup);
      zGroup.userData.sculpture = sculptureGroup;
      group.add(zGroup);
      sceneRefs.s4Zones.push(zGroup);
    });

    return group;
  }

  function buildScene05() {
    // Flagship Detailed 3D Isometric 4-Branch Diorama
    const group = new THREE.Group();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 44),
      makeMat(PALETTE.milkTea, { roughness: 0.92, map: textures.stone })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.38, 8), makeMat(PALETTE.darkCocoa));
    hub.position.set(-2.2, 0.19, -2.2);
    hub.receiveShadow = true;
    group.add(hub);

    const islandCoords = [
      { x: -5.4, z: -2.2, color: PALETTE.burntOrange },
      { x: -2.2, z: -5.4, color: PALETTE.caramel },
      { x: 1.0, z: -2.2, color: PALETTE.champagne },
      { x: -2.2, z: 1.0, color: PALETTE.darkCocoa }
    ];

    sceneRefs.s5Islands = [];
    islandCoords.forEach((cfg, idx) => {
      const island = new THREE.Group();
      island.position.set(cfg.x, 0, cfg.z);

      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.45, 2.7), makeMat(PALETTE.warmWhite, { roughness: 0.55 }));
      slab.position.y = 0.22;
      slab.castShadow = true;
      slab.receiveShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.12, 2.78), makeMat(cfg.color, { emissive: cfg.color, emissiveIntensity: 0.15 }));
      trim.position.y = 0.46;
      island.add(slab, trim);

      if (idx === 0) {
        // Vocational: Workshop building + sawtooth roof + spinning toothed gear
        const hall = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.95, 1.35), makeMat(PALETTE.darkCocoa));
        hall.position.set(-0.15, 0.98, -0.2);
        hall.castShadow = true;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.55, 4), makeMat(PALETTE.caramel));
        roof.rotation.y = Math.PI / 4;
        roof.position.set(-0.15, 1.72, -0.2);
        const gear = createToothedGear(0.45, 8, PALETTE.burntOrange);
        gear.position.set(0.7, 1.35, 0.72);
        island.userData.animated = gear;
        island.add(hall, roof, gear);
      } else if (idx === 1) {
        // Self-learning: Studio desk + dual monitors + floating crystal
        const desk = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 0.95), makeMat(PALETTE.caramel));
        desk.position.set(0, 0.72, 0);
        const screenL = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.08), makeMat(PALETTE.darkCocoa, { emissive: PALETTE.champagne, emissiveIntensity: 0.35 }));
        screenL.position.set(-0.38, 1.28, -0.15);
        screenL.rotation.y = 0.18;
        const screenR = screenL.clone();
        screenR.position.x = 0.38;
        screenR.rotation.y = -0.18;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), makeMat(PALETTE.burntOrange));
        orb.position.set(0.65, 1.95, 0.45);
        island.userData.animated = orb;
        island.add(desk, screenL, screenR, orb);
      } else if (idx === 2) {
        // Startup: 3 Modern Venture Towers + Beacon
        for (let t = 0; t < 3; t++) {
          const h = 0.95 + t * 0.58;
          const tower = new THREE.Mesh(new THREE.BoxGeometry(0.58, h, 0.58), makeMat(t === 2 ? PALETTE.burntOrange : PALETTE.caramel));
          tower.position.set(-0.65 + t * 0.65, h / 2 + 0.48, (t - 1) * 0.15);
          tower.castShadow = true;
          island.add(tower);
        }
        const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), makeMat(PALETTE.warmWhite, { emissive: PALETTE.burntOrange, emissiveIntensity: 0.75 }));
        beacon.position.set(0.65, 2.85, 0.15);
        island.userData.animated = beacon;
        island.add(beacon);
      } else {
        // Work experience: Ascending staircase + glass pavilion + trophy spire
        for (let s = 0; s < 4; s++) {
          const h = 0.38 + s * 0.34;
          const step = new THREE.Mesh(new THREE.BoxGeometry(0.48, h, 1.25), makeMat(s === 3 ? PALETTE.burntOrange : PALETTE.darkCocoa));
          step.position.set(-0.78 + s * 0.52, h / 2 + 0.48, 0);
          step.castShadow = true;
          island.add(step);
        }
        const trophy = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 6), makeMat(PALETTE.champagne, { metalness: 0.35 }));
        trophy.position.set(0.78, 2.25, 0);
        island.userData.animated = trophy;
        island.add(trophy);
      }

      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(Math.hypot(cfg.x + 2.2, cfg.z + 2.2), 0.08, 0.32),
        makeMat(PALETTE.caramel, { transparent: true, opacity: 0.72 })
      );
      bridge.position.set((-2.2 - cfg.x) / 2, 0.22, (-2.2 - cfg.z) / 2);
      bridge.rotation.y = Math.atan2(-(cfg.z + 2.2), -2.2 - cfg.x);
      island.add(bridge);

      group.add(island);
      sceneRefs.s5Islands.push(island);
    });

    return group;
  }

  function buildScene06() {
    const group = new THREE.Group();

    // Positioned slightly deeper right so left foreground typography stands crisp and legible
    const center = new THREE.Vector3(2.3, 1.55, -2.2);

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.02, 1),
      new THREE.MeshPhysicalMaterial({
        color: PALETTE.caramel,
        emissive: PALETTE.darkCocoa,
        emissiveIntensity: 0.25,
        roughness: 0.32,
        metalness: 0.35,
        clearcoat: 0.75
      })
    );
    core.position.copy(center);
    core.castShadow = true;
    sceneRefs.s6Core = core;
    group.add(core);

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.035, 12, 64),
      makeMat(PALETTE.champagne, { emissive: PALETTE.champagne, emissiveIntensity: 0.3 })
    );
    ring1.position.copy(center);
    ring1.rotation.x = Math.PI / 2.5;

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.78, 0.03, 12, 48),
      makeMat(PALETTE.burntOrange, { emissive: PALETTE.burntOrange, emissiveIntensity: 0.35 })
    );
    ring2.position.copy(center);
    ring2.rotation.y = Math.PI / 3;
    sceneRefs.s6Rings = [ring1, ring2];
    group.add(ring1, ring2);

    sceneRefs.s6Monoliths = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const monoGroup = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 1.35, 0.52),
        makeMat(i === 0 ? PALETTE.burntOrange : PALETTE.darkCocoa, { emissive: PALETTE.caramel, emissiveIntensity: 0.22 })
      );
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), makeMat(PALETTE.champagne));
      cap.position.y = 0.92;
      monoGroup.add(body, cap);
      monoGroup.position.set(center.x + Math.cos(a) * 2.55, 1.4, center.z + Math.sin(a) * 2.55);
      monoGroup.userData = { baseAngle: a, center, body };
      group.add(monoGroup);
      sceneRefs.s6Monoliths.push(monoGroup);
    }

    return group;
  }

  function buildScene07() {
    const group = new THREE.Group();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 28),
      makeMat(PALETTE.milkTea, { roughness: 0.9, map: textures.stone })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 0.32, 24), makeMat(PALETTE.darkCocoa));
    base.position.y = 0.16;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.35, 2.2, 8), makeMat(PALETTE.burntOrange, { metalness: 0.35 }));
    spire.position.y = 1.25;
    spire.castShadow = true;
    group.add(base, spire);

    const beamGroup = new THREE.Group();
    beamGroup.position.set(0, 2.35, 0);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.18, 0.35), makeMat(PALETTE.caramel, { metalness: 0.25 }));
    beam.castShadow = true;
    beamGroup.add(beam);

    function createScalePan(xPos, color, isBookSide) {
      const panGroup = new THREE.Group();
      panGroup.position.set(xPos, 0, 0);
      [-0.4, 0.4].forEach((oz) => {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 6), makeMat(PALETTE.champagne));
        rod.position.set(0, -0.62, oz);
        panGroup.add(rod);
      });
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.88, 0.14, 24), makeMat(color));
      plate.position.y = -1.25;
      plate.castShadow = true;
      panGroup.add(plate);

      const load = isBookSide
        ? new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.72), makeMat(PALETTE.warmWhite))
        : new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), makeMat(PALETTE.darkCocoa));
      load.position.y = -0.75;
      load.castShadow = true;
      panGroup.add(load);
      return panGroup;
    }

    sceneRefs.s7PanA = createScalePan(-2.85, PALETTE.champagne, true);
    sceneRefs.s7PanB = createScalePan(2.85, PALETTE.burntOrange, false);
    beamGroup.add(sceneRefs.s7PanA, sceneRefs.s7PanB);

    sceneRefs.s7Beam = beamGroup;
    group.add(beamGroup);

    return group;
  }

  function buildScene08() {
    const group = new THREE.Group();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      makeMat(PALETTE.milkTea, { roughness: 0.88 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    const compassBase = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 3.05, 0.36, 36), makeMat(PALETTE.darkCocoa));
    compassBase.position.y = 0.18;
    compassBase.receiveShadow = true;
    group.add(compassBase);

    const dialRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.25, 0.09, 12, 48),
      makeMat(PALETTE.burntOrange, { emissive: PALETTE.burntOrange, emissiveIntensity: 0.28 })
    );
    dialRing.rotation.x = Math.PI / 2;
    dialRing.position.y = 0.42;
    group.add(dialRing);

    // 8 Compass Direction Markers
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const isCardinal = i % 2 === 0;
      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(isCardinal ? 0.18 : 0.1, isCardinal ? 0.32 : 0.18, isCardinal ? 0.42 : 0.24),
        makeMat(isCardinal ? PALETTE.champagne : PALETTE.caramel)
      );
      marker.position.set(Math.sin(a) * 2.15, 0.45, Math.cos(a) * 2.15);
      marker.rotation.y = a;
      group.add(marker);
    }

    const needleGroup = new THREE.Group();
    needleGroup.position.y = 0.68;
    const pointerMesh = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.05, 4), makeMat(PALETTE.burntOrange, { metalness: 0.35 }));
    pointerMesh.rotation.x = Math.PI / 2;
    pointerMesh.position.z = 0.72;
    pointerMesh.castShadow = true;
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 4), makeMat(PALETTE.champagne));
    tailMesh.rotation.x = -Math.PI / 2;
    tailMesh.position.z = -0.52;
    const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.25, 16), makeMat(PALETTE.warmWhite));
    needleGroup.add(pointerMesh, tailMesh, centerCap);

    sceneRefs.s8Needle = needleGroup;
    group.add(needleGroup);

    return group;
  }

  function buildScene09() {
    const group = new THREE.Group();

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 100),
      makeMat(PALETTE.deepCocoa, { roughness: 0.9, map: textures.cocoa })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    group.add(ground);

    // 5 non-overlapping luminous pathways fanning toward horizon
    const fanAngles = [-0.62, -0.31, 0, 0.31, 0.62];
    fanAngles.forEach((angle, idx) => {
      const road = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.08, 34),
        makeMat(idx === 2 ? PALETTE.burntOrange : PALETTE.champagne, {
          emissive: idx % 2 === 0 ? PALETTE.burntOrange : PALETTE.caramel,
          emissiveIntensity: 0.32
        })
      );
      road.position.set(Math.sin(angle) * 11, 0.01 + idx * 0.006, -12);
      road.rotation.y = angle;
      group.add(road);
    });

    const horizonSun = new THREE.Mesh(
      new THREE.SphereGeometry(4.8, 32, 32),
      new THREE.MeshBasicMaterial({ color: PALETTE.champagne })
    );
    horizonSun.position.set(0, 4.6, -36);
    sceneRefs.s9Sun = horizonSun;
    group.add(horizonSun);

    return group;
  }

  function initParticles() {
    const count = 240;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = Math.random() * 10 + 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 24;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: PALETTE.champagne, size: 0.08, transparent: true, opacity: 0.5 });
    particleField = new THREE.Points(geo, mat);
    scene.add(particleField);
  }

  function applySceneGoal(index) {
    const cfg = SCENE_THEMES[index] || SCENE_THEMES[0];
    if (!scene || !cameraGoalPos) return;

    scene.fog.color.setHex(cfg.fog);
    scene.fog.density = cfg.fogDensity;
    dirLight.color.setHex(cfg.dirColor);
    dirLight.intensity = cfg.dirIntensity;
    accentLight.color.setHex(cfg.accentColor);
    accentLight.intensity = cfg.accentIntensity;

    let [cx, cy, cz] = cfg.camPos;
    let [lx, ly, lz] = cfg.lookAt;

    if (index === 2) {
      if (sceneStates.s3Mode === 'A') { cx = -3.2; cy = 3.1; cz = 7.6; lx = -3.2; ly = 1.4; lz = 0; }
      else if (sceneStates.s3Mode === 'B') { cx = 3.2; cy = 3.1; cz = 7.6; lx = 3.2; ly = 1.4; lz = 0; }
      else if (sceneStates.s3Mode === 'merge') { cx = 0; cy = 3.5; cz = 9.4; lx = 0; ly = 1.35; lz = 0; }
    } else if (index === 3) {
      const zOffsets = [[-4.2, 1.4], [-2.1, 2.9], [0.4, 2.3], [-0.5, -0.2]];
      const target = zOffsets[sceneStates.s4Zone] || zOffsets[0];
      cx = target[0] + 1.8; cy = 3.6; cz = target[1] + 5.8;
      lx = target[0]; ly = 1.05; lz = target[1];
    } else if (index === 4) {
      const islandTargets = [[-5.4, -2.2], [-2.2, -5.4], [1.0, -2.2], [-2.2, 1.0]];
      const t = islandTargets[sceneStates.s5Branch] || islandTargets[0];
      cx = t[0] + 4.8; cy = 5.1; cz = t[1] + 5.2;
      lx = t[0]; ly = 0.85; lz = t[1];
    } else if (index === 8) {
      cy = 5.8 + scrollProgressInScene * 2.2;
    }

    cameraGoalPos.set(cx, cy, cz);
    cameraGoalLook.set(lx, ly, lz);
  }

  function setActiveScene(index) {
    activeSceneIndex = Math.max(0, Math.min(8, index));
    sceneGroups.forEach((grp, idx) => {
      grp.visible = idx === activeSceneIndex;
    });
    applySceneGoal(activeSceneIndex);
  }

  function updateScrollProgress(progress) {
    scrollProgressInScene = progress;
    if (activeSceneIndex === 0) {
      cameraGoalPos.z = 13.8 - progress * 4.2;
    } else if (activeSceneIndex === 8) {
      cameraGoalPos.y = 5.8 + progress * 2.2;
    }
  }

  function animateLoop() {
    if (isDisposed || !webglAvailable) return;
    rafId = requestAnimationFrame(animateLoop);

    const elapsed = clock.getElapsedTime();
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motionScale = reduced ? 0.15 : 1.0;

    pointer.x += (pointer.targetX - pointer.x) * 0.06;
    pointer.y += (pointer.targetY - pointer.y) * 0.06;

    const targetCamX = cameraGoalPos.x + pointer.x * 0.5 * motionScale;
    const targetCamY = cameraGoalPos.y - pointer.y * 0.3 * motionScale;
    camera.position.x += (targetCamX - camera.position.x) * 0.065;
    camera.position.y += (targetCamY - camera.position.y) * 0.065;
    camera.position.z += (cameraGoalPos.z - camera.position.z) * 0.065;

    cameraCurrentLook.lerp(cameraGoalLook, 0.08);
    camera.lookAt(cameraCurrentLook);

    if (particleField) particleField.rotation.y = elapsed * 0.025 * motionScale;

    if (activeSceneIndex === 1) {
      sceneRefs.s2Books.forEach((item) => {
        const d = item.userData;
        const spread = sceneStates.s2Dissolved ? 3.8 : 1.0;
        const angle = d.baseAngle + elapsed * d.speed * motionScale;
        item.position.x += (Math.cos(angle) * d.baseRadius * spread - item.position.x) * 0.07;
        item.position.z += (Math.sin(angle) * d.baseRadius * spread - item.position.z) * 0.07;
        item.position.y += ((d.baseY + (sceneStates.s2Dissolved ? 3.2 : Math.sin(elapsed * 1.4 + d.baseAngle) * 0.18)) - item.position.y) * 0.07;
        item.traverse((ch) => {
          if (ch.material) ch.material.opacity += ((sceneStates.s2Dissolved ? 0.05 : 0.94) - ch.material.opacity) * 0.08;
        });
      });
    } else if (activeSceneIndex === 2 && sceneRefs.s3WorldA && sceneRefs.s3WorldB) {
      const merged = sceneStates.s3Mode === 'merge';
      const targetAX = merged ? -1.95 : -3.2;
      const targetBX = merged ? 1.95 : 3.2;
      sceneRefs.s3WorldA.position.x += (targetAX - sceneRefs.s3WorldA.position.x) * 0.08;
      sceneRefs.s3WorldB.position.x += (targetBX - sceneRefs.s3WorldB.position.x) * 0.08;
      sceneRefs.s3WorldB.children.forEach((c) => {
        if (c.userData.spin) c.rotation.z = elapsed * 0.75 * c.userData.spin * motionScale;
      });
      if (sceneRefs.s3Bridge) {
        sceneRefs.s3Bridge.visible = merged;
        const sTarget = merged ? 1 : 0.01;
        sceneRefs.s3Bridge.scale.x += (sTarget - sceneRefs.s3Bridge.scale.x) * 0.1;
        sceneRefs.s3Bridge.scale.y += (sTarget - sceneRefs.s3Bridge.scale.y) * 0.1;
        sceneRefs.s3Bridge.scale.z += (sTarget - sceneRefs.s3Bridge.scale.z) * 0.1;
      }
    } else if (activeSceneIndex === 3) {
      sceneRefs.s4Zones.forEach((z, idx) => {
        const sc = z.userData.sculpture;
        const active = idx === sceneStates.s4Zone;
        sc.rotation.y += (active ? 0.022 : 0.006) * motionScale;
        sc.position.y = (active ? 1.32 : 1.08) + Math.sin(elapsed * 2 + idx) * 0.08;
      });
    } else if (activeSceneIndex === 4) {
      sceneRefs.s5Islands.forEach((isl, idx) => {
        const active = idx === sceneStates.s5Branch;
        isl.position.y += ((active ? 0.36 : 0) - isl.position.y) * 0.08;
        if (isl.userData.animated) {
          isl.userData.animated.rotation.z += (active ? 0.03 : 0.01) * motionScale;
          isl.userData.animated.rotation.y += (active ? 0.025 : 0.008) * motionScale;
        }
      });
    } else if (activeSceneIndex === 5 && sceneRefs.s6Core) {
      sceneRefs.s6Core.rotation.y = elapsed * 0.35 * motionScale;
      sceneRefs.s6Core.rotation.x = Math.sin(elapsed * 0.5) * 0.18;
      sceneRefs.s6Rings.forEach((r, idx) => {
        r.rotation.z += (idx === 0 ? 0.005 : -0.008) * motionScale;
      });
      sceneRefs.s6Monoliths.forEach((m, idx) => {
        const d = m.userData;
        const angle = d.baseAngle + elapsed * 0.16 * motionScale + sceneStates.s6Pillar * (Math.PI / 2);
        m.position.x = d.center.x + Math.cos(angle) * 2.55;
        m.position.z = d.center.z + Math.sin(angle) * 2.55;
        const isSel = idx === sceneStates.s6Pillar;
        m.scale.y += ((isSel ? 1.38 : 0.92) - m.scale.y) * 0.08;
        d.body.material.emissiveIntensity += ((isSel ? 0.85 : 0.15) - d.body.material.emissiveIntensity) * 0.08;
      });
    } else if (activeSceneIndex === 6 && sceneRefs.s7Beam) {
      const targetTilt = sceneStates.s7Side === 'A' ? 0.11 : sceneStates.s7Side === 'B' ? -0.11 : 0;
      sceneRefs.s7Beam.rotation.z += (targetTilt - sceneRefs.s7Beam.rotation.z) * 0.08;
      if (sceneRefs.s7PanA) sceneRefs.s7PanA.rotation.z = -sceneRefs.s7Beam.rotation.z;
      if (sceneRefs.s7PanB) sceneRefs.s7PanB.rotation.z = -sceneRefs.s7Beam.rotation.z;
    } else if (activeSceneIndex === 7 && sceneRefs.s8Needle) {
      sceneRefs.s8Needle.rotation.y += (sceneStates.s8Angle - sceneRefs.s8Needle.rotation.y) * 0.07;
    } else if (activeSceneIndex === 8 && sceneRefs.s9Sun) {
      sceneRefs.s9Sun.position.y = 4.6 + Math.sin(elapsed * 0.6) * 0.25;
    }

    renderer.render(scene, camera);
  }

  function handleResize() {
    if (!renderer || !camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  }

  function init() {
    const canvas = document.getElementById('webgl-canvas');
    const fallbackEl = document.getElementById('webgl-fallback');
    if (!canvas || typeof THREE === 'undefined') {
      webglAvailable = false;
      if (fallbackEl) fallbackEl.classList.add('is-visible');
      return;
    }

    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
    } catch (err) {
      webglAvailable = false;
      if (fallbackEl) fallbackEl.classList.add('is-visible');
      return;
    }

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(SCENE_THEMES[0].fog, SCENE_THEMES[0].fogDensity);

    camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 150);
    camera.position.set(0, 3.3, 13.8);

    ambientLight = new THREE.AmbientLight(PALETTE.warmWhite, 0.65);
    hemiLight = new THREE.HemisphereLight(PALETTE.champagne, PALETTE.deepCocoa, 0.72);
    dirLight = new THREE.DirectionalLight(0xffc699, 1.55);
    dirLight.position.set(8, 14, 9);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 45;
    dirLight.shadow.camera.left = -12;
    dirLight.shadow.camera.right = 12;
    dirLight.shadow.camera.top = 12;
    dirLight.shadow.camera.bottom = -12;
    accentLight = new THREE.PointLight(PALETTE.burntOrange, 2.1, 28);
    accentLight.position.set(-2, 4, 3);
    scene.add(ambientLight, hemiLight, dirLight, accentLight);

    initTextures();
    initParticles();

    const builders = [
      buildScene01, buildScene02, buildScene03,
      buildScene04, buildScene05, buildScene06,
      buildScene07, buildScene08, buildScene09
    ];
    builders.forEach((fn, idx) => {
      const grp = fn();
      grp.visible = idx === 0;
      scene.add(grp);
      sceneGroups.push(grp);
    });

    setActiveScene(0);

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', (e) => {
      pointer.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.targetY = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });

    animateLoop();
  }

  function dispose() {
    isDisposed = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (!scene) return;
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    Object.values(textures).forEach((t) => t && t.dispose());
    if (renderer) renderer.dispose();
  }

  return {
    init,
    dispose,
    setActiveScene,
    updateScrollProgress,
    setS2Dissolved(val) {
      sceneStates.s2Dissolved = val;
    },
    setS3Mode(mode) {
      sceneStates.s3Mode = mode;
      if (activeSceneIndex === 2) applySceneGoal(2);
    },
    setS4Zone(zoneIdx) {
      sceneStates.s4Zone = zoneIdx;
      if (activeSceneIndex === 3) applySceneGoal(3);
    },
    setS5Branch(branchIdx) {
      sceneStates.s5Branch = branchIdx;
      if (activeSceneIndex === 4) applySceneGoal(4);
    },
    setS6Pillar(pillarIdx) {
      sceneStates.s6Pillar = pillarIdx;
    },
    setS7Side(side) {
      sceneStates.s7Side = side;
    },
    setS8ProfileAngle(rad) {
      sceneStates.s8Angle = rad;
    }
  };
})();
