// 家具造型：Muse 製作（任務 4），Claude 檢查後整合
export const FURNITURE = (() => {
  const mat = (THREE, color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0 });
  const add = (g, geo, THREE, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat(THREE, color));
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz);
    g.add(m); return m;
  };
  const box = (g, T, w, h, d, c, x, y, z, rx = 0, ry = 0, rz = 0) =>
    add(g, new T.BoxGeometry(w, h, d), T, c, x, y, z, rx, ry, rz);
  const cyl = (g, T, rt, rb, h, c, x, y, z, rx = 0, ry = 0, rz = 0) =>
    add(g, new T.CylinderGeometry(rt, rb, h, 12), T, c, x, y, z, rx, ry, rz);
  const sph = (g, T, r, c, x, y, z, sx = 1, sy = 1, sz = 1) =>
    add(g, new T.SphereGeometry(r, 10, 7), T, c, x, y, z, 0, 0, 0, sx, sy, sz);
  const tor = (g, T, r, tube, c, x, y, z, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) =>
    add(g, new T.TorusGeometry(r, tube, 8, 12, arc), T, c, x, y, z, rx, ry, rz);
  const C = { cream: 0xfff3df, wood: 0xd9b48f, pink: 0xf6c6c6, blue: 0xbcd9ea, mint: 0xc4e3d0, yellow: 0xf7dc9a, white: 0xfffaf2, brown: 0xb08968, green: 0x9fc7a5, peach: 0xf5cfa8 };
  return {
    "雲朵小床": (THREE) => { const g = new THREE.Group();
      box(g, THREE, 1.9, 0.32, 1.9, C.wood, 0, 0.22, 0);
      box(g, THREE, 1.9, 0.95, 0.16, C.wood, 0, 0.55, -0.87);
      box(g, THREE, 1.72, 0.24, 1.72, C.white, 0, 0.5, 0.02);
      box(g, THREE, 1.72, 0.14, 1.05, C.blue, 0, 0.62, 0.36);
      sph(g, THREE, 0.34, C.white, -0.42, 0.68, -0.58, 1.25, 0.45, 0.8);
      sph(g, THREE, 0.34, C.pink, 0.42, 0.68, -0.58, 1.25, 0.45, 0.8);
      [[-0.82,-0.82],[0.82,-0.82],[-0.82,0.82],[0.82,0.82]].forEach(([x,z]) => cyl(g, THREE, 0.07, 0.07, 0.14, C.brown, x, 0.07, z));
      return g; },
    "木頭小椅子": (THREE) => { const g = new THREE.Group();
      box(g, THREE, 0.72, 0.1, 0.68, C.wood, 0, 0.46, 0);
      box(g, THREE, 0.72, 0.62, 0.09, C.wood, 0, 0.82, -0.3);
      sph(g, THREE, 0.16, C.pink, 0, 0.9, -0.24, 1.4, 1, 0.35);
      [[-0.3,-0.28],[0.3,-0.28],[-0.3,0.28],[0.3,0.28]].forEach(([x,z]) => cyl(g, THREE, 0.045, 0.045, 0.44, C.brown, x, 0.22, z));
      return g; },
    "陶瓷寵物碗": (THREE) => { const g = new THREE.Group();
      cyl(g, THREE, 0.38, 0.24, 0.24, C.blue, 0, 0.12, 0);
      tor(g, THREE, 0.38, 0.04, C.white, 0, 0.24, 0, Math.PI / 2);
      sph(g, THREE, 0.3, C.peach, 0, 0.24, 0, 1, 0.35, 1);
      sph(g, THREE, 0.07, C.brown, -0.14, 0.32, 0.08); sph(g, THREE, 0.07, C.brown, 0.12, 0.32, -0.05); sph(g, THREE, 0.07, C.brown, 0.05, 0.33, 0.16);
      return g; },
    "麻糬地毯": (THREE) => { const g = new THREE.Group();
      cyl(g, THREE, 0.95, 0.95, 0.05, C.pink, 0, 0.025, 0);
      cyl(g, THREE, 0.68, 0.68, 0.06, C.cream, 0, 0.03, 0);
      [[-0.4,0.25],[0.35,0.35],[0,-0.4],[0.45,-0.2],[-0.45,-0.25]].forEach(([x,z]) => sph(g, THREE, 0.11, C.yellow, x, 0.06, z, 1, 0.3, 1));
      return g; },
    "小木桌": (THREE) => { const g = new THREE.Group();
      box(g, THREE, 0.9, 0.09, 0.7, C.wood, 0, 0.62, 0);
      [[-0.38,-0.27],[0.38,-0.27],[-0.38,0.27],[0.38,0.27]].forEach(([x,z]) => cyl(g, THREE, 0.05, 0.05, 0.6, C.brown, x, 0.3, z));
      cyl(g, THREE, 0.16, 0.12, 0.05, C.white, -0.2, 0.69, 0.05);
      sph(g, THREE, 0.09, C.pink, -0.2, 0.75, 0.05, 1, 0.7, 1);
      box(g, THREE, 0.24, 0.05, 0.18, C.blue, 0.22, 0.69, -0.05, 0, 0.3);
      return g; },
    "彩色書櫃": (THREE) => { const g = new THREE.Group();
      box(g, THREE, 0.09, 1.6, 0.34, C.wood, -0.42, 0.8, 0); box(g, THREE, 0.09, 1.6, 0.34, C.wood, 0.42, 0.8, 0);
      [0.05, 0.58, 1.08, 1.56].forEach(y => box(g, THREE, 0.92, 0.08, 0.34, C.wood, 0, y, 0));
      const cols = [C.pink, C.blue, C.mint, C.yellow, C.peach];
      [0.32, 0.84, 1.32].forEach((y, r) => { for (let i = 0; i < 5; i++) box(g, THREE, 0.11, 0.4, 0.24, cols[(i + r) % 5], -0.3 + i * 0.15, y, 0.02); });
      return g; },
    "星星檯燈": (THREE) => { const g = new THREE.Group();
      cyl(g, THREE, 0.26, 0.3, 0.09, C.wood, 0, 0.045, 0);
      cyl(g, THREE, 0.04, 0.04, 0.62, C.brown, 0, 0.4, 0);
      sph(g, THREE, 0.24, C.yellow, 0, 0.92, 0);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI / 2; sph(g, THREE, 0.11, C.yellow, Math.cos(a) * 0.3, 0.92 + Math.sin(a) * 0.3, 0); }
      sph(g, THREE, 0.07, C.pink, -0.08, 0.95, 0.22); sph(g, THREE, 0.07, C.pink, 0.08, 0.95, 0.22);
      return g; },
    "圓形窗簾": (THREE) => { const g = new THREE.Group();
      cyl(g, THREE, 0.035, 0.035, 0.84, C.brown, 0, 1.72, 0.09, 0, 0, Math.PI / 2);
      sph(g, THREE, 0.07, C.yellow, -0.42, 1.72, 0.09); sph(g, THREE, 0.07, C.yellow, 0.42, 1.72, 0.09);
      box(g, THREE, 0.4, 1.5, 0.08, C.pink, -0.26, 0.92, 0.04);
      box(g, THREE, 0.4, 1.5, 0.08, C.pink, 0.26, 0.92, 0.04);
      box(g, THREE, 0.12, 1.5, 0.06, C.blue, 0, 0.92, 0.03);
      [-0.36, -0.12, 0.12, 0.36].forEach(x => sph(g, THREE, 0.12, C.pink, x, 0.17, 0.07, 1, 0.8, 0.5));
      return g; },
    "小盆栽": (THREE) => { const g = new THREE.Group();
      cyl(g, THREE, 0.3, 0.22, 0.42, C.peach, 0, 0.21, 0);
      tor(g, THREE, 0.3, 0.045, C.brown, 0, 0.42, 0, Math.PI / 2);
      cyl(g, THREE, 0.05, 0.06, 0.42, C.brown, 0, 0.62, 0);
      sph(g, THREE, 0.34, C.green, 0, 1.02, 0); sph(g, THREE, 0.24, C.mint, -0.24, 0.86, 0.08); sph(g, THREE, 0.24, C.green, 0.24, 0.88, -0.05);
      sph(g, THREE, 0.07, C.pink, -0.18, 1.12, 0.26); sph(g, THREE, 0.07, C.yellow, 0.2, 1.0, 0.24);
      return g; },
    "玩具箱": (THREE) => { const g = new THREE.Group();
      box(g, THREE, 0.88, 0.52, 0.62, C.mint, 0, 0.26, 0);
      box(g, THREE, 0.94, 0.09, 0.68, C.wood, 0, 0.56, 0);
      box(g, THREE, 0.3, 0.07, 0.08, C.brown, 0, 0.64, 0);
      sph(g, THREE, 0.14, C.pink, -0.26, 0.72, 0.08); sph(g, THREE, 0.12, C.yellow, 0.05, 0.7, -0.1);
      box(g, THREE, 0.2, 0.2, 0.2, C.blue, 0.3, 0.7, 0.1, 0.3, 0.4);
      return g; },
    "搖搖椅": (THREE) => { const g = new THREE.Group();
      box(g, THREE, 0.08, 0.07, 0.96, C.brown, -0.34, 0.045, 0, 0.08); box(g, THREE, 0.08, 0.07, 0.96, C.brown, 0.34, 0.045, 0, 0.08);
      [[-0.32,-0.24],[0.32,-0.24],[-0.32,0.26],[0.32,0.26]].forEach(([x,z]) => cyl(g, THREE, 0.045, 0.045, 0.36, C.wood, x, 0.28, z));
      box(g, THREE, 0.76, 0.1, 0.68, C.wood, 0, 0.48, 0);
      box(g, THREE, 0.68, 0.12, 0.58, C.pink, 0, 0.56, 0.02);
      box(g, THREE, 0.76, 0.72, 0.09, C.wood, 0, 0.92, -0.31, -0.12);
      box(g, THREE, 0.1, 0.08, 0.58, C.wood, -0.36, 0.78, 0); box(g, THREE, 0.1, 0.08, 0.58, C.wood, 0.36, 0.78, 0);
      return g; },
    "壁掛畫框": (THREE) => { const g = new THREE.Group();
      box(g, THREE, 0.84, 1.04, 0.06, C.wood, 0, 0.52, 0.03);
      box(g, THREE, 0.7, 0.9, 0.04, C.blue, 0, 0.52, 0.07);
      sph(g, THREE, 0.14, C.yellow, 0.18, 0.78, 0.1, 1, 1, 0.35);
      sph(g, THREE, 0.28, C.mint, -0.14, 0.22, 0.09, 1.05, 0.65, 0.3);
      sph(g, THREE, 0.26, C.green, 0.16, 0.18, 0.1, 1.05, 0.6, 0.3);
      sph(g, THREE, 0.1, C.white, -0.18, 0.8, 0.1, 1.5, 0.6, 0.35);
      return g; },
    "小冰箱": (THREE) => { const g = new THREE.Group();
      box(g, THREE, 0.76, 1.5, 0.64, C.cream, 0, 0.78, 0);
      box(g, THREE, 0.68, 0.05, 0.03, C.wood, 0, 1.08, 0.33);
      cyl(g, THREE, 0.035, 0.035, 0.34, C.brown, 0.28, 0.88, 0.36);
      cyl(g, THREE, 0.035, 0.035, 0.24, C.brown, 0.28, 1.28, 0.36);
      [[-0.18,1.32,C.pink],[0.05,1.24,C.blue],[-0.1,0.82,C.yellow],[0.12,0.68,C.mint]].forEach(([x,y,c]) => sph(g, THREE, 0.06, c, x, y, 0.34, 1, 1, 0.4));
      [[-0.3,-0.24],[0.3,-0.24],[-0.3,0.24],[0.3,0.24]].forEach(([x,z]) => cyl(g, THREE, 0.05, 0.05, 0.08, C.brown, x, 0.04, z));
      return g; },
    "隧道小屋": (THREE) => { const g = new THREE.Group();
      box(g, THREE, 0.92, 0.08, 0.8, C.wood, 0, 0.04, 0);
      box(g, THREE, 0.12, 0.72, 0.72, C.peach, -0.4, 0.44, 0); box(g, THREE, 0.12, 0.72, 0.72, C.peach, 0.4, 0.44, 0);
      box(g, THREE, 0.92, 0.8, 0.1, C.peach, 0, 0.48, -0.34);
      tor(g, THREE, 0.34, 0.11, C.pink, 0, 0.42, 0.34, 0, 0, 0, Math.PI);
      box(g, THREE, 0.92, 0.12, 0.84, C.pink, 0, 0.86, 0);
      sph(g, THREE, 0.13, C.yellow, 0, 1.02, 0.18); sph(g, THREE, 0.09, C.blue, -0.3, 0.98, -0.1);
      return g; },
    "月亮吊燈": (THREE) => { const g = new THREE.Group();
      cyl(g, THREE, 0.16, 0.2, 0.08, C.wood, 0, -0.04, 0);
      cyl(g, THREE, 0.025, 0.025, 0.34, C.brown, 0, -0.25, 0);
      tor(g, THREE, 0.3, 0.11, C.yellow, 0, -0.72, 0, 0, 0, 0.7, Math.PI * 1.35);
      sph(g, THREE, 0.1, C.yellow, 0.24, -0.62, 0);
      sph(g, THREE, 0.06, C.pink, -0.22, -0.5, 0.08); sph(g, THREE, 0.06, C.blue, 0.3, -0.88, 0.05);
      return g; }
  };
})();
