/* eslint-disable -- port JS prototipe voxel, antarmuka publik di bawah tetap bertipe. */
// @ts-nocheck
// Adegan voxel ruang sidang, port dari prototipe yang disetujui Arya.
// Deterministik dari progress 0..1. three.js dimuat dinamis oleh VoxelHero,
// modul ini tidak mengimpor three secara statis selain tipe.

export interface VoxelHudEls {
  hud: HTMLElement;
  hudStage: HTMLElement;
  hudPressure: HTMLElement;
  hudPressureNum: HTMLElement;
  hudProgress: HTMLElement;
  title: HTMLElement;
  bubble: HTMLElement;
  bubbleName: HTMLElement;
  bubbleText: HTMLElement;
  stamp: HTMLElement;
  cta: HTMLElement;
  hint: HTMLElement;
}

export interface VoxelScene {
  setProgress: (p: number) => void;
  resize: () => void;
  dispose: () => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createVoxelScene(THREE: any, stage: HTMLElement, els: VoxelHudEls): VoxelScene {
// Prototipe voxel sidang: stickman blok 2D-ish di dunia 3D voxel generik.
// Adegan deterministik dari progress 0..1 (scroll atau setProgress untuk rekaman).

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6e3c2);
  scene.fog = new THREE.Fog(0xf6e3c2, 18, 34);

  const camera = new THREE.PerspectiveCamera(60, 390 / 844, 0.1, 60);

  function resize() {
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  // ---------- helpers ----------
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
  const seg = (p, a, b) => smooth((p - a) / (b - a));
  const easeOutBack = (t) => { t = clamp01(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  function mat(color, rough = 0.85) {
    return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.0 });
  }
  function box(w, h, d, color, x = 0, y = 0, z = 0, rough) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, rough));
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  // deterministic pseudo random
  let seed = 42;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0xfff2dd, 0x8a6a4a, 0.85));
  const sun = new THREE.DirectionalLight(0xffd9a0, 2.6);
  sun.position.set(-9, 7.5, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -10; sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10; sun.shadow.camera.bottom = -10;
  sun.shadow.camera.far = 30;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xcfe4ff, 0.5);
  fill.position.set(6, 5, 8);
  scene.add(fill);
  const lamp = new THREE.PointLight(0xffc37a, 18, 12, 1.8);
  lamp.position.set(0, 3.6, -1);
  scene.add(lamp);

  // ---------- room ----------
  const room = new THREE.Group(); scene.add(room);
  const W = 13, D = 12, H = 4.6; // x width, z depth, height
  // floor planks
  const plankCols = [0xb57e4e, 0xa9743f, 0xbf8a56, 0xad7a48];
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 6; j++) {
      const c = plankCols[Math.floor(rnd() * plankCols.length)];
      const p = box(W / 16 - 0.02, 0.12, D / 6 - 0.02, c, -W / 2 + (i + 0.5) * (W / 16), -0.06, -5.5 + (j + 0.5) * (D / 6), 0.9);
      p.castShadow = false;
      room.add(p);
    }
  }
  // rug
  const rug = box(5.6, 0.04, 4.6, 0x9c3d3d, 0, 0.02, -0.4, 1);
  rug.castShadow = false; room.add(rug);
  const rugIn = box(5.0, 0.045, 4.0, 0xb5503f, 0, 0.025, -0.4, 1);
  rugIn.castShadow = false; room.add(rugIn);

  const wallCol = 0xf1e4c8, wainsCol = 0x1E5B4A;
  function wall(w, h, d, x, y, z, color = wallCol) {
    const m = box(w, h, d, color, x, y, z, 0.95);
    m.castShadow = false;
    room.add(m); return m;
  }
  // back wall + wainscot
  wall(W, H, 0.3, 0, H / 2, -5.65);
  wall(W, 1.25, 0.34, 0, 0.62, -5.63, wainsCol);
  // left wall (windows)
  wall(0.3, H, D, -W / 2 - 0.15, H / 2, 0.5);
  wall(0.34, 1.25, D, -W / 2 - 0.13, 0.62, 0.5, wainsCol);
  // right wall with door opening: hole z 2.30..3.80, height 3.08.
  // Segments meet the hole edges exactly, no white slit beside the door.
  wall(0.3, H, 7.8, W / 2 + 0.15, H / 2, -1.6);
  wall(0.3, H, 2.7, W / 2 + 0.15, H / 2, 5.15);
  wall(0.3, H - 3.08, 1.5, W / 2 + 0.15, (H + 3.08) / 2, 3.05); // lintel above door
  wall(0.34, 1.25, 7.8, W / 2 + 0.13, 0.62, -1.6, wainsCol);
  wall(0.34, 1.25, 2.7, W / 2 + 0.13, 0.62, 5.15, wainsCol);
  // wainscot cap rail along both segments, stops at the door frame
  wall(0.4, 0.07, 7.8, W / 2 + 0.11, 1.28, -1.6, 0x17473A);
  wall(0.4, 0.07, 2.7, W / 2 + 0.11, 1.28, 5.15, 0x17473A);
  // no front wall: camera dollies through it (dollhouse view)
  // ceiling beams
  for (let i = -2; i <= 2; i++) room.add(box(0.28, 0.3, D, 0x8a5a34, i * 2.6, H - 0.15, 0.5));
  room.add(box(W, 0.18, D, 0xf7ecd4, 0, H + 0.09, 0.5));

  // windows left wall: emissive panes + frames + light shafts
  const paneMat = new THREE.MeshStandardMaterial({ color: 0xffe9bb, emissive: 0xffd98c, emissiveIntensity: 1.5, roughness: 0.4 });
  [-3.4, -0.6, 2.2].forEach((z) => {
    const g = new THREE.Group();
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.3, 1.7), paneMat);
    pane.position.set(-W / 2 + 0.02, 2.7, z);
    g.add(pane);
    g.add(box(0.14, 2.5, 0.14, 0x7a4f2c, -W / 2 + 0.05, 2.7, z - 0.92));
    g.add(box(0.14, 2.5, 0.14, 0x7a4f2c, -W / 2 + 0.05, 2.7, z + 0.92));
    g.add(box(0.14, 0.14, 1.98, 0x7a4f2c, -W / 2 + 0.05, 3.92, z));
    g.add(box(0.14, 0.14, 1.98, 0x7a4f2c, -W / 2 + 0.05, 1.48, z));
    g.add(box(0.1, 2.3, 0.08, 0x7a4f2c, -W / 2 + 0.05, 2.7, z));
    g.add(box(0.1, 0.08, 1.7, 0x7a4f2c, -W / 2 + 0.05, 2.7, z));
    room.add(g);
    const shaft = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 1.9),
      new THREE.MeshBasicMaterial({ color: 0xffdf9e, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })
    );
    shaft.position.set(-W / 2 + 2.5, 2.15, z);
    shaft.rotation.z = 0.42; shaft.rotation.y = Math.PI / 2;
    room.add(shaft);
  });

  // blackboard with chalk text (canvas texture)
  function textTexture(draw, w = 1024, h = 512) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const boardTex = textTexture((g, w, h) => {
    g.fillStyle = '#274b43'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.10)';
    for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(rnd() * w, rnd() * h); g.lineTo(rnd() * w, rnd() * h); g.stroke(); }
    g.fillStyle = '#f4f1e4'; g.textAlign = 'center';
    g.font = '700 92px Georgia, serif';
    g.fillText('SIDANG SKRIPSI', w / 2, 150);
    g.font = 'italic 44px Georgia, serif'; g.fillStyle = '#cfe3d8';
    g.fillText('Ruang Sidang 2 · Fakultas Teknik', w / 2, 225);
    g.strokeStyle = '#f4f1e4'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(w / 2 - 300, 265); g.lineTo(w / 2 + 300, 265); g.stroke();
    g.font = '40px Georgia, serif'; g.fillStyle = '#e8e2cc';
    g.fillText('Novelty?   Metodologi?   Validitas?', w / 2, 350);
    g.font = 'italic 36px Georgia, serif'; g.fillStyle = '#f2c14e';
    g.fillText('semoga lancar ya', w / 2, 440);
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.5, 0.12),
    [mat(0x7a4f2c), mat(0x7a4f2c), mat(0x7a4f2c), mat(0x7a4f2c),
     new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 }), mat(0x7a4f2c)]);
  board.position.set(-0.9, 2.75, -5.42); board.receiveShadow = true;
  room.add(board);
  room.add(box(5.9, 0.14, 0.2, 0x7a4f2c, -0.9, 4.05, -5.42));
  room.add(box(5.9, 0.14, 0.24, 0x7a4f2c, -0.9, 1.45, -5.4));

  // clock on back wall
  const clockTex = textTexture((g, w, h) => {
    g.fillStyle = '#fdfaf0'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
    g.strokeStyle = '#333'; g.lineWidth = 8; g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      g.beginPath(); g.lineWidth = i % 3 ? 4 : 8;
      g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96);
      g.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110); g.stroke();
    }
    g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 55, 128 - 40); g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 20, 128 - 82); g.stroke();
    g.strokeStyle = '#d64541'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 80, 128 + 45); g.stroke();
  }, 256, 256);
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 32),
    [mat(0x333a44), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.6 }), mat(0x333a44)]);
  clock.rotation.x = Math.PI / 2;
  clock.position.set(3.6, 3.55, -5.45);
  room.add(clock);

  // bookshelf right-back corner
  const shelf = new THREE.Group(); shelf.position.set(5.35, 0, -4.9); shelf.rotation.y = -0.0;
  shelf.add(box(1.9, 3.1, 0.12, 0x8a5a34, 0, 1.55, -0.28));
  shelf.add(box(0.12, 3.1, 0.62, 0x8a5a34, -0.95, 1.55, 0));
  shelf.add(box(0.12, 3.1, 0.62, 0x8a5a34, 0.95, 1.55, 0));
  const bookCols = [0xc0392b, 0x1E5B4A, 0x229954, 0xf2c14e, 0x7d3c98, 0xe67e22, 0x1E5B4A, 0xecf0f1];
  for (let s = 0; s < 4; s++) {
    shelf.add(box(1.9, 0.1, 0.62, 0x9c6a3c, 0, 0.25 + s * 0.78, 0));
    let x = -0.82;
    while (x < 0.78) {
      const bw = 0.09 + rnd() * 0.08, bh = 0.42 + rnd() * 0.2;
      const bk = box(bw, bh, 0.42, bookCols[Math.floor(rnd() * bookCols.length)], x + bw / 2, 0.3 + s * 0.78 + bh / 2, 0.02);
      if (rnd() > 0.88) bk.rotation.z = 0.16;
      shelf.add(bk);
      x += bw + 0.015;
    }
  }
  room.add(shelf);

  // plant left corner
  const plant = new THREE.Group(); plant.position.set(-5.5, 0, -4.6);
  plant.add(box(0.62, 0.55, 0.62, 0xb5503f, 0, 0.28, 0));
  plant.add(box(0.14, 0.8, 0.14, 0x6b4a2a, 0, 0.9, 0));
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2, r = 0.18 + rnd() * 0.5, y = 1.35 + rnd() * 0.85;
    const leaf = box(0.3, 0.1, 0.18, i % 3 ? 0x3d9970 : 0x2e7d5b, Math.cos(a) * r, y, Math.sin(a) * r);
    leaf.rotation.set(rnd() * 0.9 - 0.45, a, rnd() * 0.9 - 0.45);
    plant.add(leaf);
  }
  room.add(plant);

  // ---------- campus door (right wall) ----------
  // Opening z 2.30..3.80, height 3.08. Student is ~2.24 tall, leaf 2.98
  // high and 1.34 wide: a wide single campus door, not a slab.
  const frameCol = 0x6e4525, trimCol = 0x7d5029;
  // jamb lining inside the opening (kusen)
  room.add(box(0.34, 3.08, 0.1, frameCol, W / 2 + 0.15, 1.54, 2.35));
  room.add(box(0.34, 3.08, 0.1, frameCol, W / 2 + 0.15, 1.54, 3.75));
  room.add(box(0.34, 0.1, 1.5, frameCol, W / 2 + 0.15, 3.03, 3.05));
  // threshold strip on the floor
  const sill = box(0.44, 0.035, 1.5, 0x9aa0a6, W / 2 + 0.12, 0.018, 3.05, 0.35);
  sill.material.metalness = 0.7; room.add(sill);
  // architrave trim, interior and corridor side, proud of the wall face
  [-0.06, 0.36].forEach((dx) => {
    room.add(box(0.12, 3.3, 0.22, trimCol, W / 2 + dx, 1.65, 2.19));
    room.add(box(0.12, 3.3, 0.22, trimCol, W / 2 + dx, 1.65, 3.91));
    room.add(box(0.12, 0.22, 1.94, trimCol, W / 2 + dx, 3.19, 3.05));
  });
  // thin lighter bead inside the interior trim
  room.add(box(0.05, 3.08, 0.06, 0xa9743f, W / 2 - 0.1, 1.54, 2.31));
  room.add(box(0.05, 3.08, 0.06, 0xa9743f, W / 2 - 0.1, 1.54, 3.79));
  room.add(box(0.05, 0.06, 1.54, 0xa9743f, W / 2 - 0.1, 3.06, 3.05));

  // wood grain texture for the leaf faces
  const doorTex = textTexture((g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#8a5a34'); grad.addColorStop(0.5, '#96653a'); grad.addColorStop(1, '#85552f');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(${90 + rnd() * 60},${55 + rnd() * 35},25,${0.12 + rnd() * 0.2})`;
      g.lineWidth = 1 + rnd() * 2.5;
      const x = rnd() * w;
      g.beginPath(); g.moveTo(x, 0);
      g.bezierCurveTo(x + rnd() * 14 - 7, h * 0.33, x + rnd() * 14 - 7, h * 0.66, x + rnd() * 10 - 5, h);
      g.stroke();
    }
    // stile seams
    g.fillStyle = 'rgba(60,35,15,0.55)';
    g.fillRect(w * 0.135, 0, 3, h); g.fillRect(w * 0.865, 0, 3, h);
  }, 512, 1024);
  const doorFace = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.72 });
  const doorEdge = mat(0x6e4525, 0.8);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(W / 2, 0, 2.38); // hinge edge
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.98, 1.34),
    [doorFace, doorFace, doorEdge, doorEdge, doorEdge, doorEdge]);
  leaf.position.set(0, 1.53, 0.67);
  leaf.castShadow = true; leaf.receiveShadow = true;
  doorPivot.add(leaf);

  // raised-panel mouldings + frosted glass, built for both faces.
  // side -1 = room face, +1 = corridor face. Local z 0..1.34 from hinge.
  const panelCol = 0x7d5029, panelInCol = 0x96653a;
  const glassTex = textTexture((g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#f3ecd2'); grad.addColorStop(1, '#ddd8b8');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(255,255,250,${rnd() * 0.25})`;
      g.fillRect(rnd() * w, rnd() * h, 3, 3);
    }
    g.strokeStyle = '#1E5B4A'; g.lineWidth = 6; g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = '#17473A'; g.textAlign = 'center';
    g.font = '700 74px Arial';
    g.fillText('RUANG', w / 2, h / 2 - 28);
    g.fillText('SIDANG', w / 2, h / 2 + 56);
    g.font = '700 34px Arial'; g.fillStyle = '#C0392B';
    g.fillText('— 02 —', w / 2, h / 2 + 118);
  }, 512, 512);
  function doorFaceDetails(side) {
    const g = new THREE.Group();
    const fx = side * 0.058; // just proud of the leaf face
    // frosted glass pane, upper half
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.78, 0.7),
      new THREE.MeshStandardMaterial({
        map: glassTex,
        emissive: 0xfff0c4, emissiveMap: glassTex,
        emissiveIntensity: 0.32, roughness: 0.55,
      }));
    glass.position.set(side * 0.045, 2.4, 0.67);
    g.add(glass);
    // glass bead frame
    g.add(box(0.035, 0.07, 0.84, panelCol, fx, 2.825, 0.67));
    g.add(box(0.035, 0.07, 0.84, panelCol, fx, 1.975, 0.67));
    g.add(box(0.035, 0.92, 0.07, panelCol, fx, 2.4, 0.285));
    g.add(box(0.035, 0.92, 0.07, panelCol, fx, 2.4, 1.055));
    // two raised panels below the glass
    [1.42, 0.62].forEach((cy) => {
      g.add(box(0.03, 0.62, 0.78, panelInCol, side * 0.05, cy, 0.67));
      g.add(box(0.04, 0.07, 0.92, panelCol, fx, cy + 0.345, 0.67));
      g.add(box(0.04, 0.07, 0.92, panelCol, fx, cy - 0.345, 0.67));
      g.add(box(0.04, 0.76, 0.07, panelCol, fx, cy, 0.245));
      g.add(box(0.04, 0.76, 0.07, panelCol, fx, cy, 1.095));
    });
    // kick plate
    const kick = box(0.02, 0.24, 1.14, 0xb9bec4, side * 0.055, 0.17, 0.67, 0.35);
    kick.material.metalness = 0.75; g.add(kick);
    // lever handle on a backplate, lever points toward the hinge
    const metal = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.3, metalness: 0.85 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, 0.1), metal);
    plate.position.set(side * 0.06, 1.44, 1.17); plate.castShadow = true; g.add(plate);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.1, 14), metal);
    neck.rotation.z = Math.PI / 2;
    neck.position.set(side * 0.11, 1.52, 1.17); neck.castShadow = true; g.add(neck);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.3), metal);
    lever.position.set(side * 0.155, 1.52, 1.03); lever.castShadow = true; g.add(lever);
    const leverTip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.11, 0.05), metal);
    leverTip.position.set(side * 0.155, 1.485, 0.895); g.add(leverTip);
    const keyhole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12), mat(0x2b2b2b, 0.5));
    keyhole.rotation.z = Math.PI / 2;
    keyhole.position.set(side * 0.078, 1.32, 1.17); g.add(keyhole);
    return g;
  }
  doorPivot.add(doorFaceDetails(-1));
  doorPivot.add(doorFaceDetails(1));
  // hinges on the room face
  const hingeMetal = new THREE.MeshStandardMaterial({ color: 0xaab0b8, roughness: 0.35, metalness: 0.85 });
  [0.45, 1.53, 2.62].forEach((y) => {
    const hplate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.09), hingeMetal);
    hplate.position.set(-0.06, y, 0.045); hplate.castShadow = true; doorPivot.add(hplate);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 12), hingeMetal);
    pin.position.set(-0.06, y, -0.01); doorPivot.add(pin);
  });
  room.add(doorPivot);

  // corridor glimpse behind the door: warm wall, bright window, floor line
  const corridorTex = textTexture((g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#f7e3bc'); grad.addColorStop(0.72, '#eecfa0'); grad.addColorStop(0.73, '#b57e4e'); grad.addColorStop(1, '#9c6a3c');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff6da'; g.fillRect(w * 0.58, h * 0.1, w * 0.3, h * 0.46);
    g.strokeStyle = '#8a5a34'; g.lineWidth = 10; g.strokeRect(w * 0.58, h * 0.1, w * 0.3, h * 0.46);
    g.beginPath(); g.moveTo(w * 0.73, h * 0.1); g.lineTo(w * 0.73, h * 0.56); g.stroke();
    g.fillStyle = '#1E5B4A'; g.fillRect(0, h * 0.6, w, h * 0.13);
  }, 512, 512);
  const corridor = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.4),
    new THREE.MeshBasicMaterial({ map: corridorTex }));
  corridor.position.set(W / 2 + 1.5, 1.7, 3.05); corridor.rotation.y = -Math.PI / 2;
  room.add(corridor);
  const corridorFloor = box(1.6, 0.1, 3.2, 0xa9743f, W / 2 + 0.8, -0.05, 3.05, 0.9);
  corridorFloor.castShadow = false; room.add(corridorFloor);

  // light from the gap: spill pool on the floor + warm point light,
  // both driven by doorOpen in setProgress.
  const spillTex = textTexture((g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(255,226,174,0)');
    grad.addColorStop(1, 'rgba(255,226,174,0.95)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    const side = g.createLinearGradient(0, 0, 0, h);
    side.addColorStop(0, 'rgba(0,0,0,1)'); side.addColorStop(0.25, 'rgba(0,0,0,0)');
    side.addColorStop(0.75, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = side; g.fillRect(0, 0, w, h);
  }, 256, 256);
  const spillMat = new THREE.MeshBasicMaterial({
    map: spillTex, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.6), spillMat);
  spill.rotation.x = -Math.PI / 2;
  spill.position.set(W / 2 - 1.7, 0.04, 3.05);
  room.add(spill);
  const doorLight = new THREE.PointLight(0xffd9a0, 0, 8, 1.8);
  doorLight.position.set(W / 2 + 0.7, 2.0, 3.05);
  room.add(doorLight);
  // thin light slit under the closed door
  const slitMat = new THREE.MeshBasicMaterial({ color: 0xffe2ae, transparent: true, opacity: 0.8 });
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 1.3), slitMat);
  slit.position.set(W / 2 - 0.06, 0.025, 3.05);
  room.add(slit);

  // sign above the door, flush plate on the wall
  const signTex = textTexture((g, w, h) => {
    g.fillStyle = '#17473A'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f7ecd4'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#f7ecd4'; g.textAlign = 'center'; g.font = '700 58px Arial';
    g.fillText('RUANG SIDANG', w / 2, h / 2 + 21);
  }, 512, 128);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 1.7),
    [mat(0x143C30), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 }), mat(0x143C30), mat(0x143C30), mat(0x143C30), mat(0x143C30)]);
  sign.position.set(W / 2 - 0.03, 3.48, 3.05);
  sign.castShadow = true;
  room.add(sign);
  // room number plate beside the door
  const numTex = textTexture((g, w, h) => {
    g.fillStyle = '#17473A'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f7ecd4'; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#f7ecd4'; g.textAlign = 'center';
    g.font = '700 44px Arial'; g.fillText('RUANG', w / 2, 78);
    g.font = '800 130px Arial'; g.fillText('02', w / 2, 215);
  }, 256, 256);
  const numPlate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.44),
    [mat(0x143C30), new THREE.MeshStandardMaterial({ map: numTex, roughness: 0.6 }), mat(0x143C30), mat(0x143C30), mat(0x143C30), mat(0x143C30)]);
  numPlate.position.set(W / 2 - 0.04, 2.3, 1.8);
  numPlate.castShadow = true;
  room.add(numPlate);

  // long examiner desk
  const desk = new THREE.Group(); desk.position.set(0, 0, -2.55);
  desk.add(box(5.4, 0.14, 1.15, 0x8a5a34, 0, 0.98, 0, 0.6));
  desk.add(box(5.4, 0.85, 0.1, 0x7a4f2c, 0, 0.5, 0.52));
  desk.add(box(0.14, 0.95, 1.05, 0x7a4f2c, -2.6, 0.48, 0));
  desk.add(box(0.14, 0.95, 1.05, 0x7a4f2c, 2.6, 0.48, 0));
  // papers, mugs, laptop, name plates
  [-1.7, 0, 1.7].forEach((x, i) => {
    const paper = box(0.55, 0.03, 0.75, 0xffffff, x + 0.25, 1.07, 0.08, 0.95);
    paper.rotation.y = (i - 1) * 0.22; desk.add(paper);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.16, 18), mat([0xd64541, 0x1E5B4A, 0xf2c14e][i], 0.4));
    mug.position.set(x - 0.55, 1.13, -0.25); mug.castShadow = true; desk.add(mug);
    const plate = box(0.72, 0.2, 0.05, 0x143C30, x, 1.16, 0.48);
    plate.rotation.x = -0.28; desk.add(plate);
  });
  const lap = new THREE.Group(); lap.position.set(0.95, 1.05, -0.28); lap.rotation.y = -0.35;
  lap.add(box(0.62, 0.04, 0.44, 0x39424e, 0, 0.02, 0, 0.4));
  const lapScreen = box(0.62, 0.42, 0.04, 0x39424e, 0, 0.24, -0.22, 0.4);
  lapScreen.rotation.x = -0.18; lap.add(lapScreen);
  const lapGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.34),
    new THREE.MeshBasicMaterial({ color: 0xbfe0f2 }));
  lapGlow.position.set(0, 0.24, -0.195); lapGlow.rotation.x = -0.18; lap.add(lapGlow);
  desk.add(lap);
  room.add(desk);

  // chairs
  function chair(x, z, ry, color = 0x1E5B4A) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    g.add(box(0.66, 0.1, 0.62, color, 0, 0.58, 0));
    g.add(box(0.66, 0.85, 0.1, color, 0, 1.08, -0.28));
    [[-0.27, -0.24], [0.27, -0.24], [-0.27, 0.24], [0.27, 0.24]].forEach(([lx, lz]) =>
      g.add(box(0.08, 0.58, 0.08, 0x5b4632, lx, 0.29, lz)));
    room.add(g); return g;
  }
  chair(-1.7, -3.55, 0); chair(0, -3.55, 0); chair(1.7, -3.55, 0);
  chair(0, 1.35, Math.PI, 0xb5503f); // student chair facing examiners

  // small side table + water jug near student
  room.add(box(0.7, 0.08, 0.7, 0x8a5a34, 1.15, 0.72, 1.35));
  room.add(box(0.09, 0.72, 0.09, 0x7a4f2c, 0.88, 0.36, 1.08));
  room.add(box(0.09, 0.72, 0.09, 0x7a4f2c, 1.42, 0.36, 1.62));
  const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.34, 18),
    new THREE.MeshStandardMaterial({ color: 0xaad4e8, roughness: 0.15, transparent: true, opacity: 0.75 }));
  jug.position.set(1.15, 0.93, 1.35); jug.castShadow = true; room.add(jug);

  // hanging lamps
  [-2.2, 0.4].forEach((z) => {
    room.add(box(0.05, 0.8, 0.05, 0x333a44, 0, H - 0.4, z));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.4, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x1E5B4A, roughness: 0.5, side: THREE.DoubleSide }));
    shade.position.set(0, H - 0.95, z); shade.castShadow = true; room.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe6b0 }));
    bulb.position.set(0, H - 1.08, z); room.add(bulb);
  });

  // dust motes in window light
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(240 * 3);
  for (let i = 0; i < 240; i++) {
    dustPos[i * 3] = -6 + rnd() * 7;
    dustPos[i * 3 + 1] = 0.4 + rnd() * 3.4;
    dustPos[i * 3 + 2] = -4.5 + rnd() * 8;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xffe9bb, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }));
  scene.add(dust);

  // ---------- characters ----------
  function faceTexture(skin, opts = {}) {
    return textTexture((g, w, h) => {
      g.fillStyle = skin; g.fillRect(0, 0, w, h);
      g.fillStyle = '#26221e';
      const ey = 108, ex = 38;
      // eyes (happy arcs or dots)
      if (opts.happy) {
        g.lineWidth = 9; g.strokeStyle = '#26221e'; g.lineCap = 'round';
        [-ex, ex].forEach((dx) => { g.beginPath(); g.arc(128 + dx, ey + 6, 15, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); });
      } else {
        [-ex, ex].forEach((dx) => { g.beginPath(); g.arc(128 + dx, ey, 10, 0, 7); g.fill(); });
        g.fillStyle = '#fff';
        [-ex, ex].forEach((dx) => { g.beginPath(); g.arc(128 + dx + 3.5, ey - 3.5, 3.4, 0, 7); g.fill(); });
      }
      // brows
      g.strokeStyle = opts.brow || '#3a2e22'; g.lineWidth = 9; g.lineCap = 'round';
      const tilt = opts.stern ? 12 : 3;
      g.beginPath(); g.moveTo(128 - ex - 17, ey - 34 + tilt); g.lineTo(128 - ex + 17, ey - 34 - tilt * 0.4); g.stroke();
      g.beginPath(); g.moveTo(128 + ex + 17, ey - 34 + tilt); g.lineTo(128 + ex - 17, ey - 34 - tilt * 0.4); g.stroke();
      // nose + cheeks
      g.strokeStyle = 'rgba(160,100,60,0.7)'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(128, 128); g.lineTo(122, 146); g.stroke();
      g.fillStyle = 'rgba(240,140,120,0.45)';
      [-72, 72].forEach((dx) => { g.beginPath(); g.arc(128 + dx, 152, 17, 0, 7); g.fill(); });
      // mouth
      g.strokeStyle = '#8a4b3a'; g.lineWidth = 8;
      if (opts.stern) { g.beginPath(); g.moveTo(104, 182); g.lineTo(152, 182); g.stroke(); }
      else if (opts.open) {
        g.fillStyle = '#7a3b2e'; g.beginPath(); g.ellipse(128, 178, 20, 15, 0, 0, 7); g.fill();
        g.fillStyle = '#e88a7a'; g.beginPath(); g.ellipse(128, 186, 13, 7, 0, 0, 7); g.fill();
      } else { g.beginPath(); g.arc(128, 164, 26, Math.PI * 0.18, Math.PI * 0.82); g.stroke(); }
      if (opts.mustache) {
        g.fillStyle = '#4a4a4a';
        g.beginPath(); g.ellipse(128, 166, 42, 13, 0, 0, 7); g.fill();
      }
      if (opts.glasses) {
        g.strokeStyle = '#26221e'; g.lineWidth = 7;
        [-ex, ex].forEach((dx) => { g.beginPath(); g.arc(128 + dx, ey, 27, 0, 7); g.stroke(); });
        g.beginPath(); g.moveTo(128 - ex + 27, ey); g.lineTo(128 + ex - 27, ey); g.stroke();
      }
    }, 256, 256);
  }

  function character(o) {
    const g = new THREE.Group();
    const skin = o.skin, skinCss = '#' + skin.toString(16).padStart(6, '0');
    // legs (pivot at hip y=0.78)
    function leg(side) {
      const pivot = new THREE.Group(); pivot.position.set(0.16 * side, 0.8, 0);
      pivot.add(box(0.24, 0.72, 0.28, o.pants, 0, -0.36, 0));
      pivot.add(box(0.26, 0.13, 0.42, o.shoes || 0x333a44, 0, -0.74, 0.06));
      g.add(pivot); return pivot;
    }
    const legL = leg(-1), legR = leg(1);
    // torso
    const torso = new THREE.Group(); torso.position.y = 0.8; g.add(torso);
    torso.add(box(0.68, 0.78, 0.4, o.shirt, 0, 0.39, 0));
    if (o.tie) {
      torso.add(box(0.3, 0.5, 0.03, 0xf7f3e8, 0, 0.52, 0.21));
      torso.add(box(0.11, 0.46, 0.04, o.tie, 0, 0.48, 0.22));
    }
    if (o.blazer) {
      torso.add(box(0.16, 0.78, 0.42, o.blazer, -0.27, 0.39, 0));
      torso.add(box(0.16, 0.78, 0.42, o.blazer, 0.27, 0.39, 0));
    }
    // arms (pivot at shoulder)
    function arm(side) {
      const pivot = new THREE.Group(); pivot.position.set(0.43 * side, 0.68, 0);
      pivot.add(box(0.2, 0.62, 0.24, o.sleeve || o.shirt, 0, -0.28, 0));
      pivot.add(box(0.19, 0.2, 0.22, skin, 0, -0.66, 0));
      pivot.rotation.z = 0.1 * side;
      torso.add(pivot); return pivot;
    }
    const armL = arm(-1), armR = arm(1);
    // head
    const headG = new THREE.Group(); headG.position.y = 0.86; torso.add(headG);
    const face = faceTexture(skinCss, o.face || {});
    const headMats = [mat(skin), mat(skin), mat(skin), mat(skin),
      new THREE.MeshStandardMaterial({ map: face, roughness: 0.75 }), mat(skin)];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.52), headMats);
    head.position.y = 0.3; head.castShadow = true; head.receiveShadow = true;
    headG.add(head);
    if (o.hijab) {
      const hj = o.hijab;
      headG.add(box(0.66, 0.2, 0.62, hj, 0, 0.62, -0.02));
      headG.add(box(0.12, 0.62, 0.6, hj, -0.32, 0.3, -0.02));
      headG.add(box(0.12, 0.62, 0.6, hj, 0.32, 0.3, -0.02));
      headG.add(box(0.66, 0.66, 0.12, hj, 0, 0.3, -0.3));
      headG.add(box(0.7, 0.34, 0.58, hj, 0, -0.08, -0.04));
    } else if (o.hair !== 'bald') {
      headG.add(box(0.59, 0.15, 0.55, o.hair, 0, 0.6, -0.02));
      headG.add(box(0.59, 0.16, 0.1, o.hair, 0, 0.5, 0.24));
      headG.add(box(0.6, 0.34, 0.14, o.hair, 0, 0.42, -0.24));
      if (o.hairStyle === 'bun') {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), mat(o.hair));
        bun.position.set(0, 0.68, -0.3); bun.castShadow = true; headG.add(bun);
      }
      if (o.hairStyle === 'side') headG.add(box(0.14, 0.4, 0.5, o.hair, -0.28, 0.38, 0));
    } else {
      headG.add(box(0.6, 0.26, 0.14, 0x9a9a9a, 0, 0.4, -0.24)); // grey back hair
    }
    g.userData = { legL, legR, armL, armR, headG, torso };
    return g;
  }

  // examiners seated behind desk
  const examiners = [
    character({ skin: 0xe8b48c, shirt: 0xf2ead8, blazer: 0x5b4a68, pants: 0x3a3a44, hair: 0x2e2e2e, hairStyle: 'bun', face: { glasses: true, stern: true } }),
    character({ skin: 0xd99e6a, shirt: 0xf7f3e8, blazer: 0x143C30, tie: 0xd64541, pants: 0x2b2b33, hair: 'bald', face: { stern: true, mustache: true } }),
    character({ skin: 0xf0c09a, shirt: 0xdfe9e2, pants: 0x4a4238, hijab: 0x1E5B4A, face: { glasses: true } }),
  ];
  examiners.forEach((e, i) => {
    e.position.set(-1.7 + i * 1.7, 0.14, -3.5);
    e.userData.legL.rotation.x = -1.45; e.userData.legR.rotation.x = -1.45;
    e.userData.armL.rotation.x = -0.85; e.userData.armR.rotation.x = -0.85;
    scene.add(e);
  });

  // student with backpack + thesis
  const student = character({ skin: 0xeab086, shirt: 0xf7f3e8, pants: 0x2b3a4a, shoes: 0xf2f2f2, hair: 0x33261d, hairStyle: 'side', face: {} });
  const pack = box(0.46, 0.56, 0.22, 0xd64541, 0, 0.42, -0.34);
  student.userData.torso.add(pack);
  student.userData.torso.add(box(0.4, 0.3, 0.1, 0xf2c14e, 0, 0.34, -0.52));
  const thesis = box(0.34, 0.46, 0.07, 0x1E5B4A, 0, -0.72, 0.1);
  thesis.rotation.x = 0.4;
  student.userData.armR.add(thesis);
  scene.add(student);

  // confetti cubes
  const confetti = new THREE.Group(); scene.add(confetti);
  const confettiPieces = [];
  for (let i = 0; i < 130; i++) {
    const c = box(0.09, 0.09, 0.02, bookCols[i % bookCols.length], 0, -10, 0, 0.6);
    c.castShadow = false;
    confetti.add(c);
    confettiPieces.push({
      mesh: c,
      x: (rnd() - 0.5) * 7, z: -2.5 + rnd() * 5,
      delay: rnd() * 0.35, spin: (rnd() - 0.5) * 14, sway: rnd() * 6.28,
    });
  }

  // ---------- overlays / HUD ----------
  const { hud, hudStage, hudPressure, hudPressureNum, hudProgress, title, bubble,
    bubbleName, bubbleText, stamp, cta, hint } = els;

  const QUESTION = 'Novelty penelitianmu di mana? Dibanding SLiMS dan Koha, apa bedanya?';
  const ANSWER = 'Kontribusinya di validasi lapangan, Pak. Tiga puluh responden, dan hasilnya saya uji ulang.';

  const camKeys = [
    // p, pos, look
    [0.00, [1.6, 2.3, 7.0], [6.0, 1.35, 2.9]],
    [0.14, [4.9, 2.7, 7.8], [2.0, 1.0, 2.0]],
    [0.32, [5.3, 2.9, 6.4], [-0.5, 1.1, -1.3]],
    [0.48, [5.6, 2.95, 4.6], [-0.7, 1.2, -2.9]],
    [0.64, [-5.3, 2.7, 5.8], [0.3, 1.1, -0.4]],
    [0.80, [-3.5, 3.2, 7.8], [0.0, 1.2, -1.7]],
    [1.00, [0.0, 3.35, 10.4], [0.0, 1.15, -1.9]],
  ];
  function camAt(p) {
    let i = 0;
    while (i < camKeys.length - 2 && p > camKeys[i + 1][0]) i++;
    const a = camKeys[i], b = camKeys[i + 1];
    const t = smooth((p - a[0]) / (b[0] - a[0]));
    camera.position.set(
      lerp(a[1][0], b[1][0], t), lerp(a[1][1], b[1][1], t), lerp(a[1][2], b[1][2], t));
    camera.lookAt(lerp(a[2][0], b[2][0], t), lerp(a[2][1], b[2][1], t), lerp(a[2][2], b[2][2], t));
  }

  const pressureKeys = [[0, 22], [0.14, 38], [0.32, 52], [0.48, 74], [0.6, 84], [0.72, 58], [0.84, 36], [1, 28]];
  function pressureAt(p) {
    let i = 0;
    while (i < pressureKeys.length - 2 && p > pressureKeys[i + 1][0]) i++;
    const a = pressureKeys[i], b = pressureKeys[i + 1];
    return lerp(a[1], b[1], smooth((p - a[0]) / (b[0] - a[0])));
  }

  const tmpV = new THREE.Vector3();
  function placeBubble(anchorObj, yOff) {
    anchorObj.getWorldPosition(tmpV);
    tmpV.y += yOff;
    tmpV.project(camera);
    const w = stage.clientWidth, h = stage.clientHeight;
    // Balon digeser -translate-y-full: style.top adalah tepi bawahnya.
    // Jepit agar tepi atasnya tidak naik menutupi chip HUD. Batas bawah
    // HUD diukur dari DOM, jadi ikut breakpoint mobile/desktop.
    const halfW = bubble.offsetWidth / 2;
    const x = Math.max(halfW + 8, Math.min(w - halfW - 8, (tmpV.x * 0.5 + 0.5) * w));
    const hudBottom = hud.getBoundingClientRect().bottom - stage.getBoundingClientRect().top;
    const minY = hudBottom + 10 + bubble.offsetHeight;
    const y = Math.max(minY, Math.min(h - 180, (-tmpV.y * 0.5 + 0.5) * h));
    bubble.style.left = x + 'px';
    bubble.style.top = y + 'px';
  }

  function setProgress(p) {
    p = clamp01(p);
    camAt(p);

    // door opens early, closes after student in. ~99 degrees: leaf ends
    // clear of the student path, never through the wall or the student.
    const doorOpen = seg(p, 0.02, 0.14) * (1 - seg(p, 0.3, 0.44));
    doorPivot.rotation.y = -doorOpen * 1.73;
    doorLight.intensity = doorOpen * 16;
    spillMat.opacity = doorOpen * 0.2;
    slitMat.opacity = 0.8 * (1 - doorOpen);

    // student path: door -> chair, then sit
    const walk = seg(p, 0.1, 0.34);
    const path = [
      [6.9, 3.05], [5.2, 3.0], [3.1, 2.75], [1.5, 2.3], [0.45, 1.95], [0.05, 1.62],
    ];
    const ft = walk * (path.length - 1);
    const fi = Math.min(path.length - 2, Math.floor(ft));
    const fr = smooth(ft - fi);
    const sx = lerp(path[fi][0], path[fi + 1][0], fr);
    const sz = lerp(path[fi][1], path[fi + 1][1], fr);
    const sit = seg(p, 0.34, 0.44);
    const walking = walk > 0 && walk < 1 ? 1 : 0;
    const stepPhase = walk * 26;
    const bob = walking ? Math.abs(Math.sin(stepPhase)) * 0.07 : 0;
    student.position.set(sx, bob + lerp(0, 0.14, sit), sz + lerp(0, -0.12, sit));
    // facing: travel direction then turn to examiners (-z)
    const dx = path[fi + 1][0] - path[fi][0], dz = path[fi + 1][1] - path[fi][1];
    const travelYaw = Math.atan2(dx, dz);
    const turn = seg(p, 0.3, 0.44);
    let yaw = lerp(travelYaw, Math.PI, turn);
    if (p < 0.1) yaw = -Math.PI / 2; // facing into room at door
    student.rotation.y = yaw;
    const u = student.userData;
    const swing = walking ? Math.sin(stepPhase) * 0.75 : 0;
    u.legL.rotation.x = lerp(swing, -1.45, sit);
    u.legR.rotation.x = lerp(-swing, -1.45, sit);
    // answering gestures
    const answering = seg(p, 0.64, 0.7) * (1 - seg(p, 0.8, 0.86));
    const gesture = Math.sin(p * 160) * 0.35 * answering;
    u.armL.rotation.x = lerp(-swing * 0.8, -0.55 + gesture, Math.max(sit, answering));
    u.armR.rotation.x = lerp(swing * 0.8, -0.75 - gesture, Math.max(sit, answering));
    u.armL.rotation.z = -0.1 - answering * 0.45;
    u.armR.rotation.z = 0.1 + answering * 0.45;
    // nervous head before question, confident after
    const nervous = seg(p, 0.44, 0.52) * (1 - seg(p, 0.66, 0.74));
    u.headG.rotation.x = nervous * 0.22 - answering * 0.06;
    u.headG.rotation.y = Math.sin(p * 90) * 0.08 * nervous;
    u.torso.rotation.x = sit * 0.06 + nervous * 0.1;
    // celebration at stamp
    const celeb = seg(p, 0.84, 0.9);
    if (celeb > 0) {
      u.armL.rotation.x = lerp(u.armL.rotation.x, -2.9, celeb);
      u.armR.rotation.x = lerp(u.armR.rotation.x, -2.9, celeb);
      student.position.y += Math.abs(Math.sin(p * 120)) * 0.12 * celeb * (1 - seg(p, 0.95, 1));
    }

    // examiners: idle sway, middle leans + points for question, nod after answer
    examiners.forEach((e, i) => {
      const eu = e.userData;
      eu.torso.rotation.x = 0.05 + Math.sin(p * 40 + i * 2.1) * 0.02;
      eu.headG.rotation.y = Math.sin(p * 26 + i * 1.7) * 0.1;
      eu.headG.rotation.x = 0.08;
      eu.armL.rotation.x = -0.85 + Math.sin(p * 34 + i) * 0.05;
      eu.armR.rotation.x = -0.85 - Math.sin(p * 34 + i) * 0.05;
    });
    const asking = seg(p, 0.46, 0.54) * (1 - seg(p, 0.62, 0.68));
    const mid = examiners[1].userData;
    mid.torso.rotation.x += asking * 0.24;
    mid.headG.rotation.x -= asking * 0.1;
    mid.armR.rotation.x = lerp(mid.armR.rotation.x, -1.55, asking); // pointing
    mid.armR.rotation.z = 0.1 + asking * 0.25;
    const nod = seg(p, 0.72, 0.78);
    examiners.forEach((e, i) => {
      e.userData.headG.rotation.x += Math.sin((p - 0.72) * 130 + i) * 0.09 * nod * (1 - seg(p, 0.84, 0.9));
      e.userData.torso.rotation.x -= nod * 0.04;
    });
    // side examiners glance at student when he answers
    examiners[0].userData.headG.rotation.y += answering * 0.35;
    examiners[2].userData.headG.rotation.y -= answering * 0.35;

    // confetti after stamp
    const conf = seg(p, 0.845, 1);
    confettiPieces.forEach((c) => {
      const t = clamp01((conf - c.delay * 0.4) / 0.6);
      if (t <= 0) { c.mesh.position.y = -10; return; }
      c.mesh.position.set(
        c.x + Math.sin(t * 9 + c.sway) * 0.35,
        lerp(4.4, 0.06, t * t * 0.4 + t * 0.6),
        c.z);
      c.mesh.rotation.set(t * c.spin, t * c.spin * 0.7, c.sway);
    });
    dust.rotation.y = p * 0.25;
    dust.position.y = Math.sin(p * 20) * 0.05;

    // ----- HUD + overlays -----
    const stageName = p < 0.14 ? 'Pembukaan' : p < 0.44 ? 'Masuk Ruangan' :
      p < 0.64 ? 'Pendalaman' : p < 0.84 ? 'Menjawab' : 'Evaluasi';
    hudStage.textContent = 'Tahap: ' + stageName;
    const pressure = Math.round(pressureAt(p));
    hudPressure.style.width = pressure + '%';
    hudPressureNum.textContent = pressure + '%';
    hudProgress.style.width = (p * 100) + '%';

    const titleT = 1 - seg(p, 0.08, 0.16);
    title.style.opacity = titleT;
    title.style.transform = 'translateY(' + (1 - titleT) * -34 + 'px)';
    title.style.visibility = titleT <= 0 ? 'hidden' : 'visible';
    hint.style.opacity = 1 - seg(p, 0.02, 0.08);

    // speech bubbles with typewriter
    let bubbleMode = null, bubbleP = 0;
    if (p >= 0.47 && p < 0.64) { bubbleMode = 'q'; bubbleP = seg(p, 0.47, 0.6); }
    else if (p >= 0.65 && p < 0.83) { bubbleMode = 'a'; bubbleP = seg(p, 0.65, 0.79); }
    if (bubbleMode) {
      const full = bubbleMode === 'q' ? QUESTION : ANSWER;
      const chars = Math.floor(bubbleP * full.length);
      bubbleName.textContent = bubbleMode === 'q' ? 'Prof. Dr. Hardono · Penguji' : 'Kamu · Mahasiswa';
      bubbleText.textContent = full.slice(0, Math.max(1, chars));
      bubble.style.opacity = Math.min(1, bubbleP * 6 + 0.2);
      bubble.style.visibility = 'visible';
      if (bubbleMode === 'q') placeBubble(examiners[1].userData.headG, 0.85);
      else placeBubble(student.userData.headG, 0.9);
    } else {
      bubble.style.opacity = 0;
      bubble.style.visibility = 'hidden';
    }

    const stampT = seg(p, 0.83, 0.885);
    if (stampT > 0) {
      const s = lerp(2.6, 1, easeOutBack(stampT));
      stamp.style.opacity = Math.min(1, stampT * 3);
      stamp.style.transform = 'translate(-50%,-50%) rotate(-9deg) scale(' + s + ')';
      stamp.style.visibility = 'visible';
    } else stamp.style.visibility = 'hidden';

    const ctaT = seg(p, 0.92, 0.98);
    cta.style.opacity = ctaT;
    cta.style.transform = 'translate(-50%,' + (1 - ctaT) * 26 + 'px)';
    cta.style.visibility = ctaT <= 0 ? 'hidden' : 'visible';
    cta.style.pointerEvents = ctaT > 0.5 ? 'auto' : 'none';

    renderer.render(scene, camera);
  }

  resize();
  setProgress(0);
  return {
    setProgress,
    resize,
    dispose: () => {
      window.removeEventListener('resize', resize);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
