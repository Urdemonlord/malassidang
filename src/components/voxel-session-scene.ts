/* eslint-disable -- adegan voxel sesi, antarmuka publik bertipe. */
// @ts-nocheck
// Ruang kelas voxel first person untuk sesi Gladi. Kamera di kursi
// mahasiswa menghadap tiga penguji, proyektor menampilkan slide aktif,
// laptop mahasiswa di latar depan. Animasi idle hidup dari jam internal.

export interface VoxelSessionSlide {
  label: string;
  title: string;
  bullets: string[];
}

export interface VoxelSessionExaminer {
  id: string;
  name: string;
}

export interface VoxelSessionScene {
  /** 0 menghadap dosen di kiri, 1 menghadap layar PPT di kanan. */
  setLook: (look: number) => void;
  setSlide: (slide: VoxelSessionSlide) => void;
  setSpeaking: (speaking: boolean) => void;
  setListening: (listening: boolean) => void;
  setPaused: (paused: boolean) => void;
  resize: () => void;
  dispose: () => void;
}

const LOOKS: Record<string, unknown> = {
  'prof-hardono': { skin: 0xd99e6a, shirt: 0xf7f3e8, blazer: 0x143c30, tie: 0xc0392b, pants: 0x2b2b33, hair: 'bald', face: { stern: true, mustache: true } },
  'bu-sari': { skin: 0xe8b48c, shirt: 0xf2ead8, blazer: 0x5b4a68, pants: 0x3a3a44, hair: 0x2e2e2e, hairStyle: 'bun', face: { glasses: true, stern: true } },
  'pak-wijaya': { skin: 0xe0a878, shirt: 0xf7f3e8, blazer: 0x3a3a44, tie: 0x1e5b4a, pants: 0x2b2b33, hair: 0x9a9a9a, face: { glasses: true, stern: true } },
  'bu-ratna': { skin: 0xefc39c, shirt: 0xf7f3e8, blazer: 0x8a4b3a, pants: 0x3a3a44, hair: 0x4a2e22, face: { stern: true } },
  'pak-ahmad': { skin: 0xd99e6a, shirt: 0xf2ead8, blazer: 0x274b43, tie: 0xf2c14e, pants: 0x2b2b33, hair: 0x2e2e2e, hairStyle: 'side', face: {} },
  'bu-maya': { skin: 0xf0c09a, shirt: 0xdfe9e2, pants: 0x4a4238, hijab: 0x1e5b4a, face: { glasses: true } },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createVoxelSessionScene(
  THREE: any,
  stage: HTMLElement,
  examiners: VoxelSessionExaminer[],
  mainIndex: number
): VoxelSessionScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6e3c2);
  scene.fog = new THREE.Fog(0xf6e3c2, 16, 32);
  const camera = new THREE.PerspectiveCamera(66, 1, 0.1, 60);

  function resize() {
    const w = stage.clientWidth || 390;
    const h = stage.clientHeight || 640;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // FOV sempit disengaja: dosen dan PPT tidak muat bersamaan.
    camera.fov = camera.aspect < 0.8 ? 72 : 46;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  function mat(color, rough = 0.85) {
    return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
  }
  function box(w, h, d, color, x = 0, y = 0, z = 0, rough) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, rough));
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function textTexture(draw, w = 1024, h = 512) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  scene.add(new THREE.HemisphereLight(0xfff2dd, 0x8a6a4a, 0.9));
  const sun = new THREE.DirectionalLight(0xffd9a0, 2.6);
  sun.position.set(9, 7.5, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -10; sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10; sun.shadow.camera.bottom = -10;
  sun.shadow.camera.far = 30;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xcfe4ff, 0.5);
  fill.position.set(-6, 5, 8);
  scene.add(fill);
  const lamp = new THREE.PointLight(0xffc37a, 16, 12, 1.8);
  lamp.position.set(0, 3.6, -1);
  scene.add(lamp);

  const room = new THREE.Group(); scene.add(room);
  const W = 13, D = 12, H = 4.6;
  const plankCols = [0xb57e4e, 0xa9743f, 0xbf8a56, 0xad7a48];
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 6; j++) {
      const p = box(W / 16 - 0.02, 0.12, D / 6 - 0.02,
        plankCols[Math.floor(rnd() * plankCols.length)],
        -W / 2 + (i + 0.5) * (W / 16), -0.06, -5.5 + (j + 0.5) * (D / 6), 0.9);
      p.castShadow = false;
      room.add(p);
    }
  }
  const rug = box(3.4, 0.04, 6.6, 0x9c3d3d, -4.85, 0.02, -1.6, 1);
  rug.castShadow = false; room.add(rug);
  const rugIn = box(2.9, 0.045, 6.0, 0xb5503f, -4.85, 0.025, -1.6, 1);
  rugIn.castShadow = false; room.add(rugIn);

  const wallCol = 0xf1e4c8, wainsCol = 0x1e5b4a;
  function wall(w, h, d, x, y, z, color = wallCol) {
    const m = box(w, h, d, color, x, y, z, 0.95);
    m.castShadow = false;
    room.add(m); return m;
  }
  wall(W, H, 0.3, 0, H / 2, -5.65);
  wall(W, 1.25, 0.34, 0, 0.62, -5.63, wainsCol);
  wall(0.3, H, D, -W / 2 - 0.15, H / 2, 0.5);
  wall(0.34, 1.25, D, -W / 2 - 0.13, 0.62, 0.5, wainsCol);
  wall(0.3, H, D, W / 2 + 0.15, H / 2, 0.5);
  wall(0.34, 1.25, D, W / 2 + 0.13, 0.62, 0.5, wainsCol);
  [-5.2, -2.6, 2.6, 5.2].forEach((bx) => room.add(box(0.28, 0.3, D, 0x8a5a34, bx, H - 0.15, 0.5)));
  room.add(box(W, 0.18, D, 0xf7ecd4, 0, H + 0.09, 0.5));

  // Jendela kiri bercahaya
  const paneMat = new THREE.MeshStandardMaterial({ color: 0xffe9bb, emissive: 0xffd98c, emissiveIntensity: 1.5, roughness: 0.4 });
  [2.4].forEach((z) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.3, 1.7), paneMat);
    pane.position.set(W / 2 - 0.02, 2.7, z);
    room.add(pane);
    room.add(box(0.14, 2.5, 0.14, 0x7a4f2c, W / 2 - 0.05, 2.7, z - 0.92));
    room.add(box(0.14, 2.5, 0.14, 0x7a4f2c, W / 2 - 0.05, 2.7, z + 0.92));
    room.add(box(0.14, 0.14, 1.98, 0x7a4f2c, W / 2 - 0.05, 3.92, z));
    room.add(box(0.14, 0.14, 1.98, 0x7a4f2c, W / 2 - 0.05, 1.48, z));
    const shaft = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 1.9),
      new THREE.MeshBasicMaterial({ color: 0xffdf9e, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })
    );
    shaft.position.set(W / 2 - 2.5, 2.15, z);
    shaft.rotation.z = -0.42; shaft.rotation.y = Math.PI / 2;
    room.add(shaft);
  });

  // Papan tulis hijau di kiri layar proyektor
  const boardTex = textTexture((g, w, h) => {
    g.fillStyle = '#1e5b4a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4f1e4'; g.textAlign = 'center';
    g.font = '700 84px Georgia, serif';
    g.fillText('SIDANG', w / 2, 170);
    g.fillText('SKRIPSI', w / 2, 280);
    g.font = 'italic 44px Georgia, serif'; g.fillStyle = '#f2c14e';
    g.fillText('gladi dulu,', w / 2, 390);
    g.fillText('baru diuji', w / 2, 450);
  }, 512, 512);
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 0.12),
    [mat(0x7a4f2c), mat(0x7a4f2c), mat(0x7a4f2c), mat(0x7a4f2c),
     new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 }), mat(0x7a4f2c)]);
  board.position.set(1.15, 3.15, -5.42);
  room.add(board);

  // Jam dinding kanan
  const clockTex = textTexture((g) => {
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
    g.strokeStyle = '#c0392b'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 80, 128 + 45); g.stroke();
  }, 256, 256);
  const clockMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 32),
    [mat(0x333a44), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.6 }), mat(0x333a44)]);
  clockMesh.rotation.x = Math.PI / 2;
  clockMesh.position.set(-4.85, 3.6, -5.45);
  room.add(clockMesh);

  // Rak buku kanan belakang
  const shelf = new THREE.Group(); shelf.position.set(-5.25, 0, -5.18);
  shelf.add(box(1.9, 3.1, 0.12, 0x8a5a34, 0, 1.55, -0.28));
  shelf.add(box(0.12, 3.1, 0.62, 0x8a5a34, -0.95, 1.55, 0));
  shelf.add(box(0.12, 3.1, 0.62, 0x8a5a34, 0.95, 1.55, 0));
  const bookCols = [0xc0392b, 0x1e5b4a, 0x229954, 0xf2c14e, 0x7d3c98, 0xe67e22, 0xecf0f1];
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

  // Tanaman kiri
  const plant = new THREE.Group(); plant.position.set(-5.95, 0, 2.9);
  plant.add(box(0.62, 0.55, 0.62, 0xb5503f, 0, 0.28, 0));
  plant.add(box(0.14, 0.8, 0.14, 0x6b4a2a, 0, 0.9, 0));
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2, r = 0.18 + rnd() * 0.5, y = 1.35 + rnd() * 0.85;
    const leaf = box(0.3, 0.1, 0.18, i % 3 ? 0x3d9970 : 0x2e7d5b, Math.cos(a) * r, y, Math.sin(a) * r);
    leaf.rotation.set(rnd() * 0.9 - 0.45, a, rnd() * 0.9 - 0.45);
    plant.add(leaf);
  }
  room.add(plant);

  // ---------- Layar proyektor + tekstur slide ----------
  const slideCanvas = document.createElement('canvas');
  slideCanvas.width = 1280; slideCanvas.height = 720;
  const slideTex = new THREE.CanvasTexture(slideCanvas);
  slideTex.colorSpace = THREE.SRGBColorSpace;
  slideTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  function wrapText(g, text, x, y, maxW, lineH, maxLines) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    let line = '', lines = 0;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (g.measureText(test).width > maxW && line) {
        g.fillText(line, x, y); y += lineH; lines++;
        if (lines >= maxLines) return y;
        line = word;
      } else line = test;
    }
    if (line && lines < maxLines) { g.fillText(line, x, y); y += lineH; }
    return y;
  }

  function drawSlide(slide) {
    const g = slideCanvas.getContext('2d');
    const w = slideCanvas.width, h = slideCanvas.height;
    g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e5b4a'; g.fillRect(0, 0, w, 26);
    g.fillStyle = '#c0392b'; g.fillRect(0, 26, w, 8);
    g.textAlign = 'left';
    g.fillStyle = '#6b6250';
    g.font = '600 34px Arial, sans-serif';
    g.fillText(String(slide.label || '').toUpperCase(), 72, 108);
    g.fillStyle = '#1a1a18';
    g.font = '700 76px Arial, sans-serif';
    let y = wrapText(g, slide.title || 'Sidang Skripsi', 72, 196, w - 144, 88, 2);
    y += 26;
    g.font = '44px Arial, sans-serif';
    g.fillStyle = '#3d3a33';
    (slide.bullets || []).slice(0, 4).forEach((bullet) => {
      if (y > h - 70) return;
      g.fillStyle = '#c0392b';
      g.fillRect(72, y - 26, 20, 20);
      g.fillStyle = '#3d3a33';
      y = wrapText(g, bullet, 124, y, w - 196, 56, 2) + 18;
    });
    g.fillStyle = '#1e5b4a';
    g.font = '700 36px Arial, sans-serif';
    g.fillText('Gladi.', 72, h - 44);
    // Dispose memaksa upload ulang tekstur canvas di semua driver.
    slideTex.dispose();
    slideTex.needsUpdate = true;
  }
  drawSlide({ label: 'Ruang Sidang', title: 'Sidang Skripsi', bullets: [] });

  // Sketsa Arya: 1 dosen kiri, 2 mahasiswa kanan bawah, 3 layar PPT
  // kanan atas di depan dosen. Layar di dinding kanan depan, miring
  // menghadap penguji dan terbaca kamera POV, tidak tertutup dosen.
  const screenGroup = new THREE.Group();
  screenGroup.position.set(5.85, 2.9, -0.55);
  screenGroup.rotation.y = -1.12;
  const screenFrame = box(3.6, 2.16, 0.1, 0x22262e, 0, 0, 0, 0.5);
  screenFrame.castShadow = false;
  screenGroup.add(screenFrame);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(3.38, 1.94),
    new THREE.MeshBasicMaterial({ map: slideTex })
  );
  screen.position.set(0, 0, 0.06);
  screenGroup.add(screen);
  screenGroup.add(box(3.9, 0.13, 0.15, 0x22262e, 0, 1.16, 0));
  room.add(screenGroup);
  // Lengan dudukan dari layar ke dinding kanan
  const mountArm = box(1.4, 0.12, 0.12, 0x333a44, 6.35, 3.95, -0.55, 0.5);
  mountArm.rotation.y = 0.2;
  room.add(mountArm);

  // Proyektor di plafon + berkas cahaya
  const projector = new THREE.Group();
  projector.position.set(2.3, 4.34, 2.5);
  projector.add(box(0.08, 0.34, 0.08, 0x333a44, 0, 0.24, 0));
  projector.rotation.y = -0.55;
  projector.add(box(0.52, 0.2, 0.66, 0x39424e, 0, 0, 0, 0.4));
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.1, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff2c8 }));
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 0, -0.36);
  projector.add(lens);
  room.add(projector);
  const beamFrom = new THREE.Vector3(2.55, 4.3, 2.2);
  const beamTo = new THREE.Vector3(5.85, 2.9, -0.55);
  const beamLen = beamFrom.distanceTo(beamTo);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(1.55, beamLen, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.copy(beamFrom).add(beamTo).multiplyScalar(0.5);
  beam.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    beamFrom.clone().sub(beamTo).normalize()
  );
  room.add(beam);

  // Meja penguji diputar menghadap layar PPT di kanan: sumbu panjang
  // meja sejajar dinding kiri, sisi depan meja menghadap PPT, tiga
  // penguji duduk di sisi kiri meja dengan badan menghadap PPT.
  const DESK_X = -4.7;
  const DESK_Z = -1.6;
  const desk = new THREE.Group();
  desk.position.set(DESK_X, 0, DESK_Z);
  desk.rotation.y = Math.PI / 2;
  desk.add(box(5.4, 0.14, 1.15, 0x8a5a34, 0, 0.98, 0, 0.6));
  desk.add(box(5.4, 0.85, 0.1, 0x7a4f2c, 0, 0.5, 0.52));
  desk.add(box(0.14, 0.95, 1.05, 0x7a4f2c, -2.6, 0.48, 0));
  desk.add(box(0.14, 0.95, 1.05, 0x7a4f2c, 2.6, 0.48, 0));
  [-1.7, 0, 1.7].forEach((x, i) => {
    const paper = box(0.55, 0.03, 0.75, 0xffffff, x + 0.25, 1.07, 0.08, 0.95);
    paper.rotation.y = (i - 1) * 0.22; desk.add(paper);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.16, 18),
      mat([0xc0392b, 0x1e5b4a, 0xf2c14e][i], 0.4));
    mug.position.set(x - 0.55, 1.13, -0.25); mug.castShadow = true; desk.add(mug);
  });
  room.add(desk);

  // Papan nama penguji di meja
  examiners.forEach((examiner, i) => {
    const nameTex = textTexture((g, w, h) => {
      g.fillStyle = i === mainIndex ? '#f7f2e4' : '#143c30';
      g.fillRect(0, 0, w, h);
      g.fillStyle = i === mainIndex ? '#1a1a18' : '#f7f2e4';
      g.textAlign = 'center';
      g.font = '700 44px Arial, sans-serif';
      const name = examiner.name.length > 22 ? examiner.name.slice(0, 22) : examiner.name;
      g.fillText(name, w / 2, h / 2 + 16);
    }, 512, 128);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.05),
      [mat(0x143c30), mat(0x143c30), mat(0x143c30), mat(0x143c30),
       new THREE.MeshStandardMaterial({ map: nameTex, roughness: 0.7 }), mat(0x143c30)]);
    // Papan nama di tepi meja sisi PPT, menghadap mahasiswa.
    plate.position.set(DESK_X + 0.42, 1.17, DESK_Z - 1.7 + i * 1.7);
    plate.rotation.order = 'YXZ';
    plate.rotation.y = 0.55;
    plate.rotation.x = -0.22;
    room.add(plate);
  });

  function chair(x, z, ry, color = 0x1e5b4a) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    g.add(box(0.66, 0.1, 0.62, color, 0, 0.58, 0));
    g.add(box(0.66, 0.85, 0.1, color, 0, 1.08, -0.28));
    [[-0.27, -0.24], [0.27, -0.24], [-0.27, 0.24], [0.27, 0.24]].forEach(([lx, lz]) =>
      g.add(box(0.08, 0.58, 0.08, 0x5b4632, lx, 0.29, lz)));
    room.add(g); return g;
  }
  // Kursi di sisi kiri meja, sandaran di belakang penguji, menghadap PPT.
  chair(DESK_X - 1.05, DESK_Z - 1.7, Math.PI / 2);
  chair(DESK_X - 1.05, DESK_Z, Math.PI / 2);
  chair(DESK_X - 1.05, DESK_Z + 1.7, Math.PI / 2);

  // Lampu gantung
  [[3.4, 0.6], [-3.6, -2.2]].forEach(([lx, z]) => {
    room.add(box(0.05, 0.8, 0.05, 0x333a44, lx, H - 0.4, z));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.4, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x1e5b4a, roughness: 0.5, side: THREE.DoubleSide }));
    shade.position.set(lx, H - 0.95, z); shade.castShadow = true; room.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe6b0 }));
    bulb.position.set(lx, H - 1.08, z); room.add(bulb);
  });

  // Debu di cahaya jendela
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(200 * 3);
  for (let i = 0; i < 200; i++) {
    dustPos[i * 3] = -1 + rnd() * 7;
    dustPos[i * 3 + 1] = 0.4 + rnd() * 3.4;
    dustPos[i * 3 + 2] = -4.5 + rnd() * 8;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xffe9bb, size: 0.035, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(dust);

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

  // Tiga penguji duduk, penguji pilihan di tengah
  const fallbackLook = { skin: 0xe8b48c, shirt: 0xf7f3e8, blazer: 0x274b43, pants: 0x2b2b33, hair: 0x2e2e2e, face: { stern: true } };
  const cast = examiners.map((examiner, i) => {
    const c = character(LOOKS[examiner.id] || fallbackLook);
    // Badan menghadap PPT di kanan, duduk berjajar sepanjang meja.
    c.position.set(DESK_X - 1.0, 0.14, DESK_Z - 1.7 + i * 1.7);
    c.rotation.y = Math.PI / 2;
    c.userData.legL.rotation.x = -1.45;
    c.userData.legR.rotation.x = -1.45;
    c.userData.armL.rotation.x = -0.85;
    c.userData.armR.rotation.x = -0.85;
    scene.add(c);
    return c;
  });

  // Meja mahasiswa + laptop 3D latar depan
  const studentDesk = new THREE.Group();
  studentDesk.position.set(0.45, 0, 1.95);
  studentDesk.add(box(3.4, 0.12, 1.1, 0x8a5a34, 0, 0.76, 0, 0.6));
  studentDesk.add(box(0.14, 0.76, 0.95, 0x7a4f2c, -1.55, 0.38, 0));
  studentDesk.add(box(0.14, 0.76, 0.95, 0x7a4f2c, 1.55, 0.38, 0));
  const thesisBook = box(0.5, 0.07, 0.68, 0x1e5b4a, -1.05, 0.86, 0.05, 0.8);
  thesisBook.rotation.y = 0.3;
  studentDesk.add(thesisBook);
  studentDesk.add(box(0.42, 0.02, 0.58, 0xffffff, 1.05, 0.84, 0.08, 0.95));
  const laptop = new THREE.Group();
  laptop.position.set(0, 0.82, 0.12);
  laptop.scale.setScalar(0.82);
  laptop.add(box(1.15, 0.05, 0.78, 0x22262e, 0, 0.025, 0, 0.4));
  const laptopLid = new THREE.Group();
  laptopLid.position.set(0, 0.05, 0.36);
  laptopLid.rotation.x = 0.32;
  laptopLid.add(box(1.15, 0.78, 0.05, 0x22262e, 0, 0.39, 0, 0.4));
  const laptopScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.03, 0.66),
    new THREE.MeshBasicMaterial({ map: slideTex })
  );
  laptopScreen.position.set(0, 0.39, 0.031);
  laptopLid.add(laptopScreen);
  laptop.add(laptopLid);
  studentDesk.add(laptop);
  scene.add(studentDesk);

  let speaking = false;
  let listening = false;
  let lookTarget = 0;
  let lookCurrent = 0;
  let raf = 0;
  let running = true;
  let paused = false;
  const startedAt = performance.now();
  let lastFrameAt = startedAt;

  function animate() {
    if (!running || paused) return;
    // Berhenti render saat panggung di luar viewport.
    const rect = stage.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    const now = performance.now();
    const t = (now - startedAt) / 1000;
    // Delta waktu nyata: animasi menoleh sama cepatnya di fps berapa pun.
    const dt = Math.min(0.1, Math.max(0.001, (now - lastFrameAt) / 1000));
    lastFrameAt = now;

    // Kamera POV kursi mahasiswa. Kepala menoleh: 0 dosen di kiri,
    // 1 layar PPT di kanan, dihaluskan seperti putaran kepala asli.
    lookCurrent += (lookTarget - lookCurrent) * 0.13;
    if (Math.abs(lookTarget - lookCurrent) < 0.001) lookCurrent = lookTarget;
    const ease = lookCurrent * lookCurrent * (3 - 2 * lookCurrent);
    const portrait = camera.aspect < 0.8;
    const camX = portrait ? 0.85 : 1.15;
    const camY = 1.84 + Math.sin(t * 0.8) * 0.025;
    const camZ = portrait ? 4.7 : 4.15;
    camera.position.set(camX + Math.sin(t * 0.35) * 0.04, camY, camZ);
    const yawDosen = Math.atan2(-(-4.7 - camX), -(-1.6 - camZ));
    const yawPpt = Math.atan2(-(5.85 - camX), -(-0.55 - camZ));
    const yaw = yawDosen + (yawPpt - yawDosen) * ease + Math.sin(t * 0.22) * 0.012;
    const pitch = -0.04 + (0.15 + 0.04) * ease + Math.sin(t * 0.5) * 0.006;
    camera.rotation.order = 'YXZ';
    camera.rotation.set(pitch, yaw, Math.sin(t * 0.3) * 0.004);
    // Meja dan laptop mengikuti arah pandang sebagian, tetap di
    // bawah pandangan sebagai latar depan saat menoleh.
    const deskYaw = yaw * 0.82;
    studentDesk.position.set(
      camX - Math.sin(deskYaw) * 2.3,
      0,
      camZ - Math.cos(deskYaw) * 2.3
    );
    studentDesk.rotation.y = deskYaw;

    cast.forEach((c, i) => {
      const u = c.userData;
      const isMain = i === mainIndex;
      const phase = i * 1.7;
      // Arah pandang penguji: 1 menatap layar PPT di kanan, 0 menoleh
      // ke mahasiswa. Semua penguji menatap PPT saat presentasi;
      // penguji utama menoleh ke mahasiswa hanya saat berbicara atau
      // bertanya, lalu kembali ke PPT saat mendengarkan. Dihaluskan
      // per tick supaya menolehnya seperti kepala asli, bukan lompat.
      if (u.gaze === undefined) u.gaze = 1;
      const gazeTarget = isMain && speaking ? 0 : 1;
      u.gaze += (gazeTarget - u.gaze) * (1 - Math.exp(-dt * 3.2));
      if (Math.abs(gazeTarget - u.gaze) < 0.002) u.gaze = gazeTarget;
      const gazeEase = u.gaze * u.gaze * (3 - 2 * u.gaze);
      const yawToPpt = Math.atan2(5.85 - c.position.x, -0.55 - c.position.z);
      const yawToStudent = Math.atan2(1.0 - c.position.x, 4.3 - c.position.z);
      const gazeYaw = yawToStudent + (yawToPpt - yawToStudent) * gazeEase;
      // Napas dan gerak kepala idle. Badan ikut berputar sebagian,
      // kepala menyelesaikan arah tatap ke PPT atau mahasiswa.
      u.torso.position.y = 0.8 + Math.sin(t * 1.4 + phase) * 0.012;
      u.torso.rotation.x = Math.sin(t * 0.7 + phase) * 0.02;
      // Badan tetap menghadap PPT; hanya kepala yang menoleh penuh
      // ke mahasiswa saat penguji utama bertanya.
      const gazeRel = gazeYaw - Math.PI / 2;
      u.torso.rotation.y = gazeRel * 0.12;
      u.headG.rotation.y = gazeRel * 0.88 + Math.sin(t * 0.45 + phase * 2) * 0.05;
      // Menatap PPT berarti mendongak sedikit ke layar yang tinggi.
      u.headG.rotation.x = -0.13 * gazeEase + Math.sin(t * 0.9 + phase) * 0.03;
      if (isMain && speaking) {
        // Penguji utama berbicara ke mahasiswa: kepala mengangguk,
        // tangan kanan menunjuk
        u.headG.rotation.x = Math.abs(Math.sin(t * 5.2)) * 0.14;
        u.headG.rotation.y += Math.sin(t * 1.8) * 0.06;
        u.armR.rotation.x = -1.55 + Math.sin(t * 5.2) * 0.16;
        u.armR.rotation.z = -0.25;
        u.armL.rotation.x = -0.85;
        u.torso.rotation.x = 0.07 + Math.sin(t * 2.6) * 0.02;
      } else if (isMain && listening) {
        // Mendengarkan presentasi: kembali menatap PPT, angguk pelan
        u.torso.rotation.x = 0.06;
        u.headG.rotation.x += Math.max(0, Math.sin(t * 1.6)) * 0.08;
        u.armR.rotation.x = -0.95;
        u.armR.rotation.z = 0.1;
        u.armL.rotation.x = -0.95;
      } else {
        // Idle menatap PPT: sesekali menulis catatan
        const write = Math.max(0, Math.sin(t * 0.5 + phase * 3));
        u.armR.rotation.x = -0.85 - write * 0.18;
        u.armR.rotation.z = 0.1 + Math.sin(t * 6 + phase) * 0.05 * write;
        u.armL.rotation.x = -0.85;
      }
    });

    dust.rotation.y = t * 0.008;
    beam.material.opacity = 0.06 + Math.sin(t * 7) * 0.008;
    renderer.render(scene, camera);
  }
  resize();
  animate();
  // Interval, bukan RAF: tetap hidup di browser yang menahan RAF,
  // dan berhenti total saat panggung tidak terlihat (setPaused).
  const timer = setInterval(animate, 50);

  return {
    setLook: (value: number) => {
      lookTarget = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
    },
    setSlide: drawSlide,
    setSpeaking: (value: boolean) => { speaking = value; },
    setListening: (value: boolean) => { listening = value; },
    setPaused: (value: boolean) => {
      if (paused === value) return;
      paused = value;
      if (!paused && running) animate();
    },
    resize,
    dispose: () => {
      running = false;
      clearInterval(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
